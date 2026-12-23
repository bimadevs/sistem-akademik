# Akademik UBD

Aplikasi Android untuk pendataan mahasiswa internal Universitas Buddhi Dharma. Petugas menggunakan undangan untuk membuat akun, mengelola data, dan menyiapkan laporan A4. [Spesifikasi](docs/spesifikasi-sistem.md) · [Desain Android](DESIGN.md)

Contoh laporan memakai data fiktif dari PostgreSQL lokal. [PDF contoh](artifacts/Laporan-Mahasiswa-contoh.pdf)

## Mulai development

Siapkan Node.js 24, npm, PostgreSQL lokal, dan perangkat Android atau emulator. Skrip penyiapan database memakai Python 3 dan koneksi admin lokal melalui `psql`. Untuk provisioning manual, atur role PostgreSQL runtime dan role migrasi yang terpisah, lalu isi [.env.example](.env.example) sebagai `.env.local`.

```sh
npm ci
npm --prefix server ci
python3 scripts/setup-db.py
npm --prefix server run migrate
npm --prefix server start
```

Backend membaca `.env.local` dari root. Pengelola membuat undangan dan membagikannya kepada petugas secara privat. Seed opsional menambahkan 54 catatan fiktif untuk menguji pencarian, statistik, dan laporan lebih dari satu halaman.

```sh
npm --prefix server run invite
npm --prefix server run seed
npm start
```

Alamat default emulator adalah `http://10.0.2.2:3001/api/v1`. Untuk perangkat fisik, isi `EXPO_PUBLIC_API_URL` dengan alamat LAN komputer backend beserta `/api/v1`, lalu mulai ulang Metro. Kedua perangkat harus dapat saling menjangkau. Endpoint kesiapan mengembalikan HTTP 204 jika API dan database siap.

## Build APK demo dengan GitHub Actions

Jalankan workflow **Build Android demo APK** dari tab **Actions** di GitHub. Isi `api_url` dengan alamat backend yang bisa dijangkau perangkat Android, termasuk `/api/v1`. Contohnya `http://192.168.1.10:3001/api/v1` jika backend berjalan di jaringan lokal.

Setelah workflow lulus, unduh artefak **Akademik-UBD-demo** yang berisi APK dan checksum SHA-256. Build berjalan di runner GitHub. Profil demo memakai paket `app.sistemakademik.ubd.demo` dan mengizinkan HTTP untuk backend lokal. APK berjalan tanpa Metro. Backend tetap perlu aktif saat demo.

Profil production memakai HTTPS dan paket Android tanpa akhiran `.demo`. [Operasional dan rilis](docs/OPERATIONS.md)

## Deploy dengan Docker dan Cloudflare Tunnel

Satu file Compose menjalankan API, PostgreSQL dengan penyimpanan persisten, dan migrasi otomatis. Image dibangun di GitHub Actions. Setelah `docker compose pull` dan `docker compose up -d --wait`, arahkan tunnel Cloudflare yang sudah Anda kelola ke port lokal yang dipilih melalui `API_HOST_PORT`. URL untuk Expo Go dan APK adalah `https://expo.bimadev.my.id/api/v1`. [Panduan deploy langkah demi langkah](docs/OPERATIONS.md#deploy-dengan-docker-dan-cloudflare-tunnel)

## Pemeriksaan

```sh
npm run lint
npx tsc --noEmit
npm --prefix server run typecheck
npm --prefix server test
```

Uji integrasi memakai database terpisah berakhiran `_test` dan mengganti data fixture di sana. Catat pengujian Android sesuai [matriks QA](docs/TEST-PLAN.md).
