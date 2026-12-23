"""Provision isolated PostgreSQL databases for this project using a local admin connection."""

from pathlib import Path
from secrets import token_hex
import os
import subprocess

ROOT = Path(__file__).resolve().parent.parent
RUN_ROLE = 'ubd_academic_runtime'
MIGRATION_ROLE = 'ubd_academic_migrator'
ENV = ROOT / '.env.local'


def execute(statement, database='postgres'):
    subprocess.run(
        ['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', database],
        input=statement, text=True, check=True,
    )


def main():
    if ENV.exists():
        raise SystemExit('Konfigurasi .env.local sudah ada. Pertahankan konfigurasi yang dipakai.')
    occupied = subprocess.check_output(
        ['psql', '-X', '-At', '-d', 'postgres', '-c',
         "SELECT 1 FROM pg_roles WHERE rolname IN ('ubd_academic_runtime', 'ubd_academic_migrator') "
         "UNION ALL SELECT 1 FROM pg_database WHERE datname IN ('ubd_academic_dev', 'ubd_academic_test')"],
        text=True,
    )
    if occupied.strip():
        raise SystemExit('Database atau role proyek sudah ada. Gunakan konfigurasi milik pengelola database.')

    runtime_secret, migration_secret = token_hex(24), token_hex(24)
    execute(
        f"CREATE ROLE {RUN_ROLE} LOGIN PASSWORD '{runtime_secret}'; "
        f"CREATE ROLE {MIGRATION_ROLE} LOGIN PASSWORD '{migration_secret}';"
    )

    values = {
        'API_HOST': '0.0.0.0',
        'API_PORT': '3001',
        'EXPO_PUBLIC_API_URL': 'http://10.0.2.2:3001/api/v1',
    }
    for database, prefix in [('ubd_academic_dev', ''), ('ubd_academic_test', 'TEST_')]:
        execute(f'CREATE DATABASE {database} OWNER {MIGRATION_ROLE};')
        execute(
            f'REVOKE CONNECT ON DATABASE {database} FROM PUBLIC; '
            f'GRANT CONNECT ON DATABASE {database} TO {RUN_ROLE}; '
            f'GRANT USAGE ON SCHEMA public TO {RUN_ROLE}; '
            f'ALTER DEFAULT PRIVILEGES FOR ROLE {MIGRATION_ROLE} IN SCHEMA public '
            f'GRANT SELECT, INSERT, UPDATE ON TABLES TO {RUN_ROLE};',
            database,
        )
        values[f'{prefix}DATABASE_URL'] = f'postgresql://{RUN_ROLE}:{runtime_secret}@127.0.0.1:5432/{database}'
        values[f'{prefix}MIGRATION_DATABASE_URL'] = (
            f'postgresql://{MIGRATION_ROLE}:{migration_secret}@127.0.0.1:5432/{database}'
        )

    with ENV.open('x', opener=lambda path, flags: os.open(path, flags, 0o600)) as config:
        config.writelines(f'{name}={value}\n' for name, value in values.items())
    print('Database development dan pengujian siap. Konfigurasi tersimpan di .env.local.')


if __name__ == '__main__':
    main()
