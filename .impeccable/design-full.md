---
name: Akademik UBD (Apple Design System)
description: Sistem desain Pendataan Mahasiswa Universitas Buddhi Dharma berlandaskan Apple DESIGN.md untuk Android dan PDF A4.
colors:
  canvas: "#F5F5F7"
  surface: "#FFFFFF"
  surface-subtle: "#FAFAFC"
  surface-muted: "#EBEBF0"
  ink: "#1D1D1F"
  secondary: "#6E6E73"
  primary: "#0066CC"
  primary-focus: "#0071E3"
  primary-soft: "#E8F2FC"
  on-primary: "#FFFFFF"
  selected: "#E8F2FC"
  outline: "#86868B"
  divider: "#E5E5EA"
  panel: "#1D1D1F"
  panel-elevated: "#272729"
  panel-subtle: "#2A2A2C"
  panel-deep: "#000000"
  on-panel: "#FFFFFF"
  panel-muted: "#C7C7CC"
  panel-action: "#2997FF"
  error: "#C92A2A"
  error-soft: "#FCEAEA"
  success: "#1B7A43"
  success-soft: "#E8F6EE"
  dark-canvas: "#000000"
  dark-surface: "#1D1D1F"
  dark-surface-subtle: "#272729"
  dark-surface-muted: "#2C2C2E"
  dark-ink: "#F5F5F7"
  dark-secondary: "#A1A1A6"
  dark-primary: "#2997FF"
  dark-primary-fill: "#0071E3"
  dark-on-primary: "#FFFFFF"
  dark-outline: "#636366"
  dark-divider: "#2C2C2E"
  dark-error: "#FF6961"
  dark-success: "#30D158"
typography:
  hero: { fontFamily: Inter, fontSize: "36px", lineHeight: "40px", fontWeight: 600, letterSpacing: "-0.9px" }
  brand: { fontFamily: Inter, fontSize: "32px", lineHeight: "36px", fontWeight: 600, letterSpacing: "-0.8px" }
  title: { fontFamily: Inter, fontSize: "28px", lineHeight: "33px", fontWeight: 600, letterSpacing: "-0.65px" }
  lead: { fontFamily: Inter, fontSize: "20px", lineHeight: "28px", fontWeight: 300, letterSpacing: "-0.2px" }
  heading: { fontFamily: Inter, fontSize: "20px", lineHeight: "25px", fontWeight: 600, letterSpacing: "-0.35px" }
  body-strong: { fontFamily: Inter, fontSize: "17px", lineHeight: "22px", fontWeight: 600, letterSpacing: "-0.37px" }
  body: { fontFamily: Inter, fontSize: "17px", lineHeight: "24.5px", fontWeight: 400, letterSpacing: "-0.37px" }
  label: { fontFamily: Inter, fontSize: "15px", lineHeight: "20px", fontWeight: 600, letterSpacing: "-0.24px" }
  caption: { fontFamily: Inter, fontSize: "14px", lineHeight: "19px", fontWeight: 400, letterSpacing: "-0.22px" }
  caption-strong: { fontFamily: Inter, fontSize: "14px", lineHeight: "18px", fontWeight: 600, letterSpacing: "-0.22px" }
  fine: { fontFamily: Inter, fontSize: "12px", lineHeight: "16px", fontWeight: 400, letterSpacing: "-0.12px" }
  metric: { fontFamily: Inter, fontSize: "44px", lineHeight: "48px", fontWeight: 600, letterSpacing: "-1.3px", fontFeature: '"tnum"' }
  metric-md: { fontFamily: Inter, fontSize: "28px", lineHeight: "32px", fontWeight: 600, letterSpacing: "-0.8px", fontFeature: '"tnum"' }
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  xl: "26px"
  pill: "9999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 20px"
  button-tonal:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 20px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 20px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  search-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  filter-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  surface-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "18px"
  identity-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.on-panel}"
    rounded: "{rounded.xl}"
    padding: "22px"
  floating-dock:
    rounded: "{rounded.pill}"
    padding: "5px"
  floating-sticky-bar:
    rounded: "24px"
    padding: "10px 16px"
---

# Design System: Akademik UBD (Apple Design System)

## Overview

**Creative North Star: "Galeri Akademik Presisi"**

Antarmuka ini memadukan disiplin galeri Apple dari [getdesign.md/apple](https://getdesign.md/apple/design-md) dengan alur pendataan mahasiswa Universitas Buddhi Dharma. Ruang bernapas bersih, pergantian bidang Parchment (`#F5F5F7`) dan Obsidian (`#1D1D1F`), serta satu aksen **Action Blue** (`#0066CC` / `#2997FF`) membuat data akademik mudah dipindai tanpa ornamen berlebih.

Setiap layar menghindari warna marun lama, gradien dekoratif, dan label kicker di atas judul. Identitas kampus diwakili oleh logo resmi UBD (`assets/logo-ubd.png` untuk PDF, `assets/images/ubd-emblem.png` untuk UI dan splash) serta motif orbital titanium arsitektural pada panggung hero dan kartu identitas dua sisi.

**Key Characteristics:**
- Ritme bidang Light/Dark: Parchment (`#F5F5F7`) & Pure White (`#FFFFFF`) berselang dengan Obsidian (`#1D1D1F` / `#272729`).
- Satu aksen interaktif tunggal Action Blue (`#0066CC` terang, `#2997FF` / `#0071E3` gelap).
- Tangga tipografi Inter ketat ala SF Pro (`300 / 400 / 600 / 700`, tanpa bobot `500`) dengan tracking negatif dan `tabular-nums`.
- Kontrol kapsul penuh (`9999px`), dock frosted melayang, dan fisika tekan `scale(0.95)` yang patuh pengurangan gerakan sistem.

## Colors

Palet mendukung **Mode Otomatis Sistem** (QA-13) serta pengalih cepat **Sistem / Terang / Gelap** di header Beranda.

### Primary
- **Action Blue** (`#0066CC`): Warna tunggal untuk tindakan utama, tab aktif, tautan, dan indikator fokus di tema terang.
- **Focus Blue** (`#0071E3`): Garis fokus `2px` dan isian tombol utama kontras tinggi pada tema gelap (`#FFFFFF` di atas `#0071E3`).
- **Sky Link Blue** (`#2997FF`): Aksen interaktif terang pada permukaan gelap dan panggung Obsidian.
- **Primary Soft** (`#E8F2FC`): Tint pilihan lembut untuk tombol tonal, filter chip aktif, dan tab aktif.

### Secondary
- **Obsidian Panel** (`#1D1D1F`): Latar panggung hero Beranda, Masuk/Daftar, detail profil, dan kartu ID depan.
- **Obsidian Elevated** (`#272729`): Sub-ubin KPI di atas hero, badge NIM, dan sisi belakang kartu ID.
- **Panel Muted** (`#C7C7CC`): Teks sekunder ber-kontras tinggi di atas permukaan Obsidian.

### Neutral
- **Parchment Canvas** (`#F5F5F7`) / **Void Black** (`#000000` gelap): Kanvas utama layar.
- **Pure White** (`#FFFFFF`) / **Obsidian Surface** (`#1D1D1F` gelap): Kartu utilitas, input, dan daftar bergrup.
- **Near-Black Ink** (`#1D1D1F`) / **Parchment Ink** (`#F5F5F7` gelap): Tipografi utama.
- **Graphite Secondary** (`#6E6E73`) / **Silver Secondary** (`#A1A1A6` gelap): Caption dan metadata sekunder.
- **Hairline Divider** (`#E5E5EA`) / **Dark Divider** (`#2C2C2E`): Pemisah baris tipis `1px`.
- **Control Outline** (`#86868B`) / **Dark Outline** (`#636366`): Batas input dan kontrol non-fokus.

### Named Rules
**The Single Action Blue Rule.** Setiap elemen yang dapat diketuk atau dipilih hanya memakai keluarga Action Blue (`#0066CC` / `#0071E3` / `#2997FF`), sementara status memakai warna semantik merah (`#C92A2A` / `#FF6961`) dan hijau (`#1B7A43` / `#30D158`) disertai ikon atau label.

**The Zero-Maroon Rule.** Tidak ada token marun lama maupun gradien dekoratif di seluruh UI Android dan PDF A4; identitas kampus dibawa penuh oleh emblem resmi UBD.

## Typography

Android membundel **Inter** (`Light 300`, `Regular 400`, `SemiBold 600`, `Bold 700`) sebagai substitusi SF Pro.

### Hierarchy
- **Hero / Brand / Title** (`600`, `36px / 32px / 28px`, tracking `-0.9px` hingga `-0.65px`): Judul pembuka hero dan kepala layar.
- **Lead** (`300`, `20px / 28px`, tracking `-0.2px`): Subjudul editorial ringan pada layar akses.
- **Heading** (`600`, `20px / 25px`, tracking `-0.35px`): Judul bagian dan kartu ringkasan.
- **Body Strong / Body** (`600 / 400`, `17px`, tracking `-0.37px`): Nama baris, isi, dan isian formulir.
- **Label / Caption Strong / Caption / Fine** (`600 / 400`, `15px–12px`): Tombol, chip, metadata, validasi, dan kredit build.
- **Metric / Metric Md** (`600`, `44px / 28px`, `tabular-nums`): Total mahasiswa dan KPI langsung.

**The No-Medium-Weight Rule.** Tangga bobot berhenti di `300 / 400 / 600 / 700`; bobot `500` tidak digunakan.

## Layout

Gutter adaptif: `16 dp` (`<360 dp`), `20 dp` (`360–599 dp`), dan `32 dp` (`>=600 dp`). Lebar konten maks `880 dp` (`480 dp` pada formulir akses, editor, detail, dan kartu ID). Seluruh target sentuh minimal `48 dp`. Layar tab menyertakan `tabInset` agar konten terbawah melewati dock melayang (`>=108 dp` pada layar kompak). Navigasi utama berada pada **floating capsule dock** (`<600 dp`) dan bergeser ke **left rail** `212 dp` pada tablet (`>=600 dp`).

## Elevation & Depth

**The Surface-Before-Shadow Rule.** Kartu, tombol, dan baris daftar bersifat datar tanpa bayangan komponen; hierarki datang dari pergantian bidang (`#F5F5F7` ↔ `#FFFFFF` ↔ `#1D1D1F`) dan garis `1px` tipis. Bayangan ambien lembut hanya dipakai pada kontrol melayang:
- **Floating Dock**: `0 8px 24px rgba(0, 0, 0, 0.14)` (terang) / `rgba(0, 0, 0, 0.50)` (gelap).
- **Floating Sticky Bar**: `0 6px 20px rgba(0, 0, 0, 0.12)` (terang) / `rgba(0, 0, 0, 0.45)` (gelap).

## Shapes

Sudut mengikuti skala ketat: `6px` (`xs`), `10px` (`sm`), `14px` (`md`, field & tombol `dark`), `20px` (`lg`, kartu utilitas & grup daftar), `26px` (`xl`, panel Obsidian & kartu ID), dan `9999px` (`pill`, CTA, pencarian, chip, segmented control, & dock). Foto mahasiswa berbentuk lingkaran penuh (`borderRadius: size / 2`). Fokus input menebalkan batas dari `1px` menjadi `2px` sambil mengompensasi padding agar posisi isi tidak bergeser.

## Components

- **Buttons**: Kapsul penuh (`minHeight: 50dp`), varian `primary` (`#0066CC` / `#0071E3`), `tonal` (`primary-soft`), `outline` (batas `primary`), `pearl` (`surface-subtle`), dan `dark` (radius `10px`). Menekan memakai pegas `scale(0.95)`; nonaktif `opacity: 0.45`; sibuk menampilkan indikator tanpa menyembunyikan label.
- **Fields & SearchPill**: `Field` memakai radius `14px`, label permanen di atas, batas fokus `2px` (`#0071E3`), tombol tampilkan sandi opsional, dan pesan error merah di bawah. `SearchPill` berbentuk kapsul penuh dengan ikon cari dan tombol hapus melingkar.
- **FilterChips & SegmentedControl**: Chip filter fakultas horizontal memakai `check` + batas `2px` `#0071E3` saat aktif. Segmented control urutan (`Urutan nama` / `Terbaru`) memakai pil putih di atas jalur `surface-muted`.
- **Floating Dock & Rail**: Dock kapsul frosted melayang (`GlassView` di iOS yang mendukung, translucent `rgba(245,245,247,0.92)` / `rgba(29,29,31,0.92)` di Android/web) dengan 3 tab (`Beranda`, `Mahasiswa`, `Laporan`), tersembunyi otomatis saat keyboard aktif.
- **Surface Card & Obsidian Gallery Panel**: Kartu utilitas putih datar (`1px divider`, padding `18px`, radius `20px`). Hero Obsidian (`#1D1D1F`, radius `26px`) merender `assets/images/academic-banner.gif` (24 frame, `loop=1`) atau `academic-banner-still.png` saat pengurangan gerakan aktif.
- **3D Flip Student ID Card**: Kartu Obsidian dua sisi (`rotateY` 0–180° / 180–360°, `perspective: 1100`, `backfaceVisibility: 'hidden'`, crossfade opacity pada 90°) dengan strip bar deterministik dari digit NIM di sisi belakang.
- **PDF A4 Editorial**: Kertas A4 potret margin `14 mm × 15 mm`, masthead dua kolom dengan logo UBD `16 mm`, garis aksen `0.7 mm solid #0066CC`, strip ringkasan 4 kartu KPI (`#F5F5F7`, batas `#E5E5EA`), tabel berbingkai dengan kepala Obsidian `#1D1D1F`, zebra `#FAFAFC`, pil jenis kelamin (`#E8F2FC` / `#F5F5F7`), foto bulat `10.5 mm` atau siluet `#E8E8ED` / `#86868B`, serta footer dua kolom.

## Do's and Don'ts

### Do:
- **Do** pertahankan satu aksen Action Blue (`#0066CC` terang, `#2997FF` / `#0071E3` gelap) dan angka `tabular-nums` pada NIM, metrik, dan persentase.
- **Do** jaga target sentuh minimal `48 dp`, `tabInset` di atas dock melayang, dan kesesuaian snapshot antara pratinjau laporan dan PDF A4.
- **Do** hormati `ReduceMotion.System` pada seluruh animasi Reanimated dan tampilkan gambar banner diam saat pengurangan gerakan aktif.

### Don't:
- **Don't** perkenalkan kembali warna marun lama, gradien dekoratif, atau label kicker/eyebrow di atas judul.
- **Don't** andalkan warna saja untuk menyampaikan pilihan, urutan, atau kesalahan.
- **Don't** potong nama panjang atau NIM pada detail, daftar, maupun baris tabel PDF A4.
