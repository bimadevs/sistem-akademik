# Operasional dan rilis

## Menyiapkan development

1. Instal dependensi Android dari lockfile proyek. Siapkan Node.js LTS yang disepakati untuk backend dan PostgreSQL lokal dengan major yang sama seperti target production.
2. Buat database development dan akun koneksi khusus backend. Jalankan migrasi terurut. Muat fakultas awal Sains dan Teknologi. Seed mahasiswa fiktif tersedia untuk demonstrasi dan pengujian terpisah dari data awal.
3. Jalankan API lokal dan periksa `GET /api/v1/health/ready`. Pengelola membuat undangan satu kali, lalu mendaftarkan petugas menggunakan aplikasi.
4. Atur `EXPO_PUBLIC_API_URL` ke URL dasar yang dapat dijangkau emulator atau perangkat. Jalankan Android dan uji dari sesi baru. Simpan alamat emulator dan perangkat sebagai petunjuk pengujian lokal karena cara menjangkaunya bergantung pada jaringan penguji.

| Konfigurasi | Pemilik | Isi |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Android | URL publik atau lokal API beserta `/api/v1`. Konfigurasi build dianggap dapat dibaca pemakai aplikasi. |
| `DATABASE_URL` | Backend | Koneksi runtime berhak minimum. Diberikan melalui lingkungan server. |
| `MIGRATION_DATABASE_URL` | Proses migrasi | Koneksi dengan izin perubahan skema yang dipakai saat deployment. |
| `DATABASE_CA_CERT` | Runtime dan migrasi | Sertifikat CA bila penyedia PostgreSQL memakai CA yang tidak ada dalam daftar tepercaya Node.js. |

## Deploy API dengan Docker

Workflow [Build and publish API image](../.github/workflows/api-image.yml) membangun image Linux AMD64 dan ARM64 saat backend atau konfigurasi deployment berubah di `master`. Setiap build dipublikasikan ke `ghcr.io/bimadevs/sistem-akademik-api` dengan tag `sha-<commit SHA lengkap>`. Build `master` yang lolos smoke test juga mendapat tag `latest`. Sebagai pengelola, gunakan tag commit yang sama untuk migrasi dan runtime agar versi deployment dapat dicatat dan dikembalikan.

### Siapkan server dan PostgreSQL

1. Arahkan DNS `expo.bimadev.my.id` ke alamat publik host Docker. Gunakan record A dan record AAAA hanya jika IPv6 pada host dapat dijangkau. Port TCP 80 dan 443 harus tersedia untuk Caddy dan dapat diakses dari internet agar sertifikat otomatis terbit dan diperbarui. Jika memakai Cloudflare, gunakan mode DNS only untuk susunan dengan Caddy sebagai reverse proxy yang menerima koneksi pertama.
2. Siapkan PostgreSQL 18 eksternal dengan TLS. Izinkan trafik PostgreSQL dari host Docker dan gunakan hostname yang cocok dengan sertifikat penyedia. Buat database dan role terpisah untuk migrasi dan runtime. Contoh provisioning awal berikut dijalankan melalui `psql` oleh admin database. `\password` meminta sandi tanpa menuliskannya ke skrip SQL.

   ```sql
   CREATE ROLE ubd_academic_migrator LOGIN;
   CREATE ROLE ubd_academic_runtime LOGIN;
   \password ubd_academic_migrator
   \password ubd_academic_runtime
   CREATE DATABASE ubd_academic OWNER ubd_academic_migrator;
   REVOKE CONNECT ON DATABASE ubd_academic FROM PUBLIC;
   GRANT CONNECT ON DATABASE ubd_academic TO ubd_academic_runtime;
   \connect ubd_academic
   GRANT USAGE ON SCHEMA public TO ubd_academic_runtime;
   ```

3. Salin isi direktori [deploy](../deploy/) ke host. Jalankan perintah berikut dari direktori tersebut, lalu isi URL PostgreSQL pada kedua file dengan role masing-masing. Encode karakter khusus pada username dan sandi untuk URL. Jika penyedia memberi CA privat, isi `DATABASE_CA_CERT` di kedua file dengan PEM dalam satu baris berisi pemisah literal `\n`, sesuai contoh.

   ```sh
   install -m 600 api.env.example .env.api
   install -m 600 migrate.env.example .env.migrate
   docker login ghcr.io --username NAMA_AKUN_GITHUB
   ```

   Untuk image privat, gunakan personal access token (classic) dengan `read:packages` dari akun yang punya akses baca ke paket. Isi token saat Docker meminta password.

### Pull, migrasi, dan jalankan

Untuk memakai tag tertentu, isi `API_IMAGE=ghcr.io/bimadevs/sistem-akademik-api:sha-<commit SHA lengkap>` di file `.env` deployment sebelum menjalankan Compose. Tanpa pengaturan ini, Compose menggunakan `latest`. Ambil cadangan sebelum migrasi database yang telah berisi data.

```sh
docker compose pull api caddy
docker compose run --rm --no-deps --pull never migrate
```

Pada provisioning awal, setelah tabel terbentuk, jalankan grant berikut sebagai pemilik database atau admin. Saat migrasi mendatang membuat tabel baru, terapkan grant yang dibutuhkan oleh versi tersebut.

```sql
GRANT SELECT ON TABLE public.faculties TO ubd_academic_runtime;
GRANT SELECT, INSERT, UPDATE ON TABLE public.students, public.staff_accounts,
  public.staff_invitations, public.staff_sessions TO ubd_academic_runtime;
```

```sh
docker compose up -d --wait --pull never
curl -fsS -o /dev/null -w '%{http_code}\n' https://expo.bimadev.my.id/api/v1/health/ready
```

Hasil yang diharapkan adalah `204`. Gunakan `docker compose logs --tail=100 api caddy` jika pemeriksaan gagal. Simpan volume Caddy agar sertifikat tetap tersedia setelah kontainer dibuat ulang. Jika subnet Compose `172.31.253.0/28` bertabrakan dengan jaringan host atau PostgreSQL, ubah subnet tersebut dan alamat Caddy pada anchor `caddy_ip` di `compose.yaml`.

### Hubungkan Android dan buat akun pertama

Jalankan `docker compose exec api node src/operations.ts invite` dan masukkan kode melalui menu **Daftar**. Pengelola membagikan kode secara privat. Database baru mulai tanpa akun dan mahasiswa.

Untuk Expo Go, ganti `EXPO_PUBLIC_API_URL` di `.env.local` pada komputer development menjadi `https://expo.bimadev.my.id/api/v1` dan lakukan **Reload**. Untuk APK demo, pakai URL yang sama pada input `api_url` di workflow **Build Android demo APK**. Build production memakai URL HTTPS tersebut pada profil production.

### Pembaruan dan pemulihan

Ambil cadangan dan ulangi urutan pull, migrasi, lalu `up -d --wait`. Catat tag image, migrasi, dan hasil pemeriksaan. Untuk rollback yang kompatibel dengan skema saat ini, kembalikan `API_IMAGE` ke tag sebelumnya lalu pull dan jalankan kembali layanan. Untuk skema yang tidak kompatibel, ikuti prosedur pemulihan database di bawah.

## Kegagalan dan pemulihan

| Gejala | Langkah awal |
| --- | --- |
| API tidak siap | Periksa status proses, koneksi dan TLS PostgreSQL, kredensial runtime, serta status migrasi. |
| 401 berulang | Periksa jam host dan masa berlaku sesi, serta apakah Android memakai URL lingkungan yang benar. Gunakan kode kegagalan tanpa menyalin token. |
| PDF gagal | Periksa perangkat, ukuran dataset, dan tahap pembuatan atau cetak. Gunakan reproduksi fiktif saat mengumpulkan bukti. |
| Rilis backend regresi | Jika skema kompatibel, pulihkan versi backend terakhir yang sehat. Jika perubahan skema menghambat rollback, pilih perbaikan maju atau pemulihan setelah menilai transaksi sejak cadangan. |
| Data harus dipulihkan | Pulihkan dahulu ke database terisolasi dan verifikasi schema, jumlah catatan, serta batasan. Tentukan transaksi yang perlu direkonsiliasi sebelum memindahkan koneksi production. |

Log operasional memuat identitas permintaan, pola rute, status, dan durasi. Riwayat permintaan sensitif serta dataset PDF tidak direkam. Target awal cadangan production adalah harian, dengan uji pemulihan sebelum rilis. Jadwal retensi serta target pemulihan final ditetapkan setelah penyedia database dipilih.
