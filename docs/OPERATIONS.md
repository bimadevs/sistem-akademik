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
| `CORS_ALLOWED_ORIGINS` | Backend (opsional) | Daftar origin yang diizinkan (dipisah koma) untuk akses Web lintas origin dengan cookie. Pada non-production, loopback (`localhost` / `127.0.0.1`) diizinkan otomatis. |
| `WEB_DIST_DIR` | Backend (opsional) | Lokasi hasil build statis Expo Web (`dist/`). Default `/app/web-dist` di Docker atau `../../dist` di lokal. |
| `CHROMIUM_EXECUTABLE_PATH` | Backend (opsional) | Path binary Chromium/Chrome untuk render PDF laporan server. Default `/usr/bin/chromium` di Docker. |
| `REPORT_EMBLEM_PATH` | Backend (opsional) | Path logo `ubd-emblem.png` yang disematkan pada PDF laporan server. |
| `APK_DOWNLOAD_DIR` | Backend (opsional) | Folder lokal server berisi berkas `*.apk` (dan opsional `*.apk.sha256`) untuk unduhan langsung di Web. |
| `GITHUB_APK_REPO` | Backend (opsional) | Repositori GitHub sumber rilis APK terbaru (default `bimadevs/sistem-akademik`; kosongkan atau isi `none` untuk menonaktifkan). |
| `GITHUB_APK_TOKEN` | Backend (opsional) | Token GitHub (`contents: read`) bila repositori APK bersifat privat agar server dapat mengalirkan aset langsung ke pengguna Web. |

## Deploy dengan Docker dan Cloudflare Tunnel

Server memerlukan **Docker Engine 28 atau lebih baru**, plugin **Docker Compose**, `openssl`, dan konektor Cloudflare Tunnel yang sudah aktif pada server ini. Compose menjalankan API, PostgreSQL, dan migrasi otomatis. API tersedia melalui port lokal yang bisa Anda pilih. Cloudflare mengelola HTTPS untuk domain publik.

### 1. Siapkan satu folder di server

Unduh [compose.yaml](https://github.com/bimadevs/sistem-akademik/blob/master/deploy/compose.yaml) melalui tombol **Raw** atau **Download raw file** dari akun yang bisa mengakses repo. Salin file tersebut ke folder, misalnya `~/sistem-akademik`. Jalankan perintah berikut **dari folder yang berisi `compose.yaml`** untuk membuat tiga password database acak. Perintah ini menolak menimpa `.env` yang sudah ada.

```sh
(
  set -eC
  umask 077
  {
    for name in POSTGRES_PASSWORD MIGRATOR_PASSWORD RUNTIME_PASSWORD; do
      secret=$(openssl rand -hex 24)
      printf '%s=%s\n' "$name" "$secret"
    done
    printf 'API_HOST_PORT=43001\n'
  } > .env
)
nano .env
```

Jika port `43001` sedang dipakai, ubah `API_HOST_PORT` ke port kosong, misalnya `45001`. Di `nano`, tekan **Ctrl+O**, **Enter**, lalu **Ctrl+X** untuk menyimpan. Simpan tiga password database yang sudah dibuat karena PostgreSQL memakainya saat volume pertama kali dibuat. Jika sudah memiliki `.env`, cukup edit port di file yang ada.

### 2. Pull dan jalankan

```sh
docker login ghcr.io --username NAMA_AKUN_GITHUB
docker compose pull
docker compose up -d --wait
docker compose ps -a
```

Saat Docker meminta password, gunakan **GitHub personal access token (classic)** dengan izin `read:packages` dari akun yang bisa mengakses image privat. Compose menjalankan migrasi sebelum menyalakan API. Status `migrate` berupa **Exited (0)** berarti berhasil.

Cek API dari terminal server. Sesuaikan angka port dengan `API_HOST_PORT`. Hasil yang diharapkan adalah **204**.

```sh
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:43001/api/v1/health/ready
```

Jika pernah memakai Compose versi sebelumnya yang membuat layanan `tunnel`, terapkan file baru dengan `docker compose up -d --wait --remove-orphans` dari folder yang sama. Perintah itu menghapus kontainer tunnel lama milik stack tersebut. Pertahankan file `.env` dan volume database. Hapus baris `TUNNEL_TOKEN` dari `.env` lama karena stack ini sudah tidak membacanya.

### 3. Tambahkan URL di tunnel Cloudflare yang sudah ada

1. Buka **Cloudflare Dashboard → Networking → Tunnels** dan pilih tunnel server yang sudah **Healthy**.
2. Buka **Routes → Add route → Published application** atau edit rute `expo` yang sudah ada. Pilih **HTTP**, gunakan hostname `expo.bimadev.my.id`, lalu masukkan **`http://127.0.0.1:43001`** sebagai Service URL. Jika kolom tipe dan alamat terpisah, isi kolom alamat dengan `127.0.0.1:43001`. Pakai angka port yang sama dengan `.env`.
3. Simpan dan cek `https://expo.bimadev.my.id/api/v1/health/ready`. Respons **204** berarti tunnel sudah bisa menjangkau API. Aplikasi Android memakai login sendiri dan perlu menerima respons JSON langsung dari API.

[Dashboard Cloudflare Tunnels](https://dash.cloudflare.com/?to=/:account/tunnels) · [Panduan rute Cloudflare](https://developers.cloudflare.com/cloudflare-one/networks/routes/add-routes/#add-a-published-application-route)

**Jika konektor Cloudflare Anda sendiri berjalan di Docker dengan jaringan bridge**, sambungkan kontainer yang sudah ada ke jaringan aplikasi. Ganti `NAMA_KONTAINER_CLOUDFLARED` dengan nama yang terlihat di `docker ps`.

```sh
docker network connect --ip 172.31.253.14 sistem-akademik_edge NAMA_KONTAINER_CLOUDFLARED
```

Untuk konektor Docker tersebut, isi Service URL di Cloudflare dengan **`http://akademik-api:3001`**. Ulangi penyambungan jaringan jika kontainer konektor dibuat ulang. Port `3001` di jaringan Docker ini terpisah dari port pilihan di host.

Jika Cloudflare mengembalikan **502**, periksa Service URL dan pastikan API sehat dengan `docker compose ps` serta `docker compose logs --tail=80 api`. Jika muncul **1033**, periksa apakah konektor tunnel yang Anda kelola sedang berjalan. Jika rute dikelola melalui file `config.yml` Cloudflare, isi `service` untuk hostname yang sama dengan Service URL di atas.

### 4. Akses dari Web dan HP

1. Buat kode pendaftaran dengan `docker compose exec api node src/operations.ts invite`. Simpan kodenya secara privat.
2. **Web:** Buka `https://expo.bimadev.my.id/` langsung di browser komputer, laptop, atau HP. Container `api` yang sama melayani antarmuka Web statis sekaligus endpoint `/api/v1/*`.
3. **Pengembangan Web lokal:** Jalankan API lokal di port `3001`, lalu jalankan `npm run web` di root proyek.
4. **HP Android:** Di komputer yang menjalankan Expo, ubah `.env.local` menjadi `EXPO_PUBLIC_API_URL=https://expo.bimadev.my.id/api/v1` untuk baris URL API, lalu pilih **Reload** di Expo Go. Untuk APK demo, gunakan URL yang sama pada input `api_url` di workflow **Build Android demo APK**.
5. Di Web atau HP, buka **Daftar**, masukkan kode, buat nama pengguna dan sandi, lalu masuk. Database baru dimulai tanpa akun dan tanpa data mahasiswa.

### Pembaruan dan cadangan

GitHub Actions membangun kedua image untuk Linux AMD64 dan ARM64. Versi yang lolos uji mendapat tag `latest`. Catat tag commit yang dipakai untuk pemulihan. Untuk versi tertentu, isi `API_IMAGE=ghcr.io/bimadevs/sistem-akademik-api:sha-<commit>` dan `POSTGRES_IMAGE=ghcr.io/bimadevs/sistem-akademik-db:sha-<commit>` di `.env`, memakai SHA lengkap dari workflow yang sama.

Cadangkan database sebelum memperbarui stack yang sudah berisi data. Contoh ini membuat dump kustom dengan izin file privat. Simpan hasilnya di lokasi cadangan yang terpisah dari server dan uji pemulihannya di lingkungan lain.

Foto mahasiswa ikut dalam cadangan PostgreSQL. Terapkan migrasi dan izin runtime `student_photos` sebelum menjalankan API baru. Untuk deployment eksternal yang mengelola izin sendiri, beri role API `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` khusus pada tabel foto. Untuk fitur ubah dan hapus fakultas, terapkan pula pembaruan `server/deployment/grant-runtime.sql` (`SELECT`, `INSERT`, `UPDATE`, dan `DELETE` pada `public.faculties`). Build Android lama memerlukan build baru untuk memuat modul pemilih dan pemroses foto.

```sh
umask 077
docker compose exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U postgres -d ubd_academic -Fc' > "akademik-$(date +%Y%m%d-%H%M%S).dump"
docker compose pull
docker compose up -d --wait
```

Volume `postgres_data` berisi data aplikasi. Gunakan `docker compose stop` untuk menghentikan layanan. Perintah `docker compose down -v` menghapus volume database dan datanya. Jika subnet `172.31.253.0/28` bertabrakan dengan jaringan server, sesuaikan subnet, alamat proxy di `compose.yaml`, dan alamat konektor Docker pada langkah 3.

### Rilis APK dan image berversi

Ikuti kebijakan versi di [AGENTS.md](../AGENTS.md). Push commit rilis ke `master`, lalu push tag beranotasi `vMAJOR.MINOR.PATCH` yang sama dengan versi di `package.json`. Workflow **Build Android APK and publish release** membangun dan menguji kedua image Docker, lalu membangun APK produksi dan memverifikasi versi native, tanda tangan, serta checksum. Job APK mengunggah APK dan checksum SHA-256 langsung ke GitHub Release. Halaman rilis mengikuti akses repositori. APK produksi memakai API HTTPS `https://expo.bimadev.my.id/api/v1`.

Gunakan tag yang sama untuk `API_IMAGE` dan `POSTGRES_IMAGE` ketika memasang versi tertentu. Siapkan backup dan jalankan prosedur pembaruan Compose sebelum membagikan APK yang membutuhkan perubahan API. Rilis GitHub dan penerbitan image tidak memasang image ke server.

GitHub Actions membaca `ANDROID_RELEASE_KEYSTORE_BASE64` dan `ANDROID_RELEASE_KEYSTORE_PASSWORD` untuk menandatangani APK produksi. Jaga salinan pemulihan keystore dan sandinya di penyimpanan privat terpisah. Pembaruan Android memerlukan kunci yang sama selama paket `app.sistemakademik.ubd` digunakan. Jika build gagal sebelum publikasi, periksa log lalu ulangi job yang gagal. Jika yang perlu diperbaiki hanya workflow, jalankan **Build Android APK and publish release** dari `master` dengan input `release_tag` berisi tag asli. Workflow tetap memakai sumber dari commit yang ditandai dan memakai kembali image jika run push tag yang sama telah lulus pengujian serta menerbitkan kedua tag image. Buat versi baru jika sumber rilis perlu dikoreksi setelah tag dibuat.

## Kegagalan dan pemulihan

| Gejala | Langkah awal |
| --- | --- |
| API tidak siap | Periksa status proses, koneksi dan TLS PostgreSQL, kredensial runtime, serta status migrasi. |
| 401 berulang | Periksa jam host dan masa berlaku sesi, serta apakah Android memakai URL lingkungan yang benar. Gunakan kode kegagalan tanpa menyalin token. |
| PDF gagal | Periksa perangkat, ukuran dataset, dan tahap pembuatan atau cetak. Gunakan reproduksi fiktif saat mengumpulkan bukti. |
| Rilis backend regresi | Jika skema kompatibel, pulihkan versi backend terakhir yang sehat. Jika perubahan skema menghambat rollback, pilih perbaikan maju atau pemulihan setelah menilai transaksi sejak cadangan. |
| Data harus dipulihkan | Pulihkan dahulu ke database terisolasi dan verifikasi schema, jumlah catatan, serta batasan. Tentukan transaksi yang perlu direkonsiliasi sebelum memindahkan koneksi production. |

Log operasional memuat identitas permintaan, pola rute, status, dan durasi. Riwayat permintaan sensitif serta dataset PDF tidak direkam. Target awal cadangan production adalah harian, dengan uji pemulihan sebelum rilis. Jadwal retensi serta target pemulihan final ditetapkan setelah penyedia database dipilih.
