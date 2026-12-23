# Operasional dan rilis

## Menyiapkan development

1. Instal dependensi Android dari lockfile proyek. Siapkan Node.js LTS yang disepakati untuk backend dan PostgreSQL lokal dengan major yang sama seperti target production.
2. Buat database development dan akun koneksi khusus backend. Jalankan migrasi terurut. Muat fakultas awal Sains dan Teknologi. Seed mahasiswa fiktif tersedia untuk demonstrasi dan pengujian terpisah dari data awal.
3. Jalankan API lokal dan periksa `GET /api/v1/health/ready`. Pengelola membuat undangan satu kali, lalu mendaftarkan petugas menggunakan aplikasi.
4. Atur `EXPO_PUBLIC_API_URL` ke URL dasar yang dapat dijangkau emulator atau perangkat. Jalankan Android dan uji dari sesi baru. Simpan alamat emulator dan perangkat sebagai petunjuk pengujian lokal karena cara menjangkaunya bergantung pada jaringan penguji.

| Konfigurasi yang direncanakan | Pemilik | Isi |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Android | URL publik atau lokal API beserta `/api/v1`. Konfigurasi build dianggap dapat dibaca pemakai aplikasi. |
| `DATABASE_URL` | Backend | Koneksi runtime berhak minimum. Diberikan melalui lingkungan server. |
| `MIGRATION_DATABASE_URL` | Proses migrasi | Koneksi dengan izin perubahan skema yang dipakai saat deployment. |
| CA PostgreSQL | Host backend | Sertifikat CA yang diperlukan untuk memverifikasi server database eksternal. |

Nama konfigurasi backend merupakan rancangan. Operator mencatat perintah final, versi PostgreSQL, lokasi API, dan kebijakan cadangan saat menetapkan lingkungan.

## Urutan rilis production

1. Siapkan API HTTPS dan PostgreSQL eksternal. Batasi akses PostgreSQL dari host yang diotorisasi. Verifikasi koneksi, izin runtime, dan sertifikat.
2. Ambil cadangan sebelum migrasi pada database berisi data. Jalankan migrasi terurut. Periksa kesiapan API dan jalankan smoke test menggunakan akun uji dan data fiktif di lingkungan uji.
3. Build Android dengan URL API production setelah versi SDK, dependensi, GIF, dan lembar uji cetak diverifikasi. Jalankan smoke test tanpa membuat data demo di production.
4. Catat versi aplikasi, backend, migrasi, serta hasil uji. Pantau error HTTP, latensi, koneksi PostgreSQL, dan hasil cadangan.

## Kegagalan dan pemulihan

| Gejala | Langkah awal |
| --- | --- |
| API tidak siap | Periksa status proses, koneksi dan TLS PostgreSQL, kredensial runtime, serta status migrasi. |
| 401 berulang | Periksa jam host dan masa berlaku sesi, serta apakah Android memakai URL lingkungan yang benar. Gunakan kode kegagalan tanpa menyalin token. |
| PDF gagal | Periksa perangkat, ukuran dataset, dan tahap pembuatan atau cetak. Gunakan reproduksi fiktif saat mengumpulkan bukti. |
| Rilis backend regresi | Jika skema kompatibel, pulihkan versi backend terakhir yang sehat. Jika perubahan skema menghambat rollback, pilih perbaikan maju atau pemulihan setelah menilai transaksi sejak cadangan. |
| Data harus dipulihkan | Pulihkan dahulu ke database terisolasi dan verifikasi schema, jumlah catatan, serta batasan. Tentukan transaksi yang perlu direkonsiliasi sebelum memindahkan koneksi production. |

Log operasional memuat identitas permintaan, pola rute, status, dan durasi. Riwayat permintaan sensitif serta dataset PDF tidak direkam. Target awal cadangan production adalah harian, dengan uji pemulihan sebelum rilis. Jadwal retensi serta target pemulihan final ditetapkan setelah penyedia database dipilih.
