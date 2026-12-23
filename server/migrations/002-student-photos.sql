CREATE TABLE student_photos (
  student_id uuid PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision > 0),
  image bytea NOT NULL CHECK (octet_length(image) BETWEEN 1 AND 262144),
  thumbnail bytea NOT NULL CHECK (octet_length(thumbnail) BETWEEN 1 AND 12288)
);
