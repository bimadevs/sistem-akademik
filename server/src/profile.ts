import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance } from 'fastify';
import type { Pool, PoolClient } from 'pg';
import { z } from 'zod';

import { createRateLimiter } from './auth.ts';
import { transaction } from './db.ts';
import { HttpError, parse } from './http.ts';
import { photoUpload, prepareStudentPhoto, studentPhotoBodyLimit } from './student-photos.ts';

type StaffProfileRow = {
  id: string;
  username: string;
  displayName: string;
  createdAt: Date;
  updatedAt: Date;
  photoRevision: number | null;
};

const updateProfileFields = z.strictObject({
  displayName: z
    .string()
    .trim()
    .min(1, 'Nama tampilan tidak boleh kosong.')
    .max(120, 'Nama tampilan maksimal 120 karakter.')
    .refine((value) => !/[\p{Cc}]/u.test(value), 'Nama tampilan tidak boleh memuat karakter kontrol.')
    .optional(),
  photoBase64: photoUpload.nullable().optional(),
}).refine((value) => value.displayName !== undefined || value.photoBase64 !== undefined, {
  message: 'Pilih nama atau foto profil yang ingin diperbarui.',
});

const photoSizeQuery = z.strictObject({
  size: z.enum(['profile', 'thumbnail']).default('profile'),
});

const changePasswordFields = z.strictObject({
  currentPassword: z.string().min(1, 'Masukkan kata sandi saat ini.').max(128),
  newPassword: z.string().min(12, 'Kata sandi baru minimal 12 karakter.').max(128),
});

async function loadProfile(queryable: Pool | PoolClient, staffId: string) {
  const { rows: [profile] } = await queryable.query<StaffProfileRow>(
    `SELECT a.id, a.username, COALESCE(a.display_name, a.username) AS "displayName",
            a.created_at AS "createdAt", a.updated_at AS "updatedAt", p.revision AS "photoRevision"
     FROM staff_accounts a
     LEFT JOIN staff_photos p ON p.staff_id = a.id
     WHERE a.id = $1`,
    [staffId],
  );
  if (!profile) throw new HttpError(401, 'UNAUTHENTICATED', 'Sesi berakhir. Masuk kembali.');
  return profile;
}

export function registerProfile(app: FastifyInstance, db: Pool) {
  const { limit, clear } = createRateLimiter(app);

  app.get('/profile', async (request) => loadProfile(db, request.staffId));

  app.patch('/profile', { bodyLimit: studentPhotoBodyLimit }, async (request) => {
    const input = parse(updateProfileFields, request.body);
    const photo = await prepareStudentPhoto(input.photoBase64);
    return transaction(db, async (client) => {
      if (input.displayName !== undefined) {
        await client.query(
          'UPDATE staff_accounts SET display_name = $2, updated_at = now() WHERE id = $1',
          [request.staffId, input.displayName],
        );
      }
      if (photo === null) {
        await client.query('DELETE FROM staff_photos WHERE staff_id = $1', [request.staffId]);
        await client.query('UPDATE staff_accounts SET updated_at = now() WHERE id = $1', [request.staffId]);
      } else if (photo !== undefined) {
        await client.query(
          `INSERT INTO staff_photos (staff_id, revision, image, thumbnail) VALUES ($1, 1, $2, $3)
           ON CONFLICT (staff_id) DO UPDATE
             SET revision = staff_photos.revision + 1, image = EXCLUDED.image, thumbnail = EXCLUDED.thumbnail`,
          [request.staffId, photo.image, photo.thumbnail],
        );
        await client.query('UPDATE staff_accounts SET updated_at = now() WHERE id = $1', [request.staffId]);
      }
      return loadProfile(client, request.staffId);
    });
  });

  app.get('/profile/photo', async (request) => {
    const { size } = parse(photoSizeQuery, request.query);
    const column = size === 'thumbnail' ? 'thumbnail' : 'image';
    const { rows: [row] } = await db.query<{ data: Buffer }>(
      `SELECT ${column} AS data FROM staff_photos WHERE staff_id = $1`,
      [request.staffId],
    );
    if (!row) throw new HttpError(404, 'PHOTO_NOT_FOUND', 'Foto profil tidak ditemukan.');
    return { photoBase64: row.data.toString('base64') };
  });

  app.post('/profile/password', async (request, reply) => {
    const rateKey = `password:staff:${request.staffId}`;
    limit(reply, rateKey, 10);
    const input = parse(changePasswordFields, request.body);
    const { rows: [account] } = await db.query<{ password_hash: string }>(
      'SELECT password_hash FROM staff_accounts WHERE id = $1',
      [request.staffId],
    );
    if (!account) throw new HttpError(401, 'UNAUTHENTICATED', 'Sesi berakhir. Masuk kembali.');

    const matches = await verify(account.password_hash, input.currentPassword);
    if (!matches) {
      throw new HttpError(400, 'INVALID_CURRENT_PASSWORD', 'Kata sandi saat ini tidak sesuai.', {
        currentPassword: ['Kata sandi saat ini tidak sesuai.'],
      });
    }
    if (input.newPassword === input.currentPassword) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Kata sandi baru harus berbeda dari kata sandi saat ini.', {
        newPassword: ['Gunakan kata sandi baru yang berbeda.'],
      });
    }

    const passwordHash = await hash(input.newPassword);
    await transaction(db, async (client) => {
      await client.query(
        'UPDATE staff_accounts SET password_hash = $2, updated_at = now() WHERE id = $1',
        [request.staffId, passwordHash],
      );
      await client.query(
        'UPDATE staff_sessions SET revoked_at = now() WHERE staff_id = $1 AND token_digest <> $2 AND revoked_at IS NULL',
        [request.staffId, request.sessionTokenDigest],
      );
    });
    clear(rateKey);
    return reply.code(204).send();
  });
}
