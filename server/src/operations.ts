import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Pool } from 'pg';

import { connect, digest, migrate, randomToken } from './db.ts';

export async function issueInvitation(db: Pool) {
  const code = randomToken();
  await db.query(
    "INSERT INTO staff_invitations (id, code_digest, expires_at) VALUES ($1, $2, now() + interval '48 hours')",
    [randomUUID(), digest(code)],
  );
  return code;
}

const operation = process.argv[2];
if (import.meta.main) {
  if (!['migrate', 'invite', 'seed'].includes(operation ?? '')) throw new Error('Gunakan migrate, invite, atau seed.');
  if (operation === 'seed' && process.env.NODE_ENV === 'production') throw new Error('Seed demo tersedia di development.');
  const db = connect(operation === 'migrate' ? process.env.MIGRATION_DATABASE_URL : process.env.DATABASE_URL);
  try {
    if (operation === 'migrate') {
      const grantsFile = process.argv[3];
      await migrate(db, grantsFile ? await readFile(grantsFile, 'utf8') : undefined);
      console.log('Migrasi selesai.');
    } else if (operation === 'invite') {
      console.log(await issueInvitation(db));
    } else {
      await seedDemo(db);
      console.log('Data mahasiswa fiktif siap.');
    }
  } finally {
    await db.end();
  }
}

export async function seedDemo(db: Pool, count = 54) {
  const { rows: [science] } = await db.query<{ id: string }>('SELECT id FROM faculties WHERE name = $1', ['Sains dan Teknologi']);
  await db.query('INSERT INTO faculties (id, name) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
    [randomUUID(), 'Fakultas Fiktif Demo']);
  const { rows: [demo] } = await db.query<{ id: string }>('SELECT id FROM faculties WHERE name = $1', ['Fakultas Fiktif Demo']);
  await db.query(`
    INSERT INTO students (id, nim, name, gender, faculty_id)
    SELECT gen_random_uuid(), '002026' || lpad(n::text, 6, '0'),
      CASE WHEN n % 12 = 0 THEN 'Mahasiswa Demo ' || n || ' — Unit Penelitian & Pengembangan Akademik'
           ELSE 'Mahasiswa Demo ' || lpad(n::text, 3, '0') END,
      CASE WHEN n % 2 = 0 THEN 'WANITA' ELSE 'PRIA' END,
      CASE WHEN n % 3 = 0 THEN $2::uuid ELSE $3::uuid END
    FROM generate_series(1, $1::int) n ON CONFLICT (nim) DO NOTHING
  `, [count, demo.id, science.id]);
}
