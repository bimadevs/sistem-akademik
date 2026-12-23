import { createHash, randomBytes } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import pg, { type Pool, type PoolClient } from 'pg';

export function connect(connectionString: string | undefined): Pool {
  if (!connectionString) throw new Error('Alamat database belum diatur.');
  const url = new URL(connectionString);
  const production = process.env.NODE_ENV === 'production';
  const localSocket = url.protocol === 'socket:' && url.pathname === '/var/run/postgresql';
  if (production) {
    for (const param of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) {
      url.searchParams.delete(param);
    }
  }
  return new pg.Pool({
    connectionString: url.toString(),
    ssl: production && !localSocket ? {
      rejectUnauthorized: true,
      ca: process.env.DATABASE_CA_CERT?.replaceAll('\\n', '\n'),
    } : localSocket ? false : undefined,
    connectionTimeoutMillis: 3000,
    statement_timeout: 10000,
  });
}

export async function transaction<T>(db: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  let releaseError: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      releaseError = rollbackError instanceof Error ? rollbackError : new Error('Rollback gagal.');
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

export function digest(value: string) {
  return createHash('sha256').update(value).digest();
}

export function randomToken() {
  return randomBytes(32).toString('base64url');
}

export async function migrate(db: Pool, grants?: string) {
  const directory = new URL('../migrations/', import.meta.url);
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
  await transaction(db, async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(941380117)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, digest bytea NOT NULL)');
    const { rows } = await client.query<{ name: string; digest: Buffer }>('SELECT name, digest FROM schema_migrations');
    const applied = new Map(rows.map((row) => [row.name, row.digest]));
    for (const name of files) {
      const sql = await readFile(new URL(name, directory), 'utf8');
      const checksum = digest(sql);
      const previous = applied.get(name);
      if (previous) {
        if (!previous.equals(checksum)) throw new Error(`Migrasi yang sudah diterapkan berubah: ${name}`);
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name, digest) VALUES ($1, $2)', [name, checksum]);
    }
    if (grants) await client.query(grants);
  });
}
