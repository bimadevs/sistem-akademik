#!/bin/sh
set -eu

psql --no-psqlrc --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv migrator_password MIGRATOR_PASSWORD
\getenv runtime_password RUNTIME_PASSWORD
CREATE ROLE ubd_academic_migrator LOGIN PASSWORD :'migrator_password';
CREATE ROLE ubd_academic_runtime LOGIN PASSWORD :'runtime_password';
ALTER DATABASE ubd_academic OWNER TO ubd_academic_migrator;
REVOKE CONNECT ON DATABASE ubd_academic FROM PUBLIC;
GRANT CONNECT ON DATABASE ubd_academic TO ubd_academic_runtime;
GRANT USAGE ON SCHEMA public TO ubd_academic_runtime;
SQL
