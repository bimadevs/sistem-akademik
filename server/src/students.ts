import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { Pool, PoolClient } from 'pg';
import { z } from 'zod';

import { reportFileName, type ReportDocument } from '../../shared/report-html.ts';
import { transaction } from './db.ts';
import { HttpError, isDbError, parse } from './http.ts';
import type { ReportPdfService } from './report-pdf.ts';
import { photoUpload, prepareStudentPhoto, studentPhotoBodyLimit, writeStudentPhoto } from './student-photos.ts';

const id = z.uuid();
const params = z.strictObject({ id });
const facultyFilter = { facultyId: id.optional() };
const reportQuery = z.strictObject(facultyFilter);
const reportPdfQuery = z.strictObject({
  ...facultyFilter,
  snapshotId: id.optional(),
});
const photoQuery = z.strictObject({ size: z.enum(['profile', 'thumbnail']).optional() });
const positiveInteger = z.string().regex(/^[0-9]+$/).transform(Number).pipe(z.number().int().min(1));
const listQuery = z.strictObject({
  ...facultyFilter,
  q: z.string().trim().max(120).optional(),
  sort: z.enum(['name', 'recent']).optional(),
  page: positiveInteger.pipe(z.number().max(1_000_000)).optional(),
  pageSize: positiveInteger.pipe(z.number().max(100)).optional(),
});
const studentFields = {
  nim: z.string().trim().regex(/^[0-9]{1,32}$/, 'NIM harus berisi 1–32 digit.'),
  name: z.string().trim().min(1, 'Isi nama mahasiswa.').refine(
    (value) => [...value].length <= 120 && !/\p{Cc}/u.test(value), 'Gunakan nama hingga 120 karakter.',
  ),
  gender: z.enum(['PRIA', 'WANITA']),
  facultyId: id,
};
const create = z.strictObject({ ...studentFields, photoBase64: photoUpload.optional() });
const createFaculty = z.strictObject({
  name: z.string().trim().min(1, 'Isi nama fakultas.').refine(
    (value) => [...value].length <= 120 && !/\p{Cc}/u.test(value), 'Gunakan nama fakultas hingga 120 karakter tanpa karakter kontrol.',
  ),
});
const deleteFacultyQuery = z.strictObject({
  reassignToFacultyId: id.optional(),
});
const update = create.partial().extend({
  revision: z.number().int().min(1).max(2147483646),
  photoBase64: photoUpload.nullish(),
}).refine((input) => Object.keys(input).length > 1, 'Pilih kolom yang akan dikoreksi.');

const studentColumns = `
  s.id, s.nim, s.name, s.gender,
  jsonb_build_object('id', f.id, 'name', f.name) AS faculty,
  s.created_at AS "createdAt", s.updated_at AS "updatedAt", s.revision, p.revision AS "photoRevision"
`;
const studentJoins = 'JOIN faculties f ON f.id = s.faculty_id LEFT JOIN student_photos p ON p.student_id = s.id';
const byName = 's.name, s.nim';
const byRecent = 's.created_at DESC, s.id DESC';

const missingStudent = () => new HttpError(404, 'NOT_FOUND', 'Mahasiswa tidak ditemukan.');

async function studentById(db: Pool | PoolClient, studentId: string) {
  const { rows: [student] } = await db.query(
    `SELECT ${studentColumns} FROM students s ${studentJoins} WHERE s.id = $1`, [studentId],
  );
  if (!student) throw missingStudent();
  return student;
}

async function facultyById(db: Pool, facultyId: string) {
  const { rows: [faculty] } = await db.query<{ id: string; name: string }>('SELECT id, name FROM faculties WHERE id = $1', [facultyId]);
  if (!faculty) throw new HttpError(404, 'NOT_FOUND', 'Fakultas tidak ditemukan.');
  return faculty;
}

function mutationError(error: unknown): never {
  if (isDbError(error, '23505', 'students_nim_key')) {
    throw new HttpError(409, 'NIM_EXISTS', 'NIM sudah terdaftar.', { nim: ['Cari NIM ini pada daftar mahasiswa.'] });
  }
  if (isDbError(error, '23503', 'students_faculty_id_fkey')) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Fakultas tidak tersedia.', { facultyId: ['Pilih fakultas yang tersedia.'] });
  }
  throw error;
}

async function queryStudentReport(db: Pool, facultyId?: string) {
  const { rows: [result] } = await db.query<ReportDocument>(`
    SELECT statement_timestamp() AS "generatedAt",
      (SELECT to_jsonb(f) FROM faculties f WHERE id = $1) AS faculty,
      count(*)::int AS total,
      COALESCE(jsonb_agg(jsonb_build_object(
        'nim', s.nim, 'name', s.name, 'gender', s.gender,
        'faculty', jsonb_build_object('id', f.id, 'name', f.name),
        'photoBase64', replace(encode(p.thumbnail, 'base64'), E'\\n', '')
      ) ORDER BY s.name, s.nim), '[]') AS rows
    FROM students s ${studentJoins}
    WHERE $1::uuid IS NULL OR f.id = $1
  `, [facultyId ?? null]);
  if (facultyId && !result.faculty) throw new HttpError(404, 'NOT_FOUND', 'Fakultas tidak ditemukan.');
  return result;
}

export function registerStudents(app: FastifyInstance, db: Pool, reportPdf: ReportPdfService) {
  app.get('/faculties', async () => {
    const result = await db.query('SELECT id, name FROM faculties ORDER BY name');
    return result.rows;
  });
  app.post('/faculties', async (request, reply) => {
    const { name } = parse(createFaculty, request.body);
    const { rows: [faculty] } = await db.query<{ id: string; name: string }>(
      'INSERT INTO faculties (id, name) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING RETURNING id, name',
      [randomUUID(), name],
    );
    if (!faculty) {
      throw new HttpError(409, 'FACULTY_EXISTS', 'Nama fakultas sudah terdaftar.', { name: ['Gunakan nama fakultas yang berbeda.'] });
    }
    return reply.code(201).send(faculty);
  });

  app.patch('/faculties/:id', async (request) => {
    const { id: facultyId } = parse(params, request.params);
    const { name } = parse(createFaculty, request.body);
    try {
      const { rows: [faculty] } = await db.query<{ id: string; name: string }>(
        'UPDATE faculties SET name = $2 WHERE id = $1 RETURNING id, name',
        [facultyId, name],
      );
      if (!faculty) throw new HttpError(404, 'NOT_FOUND', 'Fakultas tidak ditemukan.');
      return faculty;
    } catch (error) {
      if (isDbError(error, '23505', 'faculties_name_key')) {
        throw new HttpError(409, 'FACULTY_EXISTS', 'Nama fakultas sudah terdaftar.', { name: ['Gunakan nama fakultas yang berbeda.'] });
      }
      throw error;
    }
  });

  app.delete('/faculties/:id', async (request, reply) => {
    const { id: facultyId } = parse(params, request.params);
    const { reassignToFacultyId } = parse(deleteFacultyQuery, request.query);
    if (reassignToFacultyId === facultyId) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Pilih fakultas tujuan yang berbeda.', {
        reassignToFacultyId: ['Fakultas tujuan tidak boleh sama dengan fakultas yang dihapus.'],
      });
    }
    const targetIds = reassignToFacultyId ? [facultyId, reassignToFacultyId] : [facultyId];
    try {
      await transaction(db, async (client) => {
        const { rows: locked } = await client.query<{ id: string }>(
          'SELECT id FROM faculties WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
          [targetIds],
        );
        const lockedIds = new Set(locked.map((row) => row.id));
        if (!lockedIds.has(facultyId)) {
          throw new HttpError(404, 'NOT_FOUND', 'Fakultas tidak ditemukan.');
        }
        if (reassignToFacultyId && !lockedIds.has(reassignToFacultyId)) {
          throw new HttpError(404, 'NOT_FOUND', 'Fakultas tujuan tidak ditemukan.');
        }
        const { rows: [countRow] } = await client.query<{ total: number }>(
          'SELECT count(*)::int AS total FROM students WHERE faculty_id = $1',
          [facultyId],
        );
        if (countRow.total > 0 && !reassignToFacultyId) {
          throw new HttpError(
            409,
            'FACULTY_IN_USE',
            `Fakultas masih memiliki ${countRow.total} mahasiswa. Pilih fakultas tujuan untuk memindahkan data terlebih dahulu.`,
          );
        }
        if (countRow.total > 0 && reassignToFacultyId) {
          await client.query(
            'UPDATE students SET faculty_id = $2, revision = revision + 1, updated_at = clock_timestamp() WHERE faculty_id = $1',
            [facultyId, reassignToFacultyId],
          );
        }
        await client.query('DELETE FROM faculties WHERE id = $1', [facultyId]);
      });
      return reply.code(204).send();
    } catch (error) {
      if (isDbError(error, '23503', 'students_faculty_id_fkey')) {
        throw new HttpError(
          409,
          'FACULTY_IN_USE',
          'Fakultas masih dipakai oleh data mahasiswa. Pilih fakultas tujuan terlebih dahulu.',
        );
      }
      throw error;
    }
  });

  app.get('/students', async (request) => {
    const { facultyId, q, sort, page = 1, pageSize = 25 } = parse(listQuery, request.query);
    if (facultyId) await facultyById(db, facultyId);
    const order = sort === 'recent' ? byRecent : byName;
    const { rows: [result] } = await db.query(`
      WITH filtered AS (
        SELECT * FROM students
        WHERE ($1::uuid IS NULL OR faculty_id = $1)
          AND ($2::text IS NULL OR strpos(lower(name), lower($2)) > 0 OR strpos(nim, $2) > 0)
      ),
      page AS (
        SELECT ${studentColumns} FROM filtered s ${studentJoins}
        ORDER BY ${order} LIMIT $3 OFFSET $4
      )
      SELECT (SELECT count(*)::int FROM filtered) AS total,
        COALESCE((SELECT jsonb_agg(p ORDER BY ${sort === 'recent' ? 'p."createdAt" DESC, p.id DESC' : 'p.name, p.nim'}) FROM page p), '[]') AS items
    `, [facultyId ?? null, q || null, pageSize, (page - 1) * pageSize]);
    return { ...result, page, pageSize };
  });

  app.get('/students/statistics', async () => {
    const { rows: [result] } = await db.query(`
      SELECT (SELECT count(*)::int FROM students) AS total,
        (SELECT COALESCE(jsonb_agg(jsonb_build_object(
          'faculty', jsonb_build_object('id', id, 'name', name), 'count', total
        ) ORDER BY name), '[]')
        FROM (SELECT f.id, f.name, count(s.id)::int AS total
          FROM faculties f LEFT JOIN students s ON s.faculty_id = f.id GROUP BY f.id) fc) AS "byFaculty",
        (SELECT jsonb_agg(jsonb_build_object('gender', gender, 'count', total) ORDER BY gender)
        FROM (SELECT g.gender, count(s.id)::int AS total FROM (VALUES ('PRIA'), ('WANITA')) g(gender)
          LEFT JOIN students s ON s.gender = g.gender GROUP BY g.gender) gc) AS "byGender"
    `);
    return result;
  });

  app.get('/students/:id', async (request) => {
    const { id: studentId } = parse(params, request.params);
    return studentById(db, studentId);
  });

  app.get('/students/:id/photo', async (request) => {
    const { id: studentId } = parse(params, request.params);
    const { size } = parse(photoQuery, request.query);
    const { rows: [photo] } = await db.query<{ jpeg: Buffer }>(
      `SELECT ${size === 'thumbnail' ? 'thumbnail' : 'image'} AS jpeg FROM student_photos WHERE student_id = $1`,
      [studentId],
    );
    if (!photo) throw new HttpError(404, 'NOT_FOUND', 'Foto mahasiswa tidak tersedia.');
    return { photoBase64: photo.jpeg.toString('base64') };
  });

  app.post('/students', { bodyLimit: studentPhotoBodyLimit }, async (request, reply) => {
    const input = parse(create, request.body);
    const photo = await prepareStudentPhoto(input.photoBase64);
    try {
      const student = await transaction(db, async (client) => {
        const { rows: [inserted] } = await client.query<{ id: string; revision: number }>(`
          INSERT INTO students (id, nim, name, gender, faculty_id) VALUES ($1, $2, $3, $4, $5)
          RETURNING id, revision
        `, [randomUUID(), input.nim, input.name, input.gender, input.facultyId]);
        await writeStudentPhoto(client, inserted, photo);
        return studentById(client, inserted.id);
      });
      return reply.code(201).send(student);
    } catch (error) {
      mutationError(error);
    }
  });

  app.patch('/students/:id', { bodyLimit: studentPhotoBodyLimit }, async (request) => {
    const { id: studentId } = parse(params, request.params);
    const input = parse(update, request.body);
    const photo = await prepareStudentPhoto(input.photoBase64);
    try {
      return await transaction(db, async (client) => {
        const { rows: [updated] } = await client.query<{ id: string; revision: number }>(`
          UPDATE students SET nim = COALESCE($3, nim), name = COALESCE($4, name),
            gender = COALESCE($5, gender), faculty_id = COALESCE($6, faculty_id),
            revision = revision + 1, updated_at = clock_timestamp()
          WHERE id = $1 AND revision = $2 RETURNING id, revision
        `, [studentId, input.revision, input.nim, input.name, input.gender, input.facultyId]);
        if (!updated) {
          const { rowCount } = await client.query('SELECT 1 FROM students WHERE id = $1', [studentId]);
          if (!rowCount) throw missingStudent();
          throw new HttpError(409, 'STALE_REVISION', 'Data berubah sejak dibuka. Tinjau data terbaru sebelum menyimpan.');
        }
        await writeStudentPhoto(client, updated, photo);
        return studentById(client, studentId);
      });
    } catch (error) {
      mutationError(error);
    }
  });

  app.get('/reports/students', async (request) => {
    const { facultyId } = parse(reportQuery, request.query);
    const result = await queryStudentReport(db, facultyId);
    const snapshotId = reportPdf.saveSnapshot(request.staffId, facultyId ?? null, result);
    return { ...result, snapshotId };
  });

  app.get('/reports/students/pdf', async (request, reply) => {
    const { facultyId, snapshotId } = parse(reportPdfQuery, request.query);
    const cached = snapshotId ? reportPdf.getSnapshot(request.staffId, snapshotId, facultyId ?? null) : undefined;
    const report = cached ?? await queryStudentReport(db, facultyId);
    if (!report.total) {
      throw new HttpError(400, 'EMPTY_REPORT', 'Belum ada data yang bisa dicetak untuk cakupan ini.');
    }
    const generatedAt = report.generatedAt as unknown;
    const isoTimestamp = generatedAt instanceof Date ? generatedAt.toISOString() : String(generatedAt);
    const pdf = await reportPdf.renderPdf(report);
    return reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="${reportFileName(isoTimestamp)}"`)
      .header('X-Content-Type-Options', 'nosniff')
      .header('X-Report-Total', String(report.total))
      .header('X-Report-Generated-At', isoTimestamp)
      .send(pdf);
  });
}
