CREATE TABLE faculties (
  id uuid PRIMARY KEY,
  name varchar(120) NOT NULL UNIQUE
);

CREATE TABLE students (
  id uuid PRIMARY KEY,
  nim varchar(32) NOT NULL UNIQUE CHECK (nim ~ '^[0-9]{1,32}$'),
  name varchar(120) NOT NULL CHECK (char_length(btrim(name)) > 0),
  gender varchar(6) NOT NULL CHECK (gender IN ('PRIA', 'WANITA')),
  faculty_id uuid NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0)
);

CREATE TABLE staff_accounts (
  id uuid PRIMARY KEY,
  username varchar(32) NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,32}$'),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE staff_invitations (
  id uuid PRIMARY KEY,
  code_digest bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  used_at timestamptz,
  used_by uuid REFERENCES staff_accounts(id),
  CHECK ((used_at IS NULL) = (used_by IS NULL))
);

CREATE TABLE staff_sessions (
  id uuid PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff_accounts(id),
  token_digest bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  revoked_at timestamptz
);

CREATE INDEX students_name_nim_idx ON students (name, nim);
CREATE INDEX students_recent_idx ON students (created_at DESC, id DESC);
CREATE INDEX students_faculty_name_idx ON students (faculty_id, name, nim);
CREATE INDEX staff_sessions_expiry_idx ON staff_sessions (expires_at);

INSERT INTO faculties (id, name) VALUES ('6b1329d9-526f-4b8e-bf48-670338461c81', 'Sains dan Teknologi');
