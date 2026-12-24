# Rencana implementasi

Urutan berikut menghubungkan peran, kontrak, UI, dan bukti uji. Status implementasi demo dicatat setelah tabel.

| Urutan | Backend dan data | Android | Penerimaan |
| --- | --- | --- | --- |
| 1. Pengelola menyiapkan akses | Siapkan PostgreSQL lokal, migrasi, fakultas awal, pemeriksaan kesiapan, dan pembuatan undangan. | Penyiapan URL API lokal dan verifikasi koneksi perangkat. | Jalankan dari database kosong. Ulangi migrasi pada database yang sudah seskema. |
| 2. Petugas mulai bekerja | Implementasikan daftar, masuk, verifikasi sesi, dan keluar. | Layar Masuk dan Daftar, pemulihan sesi, status loading, dan penanganan error. | QA-01 sampai QA-04. |
| 3. Petugas mendata | Implementasikan daftar, fakultas, tambah, detail, dan koreksi. | Tab Mahasiswa, input, pencarian, filter, serta keadaan kosong dan gagal. | QA-06 sampai QA-09. |
| 4. Petugas menavigasi dan meninjau | Implementasikan statistik. Gunakan daftar dan detail untuk fakultas, riwayat, dan kartu. | GIF asli, versi diam, enam pintasan, kartu, statistik, dan tiga tab. | QA-05, QA-10, QA-13. |
| 5. Petugas menyerahkan laporan | Implementasikan dataset laporan dari satu pembacaan. | Filter, pratinjau, pembentukan PDF, cetak, dan bagikan. | QA-11, QA-12, QA-15. |
| 6. Siapkan demonstrasi dan rilis | Verifikasi kontrak, target latensi, cadangan, dan migrasi lingkungan uji. | Lint, typecheck, uji build Android, dan demonstrasi dari sesi baru. | QA-14, QA-16, dan bukti akhir di rencana pengujian. |
| 7. Petugas mengelola foto mahasiswa | Simpan JPEG privat dengan transaksi dan revisi mahasiswa, lalu sertakan gambar kecil dalam snapshot laporan. | Pemilih galeri, pratinjau draf, siluet, dan foto dari snapshot pada pratinjau serta PDF. | QA-19 dan QA-20. |

Perubahan kebutuhan dicatat lebih dulu di PRD atau dokumen pemiliknya. Jika dampaknya melewati batas Android–API, perbarui kontrak OpenAPI dan skenario penerimaan bersama. Bukti implementasi dicatat pada kasus QA terkait. [Rencana Pengujian](TEST-PLAN.md)

## Verifikasi demo

- Migrasi PostgreSQL 18.7 diterapkan ulang pada database lokal pengujian. Uji integrasi lulus untuk undangan, sesi, NIM ganda, revisi, filter, pagination, statistik, dan snapshot laporan.
- Uji HTTP lokal dengan 1.000 catatan dan lima permintaan paralel mencapai p95 189,1 ms pada pengukuran yang dicatat. Validasi OpenAPI, lint, dan typecheck aplikasi serta backend lulus.
- Emulator Android menjalankan pendaftaran, login ke API, pencarian NIM, buka detail, dan pembentukan PDF. Peralihan ke Beranda setelah login mendapat perbaikan tersendiri dan masuk pemeriksaan APK demo.
- PDF contoh berisi 54 catatan fiktif dari PostgreSQL. Keempat halaman A4 telah diperiksa untuk nomor halaman, header tabel, dan jumlah NIM. [PDF contoh](../artifacts/Laporan-Mahasiswa-contoh.pdf)
- Persiapan production meliputi profil build HTTPS dan panduan operasi. Uji database eksternal, pemulihan cadangan, serta rilis production mengikuti lingkungan production saat tersedia.
- Bukti QA-19 dan QA-20 mencakup akses foto, koreksi serentak, snapshot laporan, serta isi cadangan pada PostgreSQL 18.7. Emulator Android API 31 dengan Expo Go 58.0.7 menjalankan pemilihan, penggantian, dan penghapusan foto, menampilkan foto pada detail dan kartu, serta membuka dialog Cetak dan Bagikan PDF. PDF Android berisi 22 baris dalam dua halaman A4, dengan JPEG tertanam, kepala tabel berulang, dan nomor halaman. PDF uji Chromium berisi 54 baris dengan nama, fakultas, dan NIM panjang.
- QA-21 lulus untuk `v0.1.0`. APK dari GitHub Release cocok dengan checksum, tanda tangan, paket `app.sistemakademik.ubd`, dan `versionCode` 100. APK terpasang pada emulator Android API 31. Layar Masuk pada APK dan Beranda pada pengujian Expo Go dengan API lokal menampilkan versi dan kredit. Tautan kredit membuka situs pengembang. Workflow menerbitkan APK dan kedua image Docker dengan tag yang sama. [Rilis v0.1.0](https://github.com/bimadevs/sistem-akademik/releases/tag/v0.1.0) · [Hasil build](https://github.com/bimadevs/sistem-akademik/actions/runs/51400098197)

## Verifikasi redesign Laporan Universitas

- Lint dan typecheck lulus. Enam uji integrasi lulus pada PostgreSQL lokal terisolasi, termasuk undangan, sesi, simpan dan koreksi, fakultas, statistik, dan snapshot foto (QA-01–04, QA-06–12, QA-14, QA-17, QA-19–20).
- Pada Expo Go dan emulator Android API 31, pendaftaran, masuk, serta pemulihan sesi berhasil. Beranda membuka pencarian dengan fokus pada input. Pencarian yang tidak cocok menampilkan keadaan kosong dan dapat dihapus. Tambah dan Ubah menyimpan mahasiswa fiktif dengan NIM berawalan nol, lalu membuka detail. Fakultas, kartu, riwayat, statistik, serta pratinjau laporan dapat dibuka. Periksaannya mencakup tema gelap, layar 327 dp dengan skala teks 1,35, keyboard, dan rail pada lebar 625 dp (QA-01, QA-03, QA-05–06, QA-09–10, QA-13).
- GIF lokal memiliki 22 bingkai dan durasi 1,11 detik, diputar satu kali menurut metadata, serta mempunyai PNG yang identik dengan bingkai akhir. Beranda diperiksa dengan pengurangan gerakan aktif (QA-05, QA-13).
- PDF semua fakultas berisi 55 NIM unik pada lima halaman A4, foto uji dan siluet, kepala tabel berulang, serta nomor setiap halaman. Filter Sains dan Teknologi menampilkan 36 mahasiswa pada pratinjau dan menghasilkan empat halaman A4 dengan 36 NIM unik. Dialog cetak dan pemilih berbagi Android terbuka. Cetak fisik dan urutan baca TalkBack belum diperiksa (QA-11–13, QA-20).
