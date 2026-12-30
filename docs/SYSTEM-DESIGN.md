# Desain sistem

## Model relasional

ID memakai UUID yang dihasilkan server. Timestamp memakai `timestamptz` dan selalu dikirim ke Android dalam ISO 8601 RFC 3339. Nama tabel dan kolom PostgreSQL menggunakan `snake_case`. API menggunakan `camelCase`. Skema berikut merupakan kontrak migrasi awal.

| Tabel | Kolom | Batasan dan relasi |
| --- | --- | --- |
| `faculties` | `id uuid`, `name varchar(120)` | PK `id`. `name` wajib dan unik. Seed awal berisi Sains dan Teknologi. |
| `students` | `id uuid`, `nim varchar(32)`, `name varchar(120)`, `gender varchar(6)`, `faculty_id uuid`, `created_at timestamptz`, `updated_at timestamptz`, `revision integer` | PK `id`. Semua kolom wajib. `nim` unik dengan `CHECK` digit ASCII 1–32. `gender` salah satu `PRIA`, `WANITA`. FK `faculty_id → faculties.id`, penghapusan fakultas yang masih dipakai ditolak. Waktu awal `now()`. `revision` mulai 1 dan harus positif. |
| `student_photos` | `student_id uuid`, `revision integer`, `image bytea`, `thumbnail bytea` | Satu foto per mahasiswa, FK ke `students.id` dengan `ON DELETE CASCADE`. Revisi foto mengikuti revisi mahasiswa saat foto diganti. JPEG persegi 512 px hingga 256 KiB dan 112 px hingga 12 KiB. |
| `staff_accounts` | `id uuid`, `username varchar(32)`, `display_name varchar(120)`, `password_hash text`, `created_at timestamptz`, `updated_at timestamptz` | PK `id`. `username` disimpan dalam bentuk kanonis huruf kecil dan unik. `display_name` opsional (null jatuh kembali ke `username` pada respons API) dengan `CHECK` tidak kosong bila terisi. `updated_at` awal `now()`. |
| `staff_photos` | `staff_id uuid`, `revision integer`, `image bytea`, `thumbnail bytea` | Satu foto per petugas, FK ke `staff_accounts.id` dengan `ON DELETE CASCADE`. Revisi mulai 1 dan bertambah setiap foto diganti. JPEG persegi 512 px hingga 256 KiB dan 112 px hingga 12 KiB. |
| `staff_invitations` | `id uuid`, `code_digest bytea`, `created_at timestamptz`, `expires_at timestamptz`, `used_at timestamptz`, `used_by uuid` | PK `id`. Digest wajib dan unik. Waktu berakhir lebih besar dari waktu pembuatan. `used_at` dan `used_by` sama-sama kosong atau terisi. FK `used_by → staff_accounts.id`. |
| `staff_sessions` | `id uuid`, `staff_id uuid`, `token_digest bytea`, `created_at timestamptz`, `expires_at timestamptz`, `revoked_at timestamptz` | PK `id`. FK `staff_id → staff_accounts.id`. Digest wajib dan unik. Waktu berakhir lebih besar dari pembuatan. Hanya `revoked_at` yang boleh kosong. |

Indeks mahasiswa awal mencakup `(name, nim)`, `(created_at DESC, id DESC)`, dan `(faculty_id, name, nim)`. Gunakan indeks unik NIM sebagai penegak identitas. Batasi pencarian substring pada data uji yang ditargetkan dan ukur sebelum menambah indeks khusus. Indeks `staff_sessions(expires_at)` mendukung pembersihan sesi kedaluwarsa.

## Validasi dan normalisasi

Android menormalkan kolom teks sebelum mengirim nilai sesuai kontrak. Backend menerapkan normalisasi yang sama pada masukan mentah sebelum memvalidasi nilai kanonis dan menyimpannya. Tipe JSON tetap diperiksa tanpa konversi implisit.

| Input | Aturan |
| --- | --- |
| NIM | Pangkas spasi tepi sebelum validasi. Terima 1–32 digit ASCII sebagai string, termasuk nol awalan. ID internal tetap saat NIM dikoreksi. |
| Nama mahasiswa | Pangkas spasi tepi, pertahankan spasi internal dan karakter Unicode, dan terima 1–120 karakter setelah normalisasi. Tolak karakter kontrol. |
| Jenis kelamin | `PRIA` dan `WANITA` di API. Label Indonesia `Pria` dan `Wanita` di Android. |
| Fakultas | ID harus merujuk pada fakultas yang ada. Field ini wajib pada pembuatan mahasiswa. |
| Nama fakultas | Pangkas spasi tepi. Terima 1–120 karakter dan tolak karakter kontrol. Gunakan batasan unik nama PostgreSQL untuk menolak nama yang sama, termasuk permintaan bersamaan. |
| Nama pengguna | Pangkas spasi tepi, ubah ke huruf kecil, dan terima 3–32 karakter `a–z`, `0–9`, `.`, `_`, atau `-`. |
| Kata sandi pendaftaran | Terima 6–128 karakter. Pertahankan spasi. Gunakan transport aman di production. |
| Nama tampilan petugas | Pangkas spasi tepi, pertahankan spasi internal dan Unicode, terima 1–120 karakter. Nama pengguna login tidak diubah melalui endpoint profil. |
| Kata sandi baru (profil) | Wajib menyertakan kata sandi saat ini, panjang 6–128 karakter, dan berbeda dari kata sandi saat ini. Kata sandi saat ini yang salah mengembalikan `400 INVALID_CURRENT_PASSWORD` (bukan `401`). |
| Kode undangan | Pangkas spasi tepi. Bandingkan representasi digest dan tolak kode invalid, kedaluwarsa, atau terpakai dengan pesan yang sama. |

## Siklus akun dan sesi

```mermaid
sequenceDiagram
    actor O as Pengelola
    actor P as Petugas
    participant A as API
    participant D as PostgreSQL
    O->>D: Buat undangan melalui perintah backend
    O-->>P: Berikan kode sekali pakai
    P->>A: Daftar dengan kode, nama pengguna, kata sandi
    A->>D: Kunci undangan dan validasi status
    A->>D: Buat akun dan tandai undangan terpakai dalam satu transaksi
    A-->>P: Akun aktif
    P->>A: Masuk
    A->>D: Buat sesi
    A-->>P: Token sesi dan waktu kedaluwarsa
```

- Undangan berlaku 48 jam sebagai nilai awal rancangan. Perintah menampilkan kode satu kali kepada pengelola. Simpan digest saja. Pada pendaftaran, kunci baris undangan dan periksa statusnya sebelum membuat akun. Jika insert akun gagal, rollback mempertahankan undangan.
- Sesi absolut berlaku 12 jam sebagai nilai awal rancangan. Setelah masuk, Android menyimpan token pada penyimpanan aman (`Authorization: Bearer`). Pada browser Web, klien mengirim header `X-Auth-Transport: cookie` saat `POST /auth/login` sehingga server menetapkan cookie `ubd_session` (`HttpOnly; SameSite=Lax; Path=/api/v1; Max-Age=43200; Secure` di HTTPS) dan hanya mengembalikan `{ expiresAt }`. Untuk permintaan mutasi berbasis cookie, server wajib memeriksa header `X-Requested-With: fetch` serta kecocokan `Origin` (*same-origin* atau `CORS_ALLOWED_ORIGINS`), dan menolak dengan `403 CSRF_FORBIDDEN` bila tidak sah. Saat aplikasi dibuka ulang, `GET /auth/session` memverifikasi statusnya. HTTP `401` menutup layar privat, menghapus sesi lokal/cookie, dan menghapus cache. Kegagalan jaringan menawarkan verifikasi ulang tanpa menganggap sesi batal.
- Keluar mencabut sesi di server. Setelah berhasil atau server menyatakan sesi sudah tidak valid, hapus token, respons privat di memori, dan berkas laporan sementara yang dapat dibersihkan. Jika koneksi putus sebelum konfirmasi, tawarkan ulang permintaan keluar.
- Batasi percobaan masuk, pendaftaran, dan perubahan kata sandi profil per alamat sumber/pengguna/akun pada jendela waktu singkat. HTTP `429` menyertakan `Retry-After`. Respons masuk menggunakan pesan yang sama untuk akun tidak ditemukan dan kata sandi salah.
- Endpoint profil petugas meliputi `GET /profile`, `PATCH /profile` (ubah `displayName` dan/atau `photoBase64`, `null` menghapus foto), `GET /profile/photo?size=profile|thumbnail`, dan `POST /profile/password`. Perubahan kata sandi berjalan dalam satu transaksi yang memperbarui `password_hash`, `updated_at`, serta mencabut semua sesi lain (`token_digest <> current`) tanpa mengakhiri sesi perangkat aktif.

## Pembacaan, penyimpanan, dan koreksi

Petugas dengan sesi aktif menambahkan fakultas melalui `POST /faculties`. Server membuat UUID dan mengembalikan fakultas baru. Nama yang sudah terdaftar mendapat `409 FACULTY_EXISTS`. Perubahan nama dilakukan melalui `PATCH /faculties/:id` (`200`, `400`, `404`, `409 FACULTY_EXISTS`). Penghapusan dilakukan melalui `DELETE /faculties/:id?reassignToFacultyId=<uuid>` dalam satu transaksi yang mengunci baris fakultas terkait secara deterministik: bila fakultas kosong langsung dihapus (`204`); bila masih memiliki mahasiswa tanpa `reassignToFacultyId` mengembalikan `409 FACULTY_IN_USE`; bila tujuan sama dengan yang dihapus mengembalikan `400 VALIDATION_ERROR`; bila fakultas tujuan tersedia, seluruh mahasiswa dipindahkan (`faculty_id`, `revision + 1`, `updated_at = clock_timestamp()`) sebelum fakultas dihapus (`204`). Android memuat ulang data fakultas, mahasiswa, statistik, dan laporan setelah berhasil.

1. Daftar menampilkan 25 baris per halaman secara baku, maksimal 100. Filter `facultyId` dan pencarian `q` dapat dipakai bersama. Pencarian nama tidak membedakan kapitalisasi. Pencarian NIM mencari substring literal. Perlakukan wildcard pengguna sebagai teks. Perubahan filter kembali ke halaman pertama.
2. Urutan baku nama lalu NIM. `sort=recent` memakai `created_at DESC, id DESC`. Hasil Riwayat merupakan urutan entri baru. Koreksi mengubah `updated_at` tanpa mengubah waktu pencatatan.
3. `POST /students` bergantung pada batasan unik PostgreSQL. Dua permintaan dengan NIM sama menghasilkan satu catatan dan satu konflik `NIM_EXISTS`. Jika koneksi putus setelah kirim, petugas dapat mencari NIM sebelum mengulang.
4. Koreksi wajib menyertakan `revision` yang ditampilkan pada detail. Backend memperbarui baris hanya jika `id` dan revisinya cocok, lalu menambah revisi satu. Jika revisi telah berubah, kembalikan `409 STALE_REVISION`. Android mempertahankan isian untuk dibandingkan dengan versi terbaru.
5. Statistik menampilkan total, pembagian per fakultas, dan dua kategori jenis kelamin dalam satu pembacaan yang konsisten. Fakultas atau kategori tanpa mahasiswa tampil dengan jumlah nol.
6. `photoBase64` opsional pada `POST` dan `PATCH` membawa JPEG hingga 512 KiB setelah decoding. Server mendekode dan membuat ulang JPEG tanpa metadata. Pada `PATCH`, `null` berarti hapus dan field yang dihilangkan mempertahankan foto. Foto dan identitas disimpan dalam transaksi yang sama, dengan pemeriksaan revisi berlaku juga pada perubahan foto. Daftar dan detail hanya menyertakan `photoRevision` sebagai penanda; foto diambil melalui endpoint privat yang terpisah dengan dua ukuran.

## Laporan dan cetak

1. Backend mengambil snapshot baris laporan untuk semua fakultas atau satu fakultas dalam satu pembacaan konsisten. Urutan nama lalu NIM. `total` sama dengan jumlah baris respons, `generatedAt` menandai saat dataset dibuat, dan `snapshotId` merujuk pada snapshot di cache memori terbatas milik petugas (TTL 10 menit).
2. Android mempertahankan satu dataset aktif bagi pratinjau dan PDF lokal. Web memakai `GET /reports/students/pdf?snapshotId=...` (Headless Chromium dengan template HTML A4 bersama `shared/report-html.ts`) untuk unduh PDF satu klik serta iframe A4 terisolasi untuk cetak browser. Perubahan filter membatalkan dataset aktif untuk ekspor sampai respons yang benar diterima. Kolom laporan berisi nomor, foto, NIM, nama, jenis kelamin, dan fakultas. Snapshot memuat JPEG kecil atau `null` untuk siluet. PDF menyematkan gambar dari snapshot tersebut.
3. PDF berukuran A4 potret dengan identitas UBD, judul, waktu pembuatan dalam `Asia/Jakarta`, cakupan, jumlah, dan penomoran halaman. Judul kolom berulang pada halaman lanjutan. Nama panjang boleh membungkus. Escape seluruh nilai data sebelum menyisipkannya ke template HTML.
4. Gunakan cache privat selama pembuatan. Tawarkan Cetak dan Bagikan PDF pada berkas yang sama. Nama berkas yang ditawarkan adalah `Laporan-Mahasiswa-YYYY-MM-DD.pdf`. Pertahankan berkas sementara selama dialog membutuhkannya, lalu bersihkan sisa berkas ketika aman, termasuk pada awal sesi aplikasi berikutnya.
5. Jika hasil kosong, tampilkan pratinjau kosong dan nonaktifkan PDF. Jika pembuatan gagal, pertahankan dataset aktif agar petugas dapat mencoba ulang.

## Semantik HTTP

Seluruh rute memakai `/api/v1`. Kontrak mesin untuk shape, status, dan parameter terdapat di [OpenAPI](openapi.yaml). Respons gagal berbentuk `{ "code": "NIM_EXISTS", "message": "...", "fieldErrors": { "nim": ["..."] } }`. `fieldErrors` opsional. Gunakan `400` untuk input atau undangan tidak valid, `401` untuk autentikasi gagal, `404` untuk entitas tidak ada, `409` untuk konflik, `429` untuk batas laju, dan `503` saat layanan belum siap. Pesan server tidak membocorkan query maupun detail internal.

Respons sesi, mahasiswa, statistik, dan laporan di bawah `/api/v1/*` memakai `Cache-Control: no-store`. Endpoint kesiapan hanya menunjukkan status layanan, tanpa metadata database atau rahasia. Aset statis Web ber-hash (`/_expo/static/*`) memakai cache jangka panjang *immutable*, sedangkan `index.html` dan `manifest.json` memakai `no-cache`.

## Unduh langsung APK Android

Endpoint publik `GET /api/v1/downloads/android-apk/meta` mengembalikan metadata ketersediaan (`available`, `version`, `fileName`, `sizeBytes`, `sha256`, `downloadUrl`). `GET /api/v1/downloads/android-apk` mengalirkan berkas `.apk` (`application/vnd.android.package-archive`, `Content-Disposition: attachment`) dari folder lokal `APK_DOWNLOAD_DIR` jika ada, atau melakukan proxy streaming dari GitHub Release terbaru (`GITHUB_APK_REPO` dan opsional `GITHUB_APK_TOKEN`). Jika keduanya tidak tersedia, `/meta` mengembalikan `{ available: false }` dan endpoint unduhan mengembalikan `404 APK_UNAVAILABLE`.
