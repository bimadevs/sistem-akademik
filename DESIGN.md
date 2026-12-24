---
name: Laporan Universitas
description: Sistem desain Pendataan Mahasiswa Universitas Buddhi Dharma untuk Android dan PDF A4.
colors:
  canvas: "#F6F3F5"
  surface: "#FFFFFF"
  ink: "#24191F"
  secondary: "#64535D"
  primary: "#662440"
  on-primary: "#FFFFFF"
  selected: "#F1E4EB"
  outline: "#89737E"
  divider: "#E8DDE3"
  panel: "#48182E"
  on-panel: "#FFF7FB"
  panel-muted: "#EDD1DF"
  error: "#A02C42"
  success: "#21634C"
  dark-canvas: "#171216"
  dark-surface: "#231A21"
  dark-ink: "#F9EFF5"
  dark-secondary: "#D3BEC9"
  dark-primary: "#F0AFCB"
  dark-on-primary: "#41122A"
  dark-selected: "#442839"
  dark-outline: "#A48B98"
  dark-divider: "#473541"
  dark-panel: "#39192B"
  dark-error: "#FFB4C3"
  dark-success: "#95D9B7"
typography:
  brand: { fontFamily: Inter, fontSize: "36px", lineHeight: "42px", fontWeight: 700, letterSpacing: "-1.1px" }
  title: { fontFamily: Inter, fontSize: "30px", lineHeight: "36px", fontWeight: 700, letterSpacing: "-0.8px" }
  heading: { fontFamily: Inter, fontSize: "19px", lineHeight: "25px", fontWeight: 600 }
  body: { fontFamily: Inter, fontSize: "16px", lineHeight: "24px", fontWeight: 400 }
  label: { fontFamily: Inter, fontSize: "14px", lineHeight: "20px", fontWeight: 600 }
  caption: { fontFamily: Inter, fontSize: "13px", lineHeight: "19px", fontWeight: 500 }
  metric: { fontFamily: Inter, fontSize: "44px", lineHeight: "50px", fontWeight: 700, letterSpacing: "-1.2px", fontFeature: '"tnum"' }
rounded:
  control: "14px"
  surface: "18px"
  panel: "20px"
  icon-button: "24px"
spacing:
  control-gap: "8px"
  field-inset: "12px"
  surface-inset: "16px"
  frame-gap: "20px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  button-tonal:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
  select:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  choice-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  tab-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.primary}"
    rounded: "{rounded.surface}"
  surface-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.surface}"
    padding: "{spacing.surface-inset}"
  identity-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.on-panel}"
    rounded: "{rounded.panel}"
    padding: "{spacing.frame-gap}"
---

# Design System · Laporan Universitas

## Overview

**Creative North Star · Laporan Universitas**

Bidang marun memberi titik awal yang jelas pada layar akses, Beranda, dan ringkasan hasil. Permukaan netral memberi ruang bagi nama, NIM, dan status dalam daftar panjang. Garis kop kampus menyatukan panel identitas Android dengan dokumen A4.

Komposisi mendahulukan pekerjaan yang sedang berlangsung. Pencarian tampil langsung di Beranda, label tetap terlihat saat mengisi formulir, dan informasi laporan muncul sebelum baris pratinjau.

**Karakter utama**

- Bidang identitas marun dengan garis kop yang ringan.
- Hierarki Inter yang jelas untuk judul, data, dan label.
- Susunan data yang konsisten dari layar Android ke PDF A4.

## Colors

Primer menandai tindakan utama, pilihan, dan fokus. Bidang pilihan memakai tint `selected`, sedangkan teks pilihan tetap memakai tinta atau primer menurut komponen. Bidang identitas memakai `panel`, `on-panel`, dan `panel-muted`. Kedua tema berbagi warna teks panel.

Gunakan `canvas` sebagai latar layar, `surface` sebagai bidang data, dan `divider` sebagai pemisah di dalamnya. `outline` menandai batas kontrol. Ikuti tema Android untuk antarmuka dan gunakan palet terang untuk PDF. Teks biasa memerlukan kontras 4,5:1. Batas kontrol penting dan indikator fokus memerlukan 3:1. Tampilkan label atau ikon bersama warna status.

## Typography

Android memakai Inter Regular, Medium, SemiBold, dan Bold yang dibundel aplikasi. Angka tabular membantu membaca NIM dan membandingkan jumlah. Ukuran teks di frontmatter ditulis dalam px untuk pertukaran token dan dibaca sebagai sp di Android. Pertahankan penskalaan teks sistem.

| Peran | Penggunaan |
| --- | --- |
| `brand` | Judul pembuka pada panel identitas |
| `title` | Judul layar |
| `heading` | Judul bagian dan nama pada ringkasan |
| `body` | Isi, isian, dan opsi |
| `label` | Label formulir dan tindakan |
| `caption` | NIM, metadata, dan pesan validasi |
| `metric` | Jumlah mahasiswa pada ringkasan statistik |

## Layout

Gunakan gutter 16 dp di bawah 360 dp, 20 dp mulai 360 dp, dan 32 dp mulai 600 dp. Lebar maksimal konten 840 dp dan formulir akses 480 dp. Sisakan ruang untuk inset sistem dan keyboard. Kontrol interaktif memiliki target sentuh minimal 48 dp. Dimensi tata letak di frontmatter mewakili dp pada Android.

Identitas kampus mengawali Beranda, diikuti panel dengan tombol **Cari nama atau NIM**. Enam pintasan menyesuaikan jumlah kolom dengan lebar dan skala teks. Daftar mahasiswa, riwayat, dan pemilih kartu mendahulukan nama dan NIM. Formulir mahasiswa mengelompokkan foto opsional dan identitas. Detail dan kartu memberi ruang bagi nama panjang. Statistik menuliskan angka setiap kelompok di samping batang proporsional. Pratinjau laporan menempatkan cakupan, waktu, total, dan tindakan PDF sebelum baris yang memuat foto atau siluet. [Spesifikasi UX](docs/UX-SPEC.md)

Pada layar sempit dengan teks besar, panel Beranda memakai peran judul yang lebih ringkas sambil tetap mengikuti skala sistem. Letakkan tindakan di bawah judul pada lebar di bawah 420 dp atau saat skala teks di atas 1,25. Bilah navigasi bawah mengikuti tinggi label dan inset sistem. Jaga input pencarian dan label tab tetap terbaca saat keyboard terbuka.

## Elevation & Depth

Bidang marun membedakan identitas dari area kerja. Permukaan daftar, formulir, dan navigasi memakai latar tonal serta garis pemisah tanpa bayangan komponen. Pada kertas, garis kop marun dan kepala tabel bertint membentuk hierarki cetak.

## Shapes

Tombol, input, dan pilihan berbagi radius 14 dp. Gunakan radius 18 dp untuk permukaan data dan 20 dp untuk panel identitas. Batas kontrol dan permukaan tipis. Bidang fokus input menebal menjadi 2 dp dan tetap mempertahankan posisi isi. Panel memotong gambar dekoratif sesuai sudutnya. Foto mahasiswa menggunakan bentuk lingkaran.

## Components

### Tombol

Primer untuk tindakan utama, tonal untuk tindakan pendukung, dan outline untuk tindakan sekunder pada permukaan. Tinggi minimum 52 dp. Ikon pada tombol berukuran 20 dp. Tekanan dan keadaan sibuk memakai opasitas 0,78. Tombol nonaktif memakai opasitas 0,5. Indikator sibuk menggantikan posisi ikon sementara label tetap tampak.

### Input dan pilihan

Label berada di atas kontrol dan pesan kesalahan di bawahnya. Input dan pemilih memiliki tinggi minimum 52 dp. Batas input memakai warna primer saat fokus dan warna kesalahan saat validasi gagal. Pemilih membuka lembar bawah dan menerapkan tint saat terbuka. Opsi pada lembar memakai ikon radio, tinggi minimum 48 dp, dan penanda pilihan yang disampaikan ke TalkBack.

### Permukaan data dan status

Permukaan menggunakan garis pemisah, ruang dalam 16 dp, dan jarak yang konsisten. Pesan kosong menjelaskan konteks. Pesan gangguan memberi tindakan ulang jika tersedia, dengan pengumuman status atau kesalahan melalui TalkBack.

### Navigasi

Beranda, Mahasiswa, dan Laporan tampil pada bilah bawah, lalu berpindah ke sisi kiri mulai 600 dp. Tujuan aktif memakai bidang pilihan di balik ikon dan teks primer. Perpindahan tab langsung dan layar bertumpuk mengikuti transisi Android.

### Panel identitas dan aset

Panel memadukan teks terang di atas marun dengan garis kop dekoratif. Beranda memainkan GIF lokal satu kali dan memakai PNG sepadan jika pengurangan gerakan aktif atau GIF gagal dimuat. Aset GIF dan PNG adalah karya geometris orisinal yang dibuat secara terprogram untuk desain ini tanpa sumber eksternal. Gambar dekoratif dikecualikan dari TalkBack. Panel yang dianimasikan masuk dengan pudar 200 ms dan mengikuti preferensi pengurangan gerakan Android. [GIF Beranda](assets/images/academic-banner.gif) · [Gambar diam](assets/images/academic-banner-still.png)

Emblem resmi UBD memakai aset yang sudah tersedia di repositori. Logo sumber dipakai pada laporan. Varian emblem aplikasi dipakai pada merek dan splash, sementara varian adaptif dipakai oleh peluncur Android. Pertahankan warna dan rasio logo. [Logo UBD](assets/logo-ubd.png) · [Emblem aplikasi](assets/images/ubd-emblem.png) · [Ikon adaptif](assets/images/ubd-adaptive.png)

### PDF A4

Gunakan kertas putih A4 potret dengan margin 15 mm dan Arial 10 pt. Kop memakai logo 18 mm dan garis marun. Cakupan, waktu WIB, dan jumlah mahasiswa mengawali tabel. Pertahankan kolom nomor, foto, NIM, nama, jenis kelamin, serta fakultas. Foto atau siluet berdiameter 12 mm. Bungkus data panjang, ulangi kepala tabel, dan isi nomor halaman. Pratinjau dan PDF mengambil data serta foto dari snapshot yang sama. [Rencana pengujian](docs/TEST-PLAN.md)

## Do's and Don'ts

### Do

- Gunakan jarak 16 dp pada permukaan data dan target sentuh minimal 48 dp.
- Tampilkan cakupan, waktu WIB, dan total yang sama dalam pratinjau dan PDF.
- Pertahankan keadaan akhir panel saat pengguna mengaktifkan pengurangan gerakan.

### Don't

- Hindari penggunaan warna saja untuk menyampaikan pilihan atau kesalahan.
- Hindari pemotongan nama atau NIM untuk memaksakan tinggi baris tetap.
