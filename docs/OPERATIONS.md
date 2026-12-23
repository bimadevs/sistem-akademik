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

## Deploy dengan Docker dan Cloudflare Tunnel

Server memerlukan **Docker Engine**, plugin **Docker Compose**, `openssl`, dan koneksi internet. Login ke akun Cloudflare yang mengelola DNS `bimadev.my.id`. Compose menjalankan API, PostgreSQL, migrasi otomatis, dan konektor Cloudflare. Data tetap tersimpan di volume PostgreSQL saat kontainer diperbarui. Stack ini tidak membutuhkan port masuk yang dibuka untuk API atau PostgreSQL.

### 1. Buat tunnel di Cloudflare

1. Buka **Cloudflare Dashboard → Networking → Tunnels**. Buat tunnel **Cloudflared** dengan nama `akademik-ubd`. Tunnel khusus ini bisa berjalan berdampingan dengan tunnel server yang sudah ada.
2. Pada layar pemasangan connector, pilih **Docker**. Salin **token setelah `--token`**. Simpan secara privat. Compose akan menjalankan perintah Docker untuk Anda.
3. Di tab **Routes**, pilih **Add route → Published application**. Isi subdomain `expo`, domain `bimadev.my.id`, tipe **HTTP**, dan alamat layanan `api:3001`. Alamat lengkap origin adalah **`http://api:3001`**. Simpan rute. Cloudflare akan menyiapkan DNS untuk hostname itu. Jika ada record lama untuk `expo`, periksa tujuannya sebelum menggantinya.
4. Aplikasi Android memakai layar login sendiri. Hindari menambahkan interstitial login Cloudflare Access atau challenge browser pada rute API ini karena aplikasi mengharapkan respons JSON.

[Dashboard Cloudflare Tunnels](https://dash.cloudflare.com/?to=/:account/tunnels) · [Panduan Cloudflare](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)

### 2. Siapkan satu folder di server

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
    printf 'TUNNEL_TOKEN=GANTI_DENGAN_TOKEN_CLOUDFLARE\n'
  } > .env
)
nano .env
```

Ganti `GANTI_DENGAN_TOKEN_CLOUDFLARE` dengan token dari langkah 1. Di `nano`, tekan **Ctrl+O**, **Enter**, lalu **Ctrl+X**. Simpan salinan aman file `.env`. PostgreSQL menggunakan password tersebut saat volume pertama kali dibuat, sehingga mengganti isinya saja setelah deploy dapat membuat API kehilangan akses.

### 3. Pull dan jalankan

```sh
docker login ghcr.io --username NAMA_AKUN_GITHUB
docker compose pull
docker compose up -d --wait
docker compose ps -a
```

Saat Docker meminta password, gunakan **GitHub personal access token (classic)** dengan izin `read:packages` dari akun yang bisa mengakses image privat. Compose mengunduh image API dan PostgreSQL dari GitHub Container Registry, serta image resmi `cloudflared`. Setelah database siap, migrasi berjalan otomatis, kemudian API dan tunnel menyala. Status `migrate` berupa **Exited (0)** berarti migrasi selesai.

Cek bahwa tunnel berstatus **Healthy** di Cloudflare, lalu jalankan pemeriksaan ini. Hasil yang diharapkan adalah **204**.

```sh
curl -fsS -o /dev/null -w '%{http_code}\n' https://expo.bimadev.my.id/api/v1/health/ready
```

Jika domain terbuka tetapi merespons **502**, periksa apakah alamat origin di Cloudflare adalah `http://api:3001` dan jalankan `docker compose logs --tail=80 tunnel api migrate db`. Jika DNS belum ditemukan atau Cloudflare menampilkan **1033**, periksa status tunnel, token, dan rute di dashboard. Jika konfigurasi berasal dari setup Caddy lama, pastikan record dan tunnel menunjuk ke stack yang baru. Cadangkan database eksternal lama sebelum memindahkan data ke stack ini jika sudah berisi catatan yang ingin dipertahankan.

### 4. Masuk dari HP

1. Buat kode pendaftaran dengan `docker compose exec api node src/operations.ts invite`. Simpan kodenya secara privat.
2. Di komputer yang menjalankan Expo, ubah `.env.local` menjadi `EXPO_PUBLIC_API_URL=https://expo.bimadev.my.id/api/v1` untuk baris URL API, lalu pilih **Reload** di Expo Go. Untuk APK demo, gunakan URL yang sama pada input `api_url` di workflow **Build Android demo APK**.
3. Di HP, buka **Daftar**, masukkan kode, buat nama pengguna dan sandi, lalu masuk. Database baru dimulai tanpa akun dan tanpa data mahasiswa.

### Pembaruan dan cadangan

GitHub Actions membangun kedua image untuk Linux AMD64 dan ARM64. Versi yang lolos uji mendapat tag `latest`. Catat tag commit yang dipakai untuk pemulihan. Untuk versi tertentu, isi `API_IMAGE=ghcr.io/bimadevs/sistem-akademik-api:sha-<commit>` dan `POSTGRES_IMAGE=ghcr.io/bimadevs/sistem-akademik-db:sha-<commit>` di `.env`, memakai SHA lengkap dari workflow yang sama.

Cadangkan database sebelum memperbarui stack yang sudah berisi data. Contoh ini membuat dump kustom dengan izin file privat. Simpan hasilnya di lokasi cadangan yang terpisah dari server dan uji pemulihannya di lingkungan lain.

```sh
umask 077
docker compose exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U postgres -d ubd_academic -Fc' > "akademik-$(date +%Y%m%d-%H%M%S).dump"
docker compose pull
docker compose up -d --wait
```

Volume `postgres_data` berisi data aplikasi. Gunakan `docker compose stop` untuk menghentikan layanan. Perintah `docker compose down -v` menghapus volume database dan datanya. Jika subnet `172.31.253.0/28` bertabrakan dengan jaringan server, ubah subnet dan alamat tetap `tunnel_ip` di `compose.yaml` bersama-sama.

## Kegagalan dan pemulihan

| Gejala | Langkah awal |
| --- | --- |
| API tidak siap | Periksa status proses, koneksi dan TLS PostgreSQL, kredensial runtime, serta status migrasi. |
| 401 berulang | Periksa jam host dan masa berlaku sesi, serta apakah Android memakai URL lingkungan yang benar. Gunakan kode kegagalan tanpa menyalin token. |
| PDF gagal | Periksa perangkat, ukuran dataset, dan tahap pembuatan atau cetak. Gunakan reproduksi fiktif saat mengumpulkan bukti. |
| Rilis backend regresi | Jika skema kompatibel, pulihkan versi backend terakhir yang sehat. Jika perubahan skema menghambat rollback, pilih perbaikan maju atau pemulihan setelah menilai transaksi sejak cadangan. |
| Data harus dipulihkan | Pulihkan dahulu ke database terisolasi dan verifikasi schema, jumlah catatan, serta batasan. Tentukan transaksi yang perlu direkonsiliasi sebelum memindahkan koneksi production. |

Log operasional memuat identitas permintaan, pola rute, status, dan durasi. Riwayat permintaan sensitif serta dataset PDF tidak direkam. Target awal cadangan production adalah harian, dengan uji pemulihan sebelum rilis. Jadwal retensi serta target pemulihan final ditetapkan setelah penyedia database dipilih.
