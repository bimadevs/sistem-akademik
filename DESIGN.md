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

<!-- impeccable:design-map -->
Name: Akademik UBD (Apple Design System)
Colors: primary: primary #0066CC; secondary: panel #1D1D1F; neutral: canvas #F5F5F7; primary: primary-focus #0071E3; primary: primary-soft #E8F2FC; primary: panel-action #2997FF (+31 more in the sidecar)
Spacing: xxs 4px, xs 8px, sm 12px, md 16px, lg 20px, xl 24px, xxl 32px
Radius: xs 6px, sm 10px, md 14px, lg 20px, xl 26px, pill 9999px
North Star: "Galeri Akademik Presisi"
Rules:
- The Single Action Blue Rule. Setiap elemen yang dapat diketuk atau dipilih hanya memakai keluarga Action Blue (`#0066CC` / `#0071E3` / `#2997FF`), sementara status memakai warna semantik merah (`#C92A2A` / `#FF6961`) dan hijau (`#1B7A43` / `#30D158`) disertai ikon atau label.
- The Zero-Maroon Rule. Tidak ada token marun lama maupun gradien dekoratif di seluruh UI Android dan PDF A4; identitas kampus dibawa penuh oleh emblem resmi UBD.
- The No-Medium-Weight Rule. Tangga bobot berhenti di `300 / 400 / 600 / 700`; bobot `500` tidak digunakan.
- The Surface-Before-Shadow Rule. Kartu, tombol, dan baris daftar bersifat datar tanpa bayangan komponen; hierarki datang dari pergantian bidang (`#F5F5F7` ↔ `#FFFFFF` ↔ `#1D1D1F`) dan garis `1px` tipis.
Elevation:
- Floating Dock: 0 8px 24px rgba(0, 0, 0, 0.14)
- Floating Sticky Bar: 0 6px 20px rgba(0, 0, 0, 0.12)
Don't:
- Don't perkenalkan kembali warna marun lama, gradien dekoratif, atau label kicker/eyebrow di atas judul.
- Don't andalkan warna saja untuk menyampaikan pilihan, urutan, atau kesalahan.
- Don't potong nama panjang atau NIM pada detail, daftar, maupun baris tabel PDF A4.
Do:
- Do pertahankan satu aksen Action Blue (`#0066CC` terang, `#2997FF` / `#0071E3` gelap) dan angka `tabular-nums` pada NIM, metrik, dan persentase.
- Do jaga target sentuh minimal `48 dp`, `tabInset` di atas dock melayang, dan kesesuaian snapshot antara pratinjau laporan dan PDF A4.
- Do hormati `ReduceMotion.System` pada seluruh animasi Reanimated dan tampilkan gambar banner diam saat pengurangan gerakan aktif.
Components (13): Buttons, Fields & SearchPill, FilterChips & SegmentedControl, PDF A4 Editorial, Tombol primer, Tombol tonal, Tombol outline, Pencarian kapsul, Chip filter fakultas, Input isian, Dock kapsul melayang, Kartu utilitas, Panel galeri Obsidian
Map: assets/logo-ubd.png
Map: assets/images/ubd-emblem.png
Map: assets/images/academic-banner.gif
Full: .impeccable/design-full.md (read a section when you need its detail)
