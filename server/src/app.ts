import Fastify, { LogController } from 'fastify';
import type { Pool } from 'pg';

import { protectedRoutes, registerAuth } from './auth.ts';
import { HttpError } from './http.ts';
import { registerProfile } from './profile.ts';
import { registerStudents } from './students.ts';

export async function createApp(db: Pool, logging = false) {
  const app = Fastify({
    logger: logging,
    logController: new LogController({ disableRequestLogging: true }),
    trustProxy: process.env.TRUST_PROXY_ADDRESS ||
      (process.env.TRUST_LOOPBACK_PROXY === '1' ? 'loopback' : false),
    bodyLimit: 16 * 1024,
  });
  app.addHook('onRequest', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
  });
  app.addHook('onResponse', async (request, reply) => {
    if (logging) app.log.info({
      requestId: request.id,
      route: request.routeOptions.url,
      status: reply.statusCode,
      durationMs: reply.elapsedTime,
    }, 'Request completed');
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

  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ code: 'NOT_FOUND', message: 'Alamat API tidak ditemukan.' }),
  );
  app.register(async (api) => {
    api.get('/health/ready', async (_request, reply) => {
      try {
        await db.query('SELECT (SELECT id FROM faculties LIMIT 1), (SELECT student_id FROM student_photos LIMIT 1), (SELECT staff_id FROM staff_photos LIMIT 1)');
        return reply.code(204).send();
      } catch {
        return reply.code(503).send({ code: 'UNAVAILABLE', message: 'Layanan belum siap.' });
      }
    });
    await registerAuth(api, db);
    api.register(async (secured) => {
      await protectedRoutes(secured, db);
      registerProfile(secured, db);
      registerStudents(secured, db);
    });
  }, { prefix: '/api/v1' });
  return app;
}
