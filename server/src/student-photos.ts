import type { PoolClient } from 'pg';
import sharp from 'sharp';
import { z } from 'zod';

import { HttpError } from './http.ts';

const maxInputBytes = 512 * 1024;
const maxImageBytes = 256 * 1024;
const maxThumbnailBytes = 12 * 1024;

export const studentPhotoBodyLimit = 4 * Math.ceil(maxInputBytes / 3) + 16 * 1024;
export const photoUpload = z.string().min(4).max(4 * Math.ceil(maxInputBytes / 3), 'Ukuran JPEG maksimal 512 KiB.');

const invalidPhoto = () => new HttpError(400, 'VALIDATION_ERROR', 'Foto tidak dapat diproses.', {
  photoBase64: ['Pilih gambar lain. Berkas foto harus berupa JPEG yang dapat dibaca.'],
});

export async function prepareStudentPhoto(base64: string | null | undefined) {
  if (base64 == null) return base64;
  const input = Buffer.from(base64, 'base64');
  if (input.length > maxInputBytes || input.toString('base64') !== base64 ||
      input[0] !== 0xff || input[1] !== 0xd8 || input[2] !== 0xff) throw invalidPhoto();

  try {
    const image = await sharp(input, { limitInputPixels: 4_000_000, autoOrient: true })
      .resize(512, 512).jpeg({ quality: 86 }).toBuffer();
    const small = sharp(image).resize(112, 112);
    let thumbnail = await small.clone().jpeg({ quality: 76 }).toBuffer();
    if (thumbnail.length > maxThumbnailBytes) thumbnail = await small.jpeg({ quality: 50 }).toBuffer();
    if (image.length > maxImageBytes || thumbnail.length > maxThumbnailBytes) throw invalidPhoto();
    return { image, thumbnail };
  } catch {
    throw invalidPhoto();
  }
}

export async function writeStudentPhoto(client: PoolClient, student: { id: string; revision: number },
  photo: Awaited<ReturnType<typeof prepareStudentPhoto>>) {
  if (photo === undefined) return;
  if (photo === null) {
    await client.query('DELETE FROM student_photos WHERE student_id = $1', [student.id]);
    return;
  }
  await client.query(`
    INSERT INTO student_photos (student_id, revision, image, thumbnail) VALUES ($1, $2, $3, $4)
    ON CONFLICT (student_id) DO UPDATE SET revision = EXCLUDED.revision,
      image = EXCLUDED.image, thumbnail = EXCLUDED.thumbnail
  `, [student.id, student.revision, photo.image, photo.thumbnail]);
}
