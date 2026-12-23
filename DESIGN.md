---
name: Pendataan Mahasiswa UBD
description: Standar visual Android untuk aplikasi pendataan mahasiswa internal Universitas Buddhi Dharma.
colors:
  canvas: "#FAF7F2"
  surface: "#FFFFFF"
  ink: "#251D20"
  ink-secondary: "#62545A"
  primary: "#771E36"
  on-primary: "#FFFFFF"
  selected: "#F3E2E8"
  outline: "#806A73"
  divider: "#E5D9DC"
  accent: "#C49B48"
  error: "#A32938"
  success: "#246448"
  dark-canvas: "#171214"
  dark-surface: "#231A1E"
  dark-ink: "#F7EFF1"
  dark-ink-secondary: "#CEC0C5"
  dark-primary: "#F2ADBF"
  dark-on-primary: "#421024"
  dark-selected: "#492534"
  dark-outline: "#A68C96"
  dark-divider: "#49393F"
  dark-error: "#FFB3BA"
  dark-success: "#93D5B0"
---

# Standar desain Android UBD

## Overview

**Arah visual · Identitas kampus, tata kerja Android.** Permukaan hangat dan marun UBD memberi kesan institusional. Tipografi, jarak, dan perataan membangun hierarki. Kesan premium berasal dari keterbacaan, respons sentuhan yang konsisten, serta transisi yang terkendali. Petugas harus bisa menemukan, mengoreksi, dan mencetak data dengan cepat.

Ekspresi visual bertumpu pada dua area, yaitu blok identitas di layar Masuk dan banner GIF di Beranda. Layar operasional memakai susunan Material 3 yang ringkas dan memberi ruang pada isi. Gunakan logo yang diberikan sebagai identitas UBD. Pakai ketiga gambar referensi untuk meninjau fungsi dan susunan. [Logo UBD](assets/logo-ubd.png) · [Login](assets/login.jpeg) · [Menu Utama](assets/menu-utama.jpeg) · [Data Mahasiswa](assets/datasiswa.jpeg)

Dokumen ini menetapkan warna, tipografi, tata letak, komponen, dan standar peninjauan. Rute, perilaku, serta keadaan layar mengikuti [Spesifikasi UX](docs/UX-SPEC.md). Cakupan mengikuti [PRD](docs/PRD.md).

## Colors

| Peran | Terang | Gelap | Penggunaan wajib |
| --- | --- | --- | --- |
| Latar | `canvas` | `dark-canvas` | Latar layar dan area gulir. |
| Permukaan | `surface` | `dark-surface` | Bagian formulir, bilah navigasi, dan dialog. |
| Teks utama / sekunder | `ink`, `ink-secondary` | `dark-ink`, `dark-ink-secondary` | Nama mahasiswa, judul, label, serta NIM dan metadata. |
| Primer / teks di atasnya | `primary`, `on-primary` | `dark-primary`, `dark-on-primary` | Tombol utama, indikator fokus, dan tindakan berprioritas tinggi. |
| Pilihan aktif | `selected` + `primary` | `dark-selected` + `dark-primary` | Tab aktif, filter terpilih, dan pilihan formulir. |
| Batas / pemisah | `outline`, `divider` | `dark-outline`, `dark-divider` | Batas kontrol memakai outline. Pemisah baris memakai divider. |
| Kesalahan / berhasil | `error`, `success` | `dark-error`, `dark-success` | Gabungkan warna dengan pesan atau ikon status. |
| Aksen | `accent` | `accent` | Detail banner dan identitas visual. Emas bersifat dekoratif dan tidak membawa informasi. |

Semua layar mengambil warna dari token semantik bersama. **Sejak demo pertama, tema aplikasi otomatis mengikuti mode terang atau gelap Android.** PDF menggunakan warna cetak tetap walau aplikasi sedang dalam tema gelap. Periksa kontras minimal **4,5:1** untuk teks normal dan **3:1** untuk ikon pembawa makna, batas kontrol yang diperlukan, serta indikator fokus.

## Typography

Gunakan **Inter** sebagai keluarga utama dan Roboto sebagai fallback sistem. Aktifkan penskalaan font pengguna. Ukuran dan tinggi baris memakai `sp`, jarak dan ukuran komponen memakai `dp`. Diagram dan angka statistik memakai angka tabular bila tersedia dalam font yang dipilih.

| Peran | Ukuran / tinggi baris | Bobot | Pemakaian |
| --- | --- | --- | --- |
| Identitas | 32 / 38 sp | 700 | Judul layar Masuk dan konteks pembuka merek. |
| Judul layar | 26 / 32 sp | 700 | Judul utama, sekali per layar. |
| Judul bagian | 18 / 24 sp | 600 | Kelompok aksi dan bagian statistik. |
| Isi dan input | 16 / 24 sp | 400 | Nama, nilai formulir, penjelasan, dan pesan penting. |
| Label dan aksi | 14 / 20 sp | 600 | Tombol, pintasan, label kolom, dan filter. |
| Metadata dan tab | 12 / 16 sp | 500 | NIM sekunder, waktu, dan tiga label tab. |
| Metrik | 36 / 42 sp | 700 | Total mahasiswa pada Statistik. |

Gunakan kapitalisasi kalimat dalam bahasa Indonesia. NIM ditampilkan lengkap. Nama panjang membungkus pada detail, kartu, serta laporan. Label pintasan boleh membungkus pada ukuran font besar. Beri ruang untuk teks dan ubah susunan sebelum mengecilkan huruf.

## Layout

- Gunakan skala jarak **4, 8, 12, 16, 20, 24, 32, 40 dp**. Insets konten horizontal 20 dp pada lebar 360–599 dp dan 16 dp di bawahnya. Jarak antarkelompok 24 dp dan jarak antarlabel dengan isian 8 dp. Posisikan batas awal judul, daftar, dan kelompok isian pada kolom yang sama.
- Utamakan satu kolom pada ponsel. Gunakan bilah bawah untuk **Beranda**, **Mahasiswa**, dan **Laporan**. Pada lebar 600 dp ke atas, gunakan rail untuk tujuan yang sama dan pusatkan formulir sampai lebar 480 dp. Batas lebar konten utama 840 dp.
- Beranda memakai kisi 3 × 2 selama setiap kolom setidaknya 96 dp dan seluruh label muat. Turunkan ke dua kolom atau satu bila skala font dan ruang menuntutnya. Susunan baca tetap kiri ke kanan dan atas ke bawah sesuai Spesifikasi UX. Seluruh area pintasan menerima sentuhan.
- Terapkan inset status bar, navigasi sistem, cutout, dan keyboard. Pertahankan system Back dan dukung predictive Back pada Android dan stack yang mendukungnya. Tindakan penting dapat dijangkau saat keyboard terbuka dan konten memanjang.
- Saat kembali dari detail, pulihkan pencarian, filter, dan posisi gulir. Pada pratinjau laporan, letakkan cakupan, total, dan tindakan PDF dalam satu kelompok. Baris pratinjau ponsel dapat disusun vertikal agar seluruh kolom bisa dibaca.

## Elevation & Depth

Gunakan perbedaan tonal, ruang, dan pemisah untuk menunjukkan struktur. Daftar menggunakan satu permukaan berkesinambungan. Bayangan bawaan Material dipakai pada permukaan yang memang mengambang, seperti menu, dialog, atau sheet. Pertahankan aksi primer di lokasi yang sama ketika status berubah.

## Shapes

| Bentuk | Aturan |
| --- | --- |
| Radius 12 dp | Isian, tombol teks berisi, dan ubin pintasan. |
| Radius 16 dp | Kartu identitas mahasiswa dan panel dengan batas jelas. |
| Radius 20 dp | Banner Beranda, mengikuti bingkai media. |
| Radius penuh | Filter ringkas dan indikator aktif pada bilah navigasi Material. |
| Garis 1 dp | Batas isian dan pemisah daftar sesuai peran warna. |

## Components

| Komponen | Aturan |
| --- | --- |
| Tombol | Satu tindakan utama terlihat per konteks. Gunakan varian filled untuk **Masuk**, **Simpan**, atau **Siapkan PDF**. Gunakan tonal, outlined, atau text untuk tindakan pendamping. Tinggi visual minimal 48 dp. Saat memproses, pertahankan ukuran dan cegah kirim ganda. |
| Isian | Label tetap terlihat dan contoh berfungsi sebagai bantuan. NIM memicu papan ketik digit. Kata sandi punya tombol tampil/sembunyikan dengan label TalkBack. Pesan kesalahan ditempatkan tepat di bawah isian terkait. |
| Filter dan pilihan | Gunakan material picker atau sheet berlabel untuk fakultas. Gunakan radio atau kontrol pilihan tunggal untuk jenis kelamin. Aktif dan fokus terlihat melalui indikator tambahan selain warna. |
| Baris mahasiswa | Seluruh baris dapat disentuh. Nama menjadi judul dan NIM tampil utuh di bawahnya. Tambahkan tanggal pada Riwayat Pendataan. Gunakan pemisah tipis dan umpan balik tekan bawaan. |
| Ikon | Pilih satu keluarga ikon satu warna dengan ukuran 24 dp untuk aksi utama. Beri setiap ikon interaktif label visual atau nama aksesibel yang sesuai. Tab aktif boleh memakai varian isi dari keluarga yang sama. |
| Statistik | Letakkan total paling atas. Tampilkan angka, label, dan unit pada rincian. Legenda atau label tetap cukup untuk membaca grafik saat warna sulit dibedakan. |
| Umpan balik | Gunakan skeleton dengan tinggi mendekati isi untuk pemuatan daftar. Kesalahan jaringan memakai pesan dan aksi Coba lagi di layar. Gunakan snackbar untuk konfirmasi singkat dan dialog Material untuk keputusan yang benar-benar menghentikan alur. |
| Kartu Mahasiswa | Gunakan satu panel dengan urutan nama, NIM, fakultas. Kartu tetap terbaca pada skala font besar. |
| Foto mahasiswa | Gunakan avatar bundar berukuran 40 dp pada daftar, 48 dp pada pratinjau laporan, dan 88 dp pada formulir, detail, serta kartu. Gunakan siluet profil netral saat foto tidak tersedia. Foto PDF tetap terbaca pada kolom 16 mm. |

### Logo UBD

Gunakan PNG sumber berukuran 2.000 × 2.000 piksel dengan transparansi. Tampilkan dalam rasio 1:1, dengan warna asli serta seluruh kontur terlihat. Sediakan ruang kosong minimal **8 dp** di Masuk dan **4 dp** di Beranda. Logo berdampingan dengan nama universitas sebagai teks yang terbaca, sehingga TalkBack cukup membacakan nama itu satu kali. [Aset logo](assets/logo-ubd.png)

| Penempatan | Ukuran logo | Susunan |
| --- | --- | --- |
| Masuk | **64 × 64 dp** | Blok identitas di atas formulir. |
| Beranda | **32 × 32 dp** | Header identitas, terpisah dari banner GIF. |
| PDF A4 | **18 × 18 mm** | Kop di halaman awal, berdampingan dengan nama universitas. |

### Banner GIF

Gunakan satu **file GIF lokal** dengan bidang marun dan garis emas tipis yang bergerak membentuk lembar akademik abstrak. Ikuti satu motif visual. Tampilkan nama kampus atau judul sebagai teks native di sekitarnya. Rasio awal **5:2**, rekomendasi aset **900 × 360 piksel**, durasi total maksimal **2,5 detik**, dan target ukuran aset **≤ 1 MB**. Putar sekali setiap Beranda benar-benar dibuka. Perpindahan fokus atau render ulang tidak memulai ulang banner. Sediakan gambar diam dengan rasio sama untuk pengurangan gerakan atau kegagalan dekode.

Pertahankan posisi dan kegunaan pintasan selama banner diputar. Hindari kilatan. Gerak antarmuka lain memakai transisi Material dan umpan balik keadaan, dengan target **150–250 ms**. Saat Android meminta pengurangan gerakan, gunakan pergantian instan untuk gerak kustom.

### PDF A4

Gunakan judul marun, latar putih, dan isi tinta gelap. Tata laporan mengikuti urutan yang sama dengan pratinjau. Rancang margin awal **15 mm**, teks tabel **10–11 pt**, dan titik awal kolom tetap. Bungkus nama panjang, ulangi kepala tabel saat berganti halaman, dan tampilkan nomor halaman. Status cetak atau berbagi tetap muncul dalam antarmuka Android. [Desain Sistem](docs/SYSTEM-DESIGN.md)

## Do's and Don'ts

### Kriteria implementasi

- **Utamakan fungsi.** Pertahankan satu pusat perhatian per layar. Pakai pola Material, permukaan datar, ikon konsisten, dan teks tindakan yang menyebut hasilnya.
- **Pertahankan keterjangkauan.** Setiap kontrol menyediakan target minimal **48 × 48 dp**, dengan jarak minimal **8 dp** antartarget lepas. Baris bersebelahan menggunakan area sentuh yang terpisah dan pemisah visual. Gunakan label TalkBack, urutan fokus baca, serta umpan balik yang dapat dipahami tanpa mengandalkan warna.
- **Jaga keadaan layar.** Periksa fokus, tekan, aktif, nonaktif, memuat, kosong, error, dan berhasil sesuai konteks. Pesan galat menjelaskan langkah berikutnya. Data dengan penyimpanan belum pasti tetap diperlakukan sebagai belum terkonfirmasi.
- **Batasi dekorasi.** Tempatkan gerak khas dan aksen emas pada banner atau identitas. Gunakan ruang antarkelompok untuk hierarki. Tahan penggunaan gradien dekoratif, efek kaca, bayangan pekat, dan kartu bertumpuk pada layar kerja.

### Bukti tinjauan Android

1. Tinjau layar Masuk, Beranda, daftar dan pencarian, formulir dengan keyboard, detail, serta Laporan di emulator atau perangkat Android. Gunakan lebar **320, 360, dan 412 dp**. Jika layout rail digunakan, tinjau lagi pada **≥ 600 dp**.
2. Periksa tema terang dan gelap, skala font **1,0×, 1,3×, dan 2,0×**, TalkBack, pengurangan gerakan, serta system Back. Nama, NIM, label, dan tombol tetap terbaca dan dapat dicapai. Perubahan susunan menjaga urutan fokus.
3. Buktikan GIF lokal bergerak sekali dan versi diam tampil dalam mode pengurangan gerakan. Uji enam pintasan, tiga tab, keadaan gagal dan kosong, serta transisi ketika koneksi lambat.
4. Cocokkan pratinjau dengan PDF A4 multipage. Periksa batas halaman, kepala tabel, nomor halaman, nama panjang, dan target cetak Android. Catat perangkat dan konfigurasi yang dipakai. [Rencana Pengujian](docs/TEST-PLAN.md)
