import { existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, { LogController } from 'fastify';
import type { Pool } from 'pg';

import { protectedRoutes, registerAuth, type OriginMatcher } from './auth.ts';
import { registerDownloads } from './downloads.ts';
import { HttpError } from './http.ts';
import { registerProfile } from './profile.ts';
import { createReportPdfService } from './report-pdf.ts';
import { registerStudents } from './students.ts';

export type AppOptions = {
  webDistDir?: string;
  apkDownloadDir?: string;
  githubApkRepo?: string;
  githubApkToken?: string;
  corsAllowedOrigins?: string[];
  chromiumExecutablePath?: string;
  emblemPath?: string;
};

const LOOPBACK_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function resolveWebDistDir(explicit?: string) {
  const candidates = [
    explicit,
    process.env.WEB_DIST_DIR,
    '/app/web-dist',
    resolve(import.meta.dirname, '../../dist'),
  ].filter((value): value is string => !!value);
  return candidates.find((dir) => existsSync(resolve(dir, 'index.html')));
}

function createOriginMatcher(explicit?: string[]): OriginMatcher {
  const raw = explicit ?? (process.env.CORS_ALLOWED_ORIGINS ?? '').split(',');
  const allowSet = new Set(raw.map((entry) => entry.trim().replace(/\/+$/, '')).filter(Boolean));
  const allowLoopback = process.env.NODE_ENV !== 'production';
  return (origin) => {
    const normalized = origin.trim().replace(/\/+$/, '');
    if (allowSet.has(normalized)) return true;
    return allowLoopback && LOOPBACK_ORIGIN.test(normalized);
  };
}

function isApiPath(url: string) {
  const pathname = url.split('?')[0];
  return pathname === '/api' || pathname.startsWith('/api/');
}

function hasFileExtension(url: string) {
  const pathname = url.split('?')[0];
  const last = pathname.split('/').pop() ?? '';
  return extname(last).length > 0;
}

export async function createApp(db: Pool, logging = false, options: AppOptions = {}) {
  const app = Fastify({
    logger: logging,
    logController: new LogController({ disableRequestLogging: true }),
    trustProxy: process.env.TRUST_PROXY_ADDRESS ||
      (process.env.TRUST_LOOPBACK_PROXY === '1' ? 'loopback' : false),
    bodyLimit: 16 * 1024,
  });

  const isOriginAllowed = createOriginMatcher(options.corsAllowedOrigins);
  const reportPdf = createReportPdfService(app, {
    chromiumExecutablePath: options.chromiumExecutablePath,
    emblemPath: options.emblemPath,
  });
  const webDistDir = resolveWebDistDir(options.webDistDir);

  await app.register(cookie);
  await app.register(cors, {
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Auth-Transport'],
    exposedHeaders: ['Content-Disposition', 'X-Report-Total', 'X-Report-Generated-At'],
    origin(origin, callback) {
      if (!origin || isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
  });

  app.addHook('onRequest', async (request, reply) => {
    reply
      .header('X-Content-Type-Options', 'nosniff')
      .header('Referrer-Policy', 'same-origin')
      .header('X-Frame-Options', 'SAMEORIGIN');
    if (isApiPath(request.url)) {
      reply.header('Cache-Control', 'no-store');
    }
  });
  app.addHook('onResponse', async (request, reply) => {
    if (logging && isApiPath(request.url)) {
      app.log.info({
        requestId: request.id,
        route: request.routeOptions.url,
        status: reply.statusCode,
        durationMs: reply.elapsedTime,
      }, 'Request completed');
    }
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.code(error.status).send({ code: error.code, message: error.message, fieldErrors: error.fieldErrors });
    }
    if (typeof error === 'object' && error !== null && 'statusCode' in error &&
        typeof error.statusCode === 'number' && error.statusCode < 500) {
      if (error.statusCode === 413) {
        return reply.code(413).send({ code: 'PAYLOAD_TOO_LARGE', message: 'Ukuran data melebihi batas permintaan.' });
      }
      return reply.code(400).send({ code: 'VALIDATION_ERROR', message: 'Format permintaan tidak valid.' });
    }
    request.log.error({ errorCode: (error as { code?: string })?.code }, 'Request failed');
    return reply.code(500).send({ code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' });
  });

  app.setNotFoundHandler((request, reply) => {
    if (isApiPath(request.url)) {
      return reply.code(404).send({ code: 'NOT_FOUND', message: 'Alamat API tidak ditemukan.' });
    }
    if (webDistDir && (request.method === 'GET' || request.method === 'HEAD') && !hasFileExtension(request.url)) {
      return reply
        .code(200)
        .type('text/html; charset=utf-8')
        .header('Cache-Control', 'no-cache')
        .sendFile('index.html');
    }
    return reply.code(404).send({ code: 'NOT_FOUND', message: 'Halaman tidak ditemukan.' });
  });

  app.register(async (api) => {
    api.get('/health/ready', async (_request, reply) => {
      try {
        await db.query('SELECT (SELECT id FROM faculties LIMIT 1), (SELECT student_id FROM student_photos LIMIT 1), (SELECT staff_id FROM staff_photos LIMIT 1)');
        return reply.code(204).send();
      } catch {
        return reply.code(503).send({ code: 'UNAVAILABLE', message: 'Layanan belum siap.' });
      }
    });
    registerDownloads(api, {
      apkDownloadDir: options.apkDownloadDir,
      githubApkRepo: options.githubApkRepo,
      githubApkToken: options.githubApkToken,
    });
    await registerAuth(api, db);
    api.register(async (secured) => {
      await protectedRoutes(secured, db, isOriginAllowed);
      registerProfile(secured, db);
      registerStudents(secured, db, reportPdf);
    });
  }, { prefix: '/api/v1' });

  if (webDistDir) {
    await app.register(fastifyStatic, {
      root: webDistDir,
      prefix: '/',
      wildcard: false,
      index: ['index.html'],
      setHeaders(reply, filePath) {
        const normalized = filePath.replace(/\\/g, '/');
        if (normalized.includes('/_expo/static/')) {
          reply.header('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (normalized.endsWith('.html') || normalized.endsWith('/manifest.json')) {
          reply.header('Cache-Control', 'no-cache');
        } else {
          reply.header('Cache-Control', 'public, max-age=3600');
        }
      },
    });
  }

  return app;
}
