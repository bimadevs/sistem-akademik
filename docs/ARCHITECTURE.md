# Arsitektur

## Konteks dan komponen

```mermaid
flowchart LR
    OP[Pengelola teknis] --> CLI[Perintah backend]
    User[Petugas] --> APP[Android · Expo Router]
    APP -->|REST JSON · HTTPS production| API[Backend API · TypeScript]
    APP --> STORE[Penyimpanan token perangkat]
    APP --> PDF[PDF lokal · cetak atau bagikan]
    CLI --> DB[(PostgreSQL)]
    API --> DB
```

| Komponen | Tanggung jawab |
| --- | --- |
| Android | Alur layar, pemilih galeri, pratinjau foto, umpan balik validasi, pemanggilan API, penyimpanan token, GIF lokal, dan render PDF dari data yang telah dimuat. |
| Backend tunggal | Autentikasi, otorisasi, validasi otoritatif, normalisasi JPEG, transaksi, query, agregasi, dan dataset laporan. |
| PostgreSQL | Sumber data otoritatif, relasi fakultas, batasan unik, konsistensi transaksi, foto privat, dan persistensi sesi. |
| Perintah operasional | Migrasi, pemuatan fakultas, penerbitan undangan, dan seed fiktif untuk demo. |

## Penempatan kode yang direncanakan

| Lokasi | Isi |
| --- | --- |
| `src/app/` | Rute Expo Router, layout publik dan privat, serta tiga tab utama. |
| `src/components/` | Komponen UI yang dipakai ulang, termasuk input, keadaan layar, dan kartu. |
| `src/features/` | Logika layar per fitur, termasuk sesi, pencarian, dan laporan. |
| `src/lib/` | Klien HTTP dan akses penyimpanan sesi. |
| `assets/` | Aset aplikasi, termasuk banner GIF dan versi diam. |
| `server/` | Backend TypeScript, migrasi SQL, perintah operasional, dan pengujian integrasi. |

Usulan teknis backend adalah satu proses Node.js LTS dengan Fastify, driver `pg`, serta migrasi SQL berversi. Pola ini membuat akses transaksi PostgreSQL eksplisit dan memakai bahasa TypeScript di kedua sisi. Versi paket backend dikunci pada awal implementasi. Android memakai Expo SDK 58 dari lockfile proyek.

## Batas kepercayaan

1. Backend memvalidasi input perangkat dan memeriksa sesi pada setiap rute privat. Proteksi rute pada Android mengatur navigasi.
2. Perangkat menyimpan token sesi di penyimpanan aman. Backend menyimpan digest token dan hash kata sandi Argon2id melalui pustaka terpelihara. Log menghindari token, undangan, kata sandi, hash, dan data mahasiswa.
3. Android mengakses API melalui HTTPS. PostgreSQL bawaan Compose memakai soket Unix bersama API dan migrasi, dengan autentikasi password. Koneksi TCP production ke PostgreSQL eksternal memakai TLS terverifikasi. Rahasia koneksi berada pada server.
4. Query memakai parameter terikat. Batasan dan transaksi PostgreSQL menjaga keunikan pada permintaan simultan. Revisi mahasiswa mencegah koreksi dari layar lama menimpa perubahan lebih baru.
5. PDF dibentuk di cache lokal untuk cetak atau berbagi melalui Android. Setelah file disimpan atau dibagikan, salinan di tujuan berada dalam kendali petugas atau penerima.
6. Backend menyimpan foto dan gambar kecil di tabel terpisah dalam transaksi data mahasiswa. Pembacaan memakai sesi aktif, tanpa URL publik atau cache disk gambar di aplikasi. Laporan membaca gambar kecil dari snapshot yang sama dengan identitas mahasiswa.

## Lingkungan

| Aspek | Development | Production |
| --- | --- | --- |
| Aplikasi | Expo Android dengan URL API lokal yang dapat dijangkau perangkat. | Build Android dengan URL API HTTPS. |
| API | Komputer pengembang. | Image Fastify dari GitHub Container Registry. Tunnel yang dikelola operator meneruskan HTTPS `expo.bimadev.my.id` ke port API lokal yang dapat dipilih. |
| Database | PostgreSQL lokal dan seed data fiktif opsional. | PostgreSQL 18 di Compose dengan volume persisten. Opsi database eksternal memakai migrasi yang sama. |

Image memuat CLI dan migrasi SQL sehingga Compose memakai versi yang sama untuk migrasi dan runtime. API menunggu proses migrasi satu kali dengan role terpisah. Compose mempublikasikan API hanya ke `127.0.0.1` pada port pilihan operator. PostgreSQL tetap memakai soket Unix. Fastify mempercayai alamat gateway lokal dan alamat yang disediakan untuk konektor Docker dalam penerusan alamat sumber.

Detail transaksi dan data terdapat di [System Design](SYSTEM-DESIGN.md), kontrak HTTP di [OpenAPI](openapi.yaml), dan prosedur rilis di [Operations](OPERATIONS.md).

## Rujukan implementasi Android

Expo Image menjadi kandidat pemutaran GIF, SecureStore untuk token, Print untuk PDF dan dialog cetak, serta Sharing untuk berbagi PDF lokal. Buktikan durasi GIF, pemenggalan PDF, dan cetak pada build Android. [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) · [Expo Image](https://docs.expo.dev/versions/v58.0.0/sdk/image/) · [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) · [Print](https://docs.expo.dev/versions/v58.0.0/sdk/print/) · [Sharing](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/) · [Protected routes](https://docs.expo.dev/router/advanced/protected/)
