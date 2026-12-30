# Spesifikasi antarmuka Android

## Arah visual

Warna, tipografi, ukuran, komponen, motion, dan pemeriksaan visual mengikuti [Standar Desain Android](../DESIGN.md). Dokumen ini menetapkan rute, fungsi, dan keadaan setiap layar.

## Navigasi dan isi layar

Layout publik memuat Masuk dan Daftar. Layout privat mempunyai tab Beranda, Mahasiswa, dan Laporan. Saat pemulihan sesi dari perangkat, aplikasi menunggu hasil verifikasi token sebelum menampilkan data internal.

| Layar | Rute usulan | Isi dan tindakan | ID |
| --- | --- | --- | --- |
| Masuk | `/masuk` | Identitas UBD, nama pengguna, kata sandi, Masuk, dan tautan Daftar. | FR-02 |
| Daftar | `/daftar` | Nama pengguna, kata sandi, kode undangan, dan Buat akun. Sukses mengarahkan ke Masuk. | FR-01 |
| Beranda | `/beranda` | Identitas UBD, banner GIF, akses Cari nama atau NIM yang membuka dan memfokuskan pencarian pada tab Mahasiswa, tombol tema dan avatar Profil di header kanan atas (tindakan Keluar dipindah ke halaman Profil), serta kisi adaptif enam pintasan. Baris pertama Data Mahasiswa, Fakultas, Laporan. Baris kedua Kartu Mahasiswa, Riwayat Pendataan, Statistik. | FR-02, FR-03, FR-14 |
| Profil | `/profil` | Avatar dan tombol ubah/hapus foto profil, informasi nama tampilan & nama pengguna (`@username` baca-saja), formulir ubah kata sandi (kata sandi saat ini, baru min. 6 karakter, konfirmasi), pemilih tema tampilan, serta tindakan Keluar dari aplikasi. | FR-02, FR-14 |
| Data Mahasiswa | `/mahasiswa` | Pencarian, Tambah, dan daftar. Nama menjadi judul baris dan NIM menjadi informasi sekunder. | FR-04, FR-05 |
| Fakultas | `/fakultas` | Daftar fakultas dan tindakan Tambah fakultas. Ketukan pada baris membuka daftar mahasiswa dengan filter fakultas aktif. Tombol `⋮` pada tiap baris membuka sheet Kelola fakultas untuk **Ubah nama fakultas** dan **Hapus fakultas** (meminta pilihan fakultas tujuan bila masih ada mahasiswa). | FR-06 |
| Tambah dan Ubah | `/mahasiswa/tambah`, `/mahasiswa/[id]/ubah` | NIM dengan papan ketik digit, nama, pilihan Pria/Wanita, pemilih fakultas, dan Simpan. | FR-05 |
| Detail | `/mahasiswa/[id]` | Nama, NIM, jenis kelamin, fakultas, dan tindakan Ubah. | FR-04, FR-05 |
| Kartu Mahasiswa | `/kartu`, `/kartu/[id]` | Daftar pilihan yang bisa dicari dan KTM lanskap standar CR80 (85,6 × 54 mm) berbahan PVC putih dengan kop Biru Akademik `#0066CC`, emblem & watermark UBD, pasfoto formal 3:4, nama lengkap, NIM, fakultas, jenis kelamin, tanggal pencatatan, animasi balik 3D ke sisi belakang (catatan internal + barcode Code 39 asli), serta tombol **Balik kartu**, **Salin NIM**, **Cetak KTM** (depan & belakang ukuran asli CR80), dan **Buka detail**. | FR-07 |
| Riwayat Pendataan | `/mahasiswa?sort=recent` | Daftar dari waktu pencatatan terbaru, tanggal pencatatan, dan akses detail. | FR-08 |
| Statistik | `/statistik` | Jumlah keseluruhan dan rincian per fakultas serta jenis kelamin dengan angka dan label. | FR-09 |
| Laporan | `/laporan` | Pemilih fakultas, tanggal, total, dan pratinjau semua kolom laporan. Tindakan Siapkan PDF membuka opsi Cetak dan Bagikan. | FR-10 |

Banner berasal dari file `.gif` yang dibundel dan diputar sekali saat beranda dibuka. Saat pengurangan gerakan aktif, gunakan gambar diam yang sepadan. Pintasan tetap dapat disentuh selama animasi.

## Keadaan dan pemulihan

| Konteks | Memuat | Kosong | Gagal | Berhasil |
| --- | --- | --- | --- | --- |
| Masuk dan Daftar | Tahan pengiriman ulang selama permintaan. | Tampilkan label dan petunjuk singkat. | Pertahankan nama pengguna dan tampilkan pesan yang dapat ditindaklanjuti. | Masuk membuka Beranda. Daftar membuka Masuk. |
| Daftar, Fakultas, Kartu, dan Riwayat | Pisahkan pemuatan awal dan lanjutan. | Bedakan basis data kosong dari pencarian yang tidak cocok. | Tampilkan Coba lagi. Saat halaman lanjutan gagal, pertahankan hasil yang sudah ada. | Buka detail tanpa kehilangan posisi daftar ketika kembali. |
| Formulir mahasiswa | Tombol Simpan menunggu hasil. | Kolom baru memakai label permanen. | Pertahankan isian dan fokus pada kesalahan pertama. Untuk revisi usang, tawarkan meninjau data terbaru. | Buka detail tersimpan dan segarkan daftar. |
| Formulir fakultas | Cegah pengiriman ulang saat menyimpan atau menghapus. | Tampilkan label Nama fakultas dan nonaktifkan Simpan saat kosong atau tidak berubah. Untuk hapus fakultas terisi, wajibkan pilihan fakultas tujuan. | Pertahankan nama atau pilihan tujuan. Tampilkan kesalahan nama di bawah isian dan kesalahan layanan di formulir. | Tutup formulir atau sheet dan segarkan daftar, pemilih fakultas, mahasiswa, statistik, serta laporan. |
| Statistik | Tampilkan indikator. | Tampilkan total nol. | Tampilkan Coba lagi. | Tampilkan angka dan label yang dapat dibaca TalkBack. |
| Laporan | Nonaktifkan PDF sampai data dan proses pembentukan selesai. | Tampilkan filter aktif dan pesan belum ada data yang bisa dicetak. | Pertahankan filter. Pembatalan cetak kembali ke pratinjau. | PDF dapat dibagikan atau masuk dialog cetak. |
| Profil | Tampilkan kerangka muat dan nonaktifkan tombol simpan saat permintaan berlangsung. | Tampilkan inisial nama saat foto belum tersedia. | Tampilkan kesalahan bidang (termasuk kata sandi saat ini yang tidak sesuai tanpa mengeluarkan sesi) dan pertahankan isian. | Perbarui cache profil & foto secara langsung; ubah kata sandi mereset formulir sandi dan mencabut sesi perangkat lain. |

Pada navigasi tombol Back perangkat Android (`predictiveBackGestureEnabled: false`), layar stack kembali ke halaman sebelumnya, tab bawah mengikuti urutan riwayat kunjungan (`backBehavior: "history"`), dan ketika tidak ada riwayat tersisa di tab akar, ketukan pertama menampilkan toast *"Tekan sekali lagi untuk keluar"* dalam jendela 2 detik sebelum keluar dari aplikasi.

Respons pencarian atau filter yang terlambat tidak boleh menimpa hasil yang lebih baru. Kembali dari formulir mahasiswa yang berubah meminta konfirmasi. **Kembali ke formulir** mempertahankan isian. **Buang** menghapus draf dan melanjutkan tindakan navigasi setelah satu konfirmasi. Pemilih fakultas harus dapat disentuh saat tersedia satu atau beberapa opsi. Jika jaringan putus dan status commit belum diketahui, jelaskan cara memeriksa data sebelum mengirim ulang. Saat sesi berakhir, hapus data privat dari tampilan dan memori sesi. Gangguan API saat verifikasi sesi menampilkan opsi Coba lagi.

Formulir Tambah dan Ubah menampilkan pratinjau foto opsional dengan **Pilih foto**, **Ganti foto**, dan **Hapus foto** sesuai keadaan. Pemilih galeri yang dibatalkan mempertahankan draf. Foto berubah di server ketika **Simpan** berhasil. Perubahan foto ikut pemeriksaan draf dan revisi. Jika berkas tidak dapat dibaca atau penyimpanan gagal, tampilkan pesan dan pertahankan isian. Daftar, riwayat, pemilih Kartu, detail, dan kartu menampilkan foto atau siluet profil. Foto yang gagal dimuat dapat dicoba ulang melalui penyegaran. Pratinjau laporan dan PDF selalu memperlihatkan foto kecil atau siluet dari snapshot yang sama.

Pada layar Masuk dan Beranda, tampilkan versi dari manifest build dan tautan **Build by BimaDev** di bawah konten utama. Kredit membuka situs pengembang di peramban perangkat.

## Perilaku khusus Web (desktop, laptop, dan browser mobile)

- **Navigasi & tata letak responsif:** Semua ukuran layar memakai **Floating Dock** mengambang di bawah tengah bergaya *frosted glass pill* (tanpa sidebar kiri), hanya tampil pada tiga tab utama (`Beranda`, `Mahasiswa`, `Laporan`). Pada layar lebar (`>= 600px`), tiga tab tampil horizontal dilengkapi garis pemisah tipis, tombol cepat **Tema**, dan **avatar Profil**, sementara header **Beranda** hanya menampilkan identitas kampus tanpa duplikasi tombol. Pada layar HP (`< 600px`), tombol Tema dan avatar Profil tetap berada di header kanan atas Beranda. Pada layar desktop lebar (`>= 1024px`), lebar konten diperluas hingga `1040px` (`520px` untuk formulir sempit).
- **Dialog konfirmasi & pintasan:** Seluruh dialog `Alert.alert` (hapus foto profil, keluar, buang perubahan draf, peringatan sedang menyimpan, dan gagal memuat data terbaru) menggunakan modal konfirmasi bergaya sesuai tema aplikasi yang mendukung klik latar belakang dan tombol `Escape`. `BottomSheet` juga ditutup dengan `Escape`.
- **Perlindungan draf & judul tab:** Menutup atau memuat ulang tab browser saat formulir mahasiswa memiliki perubahan belum tersimpan memicu peringatan `beforeunload`. Setiap rute memperbarui judul tab browser (`<Halaman> — Akademik UBD`).
- **Penyegaran & kursor:** Elemen interaktif menampilkan kursor pointer dan sorotan hover halus. Daftar mahasiswa, fakultas, statistik, dan laporan menampilkan tombol **Muat ulang** di Web sebagai pengganti *pull-to-refresh*.
- **Laporan Web:** Pada layar lebar (`>= 600px`), tombol **Unduh PDF** (1-klik dari `/api/v1/reports/students/pdf`) dan **Cetak** (dokumen A4 terisolasi dalam `iframe`) tampil *inline* di kartu ringkasan atas agar tidak menumpuk dengan Floating Dock. Pada layar HP (`< 600px`), keduanya tampil di bilah tindakan mengambang bawah di atas dock.
- **PWA dasar & unduh APK:** Web menyediakan `manifest.json` dan ikon `192×192` / `512×512`. Khusus di Web (halaman Masuk, Beranda, dan Profil), kartu **Unduh Aplikasi Android (APK)** tampil otomatis bila berkas APK tersedia pada server.
- **Pengurangan gerakan:** Banner GIF di Web mengikuti `prefers-reduced-motion: reduce` pada browser maupun OS.
