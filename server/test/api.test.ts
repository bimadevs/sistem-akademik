import { strict as assert } from 'node:assert';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { after, before, test } from 'node:test';

import type { FastifyInstance, InjectOptions } from 'fastify';
import sharp from 'sharp';
import { createApp } from '../src/app.ts';
import { connect, digest, migrate } from '../src/db.ts';
import { issueInvitation, seedDemo } from '../src/operations.ts';

const prefix = '/api/v1';
const runtimeUrl = process.env.TEST_DATABASE_URL;
const ownerUrl = process.env.TEST_MIGRATION_DATABASE_URL;
const dbEnabled = !!runtimeUrl && !!ownerUrl;
const target = runtimeUrl && new URL(runtimeUrl).pathname;
if (dbEnabled && (!target || !target.endsWith('_test') || new URL(ownerUrl!).pathname !== target ||
    runtimeUrl === process.env.DATABASE_URL)) {
  throw new Error('Pengujian integrasi memerlukan database terpisah berakhiran _test.');
}

let app: FastifyInstance;
let receiver: ReturnType<typeof connect>;
let owner: ReturnType<typeof connect>;
const username = 'petugas.qa';
const password = 'Sandi lokal untuk pengujian';
let token: string;
let science: string;
let student: string;

const call = (method: InjectOptions['method'], path: string, payload?: object, bearer?: string) =>
  app.inject({ method, url: prefix + path, payload, headers: bearer ? { authorization: `Bearer ${bearer}` } : {} });

const register = (invitationCode: string, user = username) =>
  call('POST', '/auth/register', { username: user, password, invitationCode });

before(async () => {
  if (!dbEnabled) return;
  receiver = connect(runtimeUrl);
  owner = connect(ownerUrl);
  const names = await Promise.all([owner, receiver].map(async (pool) =>
    (await pool.query<{ name: string }>('SELECT current_database() AS name')).rows[0].name));
  assert.ok(names.every((name) => name === target!.slice(1)), 'Database pengujian harus cocok dengan konfigurasi');
  const grants = await readFile(new URL('../deployment/grant-runtime.sql', import.meta.url), 'utf8');
  await migrate(owner, grants);
  await migrate(owner, grants);
  await owner.query('TRUNCATE staff_sessions, staff_invitations, staff_photos, staff_accounts, students, student_photos');
  await owner.query("DELETE FROM faculties WHERE name <> 'Sains dan Teknologi'");
  app = await createApp(receiver);
});

after(async () => {
  await app?.close();
  await receiver?.end();
  await owner?.end();
});

const options = { skip: !dbEnabled && 'Konfigurasi database pengujian belum diatur' };

test('QA-01 dan QA-02 — undangan atomik, kedaluwarsa, dan rollback nama pengguna', options, async () => {
  assert.equal((await call('GET', '/health/ready')).statusCode, 204);
  const code = await issueInvitation(owner);
  const results = await Promise.all([register(code), register(code, 'petugas.qa2')]);
  assert.deepEqual(results.map((response) => response.statusCode).sort(), [201, 400]);

  const winner = results[0].statusCode === 201 ? username : 'petugas.qa2';
  const next = await issueInvitation(owner);
  assert.equal((await register(next, winner)).json().code, 'USERNAME_EXISTS');
  assert.equal((await register(next, winner === username ? 'petugas.qa2' : username)).statusCode, 201);
  assert.equal((await register(next, 'petugas.qa3')).json().code, 'INVALID_INVITATION');

  const expired = await issueInvitation(owner);
  await owner.query("UPDATE staff_invitations SET created_at = now() - interval '2 days', expires_at = now() - interval '1 day' WHERE code_digest = $1", [digest(expired)]);
  assert.equal((await register(expired, 'petugas.qa4')).json().code, 'INVALID_INVITATION');
  assert.equal((await owner.query('SELECT count(*)::int AS total FROM staff_accounts')).rows[0].total, 2);
});

test('QA-03 dan QA-04 — proteksi rute, validasi sesi, pencabutan, batas percobaan', options, async () => {
  for (const [method, path] of [
    ['GET', '/auth/session'], ['POST', '/auth/logout'],
    ['GET', '/profile'], ['PATCH', '/profile'], ['GET', '/profile/photo'], ['POST', '/profile/password'],
    ['GET', '/faculties'],
    ['PATCH', `/faculties/${randomUUID()}`], ['DELETE', `/faculties/${randomUUID()}`],
    ['GET', '/students'],
    ['POST', '/students'], ['GET', '/students/statistics'], ['GET', '/reports/students'],
    ['GET', `/students/${randomUUID()}`], ['PATCH', `/students/${randomUUID()}`],
  ] as const) {
    assert.equal((await call(method, path)).statusCode, 401);
  }
  const signIn = () => call('POST', '/auth/login', { username, password });
  const login = await signIn();
  assert.equal(login.statusCode, 200);
  assert.equal(login.headers['cache-control'], 'no-store');
  const revoked = login.json().token;
  assert.equal((await call('GET', '/auth/session', undefined, revoked)).statusCode, 204);
  assert.equal((await call('POST', '/auth/logout', {}, revoked)).statusCode, 204);
  assert.equal((await call('GET', '/auth/session', undefined, revoked)).statusCode, 401);
  const expired = (await signIn()).json().token;
  await owner.query("UPDATE staff_sessions SET created_at = now() - interval '2 days', expires_at = now() - interval '1 day' WHERE token_digest = $1", [digest(expired)]);
  assert.equal((await call('GET', '/students', undefined, expired)).statusCode, 401);
  token = (await signIn()).json().token;
  assert.equal((await call('GET', '/auth/session', undefined, token)).statusCode, 204);
  for (let attempt = 0; attempt < 11; attempt += 1) {
    const rejected = await call('POST', '/auth/login', { username: 'unknown-account', password });
    assert.equal(rejected.statusCode, attempt < 10 ? 401 : 429);
    if (attempt === 10) assert.ok(Number(rejected.headers['retry-after']) > 0);
  }
});

test('QA-06 sampai QA-09 — persistensi, NIM, pencarian dan koreksi bersamaan', options, async () => {
  science = (await call('GET', '/faculties', undefined, token)).json()[0].id;
  const body = { nim: '002026010001', name: 'Ayu & Putri', gender: 'WANITA', facultyId: science };
  const attempts = await Promise.all([call('POST', '/students', body, token), call('POST', '/students', body, token)]);
  assert.deepEqual(attempts.map((response) => response.statusCode).sort(), [201, 409]);
  student = attempts.find((response) => response.statusCode === 201)!.json().id;
  assert.equal(attempts.find((response) => response.statusCode === 409)!.json().code, 'NIM_EXISTS');

  for (const [key, value] of [['nim', 2026010001], ['facultyId', randomUUID()], ['gender', 'INVALID'], ['name', ' ']]) {
    assert.equal((await call('POST', '/students', { ...body, nim: '002026010002', [key]: value }, token)).statusCode, 400, String(key));
  }
  const detail = await call('GET', `/students/${student}`, undefined, token);
  assert.equal(detail.json().nim, body.nim);
  const createdAt = detail.json().createdAt;
  assert.equal((await call('GET', `/students?q=AYU&facultyId=${science}&pageSize=1`, undefined, token)).json().total, 1);
  assert.equal((await call('GET', '/students?q=%25', undefined, token)).json().total, 0);
  assert.equal((await call('GET', '/students?q=2601', undefined, token)).json().items[0].nim, body.nim);
  const updated = await call('PATCH', `/students/${student}`, { revision: 1, name: 'Ayu & Putri Baru' }, token);
  assert.equal(updated.json().revision, 2);
  assert.equal(updated.json().createdAt, createdAt);
  const conflict = await call('PATCH', `/students/${student}`, { revision: 1, name: 'Versi Lama' }, token);
  assert.equal(conflict.statusCode, 409);
  assert.equal(conflict.json().code, 'STALE_REVISION');
});

test('QA-09 sampai QA-12 dan QA-14 — pagination, statistik, snapshot, target latensi', options, async () => {
  await seedDemo(owner, 999);
  const page = (await call('GET', '/students?page=2', undefined, token)).json();
  assert.equal(page.total, 1000);
  assert.equal(page.items.length, 25);
  const stats = (await call('GET', '/students/statistics', undefined, token)).json();
  assert.equal(stats.total, 1000);
  assert.equal(stats.byGender.reduce((sum: number, row: { count: number }) => sum + row.count, 0), stats.total);
  assert.equal(stats.byFaculty.reduce((sum: number, row: { count: number }) => sum + row.count, 0), stats.total);
  const report = (await call('GET', `/reports/students?facultyId=${science}`, undefined, token)).json();
  assert.equal(report.total, report.rows.length);
  assert.ok(report.rows.every((entry: { faculty: { id: string } }) => entry.faculty.id === science));
  assert.ok(report.rows.some((entry: { name: string }) => entry.name === 'Ayu & Putri Baru'));
  assert.equal((await call('PATCH', `/students/${student}`, { revision: 2, name: 'Ayu revisi' }, token)).statusCode, 200);
  assert.ok(report.rows.some((entry: { name: string }) => entry.name === 'Ayu & Putri Baru'));

  const address = await app.listen({ host: '127.0.0.1', port: 0 });
  const durations: number[] = [];
  for (let batch = 0; batch < 8; batch += 1) {
    await Promise.all(Array.from({ length: 5 }, async () => {
      const start = performance.now();
      const response = await fetch(address + prefix + '/students', { headers: { Authorization: `Bearer ${token}` } });
      assert.equal(response.status, 200);
      await response.arrayBuffer();
      durations.push(performance.now() - start);
    }));
  }
  durations.sort((a, b) => a - b);
  const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
  console.log(`QA-14 HTTP lokal, 1.000 mahasiswa, 5 permintaan paralel: p95 ${p95.toFixed(1)} ms`);
  assert.ok(p95 <= 1000);
});

test('QA-19 dan QA-20 — foto privat, simpan atomik, dan snapshot laporan', options, async () => {
  const makeImage = (background: string) => sharp({ create: { width: 680, height: 540, channels: 3, background } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const original = (await makeImage('#aa4422')).toString('base64');
  const replacement = (await makeImage('#2244aa')).toString('base64');
  const body = { nim: '00000000000000000000000000000019', name: 'Mahasiswa Foto', gender: 'PRIA', facultyId: science };

  for (const photoBase64 of ['abcd', '/9j/', 'a'.repeat(710_000)]) {
    const invalid = await call('POST', '/students', { ...body, photoBase64 }, token);
    assert.equal(invalid.statusCode, 400);
  }
  const oversized = { ...body, photoBase64: 'a'.repeat(730_000) };
  assert.equal((await call('POST', '/students', oversized)).statusCode, 401);
  assert.equal((await call('POST', '/students', oversized, token)).statusCode, 413);
  assert.equal((await call('GET', `/students?q=${body.nim}`, undefined, token)).json().total, 0);

  const created = await call('POST', '/students', { ...body, photoBase64: original }, token);
  assert.equal(created.statusCode, 201);
  const { id, photoRevision } = created.json();
  const path = `/students/${id}`;
  assert.equal(photoRevision, 1);
  assert.equal((await call('GET', `${path}/photo`)).statusCode, 401);
  const signIn = () => call('POST', '/auth/login', { username, password });
  const revoked = (await signIn()).json().token;
  await call('POST', '/auth/logout', {}, revoked);
  assert.equal((await call('GET', `${path}/photo`, undefined, revoked)).statusCode, 401);
  const expired = (await signIn()).json().token;
  await owner.query("UPDATE staff_sessions SET created_at = now() - interval '2 days', expires_at = now() - interval '1 day' WHERE token_digest = $1", [digest(expired)]);
  assert.equal((await call('GET', `${path}/photo`, undefined, expired)).statusCode, 401);

  const photo = await call('GET', `${path}/photo`, undefined, token);
  assert.equal(photo.headers['cache-control'], 'no-store');
  const metadata = await sharp(Buffer.from(photo.json().photoBase64, 'base64')).metadata();
  assert.equal(metadata.format, 'jpeg');
  assert.equal(metadata.width, 512);
  assert.equal(metadata.height, 512);
  assert.equal(metadata.exif, undefined);
  const listItem = (await call('GET', `/students?q=${body.nim}`, undefined, token)).json().items[0];
  assert.equal(listItem.photoRevision, 1);
  assert.ok(!('photoBase64' in listItem));

  const reportPath = `/reports/students?facultyId=${science}`;
  const report = (await call('GET', reportPath, undefined, token)).json();
  const readSnapshot = (snapshot: typeof report) => snapshot.rows.find((row: { nim: string }) => row.nim === body.nim);
  const thumbnail = (await call('GET', `${path}/photo?size=thumbnail`, undefined, token)).json().photoBase64;
  assert.equal(readSnapshot(report).photoBase64, thumbnail);
  assert.equal((await sharp(Buffer.from(thumbnail, 'base64')).metadata()).width, 112);
  assert.ok(report.rows.some((row: { photoBase64: string | null }) => row.photoBase64 === null));

  const invalid = await call('PATCH', path, { revision: 1, name: 'Nama tidak boleh tersimpan', photoBase64: '/9j/' }, token);
  assert.equal(invalid.statusCode, 400);
  assert.equal((await call('GET', path, undefined, token)).json().name, body.name);
  assert.equal((await call('GET', `${path}/photo`, undefined, token)).json().photoBase64, photo.json().photoBase64);

  const attempts = await Promise.all(['Foto baru A', 'Foto baru B'].map((name) =>
    call('PATCH', path, { revision: 1, name, photoBase64: replacement }, token)));
  assert.deepEqual(attempts.map((response) => response.statusCode).sort(), [200, 409]);
  const winner = attempts.find((response) => response.statusCode === 200)!.json();
  assert.equal(winner.photoRevision, 2);
  const changed = readSnapshot((await call('GET', reportPath, undefined, token)).json());
  assert.equal(changed.name, winner.name);
  assert.notEqual(changed.photoBase64, thumbnail);
  assert.equal(readSnapshot(report).photoBase64, thumbnail);
  const retained = await call('PATCH', path, { revision: 2, name: 'Masih memiliki foto' }, token);
  assert.equal(retained.json().photoRevision, 2);
  const removed = await call('PATCH', path, { revision: 3, photoBase64: null }, token);
  assert.equal(removed.statusCode, 200, removed.body);
  assert.equal(removed.json().photoRevision, null);
  assert.equal((await call('GET', `${path}/photo`, undefined, token)).statusCode, 404);
  assert.equal(readSnapshot((await call('GET', reportPath, undefined, token)).json()).photoBase64, null);
});

test('QA-17 — penambahan fakultas, nama ganda, dan pilihan mahasiswa', options, async () => {
  const name = 'Fakultas Seni & Desain';
  assert.equal((await call('POST', '/faculties', { name })).statusCode, 401);
  for (const invalidName of ['   ', 'x'.repeat(121), 'Seni\nDesain']) {
    const rejected = await call('POST', '/faculties', { name: invalidName }, token);
    assert.equal(rejected.statusCode, 400);
    assert.ok(rejected.json().fieldErrors.name.length);
  }

  const results = await Promise.all([
    call('POST', '/faculties', { name: `  ${name}  ` }, token),
    call('POST', '/faculties', { name }, token),
  ]);
  assert.deepEqual(results.map((result) => result.statusCode).sort(), [201, 409]);
  const faculty = results.find((result) => result.statusCode === 201)!.json();
  assert.equal(faculty.name, name);
  assert.equal(results.find((result) => result.statusCode === 409)!.json().code, 'FACULTY_EXISTS');
  const faculties = (await call('GET', '/faculties', undefined, token)).json();
  assert.deepEqual(faculties.filter((item: { name: string }) => item.name === name), [faculty]);

  const record = await call('POST', '/students', {
    nim: '002026019999', name: 'Mahasiswa fakultas baru', gender: 'WANITA', facultyId: faculty.id,
  }, token);
  assert.equal(record.statusCode, 201);
  assert.deepEqual(record.json().faculty, faculty);
});

test('QA-22 — ubah nama fakultas dan hapus dengan pemindahan mahasiswa atomik', options, async () => {
  const source = (await call('POST', '/faculties', { name: 'Fakultas Sementara' }, token)).json();
  const empty = (await call('POST', '/faculties', { name: 'Fakultas Kosong' }, token)).json();

  assert.equal((await call('PATCH', `/faculties/${source.id}`, { name: 'Ditolak' })).statusCode, 401);
  assert.equal((await call('DELETE', `/faculties/${empty.id}`)).statusCode, 401);

  for (const invalidName of ['   ', 'y'.repeat(121), 'A\nB']) {
    const bad = await call('PATCH', `/faculties/${source.id}`, { name: invalidName }, token);
    assert.equal(bad.statusCode, 400);
    assert.ok(bad.json().fieldErrors.name.length);
  }
  assert.equal((await call('PATCH', `/faculties/${randomUUID()}`, { name: 'Tidak Ada' }, token)).statusCode, 404);

  const dup = await call('PATCH', `/faculties/${source.id}`, { name: 'Sains dan Teknologi' }, token);
  assert.equal(dup.statusCode, 409);
  assert.equal(dup.json().code, 'FACULTY_EXISTS');

  const renamed = await call('PATCH', `/faculties/${source.id}`, { name: '  Fakultas Diubah  ' }, token);
  assert.equal(renamed.statusCode, 200);
  assert.equal(renamed.json().name, 'Fakultas Diubah');

  const movedStudent = (await call('POST', '/students', {
    nim: '002026099001', name: 'Mahasiswa Pindahan', gender: 'PRIA', facultyId: source.id,
  }, token)).json();
  assert.equal(movedStudent.faculty.name, 'Fakultas Diubah');
  const originalRevision = movedStudent.revision;

  assert.equal((await call('DELETE', `/faculties/${randomUUID()}`, undefined, token)).statusCode, 404);
  const selfReassign = await call('DELETE', `/faculties/${source.id}?reassignToFacultyId=${source.id}`, undefined, token);
  assert.equal(selfReassign.statusCode, 400);
  const unknownTarget = await call('DELETE', `/faculties/${source.id}?reassignToFacultyId=${randomUUID()}`, undefined, token);
  assert.equal(unknownTarget.statusCode, 404);

  const blocked = await call('DELETE', `/faculties/${source.id}`, undefined, token);
  assert.equal(blocked.statusCode, 409);
  assert.equal(blocked.json().code, 'FACULTY_IN_USE');

  const deletedWithMove = await call(
    'DELETE',
    `/faculties/${source.id}?reassignToFacultyId=${science}`,
    undefined,
    token,
  );
  assert.equal(deletedWithMove.statusCode, 204);

  const afterMove = (await call('GET', `/students/${movedStudent.id}`, undefined, token)).json();
  assert.equal(afterMove.faculty.id, science);
  assert.equal(afterMove.revision, originalRevision + 1);

  const deletedEmpty = await call('DELETE', `/faculties/${empty.id}`, undefined, token);
  assert.equal(deletedEmpty.statusCode, 204);

  const remaining = (await call('GET', '/faculties', undefined, token)).json() as { id: string }[];
  assert.ok(!remaining.some((item) => item.id === source.id || item.id === empty.id));

  const stats = (await call('GET', '/students/statistics', undefined, token)).json() as {
    byFaculty: { faculty: { id: string }; count: number }[];
  };
  assert.ok(!stats.byFaculty.some((entry) => entry.faculty.id === source.id));
});

test('QA-23 — profil petugas, foto, ubah kata sandi, dan pencabutan sesi perangkat lain', options, async () => {
  const profileUser = 'petugas.profil';
  const initialPassword = 'Sandi Awal Profil 123';
  const nextPassword = 'Sandi Baru Profil 456';
  const inviteCode = await issueInvitation(owner);
  const shortRegister = await call('POST', '/auth/register', {
    username: profileUser, password: '12345', invitationCode: inviteCode,
  });
  assert.equal(shortRegister.statusCode, 400);
  assert.ok(shortRegister.json().fieldErrors.password?.length);

  assert.equal((await call('POST', '/auth/register', {
    username: profileUser, password: initialPassword, invitationCode: inviteCode,
  })).statusCode, 201);

  const shortUser = 'petugas.enam';
  const shortInvite = await issueInvitation(owner);
  assert.equal((await call('POST', '/auth/register', {
    username: shortUser, password: '123456', invitationCode: shortInvite,
  })).statusCode, 201);
  const shortLogin = await call('POST', '/auth/login', {
    username: shortUser, password: '123456',
  });
  assert.equal(shortLogin.statusCode, 200);
  const shortToken = shortLogin.json().token as string;
  const shortNewPassword = await call('POST', '/profile/password', {
    currentPassword: '123456', newPassword: '12345',
  }, shortToken);
  assert.equal(shortNewPassword.statusCode, 400);
  assert.ok(shortNewPassword.json().fieldErrors.newPassword?.length);
  assert.equal((await call('POST', '/profile/password', {
    currentPassword: '123456', newPassword: 'abc123',
  }, shortToken)).statusCode, 204);
  assert.equal((await call('POST', '/auth/login', {
    username: shortUser, password: 'abc123',
  })).statusCode, 200);

  const sessionA = (await call('POST', '/auth/login', {
    username: profileUser, password: initialPassword,
  })).json().token as string;
  const sessionB = (await call('POST', '/auth/login', {
    username: profileUser, password: initialPassword,
  })).json().token as string;

  const initial = (await call('GET', '/profile', undefined, sessionA)).json();
  assert.equal(initial.username, profileUser);
  assert.equal(initial.displayName, profileUser);
  assert.equal(initial.photoRevision, null);

  assert.equal((await call('PATCH', '/profile', { displayName: '   ' }, sessionA)).statusCode, 400);
  assert.equal((await call('PATCH', '/profile', { displayName: 'A\nB' }, sessionA)).statusCode, 400);
  assert.equal((await call('PATCH', '/profile', { photoBase64: 'bukan-jpeg' }, sessionA)).statusCode, 400);

  const renamed = (await call('PATCH', '/profile', { displayName: '  Admin Akademik UBD  ' }, sessionA)).json();
  assert.equal(renamed.displayName, 'Admin Akademik UBD');
  assert.equal(renamed.username, profileUser);

  const jpeg1 = (await sharp({
    create: { width: 120, height: 120, channels: 3, background: { r: 0, g: 113, b: 227 } },
  }).jpeg({ quality: 85 }).toBuffer()).toString('base64');
  const jpeg2 = (await sharp({
    create: { width: 120, height: 120, channels: 3, background: { r: 28, g: 32, b: 38 } },
  }).jpeg({ quality: 85 }).toBuffer()).toString('base64');

  const withPhoto = (await call('PATCH', '/profile', { photoBase64: jpeg1 }, sessionA)).json();
  assert.equal(withPhoto.photoRevision, 1);

  const profilePhoto = await call('GET', '/profile/photo?size=profile', undefined, sessionA);
  assert.equal(profilePhoto.statusCode, 200);
  assert.ok(Buffer.from(profilePhoto.json().photoBase64, 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])));

  const thumbPhoto = await call('GET', '/profile/photo?size=thumbnail', undefined, sessionA);
  assert.equal(thumbPhoto.statusCode, 200);
  assert.ok(Buffer.from(thumbPhoto.json().photoBase64, 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])));

  const replaced = (await call('PATCH', '/profile', { photoBase64: jpeg2 }, sessionA)).json();
  assert.equal(replaced.photoRevision, 2);

  const removed = (await call('PATCH', '/profile', { photoBase64: null }, sessionA)).json();
  assert.equal(removed.photoRevision, null);
  const missingPhoto = await call('GET', '/profile/photo', undefined, sessionA);
  assert.equal(missingPhoto.statusCode, 404);
  assert.equal(missingPhoto.json().code, 'PHOTO_NOT_FOUND');

  const wrongCurrent = await call('POST', '/profile/password', {
    currentPassword: 'salah banget 123', newPassword: nextPassword,
  }, sessionA);
  assert.equal(wrongCurrent.statusCode, 400);
  assert.equal(wrongCurrent.json().code, 'INVALID_CURRENT_PASSWORD');
  assert.ok(wrongCurrent.json().fieldErrors.currentPassword.length);
  assert.equal((await call('GET', '/auth/session', undefined, sessionA)).statusCode, 204);

  const samePassword = await call('POST', '/profile/password', {
    currentPassword: initialPassword, newPassword: initialPassword,
  }, sessionA);
  assert.equal(samePassword.statusCode, 400);

  const changed = await call('POST', '/profile/password', {
    currentPassword: initialPassword, newPassword: nextPassword,
  }, sessionA);
  assert.equal(changed.statusCode, 204);

  assert.equal((await call('GET', '/auth/session', undefined, sessionA)).statusCode, 204);
  assert.equal((await call('GET', '/auth/session', undefined, sessionB)).statusCode, 401);
  assert.equal((await call('POST', '/auth/login', {
    username: profileUser, password: initialPassword,
  })).statusCode, 401);
  assert.equal((await call('POST', '/auth/login', {
    username: profileUser, password: nextPassword,
  })).statusCode, 200);
});

test('QA-25, QA-26, QA-27 — cookie HttpOnly + CSRF, CORS, SPA fallback, PDF Chromium, dan unduh APK', options, async () => {
  const tempRoot = await mkdtemp(join(tmpdir(), 'ubd-web-qa-'));
  const webDir = join(tempRoot, 'dist');
  const apkDir = join(tempRoot, 'apks');
  const emptyApkDir = join(tempRoot, 'empty-apks');
  await mkdir(join(webDir, '_expo/static'), { recursive: true });
  await mkdir(apkDir, { recursive: true });
  await mkdir(emptyApkDir, { recursive: true });
  await writeFile(join(webDir, 'index.html'), '<!doctype html><html><body>UBD SPA</body></html>');
  await writeFile(join(webDir, '_expo/static/app.js'), 'console.log("ok");');
  await writeFile(join(webDir, 'manifest.json'), JSON.stringify({ short_name: 'Akademik UBD' }));

  const fakeApk = Buffer.from('PK\x03\x04fake-android-apk-payload');
  const expectedSha = createHash('sha256').update(fakeApk).digest('hex');
  await writeFile(join(apkDir, 'Akademik-UBD-v0.4.0.apk'), fakeApk);
  await writeFile(join(apkDir, 'Akademik-UBD-v0.4.0.apk.sha256'), `${expectedSha}  Akademik-UBD-v0.4.0.apk\n`);

  const webApp = await createApp(receiver, false, {
    webDistDir: webDir,
    apkDownloadDir: apkDir,
    githubApkRepo: 'none',
    corsAllowedOrigins: ['https://allowed.example'],
  });
  const emptyApkApp = await createApp(receiver, false, {
    apkDownloadDir: emptyApkDir,
    githubApkRepo: 'none',
  });

  try {
    // 1. Static SPA, deep-link fallback, caching headers, and JSON 404 for unknown API routes.
    const rootRes = await webApp.inject({ method: 'GET', url: '/' });
    assert.equal(rootRes.statusCode, 200);
    assert.match(String(rootRes.headers['content-type']), /text\/html/i);
    assert.match(rootRes.body, /UBD SPA/);
    assert.equal(rootRes.headers['x-content-type-options'], 'nosniff');

    const deepLink = await webApp.inject({ method: 'GET', url: '/mahasiswa/12345' });
    assert.equal(deepLink.statusCode, 200);
    assert.match(deepLink.body, /UBD SPA/);
    assert.equal(deepLink.headers['cache-control'], 'no-cache');

    const assetRes = await webApp.inject({ method: 'GET', url: '/_expo/static/app.js' });
    assert.equal(assetRes.statusCode, 200);
    assert.match(String(assetRes.headers['cache-control']), /immutable/);

    const missingAsset = await webApp.inject({ method: 'GET', url: '/missing.js' });
    assert.equal(missingAsset.statusCode, 404);

    const missingApi = await webApp.inject({ method: 'GET', url: `${prefix}/tidak-ada` });
    assert.equal(missingApi.statusCode, 404);
    assert.equal(missingApi.json().code, 'NOT_FOUND');

    // 2. CORS allowlist & credentials.
    const corsOk = await webApp.inject({
      method: 'OPTIONS',
      url: `${prefix}/auth/login`,
      headers: {
        origin: 'https://allowed.example',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,x-auth-transport,x-requested-with',
      },
    });
    assert.equal(corsOk.statusCode, 204);
    assert.equal(corsOk.headers['access-control-allow-origin'], 'https://allowed.example');
    assert.equal(corsOk.headers['access-control-allow-credentials'], 'true');

    const corsDenied = await webApp.inject({
      method: 'OPTIONS',
      url: `${prefix}/auth/login`,
      headers: {
        origin: 'https://evil.example',
        'access-control-request-method': 'POST',
      },
    });
    assert.equal(corsDenied.headers['access-control-allow-origin'], undefined);

    // 3. HttpOnly cookie auth + CSRF defense.
    const cookieLogin = await webApp.inject({
      method: 'POST',
      url: `${prefix}/auth/login`,
      headers: { 'x-auth-transport': 'cookie' },
      payload: { username, password },
    });
    assert.equal(cookieLogin.statusCode, 200);
    assert.equal(cookieLogin.json().token, undefined);
    const setCookie = String(cookieLogin.headers['set-cookie']);
    assert.match(setCookie, /ubd_session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const cookieHeader = setCookie.split(';')[0];

    const sessionCheck = await webApp.inject({
      method: 'GET',
      url: `${prefix}/auth/session`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(sessionCheck.statusCode, 204);

    // Missing CSRF header rejected.
    const csrfMissing = await webApp.inject({
      method: 'POST',
      url: `${prefix}/auth/logout`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(csrfMissing.statusCode, 403);
    assert.equal(csrfMissing.json().code, 'CSRF_FORBIDDEN');

    // Foreign Origin rejected even with X-Requested-With.
    const csrfOrigin = await webApp.inject({
      method: 'POST',
      url: `${prefix}/auth/logout`,
      headers: {
        cookie: cookieHeader,
        'x-requested-with': 'fetch',
        origin: 'https://evil.example',
      },
    });
    assert.equal(csrfOrigin.statusCode, 403);
    assert.equal(csrfOrigin.json().code, 'CSRF_FORBIDDEN');

    // 4. Report snapshotId & server-side Chromium PDF generation.
    const previewRes = await webApp.inject({
      method: 'GET',
      url: `${prefix}/reports/students`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(previewRes.statusCode, 200);
    const preview = previewRes.json();
    assert.ok(preview.snapshotId);
    assert.ok(preview.total > 0);

    // Add a new faculty with 0 students to test EMPTY_REPORT.
    const emptyFaculty = (await webApp.inject({
      method: 'POST',
      url: `${prefix}/faculties`,
      headers: { cookie: cookieHeader, 'x-requested-with': 'fetch' },
      payload: { name: 'Fakultas Kosong PDF' },
    })).json();
    const emptyPdf = await webApp.inject({
      method: 'GET',
      url: `${prefix}/reports/students/pdf?facultyId=${emptyFaculty.id}`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(emptyPdf.statusCode, 400);
    assert.equal(emptyPdf.json().code, 'EMPTY_REPORT');

    // Add one student AFTER preview and verify PDF using preview.snapshotId keeps original total.
    await webApp.inject({
      method: 'POST',
      url: `${prefix}/students`,
      headers: { cookie: cookieHeader, 'x-requested-with': 'fetch' },
      payload: {
        nim: '002026888999',
        name: 'Setelah Snapshot',
        gender: 'WANITA',
        facultyId: emptyFaculty.id,
      },
    });

    const pdfRes = await webApp.inject({
      method: 'GET',
      url: `${prefix}/reports/students/pdf?snapshotId=${preview.snapshotId}`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(pdfRes.statusCode, 200);
    assert.match(String(pdfRes.headers['content-type']), /application\/pdf/i);
    assert.match(String(pdfRes.headers['content-disposition']), /attachment; filename="Laporan-Mahasiswa-/);
    assert.equal(pdfRes.headers['x-report-total'], String(preview.total));
    assert.equal(pdfRes.rawPayload.subarray(0, 5).toString('utf8'), '%PDF-');

    // Cross-staff snapshotId must not leak cached snapshot to another staff user.
    const otherLogin = await webApp.inject({
      method: 'POST',
      url: `${prefix}/auth/login`,
      payload: { username: 'petugas.qa2', password },
    });
    const otherToken = otherLogin.json().token as string;
    const otherPdf = await webApp.inject({
      method: 'GET',
      url: `${prefix}/reports/students/pdf?snapshotId=${preview.snapshotId}`,
      headers: { authorization: `Bearer ${otherToken}` },
    });
    assert.equal(otherPdf.statusCode, 200);
    assert.equal(otherPdf.headers['x-report-total'], String(preview.total + 1));

    // 5. Logout revokes session and clears cookie.
    const logoutRes = await webApp.inject({
      method: 'POST',
      url: `${prefix}/auth/logout`,
      headers: { cookie: cookieHeader, 'x-requested-with': 'fetch' },
    });
    assert.equal(logoutRes.statusCode, 204);
    assert.match(String(logoutRes.headers['set-cookie']), /ubd_session=;/);
    const afterLogout = await webApp.inject({
      method: 'GET',
      url: `${prefix}/auth/session`,
      headers: { cookie: cookieHeader },
    });
    assert.equal(afterLogout.statusCode, 401);

    // 6. APK direct download endpoint (local file + unavailable fallback).
    const metaRes = await webApp.inject({ method: 'GET', url: `${prefix}/downloads/android-apk/meta` });
    assert.equal(metaRes.statusCode, 200);
    const meta = metaRes.json();
    assert.equal(meta.available, true);
    assert.equal(meta.version, 'v0.4.0');
    assert.equal(meta.fileName, 'Akademik-UBD-v0.4.0.apk');
    assert.equal(meta.sha256, expectedSha);
    assert.equal(meta.sizeBytes, fakeApk.length);

    const apkRes = await webApp.inject({ method: 'GET', url: `${prefix}/downloads/android-apk` });
    assert.equal(apkRes.statusCode, 200);
    assert.equal(apkRes.headers['content-type'], 'application/vnd.android.package-archive');
    assert.match(String(apkRes.headers['content-disposition']), /Akademik-UBD-v0\.4\.0\.apk/);
    assert.ok(apkRes.rawPayload.equals(fakeApk));

    const noMeta = await emptyApkApp.inject({ method: 'GET', url: `${prefix}/downloads/android-apk/meta` });
    assert.equal(noMeta.statusCode, 200);
    assert.deepEqual(noMeta.json(), { available: false });

    const noApk = await emptyApkApp.inject({ method: 'GET', url: `${prefix}/downloads/android-apk` });
    assert.equal(noApk.statusCode, 404);
    assert.equal(noApk.json().code, 'APK_UNAVAILABLE');
  } finally {
    await webApp.close();
    await emptyApkApp.close();
    await rm(tempRoot, { recursive: true, force: true });
  }
});
