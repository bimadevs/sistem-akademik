# Spesifikasi aplikasi pendataan mahasiswa UBD

**Baseline desain 1.0 · Android · Bahasa Indonesia**

Aplikasi internal ini mendukung tugas kuliah dengan satu alur lengkap dari pendaftaran petugas hingga penyerahan laporan. Cakupan yang disepakati meliputi akun lewat undangan, NIM unik, pencatatan dari basis data kosong, enam pintasan yang berfungsi, banner dari file GIF, dan PDF A4. Development memakai PostgreSQL lokal dan production memakai PostgreSQL eksternal melalui backend.

## Dokumen acuan

| Dokumen | Keputusan yang dicatat |
| --- | --- |
| [Analisis dan perancangan sistem](perancangan/README.md) | Analisis bisnis dan kebutuhan, model OOAD/UML, ERD, rancangan teknis, dan keterlacakan untuk tugas kuliah. |
| [Context dan glosarium](../CONTEXT.md) | Istilah akademik, pelaku, dan arti konsep dalam aplikasi. |
| [PRD](PRD.md) | Tujuan, akses pengguna, ruang lingkup, ID kebutuhan, dan skenario demo. |
| [Architecture](ARCHITECTURE.md) | Diagram sistem, pemisahan tanggung jawab, pilihan teknologi, dan batas kepercayaan. |
| [System Design](SYSTEM-DESIGN.md) | Model PostgreSQL, transaksi, sesi, validasi, dan pembuatan laporan. |
| [UX Specification](UX-SPEC.md) | Peta layar Android, penempatan enam pintasan, dan keadaan layar. |
| [Design System](../DESIGN.md) | Arah visual Android, token, komponen, dan kriteria tinjauan visual. |
| [OpenAPI 3.1](openapi.yaml) | Kontrak endpoint, struktur JSON, dan status HTTP. |
| [ADR 0001](adr/0001-dataset-laporan-dan-pdf-android.md) | Alasan memakai satu dataset untuk pratinjau dan PDF yang dibentuk di Android. |
| [ADR 0002](adr/0002-dukungan-web-same-origin-cookie-dan-pdf-server.md) | Keputusan Web SPA same-origin, sesi cookie `HttpOnly` + CSRF, render PDF server via Chromium, dan streaming unduh APK. |
| [Test Plan](TEST-PLAN.md) | Keterlacakan kebutuhan ke kasus uji dan bukti penerimaan. |
| [Operations](OPERATIONS.md) | Persiapan development, rilis production, pencadangan, dan pemulihan. |
| [Tasks](TASKS.md) | Urutan pengerjaan dan verifikasi tiap bagian. |

## Referensi tugas

- Formulir autentikasi dan pendaftaran. [Login](../assets/login.jpeg)
- Formulir dan daftar mahasiswa. [Data Mahasiswa](../assets/datasiswa.jpeg)
- Beranda dan navigasi utama. [Menu Utama](../assets/menu-utama.jpeg)

## Keputusan yang perlu diverifikasi saat coding

Node.js/Fastify dan driver `pg` merupakan pilihan rancangan backend. Tata letak PDF multipage, GIF dan pengurangan gerakan, serta integrasi cetak harus dibuktikan pada Android. Major PostgreSQL production, lokasi API, dan kebijakan retensi cadangan ditetapkan ketika host tersedia.

Pemeriksaan proyek sebelum implementasi mendapati dua impor CSS yang belum dapat diselesaikan TypeScript dan konfigurasi ESLint yang belum tersedia. Tangani keduanya sebagai bagian penyiapan proyek. Bukti lolos uji aplikasi baru dicatat setelah implementasi.
