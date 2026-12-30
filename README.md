<div align="center">

<img src="assets/images/ubd-emblem.png" alt="Logo Universitas Buddhi Dharma" width="88" />

# Akademik UBD

**Aplikasi Android internal untuk pendataan mahasiswa, manajemen fakultas, dan pelaporan A4 Universitas Buddhi Dharma.**

Dibangun dengan Expo SDK 58 & React Native 0.88 bergaya desain terinspirasi Apple dengan animasi *fluid spring*, didukung backend Fastify 5 + PostgreSQL dan ekspor PDF A4 multi-halaman.

<p>
  <a href="https://github.com/bimadevs/sistem-akademik/releases/latest">
    <img src="https://img.shields.io/github/v/release/bimadevs/sistem-akademik?style=flat-square&color=0071E3&label=Release" alt="Latest Release" />
  </a>
  <a href="https://github.com/bimadevs/sistem-akademik/actions/workflows/android-apk.yml">
    <img src="https://github.com/bimadevs/sistem-akademik/actions/workflows/android-apk.yml/badge.svg" alt="Android APK CI" />
  </a>
  <a href="https://github.com/bimadevs/sistem-akademik/actions/workflows/api-image.yml">
    <img src="https://github.com/bimadevs/sistem-akademik/actions/workflows/api-image.yml/badge.svg" alt="Docker Stack CI" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Expo-~58.1-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo 58" />
  <img src="https://img.shields.io/badge/React_Native-0.88-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/Fastify-5-000000?style=flat-square&logo=fastify&logoColor=white" alt="Fastify 5" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-4B5563?style=flat-square" alt="MIT License" />
  </a>
</p>

<p>
  <a href="#pemodelan-uml--perancangan-sistem">Diagram UML</a>
  &nbsp;&middot;&nbsp;
  <a href="docs/perancangan/README.md">Dokumen APSI</a>
  &nbsp;&middot;&nbsp;
  <a href="docs/perancangan/Perancangan-Sistem-Akademik-UBD.pdf">PDF Perancangan</a>
  &nbsp;&middot;&nbsp;
  <a href="#pratinjau-aplikasi">Pratinjau</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/bimadevs/sistem-akademik/releases/latest">Unduh APK Terbaru</a>
  &nbsp;&middot;&nbsp;
  <a href="artifacts/Laporan-Mahasiswa-contoh.pdf">Contoh PDF A4</a>
  &nbsp;&middot;&nbsp;
  <a href="docs/spesifikasi-sistem.md">Spesifikasi</a>
  &nbsp;&middot;&nbsp;
  <a href="docs/OPERATIONS.md">Operasional</a>
</p>

<br />

</div>

---

## Pratinjau Aplikasi

Tangkapan layar asli dari aplikasi Android **Akademik UBD** yang menampilkan tema terang/gelap adaptif serta alur utama pendataan dan pelaporan.

<div align="center">
<table>
  <tr>
    <td align="center" valign="top">
      <img src="assets/screenshots/beranda-dark.jpeg" alt="Beranda Akademik UBD (Dark Mode)" width="230" /><br />
      <strong>Beranda (Dark Mode)</strong><br />
      <sub>Hero KPI, pencarian &amp; pintasan Bento</sub>
    </td>
    <td align="center" valign="top">
      <img src="assets/screenshots/beranda-light.jpeg" alt="Beranda Akademik UBD (Light Mode)" width="230" /><br />
      <strong>Beranda (Light Mode)</strong><br />
      <sub>Tema adaptif Silver-Blue &amp; tekstur latar</sub>
    </td>
    <td align="center" valign="top">
      <img src="assets/screenshots/data-mahasiswa.jpeg" alt="Daftar Data Mahasiswa" width="230" /><br />
      <strong>Data Mahasiswa</strong><br />
      <sub>Pencarian NIM/nama, sortir &amp; filter</sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="assets/screenshots/kartu-mahasiswa.jpeg" alt="Kartu Mahasiswa Digital" width="230" /><br />
      <strong>Kartu Mahasiswa</strong><br />
      <sub>ID digital interaktif dua sisi</sub>
    </td>
    <td align="center" valign="top">
      <img src="assets/screenshots/fakultas.jpeg" alt="Halaman Kelola Fakultas" width="230" /><br />
      <strong>Kelola Fakultas</strong><br />
      <sub>Tambah, ubah nama &amp; hapus transaksional</sub>
    </td>
    <td align="center" valign="top">
      <img src="assets/screenshots/laporan.jpeg" alt="Pratinjau Laporan PDF A4" width="230" /><br />
      <strong>Laporan PDF A4</strong><br />
      <sub>Pratinjau snapshot tunggal siap cetak</sub>
    </td>
  </tr>
</table>
</div>

## Pemodelan UML & Perancangan Sistem

Proyek ini disusun untuk tugas mata kuliah **Analisis dan Perancangan Sistem Informasi (APSI)** di Universitas Buddhi Dharma. Seluruh model OOAD & UML dirancang konsisten terhadap implementasi `v0.3.1`—mulai dari analisis bisnis, kerangka IPO, kebutuhan fungsional/non-fungsional, *noun analysis*, desain basis data PostgreSQL, hingga antarmuka Android.

- **[Dokumen Lengkap APSI (IPO, FR/NFR, Tabel Use Case, Class, ERD, DDL, Arsitektur & GUI)](docs/perancangan/README.md)** — dilengkapi kode **PlantUML** & **Mermaid.js** inline.
- **[Dokumen Perancangan Siap Cetak (PDF)](docs/perancangan/Perancangan-Sistem-Akademik-UBD.pdf)** — rangkuman siap presentasi/pengumpulan.

### Use Case Diagram

![Use Case Diagram Akademik UBD](docs/perancangan/diagram/use-case.svg)

[Tabel Dokumentasi UC-01 s.d. UC-20](docs/perancangan/README.md#dokumentasi-setiap-use-case) &middot; [Sumber PlantUML](docs/perancangan/diagram/use-case.puml)

### Class Diagram

![Class Diagram Akademik UBD](docs/perancangan/diagram/class.svg)

[Analisis Kata Benda & Relasi Kelas](docs/perancangan/README.md#23-analisis-kata-benda-dan-class-diagram) &middot; [Sumber PlantUML](docs/perancangan/diagram/class.puml)

### Entity Relationship Diagram (ERD)

![ERD PostgreSQL Akademik UBD](docs/perancangan/diagram/erd.svg)

| Relasi Tabel | Kardinalitas | Kunci Asing (FK) |
| --- | --- | --- |
| `faculties` → `students` | **One-to-Many (1:N)** | `students.faculty_id` (`ON DELETE RESTRICT`) |
| `students` → `student_photos` | **One-to-One opsional (1:0..1)** | `student_photos.student_id` (`PK, FK`, `ON DELETE CASCADE`) |
| `staff_accounts` → `staff_photos` | **One-to-One opsional (1:0..1)** | `staff_photos.staff_id` (`PK, FK`, `ON DELETE CASCADE`) |
| `staff_accounts` → `staff_sessions` | **One-to-Many (1:N)** | `staff_sessions.staff_id` (`ON DELETE NO ACTION`) |
| `staff_accounts` → `staff_invitations` | **One-to-Many opsional (0..1:N)** | `staff_invitations.used_by` (`NULL`, `ON DELETE NO ACTION`) |

<sub>Catatan: Relasi <strong>Many-to-Many (M:N)</strong> tidak digunakan pada skema ini karena setiap mahasiswa hanya terdaftar pada satu fakultas, sementara fitur seperti KRS/mata kuliah berada di luar cakupan aplikasi.</sub>

[Struktur Tabel & Indeks PostgreSQL](docs/perancangan/README.md#31-desain-basis-data) &middot; [Sumber PlantUML](docs/perancangan/diagram/erd.puml)

### Activity Diagram (Swimlane — 5 Alur Utama)

<details open>
<summary><strong>AD-03 — Hapus Fakultas &amp; Pemindahan Mahasiswa</strong> (transaksi atomik &amp; <em>fork/join</em> invalidasi cache)</summary>

<br />

![Activity Diagram AD-03 Hapus Fakultas dan Pindahkan Mahasiswa](docs/perancangan/diagram/ad-03-fakultas.svg)

[Sumber PlantUML](docs/perancangan/diagram/ad-03-fakultas.puml) &middot; [Penjelasan AD-03](docs/perancangan/README.md#ad-03--hapus-fakultas-dan-pindahkan-mahasiswa-uc-12-uc-13)

</details>

<details>
<summary><strong>AD-01 — Penerbitan Undangan, Pendaftaran &amp; Login</strong> (UC-02–04)</summary>

<br />

![Activity Diagram AD-01 Akses](docs/perancangan/diagram/ad-01-akses.svg)

[Sumber PlantUML](docs/perancangan/diagram/ad-01-akses.puml)

</details>

<details>
<summary><strong>AD-02 — Tambah &amp; Koreksi Data Mahasiswa</strong> (UC-10, UC-11, UC-20)</summary>

<br />

![Activity Diagram AD-02 Pendataan](docs/perancangan/diagram/ad-02-pendataan.svg)

[Sumber PlantUML](docs/perancangan/diagram/ad-02-pendataan.puml)

</details>

<details>
<summary><strong>AD-04 — Pratinjau, Pembuatan &amp; Distribusi PDF A4</strong> (UC-17–19)</summary>

<br />

![Activity Diagram AD-04 Laporan](docs/perancangan/diagram/ad-04-laporan.svg)

[Sumber PlantUML](docs/perancangan/diagram/ad-04-laporan.puml)

</details>

<details>
<summary><strong>AD-05 — Ubah Kata Sandi &amp; Cabut Sesi Lain</strong> (UC-07)</summary>

<br />

![Activity Diagram AD-05 Profil](docs/perancangan/diagram/ad-05-profil.svg)

[Sumber PlantUML](docs/perancangan/diagram/ad-05-profil.puml)

</details>

<details>
<summary><strong>Arsitektur Sistem (Client–Server PlantUML)</strong></summary>

<br />

![Arsitektur Client-Server Akademik UBD](docs/perancangan/diagram/arsitektur.svg)

[Sumber PlantUML](docs/perancangan/diagram/arsitektur.puml) &middot; [Pemetaan Endpoint](docs/perancangan/README.md#32-arsitektur-sistem-dan-kontrak-antarlapisan)

</details>

### Flowchart Alur Aplikasi (End-to-End)

![Flowchart Alur Aplikasi Akademik UBD](docs/perancangan/diagram/flowchart-alur-aplikasi.svg)

<sub>Simbol standar <strong>ANSI/ISO</strong>: Oval = Mulai/Selesai &middot; Jajargenjang = Input/Output &middot; Persegi = Proses &middot; Belah Ketupat = Keputusan &middot; Silinder = Basis Data PostgreSQL</sub>

[Penjelasan, Legenda & Kode Mermaid](docs/perancangan/README.md#25-flowchart-alur-aplikasi-end-to-end) &middot; [Sumber Mermaid (.mmd)](docs/perancangan/diagram/flowchart-alur-aplikasi.mmd)

## Fitur Utama

| Kemampuan | Detail |
| --- | --- |
| **Autentikasi & Undangan Petugas** | Pendaftaran akun berbasis kode undangan privat sekali pakai, hashing kata sandi `Argon2`, penyimpanan token sesi aman di `expo-secure-store`, pemulihan sesi otomatis, serta pembatasan laju (*rate limiting*). |
| **Pendataan & Pencarian Mahasiswa** | Pencarian berdasarkan nama atau NIM unik, filter per fakultas, unggah & kompresi foto opsional di server (`sharp`), proteksi konflik pembaruan berbasis `revision`, dan **Kartu Mahasiswa** digital interaktif. |
| **Manajemen Fakultas Transaksional** | Tambah, ubah nama, dan hapus fakultas dengan penjagaan `ON DELETE RESTRICT`. Jika fakultas masih memiliki mahasiswa, penghapusan memindahkan seluruh mahasiswa ke fakultas tujuan secara atomik dalam satu transaksi PostgreSQL. |
| **Statistik & Riwayat Pendataan** | Ringkasan KPI (total mahasiswa, fakultas, dan rasio Pria/Wanita) serta daftar pencatatan terbaru yang disinkronkan melalui TanStack Query. |
| **Pratinjau & Laporan PDF A4** | Satu snapshot dataset untuk pratinjau layar dan dokumen PDF A4 multi-halaman (`expo-print` & `expo-sharing`) lengkap dengan foto atau siluet — lihat [Laporan-Mahasiswa-contoh.pdf](artifacts/Laporan-Mahasiswa-contoh.pdf). |
| **Desain & Aksesibilitas** | Sistem desain terinspirasi Apple ([DESIGN.md](DESIGN.md)) dengan mode terang/gelap adaptif, tekstur latar halus, *Floating Dock* beranimasi *fluid spring*, label TalkBack, target sentuh `≥ 48 dp`, dan kepatuhan `ReduceMotion.System`. |

## Arsitektur

```mermaid
flowchart LR
  Android["Android App\n(Expo Router · Reanimated · TanStack Query · PDF A4)"]
  Edge["HTTPS / Cloudflare Tunnel"]
  API["Fastify 5 API\n(ubd_academic_runtime)"]
  DB[("PostgreSQL\n(ubd_academic)")]
  Migrate["Migrator Container\n(ubd_academic_migrator)"]

  Android -->|"REST JSON /api/v1"| Edge
  Edge -->|"Reverse Proxy"| API
  API -->|"Unix Socket\n(network_mode: none)"| DB
  Migrate -->|"Skema & grant-runtime.sql"| DB
```

### Stack Teknologi

| Lapisan | Teknologi | Keterangan |
| --- | --- | --- |
| **Mobile Android** | Expo `~58.1`, React Native `0.88`, React `19.3`, Expo Router `~58.1`, Reanimated `4.7`, TanStack Query `5`, `@expo/ui` | Navigasi berbasis file, *Floating Dock*, `expo-print`, `expo-secure-store`, dan `reactCompiler` |
| **Backend API** | Node.js `24+`, Fastify `5`, TypeScript `6`, Zod `4`, `@node-rs/argon2`, `sharp`, `pg` | Validasi ketat di server, autentikasi sesi, pemrosesan foto, dan transaksi atomik |
| **Database** | PostgreSQL | Pemisahan role `ubd_academic_runtime` dan `ubd_academic_migrator` dengan kendala relasional penuh |
| **Delivery & CI/CD** | GitHub Actions, Docker Compose, Cloudflare Tunnel | Build signed APK, image Docker multi-arsitektur GHCR (`linux/amd64`, `linux/arm64`), dan rilis otomatis |

## Struktur Repositori

```text
sistem-akademik/
├── .github/workflows/   # Pipeline build APK, rilis GitHub, dan image Docker GHCR
├── artifacts/           # Contoh laporan PDF A4 (data fiktif)
├── assets/              # Logo UBD, banner, tekstur latar, dan screenshot pratinjau
├── deploy/
│   └── compose.yaml     # Stack produksi API + PostgreSQL + migrasi otomatis
├── docs/                # PRD, Arsitektur, System Design, UX, ADR, QA, OpenAPI, Operasi
├── scripts/             # Utilitas setup DB lokal, generator banner, dan validasi rilis
├── server/
│   ├── deployment/      # Script grant hak akses role runtime PostgreSQL
│   ├── migrations/      # Migrasi skema PostgreSQL berurutan
│   ├── src/             # Aplikasi Fastify, auth, mahasiswa, foto, dan operasi CLI
│   └── test/            # Uji integrasi API & database (_test)
└── src/
    ├── app/             # Rute & layout Expo Router (tab, stack, kartu, detail)
    ├── components/      # Tema, komponen UI, kontrol pilihan, dan primitif animasi
    ├── features/        # Modul layar autentikasi, beranda, mahasiswa, dan laporan
    └── lib/             # Klien API, sesi, format, dan generator HTML laporan A4
```

## Mulai Development

### Prasyarat

- Node.js `24+` dan `npm`
- PostgreSQL lokal
- Python 3 dan `psql` (untuk skrip penyiapan database otomatis)
- Perangkat Android fisik atau emulator

### Instalasi & Menjalankan Backend

Untuk provisioning manual dengan role runtime dan migrasi yang terpisah, salin [.env.example](.env.example) menjadi `.env.local` terlebih dahulu lalu sesuaikan nilainya.

```sh
npm ci
npm --prefix server ci
python3 scripts/setup-db.py
npm --prefix server run migrate
npm --prefix server start
```

Backend membaca `.env.local` dari root repositori.

### Undangan Petugas, Data Fiktif & Expo

```sh
npm --prefix server run invite
npm --prefix server run seed
npm start
```

- `invite` membuat kode undangan baru untuk dibagikan secara privat kepada calon petugas.
- `seed` menambahkan 54 data mahasiswa fiktif (opsional) untuk menguji pencarian, statistik, dan laporan PDF multi-halaman.

> [!TIP]
> Alamat backend default untuk **emulator Android** adalah `http://10.0.2.2:3001/api/v1`. Untuk **perangkat fisik**, atur `EXPO_PUBLIC_API_URL` ke alamat LAN komputer backend beserta `/api/v1`, lalu mulai ulang Metro. Endpoint `GET /api/v1/health/ready` mengembalikan `HTTP 204` saat API dan PostgreSQL siap.

## Deploy & Rilis

### Docker Compose & Cloudflare Tunnel

File [deploy/compose.yaml](deploy/compose.yaml) menjalankan tiga layanan terintegrasi:

- **`db`** (`ghcr.io/bimadevs/sistem-akademik-db`) — PostgreSQL dengan penyimpanan persisten dan akses **Unix socket** (`network_mode: none`, tanpa eksposur port jaringan).
- **`migrate`** — menjalankan migrasi skema dan `deployment/grant-runtime.sql` secara otomatis sebelum API aktif.
- **`api`** (`ghcr.io/bimadevs/sistem-akademik-api`) — mengekspos port loopback lokal (`API_HOST_PORT`, default `43001`) untuk diarahkan ke Cloudflare Tunnel.

```sh
docker compose pull
docker compose up -d --wait
```

Arahkan Cloudflare Tunnel ke port lokal `API_HOST_PORT`. URL produksi untuk aplikasi adalah `https://expo.bimadev.my.id/api/v1`. Lihat panduan lengkap di [Operasional — Deploy dengan Docker dan Cloudflare Tunnel](docs/OPERATIONS.md#deploy-dengan-docker-dan-cloudflare-tunnel).

### Build APK via GitHub Actions

- **Rilis Production**: Push tag beranotasi `vMAJOR.MINOR.PATCH` pada commit `master` untuk memicu workflow **Build Android APK and publish release**. Pipeline memvalidasi kesesuaian versi & `expo.android.versionCode` melalui `scripts/check-release.mjs`, membangun signed APK (`app.sistemakademik.ubd`, HTTPS), mempublikasikan image Docker berversi ke GHCR, lalu menerbitkan GitHub Release berisi APK dan checksum `.sha256`.
- **Build APK Demo**: Jalankan workflow **Build Android APK and publish release** secara manual (`workflow_dispatch`) dari tab **Actions** dengan mengisi input `api_url` beserta `/api/v1` (contoh: `http://192.168.1.10:3001/api/v1`). Setelah lulus, unduh artefak **Akademik-UBD-demo** (`app.sistemakademik.ubd.demo`, mengizinkan HTTP lokal dan berjalan tanpa Metro).

<details>
<summary>Ringkasan Endpoint API (OpenAPI 3.1)</summary>

Base path: `/api/v1` — kontrak skema lengkap tersedia di [docs/openapi.yaml](docs/openapi.yaml).

| Grup | Endpoint | Deskripsi |
| --- | --- | --- |
| **Kesehatan** | `GET /health/ready` | Cek kesiapan API dan koneksi PostgreSQL (`204` / `503`) |
| **Autentikasi** | `POST /auth/register`, `POST /auth/login`, `GET /auth/session`, `POST /auth/logout` | Pendaftaran undangan, login, pemeriksaan sesi aktif, dan logout |
| **Profil** | `GET /profile`, `PATCH /profile`, `GET /profile/photo`, `POST /profile/password` | Profil petugas, unggah/hapus foto profil, dan ubah kata sandi (mencabut sesi lain) |
| **Fakultas** | `GET /faculties`, `POST /faculties`, `PATCH /faculties/{id}`, `DELETE /faculties/{id}` | Daftar, tambah, ubah nama, dan hapus fakultas (mendukung pemindahan mahasiswa atomik) |
| **Mahasiswa** | `GET /students`, `POST /students`, `GET /students/{id}`, `PATCH /students/{id}`, `GET /students/{id}/photo` | Pencarian & paginasi, tambah/koreksi dengan `revision` (foto dikirim via `photoBase64` pada `POST`/`PATCH`), dan baca foto |
| **Statistik & Laporan** | `GET /students/statistics`, `GET /reports/students` | Agregasi KPI serta snapshot dataset tunggal untuk pratinjau dan PDF A4 |

</details>

## Pemeriksaan

```sh
npm run lint
npx tsc --noEmit
npm --prefix server run typecheck
npm --prefix server test
```

Uji integrasi dijalankan terhadap database terpisah berakhiran `_test` dan akan memperbarui data fixture di sana. Catat bukti verifikasi perangkat Android sesuai [Matriks QA](docs/TEST-PLAN.md).

## Dokumentasi

| Dokumen | Cakupan |
| --- | --- |
| [Analisis & Perancangan Sistem (APSI / UML)](docs/perancangan/README.md) | Pemetaan IPO, FR/NFR, Use Case + tabel, Activity, Class, ERD, Flowchart, DDL, Arsitektur & GUI |
| [Dokumen Perancangan (PDF)](docs/perancangan/Perancangan-Sistem-Akademik-UBD.pdf) | Versi PDF siap cetak/presentasi dari dokumen APSI & seluruh diagram UML |
| [Spesifikasi Sistem](docs/spesifikasi-sistem.md) | Indeks paket spesifikasi dan keputusan desain |
| [Context & Glosarium](CONTEXT.md) | Istilah akademik, peran petugas, dan bahasa domain |
| [Product Summary](PRODUCT.md) | Ringkasan tujuan, batasan, komitmen merek, dan aksesibilitas |
| [PRD](docs/PRD.md) | Kebutuhan produk, hak akses, ruang lingkup, dan skenario demo |
| [Architecture](docs/ARCHITECTURE.md) | Diagram sistem, kepemilikan komponen, dan batas kepercayaan |
| [System Design](docs/SYSTEM-DESIGN.md) | Model PostgreSQL, aturan transaksi, sesi, dan alur laporan |
| [UX Specification](docs/UX-SPEC.md) | Peta layar Android, navigasi, dan keadaan interaksi |
| [Design System](DESIGN.md) | Arah visual, token warna terang/gelap, komponen, dan motion |
| [OpenAPI 3.1](docs/openapi.yaml) | Kontrak endpoint, validasi request/response, dan kode HTTP |
| [ADR 0001](docs/adr/0001-dataset-laporan-dan-pdf-android.md) | Keputusan dataset tunggal untuk pratinjau dan PDF Android |
| [Test Plan](docs/TEST-PLAN.md) | Keterlacakan kebutuhan ke kasus uji dan matriks QA |
| [Operations](docs/OPERATIONS.md) | Setup lokal, deploy Docker/Tunnel, backup, dan prosedur rilis |
| [Tasks](docs/TASKS.md) | Daftar pekerjaan dan pelacakan verifikasi |

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
