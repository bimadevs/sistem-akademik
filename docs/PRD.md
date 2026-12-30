# PRD — Aplikasi Pendataan Mahasiswa UBD

**Versi 1.0 · Baseline untuk implementasi**  
**Platform** Android & Web (browser desktop/mobile) · **Bahasa antarmuka** Indonesia · **Konteks** tugas kuliah

## Sasaran

Petugas memerlukan satu alur dari pencatatan identitas mahasiswa sampai laporan yang bisa diserahkan. Aplikasi membuktikan alur itu melalui Android dan PostgreSQL, mulai dari basis data tanpa data mahasiswa. Dosen dapat menilai kesesuaian dengan tiga referensi melalui skenario demonstrasi yang dapat diulang.

Rilis berhasil jika petugas dapat mendaftar dari undangan, mencatat mahasiswa, menemukan catatan setelah aplikasi dibuka kembali, menavigasi enam fitur beranda, dan mencetak, menyimpan, atau mengunduh laporan PDF melalui aplikasi Android maupun browser. Demo memakai data fiktif.

## Pengguna dan wewenang

| Aktor | Tujuan dan akses |
| --- | --- |
| Calon petugas | Mendaftar dengan kode undangan valid dan masuk setelah akun aktif. |
| Petugas | Menambahkan, mengubah nama, dan menghapus fakultas (dengan pemindahan mahasiswa bila masih terisi), mengelola profil sendiri (nama tampilan, foto, kata sandi), membaca dan mengoreksi data mahasiswa di seluruh fakultas, melihat kartu, riwayat dan statistik, serta membuat laporan. |
| Pengelola teknis | Menjalankan migrasi, mengisi daftar fakultas, dan membuat undangan melalui perintah backend. |
| Dosen | Menerima laporan atau menyaksikan demo dengan data fiktif. |

## Kebutuhan rilis

| ID | Kebutuhan | Hasil yang terlihat |
| --- | --- | --- |
| FR-01 | Pendaftaran dengan undangan | Kode yang sah memungkinkan satu pendaftaran. Akun baru dapat masuk. |
| FR-02 | Masuk dan keluar | Pengunjung tanpa sesi diarahkan ke Masuk. Keluar mengakhiri sesi. |
| FR-03 | Beranda dan navigasi | Identitas UBD, file GIF, enam pintasan aktif, dan tiga tab bawah. |
| FR-04 | Daftar dan pencarian | Nama dan NIM tampil. Pencarian menerima nama atau NIM. |
| FR-05 | Tambah dan koreksi | NIM, nama, jenis kelamin, dan fakultas disimpan. NIM ganda ditolak. |
| FR-06 | Pintasan Fakultas | Petugas dapat menambahkan, mengubah nama, dan menghapus fakultas (memindahkan mahasiswa ke fakultas tujuan dalam satu transaksi bila masih terisi), serta membuka daftar mahasiswa sesuai fakultas yang dipilih. Perubahan tersedia di pemilih formulir, statistik, dan laporan. |
| FR-07 | Kartu Mahasiswa | Petugas memilih mahasiswa untuk melihat kartu berisi nama, NIM, dan fakultas. |
| FR-08 | Riwayat Pendataan | Daftar diurutkan dari waktu pencatatan terbaru dan tiap baris dapat dibuka. |
| FR-09 | Statistik | Tampil jumlah keseluruhan dan rincian menurut fakultas serta jenis kelamin. |
| FR-10 | Laporan | Petugas memilih semua fakultas atau satu fakultas. Pratinjau dan PDF A4 memakai snapshot yang sama dan selalu menampilkan kolom foto. |
| FR-11 | Lingkungan database | Development memakai PostgreSQL lokal. Deployment server menyediakan PostgreSQL persisten dan API dalam satu stack Docker, dengan akses Android melalui Cloudflare Tunnel. Backend juga mendukung PostgreSQL eksternal melalui TLS. |
| FR-12 | Foto mahasiswa | Petugas dapat memilih foto opsional dari galeri saat menambah data, serta mengganti atau menghapusnya saat mengoreksi data. Daftar, riwayat, detail, kartu, dan laporan memakai siluet profil saat foto belum tersedia. |
| FR-13 | Identitas dan distribusi versi | Masuk dan Beranda menampilkan versi build serta kredit Build by BimaDev yang membuka situs pengembang. APK bertanda tangan dapat diunduh dari GitHub Release oleh pengguna yang memiliki akses. |
| FR-14 | Profil petugas | Petugas dapat membuka halaman Profil dari avatar di header Beranda untuk mengubah nama tampilan (terpisah dari nama pengguna login), mengunggah atau menghapus foto profil, mengganti kata sandi (wajib kata sandi saat ini, minimal 6 karakter, mencabut sesi perangkat lain), mengatur tema tampilan, serta keluar dari aplikasi. |
| FR-15 | Navigasi tombol Kembali Android | Tombol Back perangkat Android menutup layar stack terlebih dahulu, mengikuti riwayat tab bawah (`Laporan` → `Mahasiswa` → `Beranda`), lalu meminta ketukan kedua (*Tekan sekali lagi untuk keluar*) pada tab akar sebelum menutup aplikasi. |
| FR-16 | Dukungan multi-platform Web (SPA) | Seluruh fitur inti (autentikasi, beranda, mahasiswa, foto, fakultas, kartu, riwayat, statistik, profil, dan laporan) tersedia melalui browser komputer, laptop, dan ponsel secara *same-origin* di balik domain API (`https://expo.bimadev.my.id/`). Sesi browser menggunakan cookie `HttpOnly; SameSite=Lax` yang tahan refresh dan terlindung dari CSRF. |
| FR-17 | Unduh PDF 1-klik & cetak di Web | Pada browser, petugas dapat mengunduh file `.pdf` A4 secara langsung satu klik dari backend (memakai template A4 dan snapshot yang sama dengan pratinjau) maupun mencetak langsung lewat dialog cetak browser dari dokumen A4 terisolasi. |
| FR-18 | PWA dasar & unduh langsung APK di Web | Versi Web menyediakan manifest aplikasi (`manifest.json` + ikon) untuk pemasangan *Add to Home Screen / Install App*. Khusus pada antarmuka Web (halaman Masuk, Beranda, dan Profil), tersedia kartu **Unduh Aplikasi Android (APK)** yang langsung mengunduh berkas `.apk` dari server (`/api/v1/downloads/android-apk`) bila berkas tersedia. |

Cakupan akademik rilis pertama adalah pendataan mahasiswa dan pelaporan. Kartu merupakan tampilan referensi bagi petugas. Jadwal, nilai, prestasi, dan pembayaran berada di luar cakupan.

## Alur demonstrasi

1. Pengelola menyiapkan fakultas dan undangan. Petugas mendaftar, masuk, lalu melihat GIF dan enam pintasan.
2. Petugas menambah mahasiswa fiktif dengan NIM berawalan nol dan mencoba memasukkan NIM yang sama sekali lagi. Catatan pertama tetap dapat ditemukan.
3. Petugas mencari mahasiswa, membuka detail, lalu mencoba Fakultas, Kartu Mahasiswa, Riwayat Pendataan, serta Statistik.
4. Petugas memilih fakultas, memeriksa pratinjau, membuka PDF, lalu memilih cetak atau simpan PDF. Dosen dapat mencocokkan baris PDF dengan pratinjau.
5. Petugas keluar. Aplikasi meminta login ketika halaman internal dibuka kembali.

## Target kualitas

| ID | Target | Pengukuran |
| --- | --- | --- |
| NFR-01 | Keutuhan data | Pengujian permintaan bersamaan menjaga keunikan NIM serta penggunaan tunggal undangan. |
| NFR-02 | Privasi | Seluruh operasi mahasiswa memerlukan sesi server aktif. Uji setiap endpoint privat dengan sesi kosong, kedaluwarsa, dan dicabut. |
| NFR-03 | Aksesibilitas | Target sentuh minimal 48 dp, fokus wajar, status terbaca TalkBack, kontras teks normal minimal 4,5:1, dan dukungan pengurangan gerakan. |
| NFR-04 | Responsivitas | Target awal p95 ≤ 1 detik untuk permintaan halaman pertama daftar terhadap 1.000 catatan fiktif pada API lokal dengan lima pengguna uji bersamaan, setelah server aktif. Catat lingkungan pengujian. |
| NFR-05 | Pemulihan | Gangguan jaringan mempertahankan isian dan menunjukkan langkah pemulihan saat hasil simpan belum dapat dipastikan. |
| NFR-06 | Keterbacaan laporan | PDF A4 dapat dibuka dan dicetak. Kolom dan teks panjang terbaca pada dokumen multipage. |

Referensi kebutuhan dan tata letak. [Login](../assets/login.jpeg) · [Data Mahasiswa](../assets/datasiswa.jpeg) · [Menu Utama](../assets/menu-utama.jpeg)

Kondisi penerimaan diperinci di [Rencana Pengujian](TEST-PLAN.md).
