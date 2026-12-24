# Rencana pengujian dan penerimaan

## Lingkungan dan data

Jalankan pengujian integrasi pada PostgreSQL lokal dengan migrasi yang sama seperti production. Sediakan satu run dari database tanpa mahasiswa, lalu seed fiktif untuk pencarian, pagination, dan laporan. Uji Android pada emulator dan sekurangnya satu perangkat atau build dengan dialog cetak Android. Catat build, versi Android dan PostgreSQL, serta hasil tiap skenario. Untuk data uji, sertakan NIM berawalan nol, dua nama sama dengan NIM berbeda, nama panjang dan karakter seperti `&`, dua fakultas fiktif, dan cukup baris untuk lebih dari satu halaman PDF.

## Matriks keterlacakan

| Kasus | Kebutuhan | Cara menguji dan hasil lulus |
| --- | --- | --- |
| QA-01 | FR-01, NFR-01 | Buat satu undangan dan daftar. Percobaan ulang dan kode kedaluwarsa ditolak. Kirim dua pendaftaran serentak dengan kode sama dan nama berbeda, lalu verifikasi hanya satu akun dipersist. |
| QA-02 | FR-01 | Gunakan kode valid dengan nama pengguna yang sudah ada. Registrasi gagal dan kode tetap dapat dipakai dengan nama lain. |
| QA-03 | FR-02, NFR-02 | Masuk, restart aplikasi, dan verifikasi sesi aktif dipulihkan. Keluar, ulang permintaan dengan token lama, dan verifikasi `401` serta layar Masuk. Jalankan hal yang sama untuk token kedaluwarsa dan deep link privat. |
| QA-04 | FR-02, NFR-02 | Coba operasi baca dan tulis privat tanpa token. Semua wajib ditolak. Uji login berulang hingga `429` dengan `Retry-After`. Pastikan log tidak memuat kredensial atau data mahasiswa. |
| QA-05 | FR-03, NFR-03 | Dari Beranda, verifikasi file `.gif` dibundel, mempunyai lebih dari satu bingkai, serta diputar pada Android. Aktifkan pengurangan gerakan dan periksa versi diam. Sentuh keenam pintasan serta ketiga tab dan verifikasi tujuan masing-masing. Ketuk Cari nama atau NIM dan pastikan tab Mahasiswa terbuka dengan input pencarian terfokus. |
| QA-06 | FR-04, FR-05, NFR-01 | Simpan mahasiswa dengan NIM `002026010001`. Tutup dan buka aplikasi, cari `2601`, dan pilih mahasiswa. NIM tetap lengkap. Cari nama dengan kapitalisasi berbeda dan verifikasi hasil sesuai. |
| QA-07 | FR-05, NFR-01 | Simpan NIM sama dari dua klien, verifikasi satu `201`, satu `409`, dan satu baris. Uji fakultas yang tidak valid, input kosong, dan gender di luar pilihan. Semua gagal tanpa membuat catatan. |
| QA-08 | FR-05, NFR-01 | Buka detail yang sama di dua klien. Simpan koreksi dari klien pertama. Simpan dari klien kedua dengan revisi lama dan verifikasi `409 STALE_REVISION`, input tetap tersedia, dan koreksi pertama bertahan. |
| QA-09 | FR-04, FR-06, FR-08 | Isi lebih dari satu halaman. Uji filter fakultas dan pencarian bersama. Ubah kueri saat permintaan awal belum selesai. Verifikasi hasil terbaru menang dan waktu pencatatan tetap setelah koreksi. |
| QA-10 | FR-07, FR-09 | Verifikasi kartu cocok dengan detail, lalu bandingkan statistik dengan data uji. Jumlah per fakultas dan per jenis kelamin masing-masing berjumlah sama dengan total. Setelah menambah data, muat ulang dan periksa perubahan. |
| QA-11 | FR-10, NFR-06 | Buat laporan semua fakultas dan satu fakultas. Bandingkan jumlah, nama/NIM, nilai jenis kelamin, dan fakultas antara pratinjau dan PDF. Periksa A4, kop dan logo UBD, tanggal pembuatan, nomor halaman, header berulang, teks panjang, dan karakter `&`. |
| QA-12 | FR-10, NFR-06 | Ubah data di klien kedua setelah pratinjau dibuat. Ekspor dataset aktif, lalu ganti filter. PDF pertama tetap cocok dengan pratinjau awal. PDF berikutnya mengikuti filter baru. Verifikasi dialog cetak dan alur simpan PDF. |
| QA-13 | NFR-03 | Gunakan TalkBack, font besar, dan perangkat dengan lebar kecil. Ganti mode terang dan gelap Android dan pastikan aplikasi mengikutinya. Periksa logo, urutan fokus, label ikon, keterbacaan error, dan tombol Simpan ketika keyboard terbuka. |
| QA-14 | NFR-04 | Jalankan beban baca sesuai profil PRD, catat p95, dan periksa respons daftar serta konfigurasi indeks. |
| QA-15 | NFR-05 | Putuskan jaringan saat membuka daftar, menyimpan, atau membuat laporan. Cuplikan yang sudah dimuat atau isian bertahan sesuai layar. Verifikasi keadaan kosong terpisah, serta prosedur memeriksa simpan yang statusnya belum diketahui. |
| QA-16 | FR-11 | Uji stack Docker dari volume kosong. Verifikasi migrasi otomatis, readiness `204`, akun pertama, dan login melalui port loopback pilihan setelah database dibuat ulang dengan volume yang sama. Pastikan PostgreSQL tidak mempublikasikan port dan Compose dapat dimulai tanpa token tunnel. Uji TLS untuk konfigurasi database eksternal dan pemulihan cadangan di lingkungan uji. Setelah deployment, uji HTTPS dan login Android melalui tunnel. |
| QA-17 | FR-05, FR-06, NFR-01, NFR-02 | Pilih fakultas dari satu opsi dan beberapa opsi di Tambah dan Ubah mahasiswa. Buat fakultas melalui layar Fakultas, lalu pilih fakultas baru di formulir dan simpan mahasiswa. Verifikasi API menolak akses tanpa sesi, nama kosong, dan satu dari dua permintaan serentak dengan nama sama. |
| QA-18 | FR-05, NFR-05 | Ubah formulir mahasiswa lalu uji tombol Kembali di aplikasi dan Back Android. Pilih Kembali ke formulir dan periksa isian. Ulangi dan pilih Buang. Layar sebelumnya harus terbuka setelah satu konfirmasi dan tanpa menyimpan draf. Formulir kosong dapat ditutup langsung. |
| QA-19 | FR-12, NFR-02, NFR-05 | Buka mahasiswa tanpa foto, pilih foto dari galeri, batalkan pemilih, simpan, ganti, lalu hapus. Verifikasi pratinjau draf, konfirmasi buang, siluet, dan avatar pada daftar, riwayat, detail, serta kartu. Tolak berkas invalid atau terlalu besar tanpa menyimpan perubahan. Uji akses foto tanpa sesi, sesi kedaluwarsa dan dicabut, serta dua koreksi serentak dengan revisi sama. |
| QA-20 | FR-10, FR-12, NFR-06 | Buat snapshot berisi foto dan siluet, lalu ubah foto dari klien lain. Bandingkan pratinjau dan PDF dari snapshot awal. Uji foto per fakultas, laporan multipage dengan nama dan NIM panjang, kepala tabel dan footer, serta Cetak dan Bagikan PDF di Android. |
| QA-21 | FR-13 | Verifikasi layar Masuk dan Beranda menampilkan versi manifest serta tautan kredit. Cocokkan paket, versi, dan kode build APK dengan tag; verifikasi tanda tangan, unduh kedua aset GitHub Release, periksa checksum, dan periksa tag kedua image Docker. |
| QA-22 | FR-06, NFR-01, NFR-02 | Ubah nama fakultas, tolak nama ganda (`409`), hapus fakultas kosong (`204`), tolak hapus fakultas yang masih berisi mahasiswa tanpa tujuan (`409 FACULTY_IN_USE`), tolak tujuan sama (`400`), lalu hapus dengan `reassignToFacultyId` dan verifikasi mahasiswa pindah secara atomik dengan `revision` bertambah serta statistik ikut diperbarui. |

## Bukti penerimaan

- Catat hasil lint, typecheck, uji kontrak HTTP, dan uji integrasi untuk build yang dikumpulkan.
- Lampirkan bukti Android untuk login, beranda GIF, daftar/detail, serta pilihan cetak. Sertakan PDF demonstrasi berisi data fiktif.
- Catat kasus yang gagal atau belum diuji dengan sumber masalah dan dampaknya. Status lulus membutuhkan hasil pengujian aktual.
