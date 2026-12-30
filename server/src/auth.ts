import { randomUUID } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Pool } from 'pg';
import { z } from 'zod';

import { digest, randomToken, transaction } from './db.ts';
import { HttpError, isDbError, parse } from './http.ts';

declare module 'fastify' {
  interface FastifyRequest {
    staffId: string;
    sessionTokenDigest: Buffer;
  }
}

export const SESSION_COOKIE = 'ubd_session';
const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;
const windowMs = 10 * 60 * 1000;
const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{43}$/;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/, 'Gunakan 3–32 huruf, angka, titik, garis bawah, atau tanda hubung.');
const loginFields = z.strictObject({
  username: z.string().trim().toLowerCase().min(1).max(32),
  password: z.string().min(1).max(128),
});
const registerFields = z.strictObject({
  username,
  password: z.string().min(6, 'Kata sandi minimal 6 karakter.').max(128),
  invitationCode: z.string().trim().min(1).max(128),
});

export type OriginMatcher = (origin: string, request?: FastifyRequest) => boolean;

function isSecureRequest(request: FastifyRequest) {
  const forwardedProto = String(request.headers['x-forwarded-proto'] ?? '').split(',')[0].trim().toLowerCase();
  return request.protocol === 'https' || forwardedProto === 'https';
}

function cookieBaseOptions(request: FastifyRequest) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/api/v1',
    secure: isSecureRequest(request),
  };
}

function clearSessionCookie(reply: FastifyReply, request: FastifyRequest) {
  reply.clearCookie(SESSION_COOKIE, cookieBaseOptions(request));
}

export function createRateLimiter(app: FastifyInstance) {
  const attempts = new Map<string, { count: number; expiresAt: number }>();
  const cleanup = setInterval(() => {
    for (const [key, entry] of attempts) {
      if (entry.expiresAt <= Date.now()) attempts.delete(key);
    }
  }, windowMs).unref();
  app.addHook('onClose', async () => clearInterval(cleanup));

  return {
    limit(reply: FastifyReply, key: string, maximum: number) {
      const now = Date.now();
      const entry = attempts.get(key);
      if (entry && entry.expiresAt > now) {
        if (entry.count >= maximum) {
          reply.header('Retry-After', Math.ceil((entry.expiresAt - now) / 1000));
          throw new HttpError(429, 'RATE_LIMITED', 'Terlalu banyak percobaan. Coba lagi nanti.');
        }
        entry.count += 1;
        return;
      }
      if (attempts.size >= 10000 && !entry) {
        reply.header('Retry-After', windowMs / 1000);
        throw new HttpError(429, 'RATE_LIMITED', 'Terlalu banyak percobaan. Coba lagi nanti.');
      }
      attempts.set(key, { count: 1, expiresAt: now + windowMs });
    },
    clear(key: string) {
      attempts.delete(key);
    },
  };
}

export async function registerAuth(app: FastifyInstance, db: Pool) {
  const unknownAccountHash = await hash(randomToken());
  const { limit, clear } = createRateLimiter(app);

  app.post('/auth/register', async (request, reply) => {
    limit(reply, `register:ip:${request.ip}`, 30);
    const input = parse(registerFields, request.body);
    limit(reply, `register:user:${input.username}`, 10);
    const code = digest(input.invitationCode);
    const validInvitation = await db.query(
      'SELECT 1 FROM staff_invitations WHERE code_digest = $1 AND used_at IS NULL AND expires_at > clock_timestamp()',
      [code],
    );
    const invalidInvitation = new HttpError(400, 'INVALID_INVITATION', 'Kode undangan tidak berlaku.', {
      invitationCode: ['Minta kode undangan baru dari pengelola.'],
    });
    if (!validInvitation.rowCount) throw invalidInvitation;

    const passwordHash = await hash(input.password);
    try {
      await transaction(db, async (client) => {
        const account = randomUUID();
        const { rows: [invitation] } = await client.query<{ eligible: boolean }>(
          'SELECT used_at IS NULL AND expires_at > clock_timestamp() AS eligible FROM staff_invitations WHERE code_digest = $1 FOR UPDATE',
          [code],
        );
        if (!invitation?.eligible) throw invalidInvitation;
        await client.query('INSERT INTO staff_accounts (id, username, password_hash) VALUES ($1, $2, $3)',
          [account, input.username, passwordHash]);
        const used = await client.query(
          'UPDATE staff_invitations SET used_at = clock_timestamp(), used_by = $2 WHERE code_digest = $1 AND used_at IS NULL AND expires_at > clock_timestamp()',
          [code, account],
        );
        if (!used.rowCount) throw invalidInvitation;
      });
    } catch (error) {
      if (isDbError(error, '23505', 'staff_accounts_username_key')) {
        throw new HttpError(409, 'USERNAME_EXISTS', 'Nama pengguna sudah dipakai.', { username: ['Pilih nama pengguna lain.'] });
      }
      throw error;
    }
    return reply.code(201).send();
  });

  app.post('/auth/login', async (request, reply) => {
    limit(reply, `login:ip:${request.ip}`, 30);
    const input = parse(loginFields, request.body);
    const key = `login:user:${input.username}`;
    limit(reply, key, 10);
    const { rows: [account] } = await db.query<{ id: string; password_hash: string }>(
      'SELECT id, password_hash FROM staff_accounts WHERE username = $1', [input.username],
    );
    const matches = await verify(account?.password_hash ?? unknownAccountHash, input.password);
    if (!matches || !account) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Nama pengguna atau kata sandi salah.');
    }
    clear(key);
    const token = randomToken();
    const { rows: [session] } = await db.query<{ expiresAt: Date }>(
      "INSERT INTO staff_sessions (id, staff_id, token_digest, expires_at) VALUES ($1, $2, $3, now() + interval '12 hours') RETURNING expires_at AS \"expiresAt\"",
      [randomUUID(), account.id, digest(token)],
    );
    const useCookie = String(request.headers['x-auth-transport'] ?? '').toLowerCase() === 'cookie';
    if (useCookie) {
      reply.setCookie(SESSION_COOKIE, token, {
        ...cookieBaseOptions(request),
        maxAge: SESSION_MAX_AGE_SECONDS,
      });
      return { expiresAt: session.expiresAt };
    }
    return { token, expiresAt: session.expiresAt };
  });
}

function extractSession(request: FastifyRequest): { tokenDigest: Buffer; via: 'bearer' | 'cookie' } | null {
  const bearer = request.headers.authorization?.match(/^Bearer ([a-zA-Z0-9_-]{43})$/i)?.[1];
  if (bearer) return { tokenDigest: digest(bearer), via: 'bearer' };
  const cookieToken = request.cookies?.[SESSION_COOKIE];
  if (cookieToken && TOKEN_PATTERN.test(cookieToken)) {
    return { tokenDigest: digest(cookieToken), via: 'cookie' };
  }
  return null;
}

function isSameOrigin(origin: string, request: FastifyRequest) {
  const host = request.headers['x-forwarded-host']
    ? String(request.headers['x-forwarded-host']).split(',')[0].trim()
    : request.headers.host;
  if (!host) return false;
  const proto = isSecureRequest(request) ? 'https' : 'http';
  return origin === `${proto}://${host}`;
}

export async function protectedRoutes(app: FastifyInstance, db: Pool, isOriginAllowed: OriginMatcher) {
  app.decorateRequest('staffId', '');
  app.decorateRequest('sessionTokenDigest', null as unknown as Buffer);
  app.addHook('onRequest', async (request, reply) => {
    const auth = extractSession(request);
    if (!auth) {
      if (request.cookies?.[SESSION_COOKIE]) clearSessionCookie(reply, request);
      throw new HttpError(401, 'UNAUTHENTICATED', 'Masuk untuk melanjutkan.');
    }
    if (auth.via === 'cookie' && !SAFE_METHODS.has(request.method)) {
      const requestedWith = String(request.headers['x-requested-with'] ?? '').toLowerCase();
      const origin = typeof request.headers.origin === 'string' ? request.headers.origin : undefined;
      if (requestedWith !== 'fetch') {
        throw new HttpError(403, 'CSRF_FORBIDDEN', 'Permintaan lintas situs ditolak.');
      }
      if (origin && !isSameOrigin(origin, request) && !isOriginAllowed(origin, request)) {
        throw new HttpError(403, 'CSRF_FORBIDDEN', 'Permintaan lintas situs ditolak.');
      }
    }
    const { rows: [session] } = await db.query<{ staff_id: string }>(
      'SELECT staff_id FROM staff_sessions WHERE token_digest = $1 AND revoked_at IS NULL AND expires_at > now()',
      [auth.tokenDigest],
    );
    if (!session) {
      if (auth.via === 'cookie') clearSessionCookie(reply, request);
      throw new HttpError(401, 'UNAUTHENTICATED', 'Sesi berakhir. Masuk kembali.');
    }
    request.staffId = session.staff_id;
    request.sessionTokenDigest = auth.tokenDigest;
  });

  app.get('/auth/session', async (_request, reply) => reply.code(204).send());
  app.post('/auth/logout', async (request, reply) => {
    await db.query('UPDATE staff_sessions SET revoked_at = now() WHERE token_digest = $1 AND revoked_at IS NULL',
      [request.sessionTokenDigest]);
    clearSessionCookie(reply, request);
    return reply.code(204).send();
  });
}
