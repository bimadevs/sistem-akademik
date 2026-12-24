ALTER TABLE staff_accounts
  ADD COLUMN display_name varchar(120) CHECK (display_name IS NULL OR char_length(btrim(display_name)) > 0),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE staff_photos (
  staff_id uuid PRIMARY KEY REFERENCES staff_accounts(id) ON DELETE CASCADE,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  image bytea NOT NULL CHECK (octet_length(image) BETWEEN 1 AND 262144),
  thumbnail bytea NOT NULL CHECK (octet_length(thumbnail) BETWEEN 1 AND 12288)
);
