# Dokumen Analisis dan Perancangan Sistem Informasi

**Akademik UBD — Pendataan dan Pelaporan Mahasiswa**  
Universitas Buddhi Dharma · Mata kuliah Analisis dan Perancangan Sistem Informasi  
Basis penelusuran implementasi: aplikasi Android v0.3.1, revisi repositori `4f21286`.

1. [Pemahaman bisnis dan analisis kebutuhan](#1-pemahaman-bisnis-dan-analisis-kebutuhan)
2. [Pemodelan UML dan data](#2-pemodelan-uml-dan-data)
3. [Perancangan solusi teknis](#3-perancangan-solusi-teknis)

## 1. Pemahaman bisnis dan analisis kebutuhan

### 1.1 Masalah dan proses bisnis

Petugas internal UBD memerlukan cara untuk mencatat identitas mahasiswa, menemukan kembali catatan, memperbaiki kekeliruan, dan menghasilkan laporan per fakultas atau untuk seluruh universitas. Ketika beberapa petugas bekerja bersamaan, sistem perlu menjaga keunikan NIM, memastikan fakultas tujuan sah, dan menghindari penimpaan koreksi yang sudah disimpan oleh petugas lain. Ketika data berubah di tengah penyusunan laporan, isi PDF harus tetap sesuai dengan pratinjau yang disetujui petugas.

Deskripsi berikut merangkum proses yang didokumentasikan dan diimplementasikan pada Akademik UBD. SOP historis universitas dan penggunaan di lapangan belum dikonfirmasi melalui observasi atau wawancara.

| Tahap | Tanggung jawab dan hasil |
| --- | --- |
| Penyiapan | Pengelola teknis menerapkan migrasi, menyiapkan fakultas awal, dan menerbitkan kode undangan sekali pakai. |
| Penerimaan akses | Calon petugas menggunakan undangan untuk mendaftar. Setelah akun aktif, petugas masuk dan sistem membentuk sesi. |
| Pendataan | Petugas mencatat NIM, nama, jenis kelamin, fakultas, dan foto opsional. PostgreSQL menjaga keunikan NIM dan referensi fakultas. |
| Peninjauan | Petugas mencari, menyaring, melihat detail, dan mengoreksi data. Kartu meringkas identitas. Riwayat mengikuti waktu pencatatan awal. Statistik merangkum populasi. |
| Pengelolaan fakultas | Petugas menambah atau mengubah nama fakultas. Jika fakultas yang dihapus masih berisi mahasiswa, petugas harus menunjuk fakultas tujuan. |
| Pelaporan | Petugas memilih cakupan, meninjau snapshot, membentuk PDF A4, lalu memilih cetak atau bagikan. Dosen dapat menerima dokumen atau menyaksikan demo dengan data fiktif. |

Lingkup produk mencakup administrasi data mahasiswa, akses petugas, dan pelaporan. Jadwal, nilai, prestasi, pembayaran, dan akun mahasiswa berada di luar ruang lingkup rilis ini. [PRD](../PRD.md) · [Glosarium domain](../../CONTEXT.md)

### 1.2 Pemetaan IPO dan batas sistem

| Elemen | Pemetaan Akademik UBD |
| --- | --- |
| **Input** | Nama pengguna, kata sandi, kode undangan, profil petugas, NIM, nama mahasiswa, jenis kelamin, fakultas, foto opsional, kata kunci, pilihan fakultas tujuan, dan cakupan laporan. |
| **Proses** | Verifikasi akses, normalisasi dan validasi data, simpan transaksional, pengendalian revisi, pencarian dan pagination, agregasi statistik, pembacaan snapshot, serta pembentukan PDF. |
| **Output** | Status pendaftaran dan sesi, daftar dan detail mahasiswa, kartu, riwayat, statistik, pratinjau, serta PDF A4 yang tersedia untuk cetak atau bagikan. |
| **Umpan balik** | Status memuat, hasil kosong, konfirmasi pembuangan draf, pesan NIM ganda, pesan revisi usang, permintaan fakultas tujuan, dan pemulihan kegagalan jaringan. |
| **Batas sistem** | Aplikasi Android, penyimpanan lokal yang dikelola aplikasi, API, basis data PostgreSQL, dan CLI operasional. Di luar batas ada manusia, galeri, layanan cetak, serta layanan berbagi Android. |
| **Lingkungan** | Petugas internal UBD dengan perangkat Android, jaringan perangkat ke API, lingkungan pengembangan dengan PostgreSQL lokal, dan konfigurasi produksi dengan HTTPS serta PostgreSQL persisten. Dosen berinteraksi dengan hasil melalui petugas. |

### 1.3 Aktor dan pemangku kepentingan

| Peran | Asal dan hubungan dengan batas UML | Kepentingan |
| --- | --- | --- |
| Pengelola teknis | Internal organisasi, di luar batas perangkat lunak | Migrasi dan menerbitkan undangan melalui CLI. |
| Calon petugas | Peran sebelum memiliki akun, di luar batas perangkat lunak | Mendaftar dengan undangan yang diterima. |
| Petugas | Internal organisasi, di luar batas perangkat lunak | Memulai sesi, mengelola profil, mendata, dan melaporkan. |
| Galeri, layanan cetak, layanan berbagi Android | Layanan eksternal terhadap komponen aplikasi | Menyediakan berkas sumber dan dialog penyerahan PDF. |
| Dosen | Penerima keluaran dan penilai demo | Memeriksa laporan atau menyaksikan skenario. Penyampaian hasil dilakukan oleh petugas. |
| Mahasiswa | Subjek data | Identitas mahasiswa menjadi masukan yang dikelola petugas. |

### 1.4 Kebutuhan fungsional dan keterlacakan

ID FR dan QA mengikuti PRD dan rencana pengujian. Kasus uji di tabel adalah rujukan penerimaan yang relevan. Detail GUI mencakup persyaratan lintas layar.

| ID | Kebutuhan | Use case atau rancangan | Rujukan QA |
| --- | --- | --- | --- |
| FR-01 | Terbitkan dan gunakan undangan sekali pakai untuk pendaftaran akun. | UC-02, UC-03 | QA-01, QA-02 |
| FR-02 | Mulai, pulihkan, verifikasi, dan akhiri sesi petugas. | UC-04, UC-05 | QA-03, QA-04 |
| FR-03 | Sediakan Beranda dengan identitas UBD, GIF, enam pintasan, dan tiga tab. | GUI Beranda dan shell Android | QA-05, QA-13 |
| FR-04 | Tampilkan dan cari mahasiswa berdasarkan nama atau NIM, dengan filter fakultas dan detail. | UC-09 | QA-06, QA-09 |
| FR-05 | Catat dan koreksi identitas sambil menjaga keunikan NIM dan konsistensi revisi. | UC-10, UC-11 | QA-06–09, QA-17, QA-18 |
| FR-06 | Tampilkan, tambah, ubah nama, dan hapus fakultas dengan pemindahan mahasiswa bila diperlukan. | UC-09, UC-12, UC-13 | QA-09, QA-17, QA-22 |
| FR-07 | Tampilkan kartu identitas mahasiswa terpilih. | UC-14 | QA-10, QA-19 |
| FR-08 | Tampilkan riwayat dari catatan terbaru menurut waktu pencatatan awal. | UC-15 | QA-09 |
| FR-09 | Tampilkan jumlah total serta distribusi fakultas dan jenis kelamin. | UC-16 | QA-10, QA-22 |
| FR-10 | Pilih cakupan, tinjau snapshot, hasilkan PDF A4, cetak, dan bagikan. | UC-17–19 | QA-11, QA-12, QA-15, QA-20 |
| FR-11 | Siapkan skema PostgreSQL dan layanan API untuk lingkungan yang didukung. | UC-01 dan arsitektur | QA-16 |
| FR-12 | Kelola foto opsional mahasiswa dan gunakan siluet saat foto tidak tersedia. | UC-09–11, UC-14, UC-15, UC-17, UC-20 | QA-19, QA-20 |
| FR-13 | Tampilkan versi dan kredit, serta distribusikan APK bertanda tangan melalui rilis. | GUI Masuk/Beranda dan arsitektur distribusi | QA-21 |
| FR-14 | Kelola nama tampilan, foto profil, kata sandi, tema, dan sesi petugas. | UC-05–08, UC-20 | QA-03, QA-13, QA-23 |
| FR-15 | Terapkan tombol Kembali Android sesuai stack dan riwayat tab, dengan konfirmasi keluar di akar. | Shell Android | QA-24 |

### 1.5 Kebutuhan non-fungsional

| ID | Kualitas dan kriteria penerimaan | Dasar pengujian |
| --- | --- | --- |
| NFR-01 | Keutuhan data. Dua pendaftaran serentak dengan undangan sama menghasilkan paling banyak satu akun. Dua penulisan dengan NIM sama menghasilkan paling banyak satu catatan. Revisi usang ditolak. Pemindahan fakultas dan penghapusan harus atomik. | QA-01, QA-07, QA-08, QA-22 |
| NFR-02 | Privasi dan keamanan. Operasi privat membutuhkan sesi aktif. Sesi hilang, kedaluwarsa, atau dicabut ditolak. Batasi percobaan akses sesuai kebijakan API. Jaga kerahasiaan data saat transit melalui HTTPS pada konfigurasi produksi. | QA-03, QA-04, QA-16, QA-19, QA-23 |
| NFR-03 | Kegunaan dan aksesibilitas. Target sentuh minimum 48 dp, kontras teks normal minimum 4,5:1, dukungan TalkBack, teks besar, tema terang/gelap, dan pengurangan gerakan. | QA-05, QA-13 |
| NFR-04 | Performa. Target p95 ≤ 1 detik untuk permintaan halaman pertama daftar terhadap 1.000 mahasiswa fiktif dengan lima permintaan paralel pada API lokal setelah siap. | QA-14 |
| NFR-05 | Pemulihan. Pertahankan draf saat kegagalan yang dapat dipulihkan. Tawarkan pengecekan data sebelum mengulang apabila status simpan belum diketahui. Bedakan kondisi kosong dari gagal memuat. | QA-15, QA-18, QA-19 |
| NFR-06 | Keterbacaan dan konsistensi. PDF A4 menampilkan isi snapshot yang sama dengan pratinjau, kolom foto, nomor halaman, kepala tabel berulang, dan teks panjang yang terbaca. | QA-11, QA-12, QA-20 |

[PRD](../PRD.md) · [Matriks penerimaan](../TEST-PLAN.md) · [Spesifikasi GUI](../UX-SPEC.md)

## 2. Pemodelan UML dan data

### 2.1 Use Case Diagram

![Use Case Diagram Akademik UBD](diagram/use-case.svg)

UC-13 memperluas pengelolaan fakultas pada titik penghapusan ketika sumber masih berisi. Pada kondisi itu, pemindahan menjadi syarat keberhasilan penghapusan. UC-20 memperluas formulir profil, tambah, dan koreksi ketika petugas memilih berkas dari galeri. Sesi aktif dicatat sebagai prasyarat operasi privat karena petugas dapat memakai sesi yang sudah dibuka. Cetak dan bagikan dapat dilakukan terhadap PDF yang sudah siap tanpa mengulang pembentukan PDF. [Sumber PlantUML](diagram/use-case.puml)

<details>
<summary>Kode PlantUML (<code>diagram/use-case.puml</code>)</summary>

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false
skinparam defaultFontName DejaVu Sans
actor "Pengelola teknis" as Ops
actor "Calon petugas" as Calon
actor Petugas
actor "Layanan cetak Android" as Print
actor "Layanan berbagi Android" as Share
actor "Galeri Android" as Galeri
rectangle "Akademik UBD" {
  package "Operasional" {
    usecase "UC-01\nSiapkan basis data" as UC01
    usecase "UC-02\nTerbitkan undangan petugas" as UC02
  }
  package "Akses dan profil" {
    usecase "UC-03\nDaftarkan akun petugas" as UC03
    usecase "UC-04\nMulai sesi petugas" as UC04
    usecase "UC-05\nAkhiri sesi petugas" as UC05
    usecase "UC-06\nKelola profil petugas" as UC06
    usecase "UC-07\nUbah kata sandi" as UC07
    usecase "UC-08\nAtur tema tampilan" as UC08
  }
  package "Pendataan" {
    usecase "UC-09\nTelusuri data mahasiswa" as UC09
    usecase "UC-10\nCatat mahasiswa" as UC10
    usecase "UC-11\nKoreksi data mahasiswa" as UC11
    usecase "UC-12\nKelola fakultas" as UC12
    usecase "UC-13\nPindahkan mahasiswa" as UC13
    usecase "UC-14\nTampilkan kartu mahasiswa" as UC14
    usecase "UC-15\nTinjau riwayat pendataan" as UC15
    usecase "UC-16\nTinjau statistik mahasiswa" as UC16
    usecase "UC-20\nPilih foto dari galeri" as UC20
  }
  package "Pelaporan" {
    usecase "UC-17\nSiapkan laporan mahasiswa" as UC17
    usecase "UC-18\nCetak laporan mahasiswa" as UC18
    usecase "UC-19\nBagikan laporan mahasiswa" as UC19
  }
}
Ops -- UC01
Ops -- UC02
Calon -- UC03
Petugas -- UC04
Petugas -- UC05
Petugas -- UC06
Petugas -- UC07
Petugas -- UC08
Petugas -- UC09
Petugas -- UC10
Petugas -- UC11
Petugas -- UC12
Petugas -- UC14
Petugas -- UC15
Petugas -- UC16
Petugas -- UC17
Petugas -- UC18
Petugas -- UC19
UC18 -- Print
UC19 -- Share
UC20 -- Galeri
UC13 ..> UC12 : <<extend>>\n[fakultas akan dihapus dan masih berisi]
UC20 ..> UC06 : <<extend>>\n[jika memilih foto]
UC20 ..> UC10 : <<extend>>\n[jika memilih foto]
UC20 ..> UC11 : <<extend>>\n[jika mengganti foto]
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart LR
  Ops(["Aktor: Pengelola teknis"])
  Calon(["Aktor: Calon petugas"])
  Petugas(["Aktor: Petugas"])
  Print(["Aktor: Layanan cetak Android"])
  Share(["Aktor: Layanan berbagi Android"])
  Galeri(["Aktor: Galeri Android"])

  subgraph sys["Akademik UBD"]
    subgraph ops["Operasional"]
      UC01(["UC-01: Siapkan basis data"])
      UC02(["UC-02: Terbitkan undangan petugas"])
    end
    subgraph akses["Akses dan profil"]
      UC03(["UC-03: Daftarkan akun petugas"])
      UC04(["UC-04: Mulai sesi petugas"])
      UC05(["UC-05: Akhiri sesi petugas"])
      UC06(["UC-06: Kelola profil petugas"])
      UC07(["UC-07: Ubah kata sandi"])
      UC08(["UC-08: Atur tema tampilan"])
    end
    subgraph data["Pendataan"]
      UC09(["UC-09: Telusuri data mahasiswa"])
      UC10(["UC-10: Catat mahasiswa"])
      UC11(["UC-11: Koreksi data mahasiswa"])
      UC12(["UC-12: Kelola fakultas"])
      UC13(["UC-13: Pindahkan mahasiswa"])
      UC14(["UC-14: Tampilkan kartu mahasiswa"])
      UC15(["UC-15: Tinjau riwayat pendataan"])
      UC16(["UC-16: Tinjau statistik mahasiswa"])
      UC20(["UC-20: Pilih foto dari galeri"])
    end
    subgraph lapor["Pelaporan"]
      UC17(["UC-17: Siapkan laporan mahasiswa"])
      UC18(["UC-18: Cetak laporan mahasiswa"])
      UC19(["UC-19: Bagikan laporan mahasiswa"])
    end
  end

  Ops --- UC01
  Ops --- UC02
  Calon --- UC03
  Petugas --- UC04
  Petugas --- UC05
  Petugas --- UC06
  Petugas --- UC07
  Petugas --- UC08
  Petugas --- UC09
  Petugas --- UC10
  Petugas --- UC11
  Petugas --- UC12
  Petugas --- UC14
  Petugas --- UC15
  Petugas --- UC16
  Petugas --- UC17
  Petugas --- UC18
  Petugas --- UC19
  UC18 --- Print
  UC19 --- Share
  UC20 --- Galeri
  UC13 -. "&lt;&lt;extend&gt;&gt;<br/>[fakultas akan dihapus dan masih berisi]" .-> UC12
  UC20 -. "&lt;&lt;extend&gt;&gt;<br/>[jika memilih foto]" .-> UC06
  UC20 -. "&lt;&lt;extend&gt;&gt;<br/>[jika memilih foto]" .-> UC10
  UC20 -. "&lt;&lt;extend&gt;&gt;<br/>[jika mengganti foto]" .-> UC11
```

</details>

#### Dokumentasi setiap use case

| ID dan nama use case | Aktor | Prasyarat | Alur utama | Alur alternatif | Hasil |
| --- | --- | --- | --- | --- | --- |
| **UC-01 Siapkan basis data** | Pengelola teknis | PostgreSQL tersedia dan pengelola memiliki konfigurasi migrasi yang sesuai. | 1. Jalankan migrasi. 2. Terapkan migrasi tertunda berurutan beserta data fakultas awal. 3. Periksa kesiapan API. | Skema yang sudah mutakhir melewati migrasi yang tercatat. Kesalahan konfigurasi atau migrasi dilaporkan dan ditangani sebelum melanjutkan. | Skema siap digunakan, endpoint readiness memberi 204 ketika API berhasil menjangkau DB. |
| **UC-02 Terbitkan undangan petugas** | Pengelola teknis | Skema siap dan CLI dapat mengakses basis data. | 1. Jalankan penerbitan undangan. 2. Sistem menyimpan digest dan masa berlaku. 3. Pengelola memberikan kode kepada calon petugas secara privat. | Gangguan basis data menghentikan penerbitan. Kode kedaluwarsa atau sudah terpakai memerlukan penerbitan kode lain. | Satu undangan tersedia untuk satu pendaftaran dalam masa berlaku 48 jam. |
| **UC-03 Daftarkan akun petugas** | Calon petugas | Calon menerima kode undangan. | 1. Isi kode, nama pengguna, dan kata sandi. 2. API validasi dan periksa kembali undangan dengan penguncian baris. 3. Buat akun dan tandai undangan terpakai dalam satu transaksi. 4. Tampilkan Masuk. | Kode salah, terpakai, atau kedaluwarsa ditolak. Nama pengguna ganda membatalkan transaksi dan undangan masih dapat dicoba dengan nama lain jika masih berlaku. Batas percobaan memberi 429. | Akun aktif, undangan sudah terpakai, dan petugas dapat masuk. |
| **UC-04 Mulai sesi petugas** | Petugas | Memiliki akun yang terdaftar. | 1. Isi kredensial. 2. API memverifikasi dan menerbitkan token sesi. 3. Android menyimpan token dan membuka Beranda. | Kredensial salah atau pembatasan laju menampilkan pesan. Saat membuka ulang, token tersimpan diverifikasi. Token tidak sah menuju Masuk. Layanan tidak tersedia menawarkan Coba lagi. | Sesi aktif dan layar privat terbuka. |
| **UC-05 Akhiri sesi petugas** | Petugas | Petugas berada dalam alur Profil. | 1. Pilih Keluar. 2. API mencabut sesi aktif. 3. Aplikasi membersihkan token dan cache privat serta membuka Masuk. | Sesi yang telah berakhir dibersihkan secara lokal. Jika jaringan gagal sebelum konfirmasi, tampilkan kesalahan dan izinkan ulang. | Akses sesi lama ditolak dan layar internal meminta autentikasi. |
| **UC-06 Kelola profil petugas** | Petugas | Sesi aktif. | 1. Buka Profil. 2. Ubah nama tampilan dan/atau foto sesuai tindakan layar. 3. Simpan dan muat profil terbaru. | Nama kosong atau foto tidak valid ditolak. Menghapus foto mengembalikan avatar ke inisial. Pemilihan foto memakai UC-20. | Nama tampilan atau foto diperbarui, nama pengguna login tetap. |
| **UC-07 Ubah kata sandi** | Petugas | Sesi aktif dan mengetahui kata sandi saat ini. | 1. Isi kata sandi saat ini, baru, dan konfirmasi. 2. Validasi nilai baru dan kredensial lama. 3. Simpan hash baru dan cabut sesi perangkat lain secara atomik. | Konfirmasi berbeda, kata sandi lama salah, kata sandi baru terlalu pendek atau sama, dan batas laju menampilkan kesalahan. | Sandi baru berlaku. Sesi perangkat yang sedang dipakai tetap aktif. |
| **UC-08 Atur tema tampilan** | Petugas | Beranda atau Profil tersedia. | 1. Pilih mode sistem, terang, atau gelap. 2. Terapkan tampilan dan simpan pilihan lokal. | Mode sistem mengikuti perangkat. Jika preferensi tersimpan tidak dapat dibaca, aplikasi memulai dengan mode sistem. | Preferensi tampilan diterapkan pada aplikasi. |
| **UC-09 Telusuri data mahasiswa** | Petugas | Sesi aktif. | 1. Buka daftar atau masuk melalui fakultas. 2. Masukkan nama/NIM atau pilih fakultas bila perlu. 3. Tampilkan hasil berhalaman. 4. Pilih catatan untuk membuka detail. | Data kosong atau tidak cocok menampilkan keadaan kosong. Kegagalan baca menawarkan ulang. Foto yang tidak tersedia memakai siluet. | Daftar atau detail yang sesuai dapat ditinjau. |
| **UC-10 Catat mahasiswa** | Petugas | Sesi aktif dan tersedia fakultas yang dapat dipilih. | 1. Isi NIM, nama, jenis kelamin, dan fakultas. 2. Pilih foto bila perlu melalui UC-20. 3. Validasi dan simpan identitas beserta foto. 4. Buka detail. | NIM ganda, input salah, foto tidak sah, atau fakultas tidak tersedia ditolak. Draf dapat dipertahankan atau dibuang dengan konfirmasi. Jika hasil simpan tidak pasti, cari NIM sebelum mengulang. | Satu mahasiswa baru tercatat dengan revisi awal 1. |
| **UC-11 Koreksi data mahasiswa** | Petugas | Sesi aktif dan detail beserta revisinya tersedia. | 1. Buka formulir Ubah. 2. Ubah identitas dan, jika diperlukan, pilih foto baru melalui UC-20 atau hapus foto. 3. Simpan dengan revisi yang dibaca. 4. Tampilkan detail terbaru. | Revisi tidak cocok memberi konflik dan draf tetap tersedia untuk ditinjau. NIM ganda atau input tidak sah ditolak. Navigasi dari draf berubah meminta konfirmasi. | Identitas dan foto terkait konsisten, revisi dan waktu perubahan diperbarui. |
| **UC-12 Kelola fakultas** | Petugas | Sesi aktif. | 1. Buka daftar fakultas. 2. Tambah atau ubah nama, atau pilih hapus. 3. Validasi nama dan pilihan. 4. Terapkan perubahan. 5. Segarkan data yang terkait. | Nama kosong atau ganda ditolak. Hapus sumber berisi memerlukan UC-13. Sumber yang hilang menghasilkan pesan kesalahan. | Daftar fakultas dan data terkait mengikuti perubahan yang sah. |
| **UC-13 Pindahkan mahasiswa** | Petugas, melalui UC-12 | Fakultas sumber akan dihapus dan masih memiliki mahasiswa. | 1. Pilih fakultas tujuan yang berbeda. 2. Kunci fakultas yang terlibat dan hitung ulang. 3. Ubah fakultas serta revisi mahasiswa. 4. Hapus sumber dalam transaksi yang sama. | Tujuan belum dipilih, sama dengan sumber, atau tidak ditemukan ditolak. Jika transaksi gagal, pemindahan dan penghapusan dibatalkan. | Mahasiswa berada di fakultas tujuan dan fakultas sumber terhapus. |
| **UC-14 Tampilkan kartu mahasiswa** | Petugas | Sesi aktif. | 1. Cari dan pilih mahasiswa dalam pemilih kartu. 2. Tampilkan nama, NIM, fakultas, serta foto atau siluet. | Hasil pencarian kosong atau detail gagal dimuat ditampilkan dengan umpan balik. | Kartu referensi tersedia di layar. |
| **UC-15 Tinjau riwayat pendataan** | Petugas | Sesi aktif. | 1. Buka Riwayat Pendataan. 2. Tampilkan daftar dari pencatatan paling baru. 3. Pilih entri untuk memeriksa detail. | Data kosong ditandai. Kegagalan baca menawarkan ulang. Koreksi identitas mempertahankan waktu pencatatan awal. | Petugas dapat meninjau entri berdasarkan urutan pencatatan. |
| **UC-16 Tinjau statistik mahasiswa** | Petugas | Sesi aktif. | 1. Buka Statistik. 2. Ambil jumlah keseluruhan, per fakultas, dan per jenis kelamin. 3. Tampilkan distribusi dari hasil pembacaan. | Tampilkan total atau kategori nol bila data kosong. Kegagalan baca menawarkan ulang. | Ringkasan jumlah dapat dibandingkan dengan data yang tercatat. |
| **UC-17 Siapkan laporan mahasiswa** | Petugas | Sesi aktif untuk mengambil snapshot. | 1. Pilih semua fakultas atau satu fakultas. 2. Ambil snapshot dan periksa pratinjau. 3. Minta pembuatan PDF A4 dari snapshot aktif. | Jika jumlah nol, pembuatan PDF dinonaktifkan. Jika render gagal, pertahankan snapshot untuk dicoba ulang. Perubahan cakupan memuat ulang dan membatalkan kesiapan PDF sebelumnya. | PDF tersedia untuk snapshot yang sedang aktif. |
| **UC-18 Cetak laporan mahasiswa** | Petugas, layanan cetak Android | PDF aktif siap. | 1. Pilih Cetak. 2. Aplikasi meneruskan PDF ke dialog sistem. 3. Petugas memilih tujuan cetak yang tersedia. | Dialog dapat dibatalkan. Kesalahan cetak ditampilkan. Tujuan pencetak atau penyimpanan PDF bergantung pada sistem Android. | PDF diteruskan ke layanan cetak sesuai pilihan. |
| **UC-19 Bagikan laporan mahasiswa** | Petugas, layanan berbagi Android | PDF aktif siap dan kemampuan berbagi tersedia. | 1. Pilih Bagikan. 2. Aplikasi membuka pemilih penerima untuk PDF. 3. Petugas memilih aplikasi atau tujuan berbagi. | Pemilih dapat ditutup. Jika kemampuan berbagi tidak tersedia atau terjadi kesalahan, tampilkan pesan. | PDF dapat diteruskan kepada penerima melalui aplikasi tujuan. |
| **UC-20 Pilih foto dari galeri** | Petugas, galeri Android | Formulir profil atau mahasiswa terbuka. | 1. Buka pemilih. 2. Pilih satu gambar. 3. Aplikasi menyiapkan JPEG dan menyerahkannya ke formulir pemanggil. | Pembatalan mempertahankan pilihan sebelumnya. Berkas gagal dibaca menampilkan pesan. | Profil menyimpan foto langsung setelah dipilih. Formulir mahasiswa menahan foto sebagai draf hingga Simpan. |

Pemetaan perilaku terhadap endpoint ada pada bagian 3.2. [Kontrak API](../openapi.yaml) · [Uraian proses sistem](../SYSTEM-DESIGN.md)

### 2.2 Activity Diagram dengan swimlane

Setiap diagram memakai node awal dan akhir, lane untuk pemilik aktivitas, dan guard untuk keputusan. Jalur gagal mengakhiri percobaan yang sedang berjalan. Petugas dapat memulai percobaan berikutnya melalui tindakan pemulihan. Pemindahan fakultas menunjukkan fork/join yang benar-benar muncul di implementasi sebagai invalidasi cache paralel setelah transaksi sukses.

#### AD-01 — Undangan, pendaftaran, dan login (UC-02–04)

![Swimlane undangan, pendaftaran, dan login](diagram/ad-01-akses.svg)

[Sumber PlantUML](diagram/ad-01-akses.puml)

<details>
<summary>Kode PlantUML (<code>diagram/ad-01-akses.puml</code>)</summary>

```plantuml
@startuml
title AD-01 — Penerbitan undangan, pendaftaran, dan login
skinparam defaultFontName DejaVu Sans
|Pengelola teknis|
start
:Jalankan penerbitan undangan;
|PostgreSQL|
:Simpan digest dan batas berlaku;
|Pengelola teknis|
:Serahkan kode ke calon petugas;
|Calon petugas|
:Isi nama pengguna, kata sandi,
dan kode undangan;
|Android|
:Kirim permintaan pendaftaran;
|API|
:Validasi format dan batas percobaan;
if (Permintaan dapat diproses?) then ([valid dan dalam batas])
  |PostgreSQL|
  :Kunci undangan, periksa masa berlaku dan status pakai;
  if (Undangan dan username memenuhi syarat?) then ([layak dan username tersedia])
    :Buat akun dan tandai undangan terpakai;
    :Commit transaksi pendaftaran;
  else ([undangan tidak layak atau username diambil])
    :Batalkan transaksi;
    |Android|
    :Tampilkan alasan dan arahkan koreksi;
    stop
  endif
else ([input salah atau batas terlampaui])
  |Android|
  :Tampilkan kesalahan pendaftaran;
  stop
endif
|Android|
:Tampilkan layar Masuk;
|Petugas|
:Masukkan kredensial;
|API|
:Periksa batas percobaan dan kredensial;
if (Login diterima?) then ([valid dan dalam batas])
  |PostgreSQL|
  :Simpan sesi dengan masa berlaku 12 jam;
  |Android|
  :Simpan token dan tampilkan Beranda;
else ([ditolak])
  |Android|
  :Tampilkan pesan gagal atau waktu tunggu;
endif
stop
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart TD
  subgraph L_Ops["Pengelola teknis"]
    S1(("Mulai"))
    A1["Jalankan penerbitan undangan"]
    A2["Serahkan kode ke calon petugas"]
  end
  subgraph L_Calon["Calon petugas"]
    A3["Isi nama pengguna, kata sandi, dan kode undangan"]
  end
  subgraph L_Petugas["Petugas"]
    A10["Masukkan kredensial"]
  end
  subgraph L_Android["Android"]
    A4["Kirim permintaan pendaftaran"]
    A7["Tampilkan alasan dan arahkan koreksi"]
    A8["Tampilkan kesalahan pendaftaran"]
    A9["Tampilkan layar Masuk"]
    A12["Simpan token dan tampilkan Beranda"]
    A13["Tampilkan pesan gagal atau waktu tunggu"]
    E1((("Selesai")))
    E2((("Selesai")))
    E3((("Selesai")))
  end
  subgraph L_API["API"]
    A5["Validasi format dan batas percobaan"]
    D1{"Permintaan dapat diproses?"}
    A11["Periksa batas percobaan dan kredensial"]
    D3{"Login diterima?"}
  end
  subgraph L_DB["PostgreSQL"]
    DB1["Simpan digest dan batas berlaku"]
    DB2["Kunci undangan, periksa masa berlaku dan status pakai"]
    D2{"Undangan dan username memenuhi syarat?"}
    DB3["Buat akun dan tandai undangan terpakai"]
    DB4["Commit transaksi pendaftaran"]
    DB5["Batalkan transaksi"]
    DB6["Simpan sesi dengan masa berlaku 12 jam"]
  end

  S1 --> A1 --> DB1 --> A2 --> A3 --> A4 --> A5 --> D1
  D1 -->|"[valid dan dalam batas]"| DB2 --> D2
  D1 -->|"[input salah atau batas terlampaui]"| A8 --> E2
  D2 -->|"[layak dan username tersedia]"| DB3 --> DB4 --> A9 --> A10 --> A11 --> D3
  D2 -->|"[undangan tidak layak atau username diambil]"| DB5 --> A7 --> E1
  D3 -->|"[valid dan dalam batas]"| DB6 --> A12 --> E3
  D3 -->|"[ditolak]"| A13 --> E3
```

</details>

#### AD-02 — Tambah dan koreksi mahasiswa (UC-10, UC-11, UC-20)

![Swimlane tambah dan koreksi mahasiswa](diagram/ad-02-pendataan.svg)

Pada kegagalan jaringan saat menyimpan, petugas memeriksa NIM atau membuka detail terbaru sebelum mengirim kembali. Pada koreksi, server membandingkan revisi yang disertakan dengan revisi terkini. [Sumber PlantUML](diagram/ad-02-pendataan.puml)

<details>
<summary>Kode PlantUML (<code>diagram/ad-02-pendataan.puml</code>)</summary>

```plantuml
@startuml
title AD-02 — Tambah dan koreksi data mahasiswa
skinparam defaultFontName DejaVu Sans
|Petugas|
start
if (Tujuan?) then ([koreksi])
  |Android|
  :Muat detail dengan revisi saat ini;
else ([tambah])
  |Android|
  :Buka formulir kosong;
endif
|Petugas|
:Isi identitas dan atur foto opsional;
|Android|
if (Draf dibatalkan?) then ([buang dikonfirmasi atau tanpa perubahan])
  :Kembali ke layar sebelumnya;
  stop
else ([lanjut menyimpan])
  :Kirim data, foto, dan revisi bila koreksi;
endif
|API|
:Periksa sesi dan validasi data serta foto;
if (Permintaan sah?) then ([ya])
  |PostgreSQL|
  :Coba simpan identitas dan perubahan foto
secara atomik;
  if (Penulisan memenuhi aturan?) then ([NIM unik, fakultas sah,
revisi cocok bila koreksi])
    :Commit dan kembalikan data terkini;
    |Android|
    :Perbarui cache dan buka detail;
  else ([pelanggaran aturan atau rekaman hilang])
    :Rollback;
    |Android|
    :Tampilkan konflik atau data tidak ditemukan,
pertahankan draf untuk ditinjau;
  endif
else ([sesi atau masukan tidak valid])
  |Android|
  :Tampilkan kesalahan bidang atau arahkan ke Masuk;
endif
stop
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart TD
  subgraph L_Petugas["Petugas"]
    S1(("Mulai"))
    D1{"Tujuan?"}
    P1["Isi identitas dan atur foto opsional"]
  end
  subgraph L_Android["Android"]
    A1["Muat detail dengan revisi saat ini"]
    A2["Buka formulir kosong"]
    D2{"Draf dibatalkan?"}
    A3["Kembali ke layar sebelumnya"]
    A4["Kirim data, foto, dan revisi bila koreksi"]
    A5["Perbarui cache dan buka detail"]
    A6["Tampilkan konflik atau data tidak ditemukan, pertahankan draf untuk ditinjau"]
    A7["Tampilkan kesalahan bidang atau arahkan ke Masuk"]
    E1((("Selesai")))
    E2((("Selesai")))
  end
  subgraph L_API["API"]
    API1["Periksa sesi dan validasi data serta foto"]
    D3{"Permintaan sah?"}
  end
  subgraph L_DB["PostgreSQL"]
    DB1["Coba simpan identitas dan perubahan foto secara atomik"]
    D4{"Penulisan memenuhi aturan?"}
    DB2["Commit dan kembalikan data terkini"]
    DB3["Rollback"]
  end

  S1 --> D1
  D1 -->|"[koreksi]"| A1 --> P1
  D1 -->|"[tambah]"| A2 --> P1
  P1 --> D2
  D2 -->|"[buang dikonfirmasi atau tanpa perubahan]"| A3 --> E1
  D2 -->|"[lanjut menyimpan]"| A4 --> API1 --> D3
  D3 -->|"[ya]"| DB1 --> D4
  D3 -->|"[sesi atau masukan tidak valid]"| A7 --> E2
  D4 -->|"[NIM unik, fakultas sah, revisi cocok bila koreksi]"| DB2 --> A5 --> E2
  D4 -->|"[pelanggaran aturan atau rekaman hilang]"| DB3 --> A6 --> E2
```

</details>

#### AD-03 — Hapus fakultas dan pindahkan mahasiswa (UC-12, UC-13)

![Swimlane hapus fakultas dan pindahkan mahasiswa](diagram/ad-03-fakultas.svg)

Jumlah di layar membantu petugas menentukan tindakan. Keputusan transaksi memakai hasil penghitungan ulang di PostgreSQL. Fork terjadi setelah commit dan join menunggu seluruh permintaan invalidasi cache selesai. [Sumber PlantUML](diagram/ad-03-fakultas.puml)

<details>
<summary>Kode PlantUML (<code>diagram/ad-03-fakultas.puml</code>)</summary>

```plantuml
@startuml
title AD-03 — Hapus fakultas dan pindahkan mahasiswa
skinparam defaultFontName DejaVu Sans
|Petugas|
start
:Pilih fakultas sumber untuk dihapus;
if (Daftar menampilkan mahasiswa di fakultas?) then ([ada mahasiswa])
  :Pilih fakultas tujuan yang berbeda;
else ([kosong])
endif
:Konfirmasi penghapusan;
|Android|
:Kirim permintaan penghapusan;
|API|
:Periksa sesi dan parameter sumber serta tujuan;
if (Permintaan valid?) then ([valid])
  |PostgreSQL|
  :Kunci fakultas dan hitung ulang mahasiswa;
  if (Dapat dihapus?) then ([sumber ada; kosong atau tujuan sah])
    if (Perlu pemindahan?) then ([masih berisi])
      :Alihkan faculty_id dan tambah revisi mahasiswa;
    else ([kosong])
    endif
    :Hapus sumber dan commit satu transaksi;
  else ([sumber atau tujuan hilang; atau tujuan belum dipilih])
    :Rollback;
    |Android|
    :Tampilkan hasil gagal atau minta tujuan;
    stop
  endif
else ([tidak valid])
  |Android|
  :Tampilkan kesalahan atau arahkan ke Masuk;
  stop
endif
|Android|
fork
  :Invalidasi cache fakultas;
fork again
  :Invalidasi cache statistik;
fork again
  :Invalidasi cache daftar mahasiswa;
fork again
  :Invalidasi cache detail mahasiswa;
fork again
  :Invalidasi cache laporan;
end fork
:Tutup panel pengelolaan;
stop
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart TD
  subgraph L_Petugas["Petugas"]
    S1(("Mulai"))
    P1["Pilih fakultas sumber untuk dihapus"]
    D1{"Daftar menampilkan mahasiswa di fakultas?"}
    P2["Pilih fakultas tujuan yang berbeda"]
    P3["Konfirmasi penghapusan"]
  end
  subgraph L_Android["Android"]
    A1["Kirim permintaan penghapusan"]
    A2["Tampilkan hasil gagal atau minta tujuan"]
    A3["Tampilkan kesalahan atau arahkan ke Masuk"]
    FORK[["fork"]]
    C1["Invalidasi cache fakultas"]
    C2["Invalidasi cache statistik"]
    C3["Invalidasi cache daftar mahasiswa"]
    C4["Invalidasi cache detail mahasiswa"]
    C5["Invalidasi cache laporan"]
    JOIN[["join"]]
    A4["Tutup panel pengelolaan"]
    E1((("Selesai")))
    E2((("Selesai")))
    E3((("Selesai")))
  end
  subgraph L_API["API"]
    API1["Periksa sesi dan parameter sumber serta tujuan"]
    D2{"Permintaan valid?"}
  end
  subgraph L_DB["PostgreSQL"]
    DB1["Kunci fakultas dan hitung ulang mahasiswa"]
    D3{"Dapat dihapus?"}
    D4{"Perlu pemindahan?"}
    DB2["Alihkan faculty_id dan tambah revisi mahasiswa"]
    DB3["Hapus sumber dan commit satu transaksi"]
    DB4["Rollback"]
  end

  S1 --> P1 --> D1
  D1 -->|"[ada mahasiswa]"| P2 --> P3
  D1 -->|"[kosong]"| P3
  P3 --> A1 --> API1 --> D2
  D2 -->|"[valid]"| DB1 --> D3
  D2 -->|"[tidak valid]"| A3 --> E2
  D3 -->|"[sumber ada; kosong atau tujuan sah]"| D4
  D3 -->|"[sumber atau tujuan hilang; atau tujuan belum dipilih]"| DB4 --> A2 --> E1
  D4 -->|"[masih berisi]"| DB2 --> DB3
  D4 -->|"[kosong]"| DB3
  DB3 --> FORK
  FORK --> C1 --> JOIN
  FORK --> C2 --> JOIN
  FORK --> C3 --> JOIN
  FORK --> C4 --> JOIN
  FORK --> C5 --> JOIN
  JOIN --> A4 --> E3
```

</details>

#### AD-04 — Pratinjau, pembentukan, dan distribusi laporan (UC-17–19)

![Swimlane pratinjau, pembentukan, dan distribusi PDF](diagram/ad-04-laporan.svg)

Setelah snapshot tersedia, pembentukan PDF produksi berjalan lokal. Pergantian filter memuat snapshot untuk cakupan baru. [Sumber PlantUML](diagram/ad-04-laporan.puml)

<details>
<summary>Kode PlantUML (<code>diagram/ad-04-laporan.puml</code>)</summary>

```plantuml
@startuml
title AD-04 — Pratinjau, pembuatan, dan distribusi PDF
skinparam defaultFontName DejaVu Sans
|Petugas|
start
:Pilih semua fakultas atau satu fakultas;
|Android|
:Kirim permintaan snapshot untuk cakupan aktif;
|API|
:Periksa sesi dan parameter;
if (Permintaan lolos?) then ([sah])
  |PostgreSQL|
  :Baca metadata, baris dan foto kecil
dalam satu pembacaan;
  |API|
  :Kembalikan snapshot atau 404 untuk fakultas hilang;
else ([ditolak])
  :Kembalikan kesalahan;
endif
|Android|
if (Snapshot diterima?) then ([berhasil])
  :Tampilkan pratinjau dan total;
else ([gagal])
  :Tampilkan tindakan pemulihan sesuai kesalahan;
  stop
endif
if (Ada baris?) then ([total > 0])
  |Petugas|
  :Minta pembuatan PDF;
  |Android|
  :Render PDF A4 dari snapshot yang tampil;
  if (PDF siap?) then ([berhasil])
    :Aktifkan Cetak dan Bagikan;
  else ([gagal])
    :Pertahankan snapshot dan tawarkan coba lagi;
    stop
  endif
else ([total = 0])
  :Tampilkan keadaan kosong;
  stop
endif
|Petugas|
if (Pilihan distribusi?) then ([cetak])
  |Android|
  :Serahkan PDF ke dialog cetak;
  |Layanan Android|
  :Tampilkan tujuan cetak yang tersedia;
elseif (Pilihan distribusi?) then ([bagikan])
  |Android|
  :Periksa kemampuan berbagi;
  if (Layanan tersedia?) then ([ya])
    |Layanan Android|
    :Tampilkan pemilih tujuan berbagi;
  else ([tidak])
    |Android|
    :Tampilkan pesan berbagi tidak tersedia;
  endif
else ([tanpa distribusi])
  |Android|
  :Pertahankan pratinjau;
endif
stop
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart TD
  subgraph L_Petugas["Petugas"]
    S1(("Mulai"))
    P1["Pilih semua fakultas atau satu fakultas"]
    P2["Minta pembuatan PDF"]
    D5{"Pilihan distribusi?"}
  end
  subgraph L_Android["Android"]
    A1["Kirim permintaan snapshot untuk cakupan aktif"]
    D2{"Snapshot diterima?"}
    A2["Tampilkan pratinjau dan total"]
    A3["Tampilkan tindakan pemulihan sesuai kesalahan"]
    D3{"Ada baris?"}
    A4["Tampilkan keadaan kosong"]
    A5["Render PDF A4 dari snapshot yang tampil"]
    D4{"PDF siap?"}
    A6["Aktifkan Cetak dan Bagikan"]
    A7["Pertahankan snapshot dan tawarkan coba lagi"]
    A8["Serahkan PDF ke dialog cetak"]
    A9["Periksa kemampuan berbagi"]
    D6{"Layanan tersedia?"}
    A10["Tampilkan pesan berbagi tidak tersedia"]
    A11["Pertahankan pratinjau"]
    E1((("Selesai")))
    E2((("Selesai")))
    E3((("Selesai")))
    E4((("Selesai")))
  end
  subgraph L_API["API"]
    API1["Periksa sesi dan parameter"]
    D1{"Permintaan lolos?"}
    API2["Kembalikan snapshot atau 404 untuk fakultas hilang"]
    API3["Kembalikan kesalahan"]
  end
  subgraph L_DB["PostgreSQL"]
    DB1["Baca metadata, baris dan foto kecil dalam satu pembacaan"]
  end
  subgraph L_OS["Layanan Android"]
    OS1["Tampilkan tujuan cetak yang tersedia"]
    OS2["Tampilkan pemilih tujuan berbagi"]
  end

  S1 --> P1 --> A1 --> API1 --> D1
  D1 -->|"[sah]"| DB1 --> API2 --> D2
  D1 -->|"[ditolak]"| API3 --> D2
  D2 -->|"[berhasil]"| A2 --> D3
  D2 -->|"[gagal]"| A3 --> E1
  D3 -->|"[total > 0]"| P2 --> A5 --> D4
  D3 -->|"[total = 0]"| A4 --> E3
  D4 -->|"[berhasil]"| A6 --> D5
  D4 -->|"[gagal]"| A7 --> E2
  D5 -->|"[cetak]"| A8 --> OS1 --> E4
  D5 -->|"[bagikan]"| A9 --> D6
  D5 -->|"[tanpa distribusi]"| A11 --> E4
  D6 -->|"[ya]"| OS2 --> E4
  D6 -->|"[tidak]"| A10 --> E4
```

</details>

#### AD-05 — Ubah kata sandi (UC-07)

![Swimlane perubahan kata sandi petugas](diagram/ad-05-profil.svg)

[Sumber PlantUML](diagram/ad-05-profil.puml)

<details>
<summary>Kode PlantUML (<code>diagram/ad-05-profil.puml</code>)</summary>

```plantuml
@startuml
title AD-05 — Ubah kata sandi dan cabut sesi lain
skinparam defaultFontName DejaVu Sans
|Petugas|
start
:Isi kata sandi saat ini, kata sandi baru dan konfirmasi;
|Android|
if (Konfirmasi sesuai?) then ([sesuai])
  :Kirim permintaan perubahan;
else ([berbeda])
  :Tampilkan kesalahan konfirmasi;
  stop
endif
|API|
:Periksa sesi, batas percobaan, dan aturan kata sandi;
if (Perubahan diterima?) then ([sesi aktif, sandi saat ini benar,
sandi baru sah dan berbeda])
  |PostgreSQL|
  :Simpan hash baru dan cabut sesi lain
dalam transaksi;
  |Android|
  :Reset formulir dan pertahankan sesi perangkat ini;
else ([ditolak])
  |Android|
  :Tampilkan kesalahan atau arahkan ke Masuk
bila sesi tidak berlaku;
endif
stop
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart TD
  subgraph L_Petugas["Petugas"]
    S1(("Mulai"))
    P1["Isi kata sandi saat ini, kata sandi baru dan konfirmasi"]
  end
  subgraph L_Android["Android"]
    D1{"Konfirmasi sesuai?"}
    A1["Kirim permintaan perubahan"]
    A2["Tampilkan kesalahan konfirmasi"]
    A3["Reset formulir dan pertahankan sesi perangkat ini"]
    A4["Tampilkan kesalahan atau arahkan ke Masuk bila sesi tidak berlaku"]
    E1((("Selesai")))
    E2((("Selesai")))
  end
  subgraph L_API["API"]
    API1["Periksa sesi, batas percobaan, dan aturan kata sandi"]
    D2{"Perubahan diterima?"}
  end
  subgraph L_DB["PostgreSQL"]
    DB1["Simpan hash baru dan cabut sesi lain dalam transaksi"]
  end

  S1 --> P1 --> D1
  D1 -->|"[sesuai]"| A1 --> API1 --> D2
  D1 -->|"[berbeda]"| A2 --> E1
  D2 -->|"[sesi aktif, sandi saat ini benar, sandi baru sah dan berbeda]"| DB1 --> A3 --> E2
  D2 -->|"[ditolak]"| A4 --> E2
```

</details>

### 2.3 Analisis kata benda dan Class Diagram

| Kata benda | Klasifikasi | Alasan |
| --- | --- | --- |
| Mahasiswa, fakultas | Entitas domain | Mempunyai identitas tetap dan siklus perubahan yang dapat ditelusuri. |
| Akun petugas, undangan, sesi | Entitas akses | Masing-masing memiliki identitas dan aturan masa berlaku atau status. Peran Petugas pada Use Case Diagram berinteraksi melalui akun. |
| Foto mahasiswa, foto petugas | Entitas bergantung | Foto memakai kunci pemilik sendiri dan hilang bila pemilik dihapus dari basis data. |
| Foto | Abstraksi kelas analisis | Menyatukan atribut yang sama pada dua jenis foto dan kontrak validasi ukuran. Basis data menyimpan struktur foto pada dua tabel pemilik masing-masing. |
| NIM, nama, jenis kelamin, waktu | Atribut atau tipe nilai | Menjelaskan objek pemilik tanpa siklus hidup berdiri sendiri. |
| Cakupan, snapshot, baris laporan | Nilai turunan | Menyimpan salinan hasil pembacaan untuk satu pratinjau dan pembuatan PDF. |
| Kartu, riwayat, statistik | Model tampilan atau hasil kueri | Kartu berasal dari detail, riwayat dari pengurutan daftar, dan statistik dari agregasi. |
| Penyaji laporan | Kelas kontrol analisis | Mengatur tampilan snapshot, pembentukan PDF, dan delegasi ke layanan Android. |

![Class Diagram analisis Akademik UBD](diagram/class.svg)

Kelas memakai tiga kompartemen. `+` menandai operasi publik, `-` menandai atribut privat, dan `#` menandai operasi terlindungi pada abstraksi Foto. Operasi memodelkan tanggung jawab OOAD. Implementasi TypeScript memakai fungsi, route handler, kueri, dan komponen React untuk tanggung jawab itu.

| Relasi | Arti |
| --- | --- |
| Fakultas **1** — **0..\*** Mahasiswa | Asosiasi (**One-to-Many**, `1 : 0..*`). Mahasiswa harus punya tepat satu fakultas dan dapat berpindah ke fakultas lain. |
| Mahasiswa **1** ◆— **0..1** FotoMahasiswa dan AkunPetugas **1** ◆— **0..1** FotoPetugas | Komposisi (**One-to-One opsional**, `1 : 0..1`). Identitas foto bergantung pada satu pemilik, dengan FK yang juga menjadi PK. |
| AkunPetugas **1** — **0..\*** SesiPetugas | Asosiasi (**One-to-Many**, `1 : 0..*`). Setiap sesi terkait satu akun. Satu akun dapat punya beberapa sesi aktif atau tercabut. |
| UndanganPetugas **0..\*** — **0..1** AkunPetugas | Asosiasi (**One-to-Many opsional**, `0..1 : 0..*`). Satu undangan belum dipakai atau dipakai oleh satu akun. Multiplisitas dari sisi akun mengikuti skema fisik karena `used_by` memiliki FK tanpa batasan unik. Alur registrasi normal membuat akun baru saat memakai undangan. |
| FotoMahasiswa dan FotoPetugas ▷ Foto | Generalisasi konseptual berdasarkan properti dan perilaku foto yang sama. |
| SnapshotLaporan **1** ◆— **0..\*** BarisLaporan | Komposisi nilai (**One-to-Many**, `1 : 0..*`). Satu snapshot dapat kosong. Setiap baris merupakan salinan milik snapshot tersebut. |
| SnapshotLaporan ⇢ Mahasiswa, Fakultas, FotoMahasiswa | Dependensi. Snapshot menyalin identitas, referensi fakultas, dan miniatur opsional. |
| PenyajiLaporan ⇢ SnapshotLaporan | Dependensi pemakaian. PDF mengikuti snapshot aktif yang sama dengan pratinjau. |

Tipe analisis `DataMahasiswa` adalah masukan perubahan identitas, `ReferensiFakultas` memuat ID dan nama fakultas, `VarianFoto` memilih gambar utama atau miniatur, dan `JenisKelamin` berisi `PRIA` serta `WANITA`. [Sumber PlantUML](diagram/class.puml) · [Tipe API Android](../../src/lib/api.ts) · [Logika laporan](../../src/features/report.tsx)

<details>
<summary>Kode PlantUML (<code>diagram/class.puml</code>)</summary>

```plantuml
@startuml
title Model kelas analisis Akademik UBD
skinparam defaultFontName DejaVu Sans
skinparam classAttributeIconSize 0
hide empty members
package "Pendataan" {
  class Fakultas <<entity>> {
    - id: UUID
    - nama: String
    + ubahNama(nama: String): void
  }
  class Mahasiswa <<entity>> {
    - id: UUID
    - nim: String
    - nama: String
    - jenisKelamin: JenisKelamin
    - dicatatPada: Instant
    - diubahPada: Instant
    - revisi: Integer
    + koreksi(data: DataMahasiswa, revisiHarapan: Integer): void
    + pindahkanKe(tujuan: Fakultas): void
  }
  class FotoMahasiswa <<entity>> {
    - mahasiswaId: UUID
    + ganti(jpeg: Bytes, revisiMahasiswa: Integer): void
  }
  abstract class Foto <<konsep bersama>> {
    - revisi: Integer
    - jpeg: Bytes
    - miniatur: Bytes
    + baca(varian: VarianFoto): Bytes
    # ukuranSah(jpeg: Bytes, miniatur: Bytes): Boolean
  }
}
package "Akses" {
  class AkunPetugas <<entity>> {
    - id: UUID
    - namaPengguna: String
    - namaTampilan: String [0..1]
    - hashKataSandi: String
    - dibuatPada: Instant
    - diubahPada: Instant
    + ubahNamaTampilan(nama: String): void
    + ubahHashKataSandi(hash: String): void
  }
  class FotoPetugas <<entity>> {
    - petugasId: UUID
    + ganti(jpeg: Bytes): void
  }
  class UndanganPetugas <<entity>> {
    - id: UUID
    - digestKode: Bytes
    - dibuatPada: Instant
    - kedaluwarsaPada: Instant
    - terpakaiPada: Instant [0..1]
    + berlakuPada(waktu: Instant): Boolean
    + tandaiTerpakai(akun: AkunPetugas): void
  }
  class SesiPetugas <<entity>> {
    - id: UUID
    - digestToken: Bytes
    - dibuatPada: Instant
    - kedaluwarsaPada: Instant
    - dicabutPada: Instant [0..1]
    + aktifPada(waktu: Instant): Boolean
    + cabut(waktu: Instant): void
  }
}
package "Pelaporan" {
  class SnapshotLaporan <<value object>> {
    - dibuatPada: Instant
    - cakupan: ReferensiFakultas [0..1]
    - total: Integer
    + berisiData(): Boolean
  }
  class BarisLaporan <<value object>> {
    - nim: String
    - nama: String
    - jenisKelamin: JenisKelamin
    - fakultas: ReferensiFakultas
    - miniatur: Bytes [0..1]
    + memilikiFoto(): Boolean
  }
  class PenyajiLaporan <<control>> {
    - snapshotAktif: SnapshotLaporan [0..1]
    - uriPdf: URI [0..1]
    + tampilkanPratinjau(snapshot: SnapshotLaporan): void
    + buatPdf(): URI
    + cetakPdf(uri: URI): void
    + bagikanPdf(uri: URI): void
  }
}
Fakultas "1" -- "0..*" Mahasiswa : menaungi
Mahasiswa "1" *-- "0..1" FotoMahasiswa : memiliki
AkunPetugas "1" *-- "0..1" FotoPetugas : memiliki
AkunPetugas "1" -- "0..*" SesiPetugas : membuka
UndanganPetugas "0..*" -- "0..1" AkunPetugas : digunakan oleh
Foto <|-- FotoMahasiswa
Foto <|-- FotoPetugas
SnapshotLaporan "1" *-- "0..*" BarisLaporan : memuat salinan
SnapshotLaporan ..> Mahasiswa : menyalin identitas
SnapshotLaporan ..> Fakultas : menyalin referensi
SnapshotLaporan ..> FotoMahasiswa : menyalin miniatur
PenyajiLaporan ..> SnapshotLaporan : menyajikan
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
classDiagram
  %% Paket: Pendataan
  class Fakultas {
    <<entity>>
    -id: UUID
    -nama: String
    +ubahNama(nama: String) void
  }
  class Mahasiswa {
    <<entity>>
    -id: UUID
    -nim: String
    -nama: String
    -jenisKelamin: JenisKelamin
    -dicatatPada: Instant
    -diubahPada: Instant
    -revisi: Integer
    +koreksi(data: DataMahasiswa, revisiHarapan: Integer) void
    +pindahkanKe(tujuan: Fakultas) void
  }
  class FotoMahasiswa {
    <<entity>>
    -mahasiswaId: UUID
    +ganti(jpeg: Bytes, revisiMahasiswa: Integer) void
  }
  class Foto {
    <<abstract>>
    -revisi: Integer
    -jpeg: Bytes
    -miniatur: Bytes
    +baca(varian: VarianFoto) Bytes
    #ukuranSah(jpeg: Bytes, miniatur: Bytes) Boolean
  }

  %% Paket: Akses
  class AkunPetugas {
    <<entity>>
    -id: UUID
    -namaPengguna: String
    -namaTampilan: String (0..1)
    -hashKataSandi: String
    -dibuatPada: Instant
    -diubahPada: Instant
    +ubahNamaTampilan(nama: String) void
    +ubahHashKataSandi(hash: String) void
  }
  class FotoPetugas {
    <<entity>>
    -petugasId: UUID
    +ganti(jpeg: Bytes) void
  }
  class UndanganPetugas {
    <<entity>>
    -id: UUID
    -digestKode: Bytes
    -dibuatPada: Instant
    -kedaluwarsaPada: Instant
    -terpakaiPada: Instant (0..1)
    +berlakuPada(waktu: Instant) Boolean
    +tandaiTerpakai(akun: AkunPetugas) void
  }
  class SesiPetugas {
    <<entity>>
    -id: UUID
    -digestToken: Bytes
    -dibuatPada: Instant
    -kedaluwarsaPada: Instant
    -dicabutPada: Instant (0..1)
    +aktifPada(waktu: Instant) Boolean
    +cabut(waktu: Instant) void
  }

  %% Paket: Pelaporan
  class SnapshotLaporan {
    <<value object>>
    -dibuatPada: Instant
    -cakupan: ReferensiFakultas (0..1)
    -total: Integer
    +berisiData() Boolean
  }
  class BarisLaporan {
    <<value object>>
    -nim: String
    -nama: String
    -jenisKelamin: JenisKelamin
    -fakultas: ReferensiFakultas
    -miniatur: Bytes (0..1)
    +memilikiFoto() Boolean
  }
  class PenyajiLaporan {
    <<control>>
    -snapshotAktif: SnapshotLaporan (0..1)
    -uriPdf: URI (0..1)
    +tampilkanPratinjau(snapshot: SnapshotLaporan) void
    +buatPdf() URI
    +cetakPdf(uri: URI) void
    +bagikanPdf(uri: URI) void
  }

  Fakultas "1" -- "0..*" Mahasiswa : menaungi
  Mahasiswa "1" *-- "0..1" FotoMahasiswa : memiliki
  AkunPetugas "1" *-- "0..1" FotoPetugas : memiliki
  AkunPetugas "1" -- "0..*" SesiPetugas : membuka
  UndanganPetugas "0..*" -- "0..1" AkunPetugas : digunakan oleh
  Foto <|-- FotoMahasiswa
  Foto <|-- FotoPetugas
  SnapshotLaporan "1" *-- "0..*" BarisLaporan : memuat salinan
  SnapshotLaporan ..> Mahasiswa : menyalin identitas
  SnapshotLaporan ..> Fakultas : menyalin referensi
  SnapshotLaporan ..> FotoMahasiswa : menyalin miniatur
  PenyajiLaporan ..> SnapshotLaporan : menyajikan
```

</details>

### 2.4 Entity Relationship Diagram

![ERD relasional Akademik UBD](diagram/erd.svg)

`PK` berarti primary key, `FK` berarti foreign key, `UQ` berarti unique, dan bintang menandai kolom wajib. Crow’s foot menunjukkan kardinalitas banyak. Lingkaran menunjukkan relasi opsional.

ERD memuat tujuh tabel domain dari migrasi. `schema_migrations` adalah tabel operasional terpisah. Laporan dibentuk dari `students`, `faculties`, dan `student_photos`. Kartu, riwayat, statistik, dan status filter juga berasal dari data yang sudah tersedia melalui kueri atau keadaan lokal. [Sumber PlantUML](diagram/erd.puml) · [Migrasi awal](../../server/migrations/001-initial.sql) · [Migrasi foto mahasiswa](../../server/migrations/002-student-photos.sql) · [Migrasi profil petugas](../../server/migrations/003-staff-profiles.sql)

#### Tabel relasi dan kardinalitas ERD

| Relasi Tabel | Kardinalitas | Kunci Asing (FK) & Aksi Hapus | Penjelasan |
| --- | --- | --- | --- |
| `faculties` → `students` | **One-to-Many** (`1 : 0..*`) | `students.faculty_id` (`ON DELETE RESTRICT`) | Satu fakultas menaungi nol atau banyak mahasiswa; setiap mahasiswa wajib masuk tepat satu fakultas. |
| `students` → `student_photos` | **One-to-One opsional** (`1 : 0..1`) | `student_photos.student_id` (`PK, FK`, `ON DELETE CASCADE`) | Setiap mahasiswa memiliki paling banyak satu foto profil. |
| `staff_accounts` → `staff_photos` | **One-to-One opsional** (`1 : 0..1`) | `staff_photos.staff_id` (`PK, FK`, `ON DELETE CASCADE`) | Setiap akun petugas memiliki paling banyak satu foto profil. |
| `staff_accounts` → `staff_sessions` | **One-to-Many** (`1 : 0..*`) | `staff_sessions.staff_id` (`ON DELETE NO ACTION`) | Satu akun petugas dapat memiliki nol atau banyak sesi (aktif/tercabut). |
| `staff_accounts` → `staff_invitations` | **One-to-Many opsional** (`0..1 : 0..*`) | `staff_invitations.used_by` (`NULL`, `ON DELETE NO ACTION`) | Satu undangan belum terpakai (`NULL`) atau dipakai oleh satu akun; pada alur registrasi normal, 1 undangan menghasilkan 1 akun baru. |

Relasi **Many-to-Many (M:N)** tidak terdapat pada skema ini karena setiap mahasiswa hanya terdaftar pada tepat satu fakultas, sementara fitur seperti KRS atau mata kuliah (yang membutuhkan tabel penghubung M:N) berada di luar cakupan aplikasi.

<details>
<summary>Kode PlantUML (<code>diagram/erd.puml</code>)</summary>

```plantuml
@startuml
title ERD logis PostgreSQL Akademik UBD
skinparam defaultFontName DejaVu Sans
skinparam linetype ortho
hide circle
entity faculties {
  * id : uuid <<PK>>
  --
  * name : varchar(120) <<UQ>>
}
entity students {
  * id : uuid <<PK>>
  --
  * nim : varchar(32) <<UQ>>
  * name : varchar(120)
  * gender : varchar(6)
  * faculty_id : uuid <<FK>>
  * created_at : timestamptz
  * updated_at : timestamptz
  * revision : integer
}
entity student_photos {
  * student_id : uuid <<PK, FK>>
  --
  * revision : integer
  * image : bytea
  * thumbnail : bytea
}
entity staff_accounts {
  * id : uuid <<PK>>
  --
  * username : varchar(32) <<UQ>>
  display_name : varchar(120)
  * password_hash : text
  * created_at : timestamptz
  * updated_at : timestamptz
}
entity staff_photos {
  * staff_id : uuid <<PK, FK>>
  --
  * revision : integer
  * image : bytea
  * thumbnail : bytea
}
entity staff_invitations {
  * id : uuid <<PK>>
  --
  * code_digest : bytea <<UQ>>
  * created_at : timestamptz
  * expires_at : timestamptz
  used_at : timestamptz
  used_by : uuid <<FK>>
}
entity staff_sessions {
  * id : uuid <<PK>>
  --
  * staff_id : uuid <<FK>>
  * token_digest : bytea <<UQ>>
  * created_at : timestamptz
  * expires_at : timestamptz
  revoked_at : timestamptz
}
faculties ||--o{ students : "menaungi\n1:N (One-to-Many)"
students ||--o| student_photos : "memiliki\n1:0..1 (One-to-One)"
staff_accounts ||--o| staff_photos : "memiliki\n1:0..1 (One-to-One)"
staff_accounts ||--o{ staff_sessions : "membuka\n1:N (One-to-Many)"
staff_accounts |o--o{ staff_invitations : "digunakan oleh\n0..1:N (One-to-Many opsional)"
staff_accounts -[hidden]- faculties
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
erDiagram
  faculties {
    uuid id PK "NOT NULL"
    varchar name UK "varchar(120), NOT NULL"
  }
  students {
    uuid id PK "NOT NULL"
    varchar nim UK "varchar(32), NOT NULL"
    varchar name "varchar(120), NOT NULL"
    varchar gender "varchar(6), PRIA|WANITA"
    uuid faculty_id FK "NOT NULL"
    timestamptz created_at "NOT NULL"
    timestamptz updated_at "NOT NULL"
    integer revision "NOT NULL, > 0"
  }
  student_photos {
    uuid student_id PK, FK "NOT NULL"
    integer revision "NOT NULL, > 0"
    bytea image "NOT NULL, 1..262144 byte"
    bytea thumbnail "NOT NULL, 1..12288 byte"
  }
  staff_accounts {
    uuid id PK "NOT NULL"
    varchar username UK "varchar(32), NOT NULL"
    varchar display_name "varchar(120), NULL"
    text password_hash "NOT NULL"
    timestamptz created_at "NOT NULL"
    timestamptz updated_at "NOT NULL"
  }
  staff_photos {
    uuid staff_id PK, FK "NOT NULL"
    integer revision "NOT NULL, > 0"
    bytea image "NOT NULL, 1..262144 byte"
    bytea thumbnail "NOT NULL, 1..12288 byte"
  }
  staff_invitations {
    uuid id PK "NOT NULL"
    bytea code_digest UK "NOT NULL"
    timestamptz created_at "NOT NULL"
    timestamptz expires_at "NOT NULL"
    timestamptz used_at "NULL"
    uuid used_by FK "NULL"
  }
  staff_sessions {
    uuid id PK "NOT NULL"
    uuid staff_id FK "NOT NULL"
    bytea token_digest UK "NOT NULL"
    timestamptz created_at "NOT NULL"
    timestamptz expires_at "NOT NULL"
    timestamptz revoked_at "NULL"
  }

  faculties ||--o{ students : "menaungi (1:N One-to-Many)"
  students ||--o| student_photos : "memiliki (1:0..1 One-to-One)"
  staff_accounts ||--o| staff_photos : "memiliki (1:0..1 One-to-One)"
  staff_accounts ||--o{ staff_sessions : "membuka (1:N One-to-Many)"
  staff_accounts |o--o{ staff_invitations : "digunakan oleh (0..1:N One-to-Many opsional)"
```

</details>

### 2.5 Flowchart Alur Aplikasi (End-to-End)

Flowchart ini memetakan satu alur menyeluruh **Akademik UBD (`v0.4.0`)** dengan simbol standar **ANSI/ISO** — mulai dari aplikasi dibuka, pengecekan sesi di `SecureStore`, pendaftaran dengan kode undangan (kata sandi minimal 6 karakter) atau login, navigasi Beranda, lima cabang fitur utama, hingga keluar dari aplikasi.

![Flowchart Alur Aplikasi Akademik UBD](diagram/flowchart-alur-aplikasi.svg)

| Simbol ANSI/ISO | Bentuk pada Diagram | Arti |
| --- | --- | --- |
| **Terminator** | Oval / kapsul (`#1D1D1F`) | Titik awal (*Mulai*) dan akhir (*Selesai / Layar Masuk*). |
| **Input / Output** | Jajargenjang biru lembut (`#E8F2FC`) | Masukan pengguna, tampilan antarmuka, dan keluaran PDF A4. |
| **Proses** | Persegi panjang putih | Pengolahan sistem (verifikasi token, invalidasi cache, render PDF, cabut sesi). |
| **Keputusan** | Belah ketupat berbatas biru | Percabangan kondisi `Ya` / `Tidak` (sesi, validasi, revisi, hapus fakultas, lanjut). |
| **Basis Data** | Silinder gelap (`#1D1D1F`) | Operasi baca/tulis/transaksi pada PostgreSQL atau penyimpanan `SecureStore`. |
| **Galat / Konflik** | Jajargenjang merah lembut (`#FCEAEA`) | Pesan validasi, penolakan `400`/`409`/`429`, dan mempertahankan draf. |

[Sumber Mermaid (.mmd)](diagram/flowchart-alur-aplikasi.mmd)

<details>
<summary>Kode Mermaid.js (<code>diagram/flowchart-alur-aplikasi.mmd</code> — siap render di GitHub / draw.io)</summary>

```mermaid
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false, "nodeSpacing": 30, "rankSpacing": 40, "curve": "linear"}, "themeVariables": {"fontFamily": "DejaVu Sans, Arial, sans-serif", "fontSize": "14px"}}}%%
flowchart TD
  %% Simbol Standar ANSI/ISO Flowchart — Akademik UBD (v0.4.0)
  subgraph AUTH["1. Akses & Autentikasi"]
    direction LR
    Start(["Mulai:\nBuka Aplikasi"])
    CheckSess["Cek Token\nSecureStore & API"]
    SessOK{"Sesi\nAktif?"}
    HasAcc{"Punya\nAkun?"}

    subgraph REG["Daftar Akun Baru"]
      direction TB
      RegIn[/"Input Undangan,\nUsername & Sandi (min. 6)"/]
      RegVal{"Valid?"}
      RegErr[/"Error\n400 / 409 / 429"/]
      RegSave[("PostgreSQL:\nBuat Akun")]
    end

    subgraph LOG["Masuk (Login)"]
      direction TB
      LogIn[/"Input Username\n& Kata Sandi"/]
      LogVal{"Valid?"}
      LogErr[/"Pesan Gagal\n/ Rate Limit"/]
      SaveSess["Simpan Token\n12 Jam"]
    end
  end

  subgraph HUB["2. Beranda & Percabangan 5 Fitur Utama"]
    direction TB
    Home[/"Beranda: KPI, Banner GIF, 6 Pintasan & 3 Tab Bawah"/]
    Menu{"Pilih Fitur / Menu"}

    subgraph FEAT[" "]
      direction LR
      subgraph F1["Data Mahasiswa"]
        direction TB
        M_In[/"Cari / Filter / Isi\nData & Foto"/]
        M_Val{"NIM Unik &\nRevisi OK?"}
        M_Err[/"Konflik 409\n(Simpan Draf)"/]
        M_DB[("DB: Simpan\nMahasiswa")]
      end

      subgraph F2["Kelola Fakultas"]
        direction TB
        F_Act{"Hapus yg\nBerisi?"}
        F_Pick[/"Pilih Fakultas\nTujuan"/]
        F_DB[("DB: Pindah &\nHapus Atomik")]
        F_Cache["Invalidasi\n5 Cache"]
      end

      subgraph F3["Kartu / Riwayat / Statistik"]
        direction TB
        V_DB[("DB: Detail / Sort\n/ Agregasi")]
        V_Out[/"Kartu 2 Sisi,\nRiwayat / Statistik"/]
      end

      subgraph F4["Laporan PDF A4"]
        direction TB
        R_Scope[/"Pilih Cakupan\nFakultas"/]
        R_Snap[("DB: Snapshot\nTunggal")]
        R_Has{"Total\n> 0?"}
        R_Empty[/"Data\nKosong"/]
        R_PDF["Render PDF A4\nLokal"]
        R_Out[/"Cetak / Bagikan\nPDF A4"/]
      end

      subgraph F5["Profil & Tema"]
        direction TB
        P_Act[/"Ubah Nama, Foto,\nSandi (min. 6) / Tema"/]
        P_DB[("DB / SecureStore:\nSimpan & Cabut Lain")]
      end
    end
  end

  subgraph ENDFLOW["3. Keluar atau Lanjut"]
    direction LR
    Continue{"Lanjut\nAktivitas?"}
    Logout["Cabut Sesi API &\nHapus Token / Cache"]
    Finish(["Selesai /\nLayar Masuk"])
  end

  %% Alur Akses
  Start --> CheckSess --> SessOK
  SessOK -->|"Ya"| Home
  SessOK -->|"Tidak"| HasAcc
  HasAcc -->|"Belum"| RegIn --> RegVal
  RegVal -->|"Tidak"| RegErr --> RegIn
  RegVal -->|"Ya"| RegSave --> LogIn
  HasAcc -->|"Sudah"| LogIn --> LogVal
  LogVal -->|"Tidak"| LogErr --> LogIn
  LogVal -->|"Ya"| SaveSess --> Home

  %% Alur 5 Fitur
  Home --> Menu
  Menu -->|"Mahasiswa"| M_In --> M_Val
  M_Val -->|"Tidak"| M_Err --> M_In
  M_Val -->|"Ya"| M_DB --> Continue

  Menu -->|"Fakultas"| F_Act
  F_Act -->|"Ya"| F_Pick --> F_DB
  F_Act -->|"Tidak"| F_DB
  F_DB --> F_Cache --> Continue

  Menu -->|"Lihat"| V_DB --> V_Out --> Continue

  Menu -->|"Laporan"| R_Scope --> R_Snap --> R_Has
  R_Has -->|"Tidak"| R_Empty --> Continue
  R_Has -->|"Ya"| R_PDF --> R_Out --> Continue

  Menu -->|"Profil"| P_Act --> P_DB --> Continue

  %% Loop & Selesai
  Continue -->|"Ya"| Home
  Continue -->|"Keluar"| Logout --> Finish

  %% Tema Warna Akademik UBD Editorial
  classDef terminator fill:#1D1D1F,stroke:#1D1D1F,color:#FFFFFF,stroke-width:1.6px;
  classDef io fill:#E8F2FC,stroke:#0066CC,color:#1D1D1F,stroke-width:1.4px;
  classDef process fill:#FFFFFF,stroke:#1D1D1F,color:#1D1D1F,stroke-width:1.3px;
  classDef decision fill:#F5F5F7,stroke:#0066CC,color:#1D1D1F,stroke-width:1.6px;
  classDef db fill:#1D1D1F,stroke:#2997FF,color:#FFFFFF,stroke-width:1.5px;
  classDef err fill:#FCEAEA,stroke:#C92A2A,color:#7A1616,stroke-width:1.3px;

  class Start,Finish terminator;
  class RegIn,LogIn,Home,M_In,F_Pick,V_Out,R_Scope,R_Empty,R_Out,P_Act io;
  class CheckSess,SaveSess,F_Cache,R_PDF,Logout process;
  class SessOK,HasAcc,RegVal,LogVal,Menu,M_Val,F_Act,R_Has,Continue decision;
  class RegSave,M_DB,F_DB,V_DB,R_Snap,P_DB db;
  class RegErr,LogErr,M_Err err;

  style AUTH fill:#FAFAFC,stroke:#D2D2D7,stroke-width:1.2px,color:#1D1D1F
  style REG fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#0066CC
  style LOG fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#0066CC
  style HUB fill:#F0F6FC,stroke:#C5DDF8,stroke-width:1.2px,color:#0066CC
  style FEAT fill:transparent,stroke:transparent
  style F1 fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#1D1D1F
  style F2 fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#1D1D1F
  style F3 fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#1D1D1F
  style F4 fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#1D1D1F
  style F5 fill:#FFFFFF,stroke:#E5E5EA,stroke-width:1px,color:#1D1D1F
  style ENDFLOW fill:#FAFAFC,stroke:#D2D2D7,stroke-width:1.2px,color:#1D1D1F
```

</details>

## 3. Perancangan solusi teknis

### 3.1 Desain basis data

Spesifikasi berikut memakai nama kolom dan tipe PostgreSQL dari migrasi yang sudah ada. `NN` berarti `NOT NULL`. Kolom yang ditandai opsional menerima `NULL`. PK secara implisit wajib dan unik. UUID bisnis dibuat oleh aplikasi server.

| Tabel | Kolom | Tipe | Kunci, nullability, dan nilai awal |
| --- | --- | --- | --- |
| `faculties` | `id` | `uuid` | PK |
| | `name` | `varchar(120)` | NN, UQ |
| `students` | `id` | `uuid` | PK |
| | `nim` | `varchar(32)` | NN, UQ, 1–32 digit ASCII, disimpan sebagai teks |
| | `name` | `varchar(120)` | NN, tidak kosong setelah pemangkasan |
| | `gender` | `varchar(6)` | NN, `PRIA` atau `WANITA` |
| | `faculty_id` | `uuid` | NN, FK → `faculties.id`, `ON DELETE RESTRICT` |
| | `created_at` | `timestamptz` | NN, awal `now()` |
| | `updated_at` | `timestamptz` | NN, awal `now()` |
| | `revision` | `integer` | NN, awal 1, positif |
| `student_photos` | `student_id` | `uuid` | PK dan FK → `students.id`, `ON DELETE CASCADE` |
| | `revision` | `integer` | NN, positif. Diisi dari revisi mahasiswa saat foto ditulis. |
| | `image` | `bytea` | NN, 1–262.144 byte |
| | `thumbnail` | `bytea` | NN, 1–12.288 byte |
| `staff_accounts` | `id` | `uuid` | PK |
| | `username` | `varchar(32)` | NN, UQ, pola `[a-z0-9._-]{3,32}` |
| | `display_name` | `varchar(120)` | Opsional, tidak kosong setelah pemangkasan jika terisi |
| | `password_hash` | `text` | NN |
| | `created_at` | `timestamptz` | NN, awal `now()` |
| | `updated_at` | `timestamptz` | NN, awal `now()` |
| `staff_photos` | `staff_id` | `uuid` | PK dan FK → `staff_accounts.id`, `ON DELETE CASCADE` |
| | `revision` | `integer` | NN, awal 1, positif |
| | `image` | `bytea` | NN, 1–262.144 byte |
| | `thumbnail` | `bytea` | NN, 1–12.288 byte |
| `staff_invitations` | `id` | `uuid` | PK |
| | `code_digest` | `bytea` | NN, UQ |
| | `created_at` | `timestamptz` | NN, awal `now()` |
| | `expires_at` | `timestamptz` | NN, harus lebih baru dari `created_at` |
| | `used_at` | `timestamptz` | Opsional, status NULL harus sama dengan `used_by` |
| | `used_by` | `uuid` | FK opsional → `staff_accounts.id`, default `ON DELETE NO ACTION` |
| `staff_sessions` | `id` | `uuid` | PK |
| | `staff_id` | `uuid` | NN, FK → `staff_accounts.id`, default `ON DELETE NO ACTION` |
| | `token_digest` | `bytea` | NN, UQ |
| | `created_at` | `timestamptz` | NN, awal `now()` |
| | `expires_at` | `timestamptz` | NN, harus lebih baru dari `created_at` |
| | `revoked_at` | `timestamptz` | Opsional |
| `schema_migrations` | `name` | `text` | PK, metadata operasional |
| | `digest` | `bytea` | NN, checksum berkas migrasi |

| Indeks eksplisit | Kolom | Kegunaan |
| --- | --- | --- |
| `students_name_nim_idx` | `name, nim` | Urutan daftar berdasarkan identitas. |
| `students_recent_idx` | `created_at DESC, id DESC` | Urutan kronologi stabil. |
| `students_faculty_name_idx` | `faculty_id, name, nim` | Pemilihan fakultas dengan urutan nama dan NIM. |
| `staff_sessions_expiry_idx` | `expires_at` | Mendukung penyaringan sesi menurut masa berlaku. |

#### Aturan implementasi penting

- NIM berawalan nol dipertahankan. Keunikan NIM dijamin oleh PostgreSQL walaupun dua permintaan berjalan bersamaan.
- Pembuatan akun dan konsumsi undangan dilakukan dalam satu transaksi. Untuk koreksi mahasiswa, perubahan identitas dan foto juga dilakukan bersama.
- Fakultas tujuan harus berbeda dari sumber dan masih tersedia. Pemindahan semua mahasiswa serta penghapusan sumber dilakukan dalam satu transaksi.
- Kata sandi disimpan sebagai hash Argon2. Token sesi dan kode undangan direpresentasikan sebagai digest di server. Sesi berlaku 12 jam sejak login. Android menyimpan token dan preferensi tema di SecureStore.
- Periksa validasi nama, jenis kelamin, dan foto di API. Untuk foto mahasiswa yang dikoreksi, field foto yang absen mempertahankan foto, nilai `null` menghapusnya, dan JPEG baru menggantinya. Miniatur foto bersifat opsional pada snapshot.
- Pratinjau dan PDF berbagi satu snapshot. Aplikasi menyimpan PDF sementara pada cache perangkat. Cakupan baru membutuhkan snapshot baru.

[Desain sistem](../SYSTEM-DESIGN.md) · [DDL](../../server/migrations/) · [Pelaksana migrasi](../../server/src/db.ts)

### 3.2 Arsitektur sistem dan kontrak antarlapisan

![Arsitektur Android, API, dan PostgreSQL](diagram/arsitektur.svg)

Akademik UBD menggunakan arsitektur client–server dengan tiga lapisan logis. Aplikasi Android merender antarmuka, memelihara keadaan layar dan cache kueri, serta membentuk PDF dari snapshot. API Fastify menerima JSON, memeriksa sesi dan masukan, menjalankan transaksi, serta menyediakan data siap tampil. PostgreSQL memegang relasi, batasan unik, dan data persisten. CLI menjalankan operasi teknis menggunakan koneksi basis data dengan hak yang sesuai. Konfigurasi produksi menggunakan HTTPS melalui Cloudflare Tunnel. Jalur PostgreSQL eksternal mendukung TLS. Distribusi APK bertanda tangan memakai GitHub Actions dan GitHub Release. [Sumber PlantUML](diagram/arsitektur.puml) · [Arsitektur](../ARCHITECTURE.md) · [Operasional](../OPERATIONS.md)

<details>
<summary>Kode PlantUML (<code>diagram/arsitektur.puml</code>)</summary>

```plantuml
@startuml
title Arsitektur client–server Akademik UBD
left to right direction
skinparam defaultFontName DejaVu Sans
skinparam componentStyle rectangle
actor Petugas
actor "Pengelola teknis" as Ops
rectangle Android {
  component "Aplikasi\nExpo Router + React Native" as App
  component "SecureStore dan cache" as Local
  component "Galeri, cetak, berbagi" as OS
}
rectangle "Lingkungan server" {
  component "REST API\nFastify + TypeScript" as API
  component "CLI operasional" as CLI
  database "PostgreSQL" as DB
}
Petugas --> App
Ops --> CLI
App --> API : JSON / HTTPS produksi
App --> Local : token, preferensi, PDF
App --> OS : pilih gambar, distribusi PDF
API --> DB : query dan transaksi
CLI --> DB : migrasi, undangan, seed demo
@enduml
```

</details>

<details>
<summary>Versi Mermaid.js (siap render di GitHub / draw.io)</summary>

```mermaid
flowchart LR
  Petugas(["Aktor: Petugas"])
  Ops(["Aktor: Pengelola teknis"])

  subgraph Android["Android"]
    App["Aplikasi<br/>Expo Router + React Native"]
    Local["SecureStore dan cache"]
    OS["Galeri, cetak, berbagi"]
  end

  subgraph Server["Lingkungan server"]
    API["REST API<br/>Fastify + TypeScript"]
    CLI["CLI operasional"]
    DB[("PostgreSQL")]
  end

  Petugas --> App
  Ops --> CLI
  App -->|"JSON / HTTPS produksi"| API
  App -->|"token, preferensi, PDF"| Local
  App -->|"pilih gambar, distribusi PDF"| OS
  API -->|"query dan transaksi"| DB
  CLI -->|"migrasi, undangan, seed demo"| DB
```

</details>

| Use case | Alur antarlapisan |
| --- | --- |
| UC-01, UC-02 | CLI `migrate` dan `invite` → PostgreSQL. Readiness melalui `GET /health/ready`. |
| UC-03–05 | `POST /auth/register`, `POST /auth/login`, `GET /auth/session`, `POST /auth/logout`. |
| UC-06–08 | `GET/PATCH /profile`, `GET /profile/photo`, `POST /profile/password`. Tema disimpan lokal. |
| UC-09, UC-14, UC-15 | `GET /students`, `GET /students/{id}`, `GET /students/{id}/photo`. Riwayat menggunakan `sort=recent`. |
| UC-10, UC-11 | `POST /students` dan `PATCH /students/{id}`, dengan perubahan foto dalam badan permintaan. |
| UC-12, UC-13 | `GET/POST /faculties` dan `PATCH/DELETE /faculties/{id}`. Penghapusan sumber terisi menyertakan `reassignToFacultyId`. |
| UC-16 | `GET /students/statistics`. |
| UC-17–19 | `GET /reports/students` untuk snapshot. Pembentukan, cetak, dan berbagi PDF berjalan di Android. |
| UC-20 | Pemilih galeri Android. Profil mengirim JPEG setelah pemilihan. Formulir mahasiswa mengirim gambar saat petugas menyimpan draf. |

Endpoint di atas menggunakan prefiks `/api/v1`. Status `401` pada operasi privat memicu pemulihan akses di klien. Status `409` digunakan untuk konflik seperti NIM ganda, revisi usang, dan fakultas terpakai. [OpenAPI](../openapi.yaml) · [Pemasangan route API](../../server/src/app.ts) · [Logika data mahasiswa](../../server/src/students.ts)

### 3.3 Desain antarmuka Android

| Layar dan rute | Komponen input atau tindakan | Output dan umpan balik | Keterlacakan |
| --- | --- | --- | --- |
| Masuk · `/masuk` | Nama pengguna, kata sandi, Masuk, pindah ke Daftar. | Identitas UBD, versi dan kredit, status validasi, Beranda setelah berhasil. | UC-04, FR-13 |
| Daftar · `/daftar` | Kode undangan, nama pengguna, kata sandi, Buat akun. | Pesan bidang atau hasil pendaftaran. Arahkan ke Masuk setelah berhasil. | UC-03 |
| Beranda · `/beranda` | Cari nama/NIM, avatar Profil, mode tema, dan pintasan Data Mahasiswa, Fakultas, Laporan, Kartu, Riwayat, Statistik. | Identitas UBD, GIF atau versi diam, ringkasan data, versi dan kredit. | FR-03, FR-13, UC-08, UC-09, UC-12, UC-14–17 |
| Profil · `/profil` | Nama tampilan, pilih/hapus foto, kata sandi saat ini, baru dan konfirmasi, tema, Keluar. | Avatar atau inisial, nama pengguna hanya-baca, hasil simpan, kesalahan sandi, keadaan keluar. | UC-05–08, UC-20 |
| Mahasiswa · `/mahasiswa` | Pencarian, pilihan fakultas, tombol Tambah, pemilihan baris, muat lanjutan atau segarkan. | Nama, NIM, foto/siluet, keadaan muat, kosong, gagal, dan daftar berpaginasi. | UC-09, UC-10 |
| Tambah · `/mahasiswa/tambah` | NIM, nama, jenis kelamin, fakultas, foto opsional, Simpan dan Kembali. | Pratinjau foto, pesan validasi, konfirmasi buang bila draf berubah, detail setelah berhasil. | UC-10, UC-20 |
| Detail · `/mahasiswa/[id]` | Kembali, Ubah. | Nama, NIM, jenis kelamin, fakultas, foto/siluet, serta waktu pencatatan. | UC-09, UC-11, UC-15 |
| Ubah · `/mahasiswa/[id]/ubah` | Identitas awal terisi, NIM, nama, jenis kelamin, fakultas, foto/ganti/hapus, Simpan, Kembali. | Detail terbaru, konflik revisi dengan tindakan peninjauan, dan konfirmasi buang draf bila perlu. | UC-11, UC-20 |
| Fakultas · `/fakultas` | Buka daftar per fakultas, Tambah, Ubah nama, Hapus, pilih tujuan untuk sumber terisi. | Daftar fakultas, validasi nama, hasil pindah dan hapus, serta penyegaran data terkait. | UC-09, UC-12, UC-13 |
| Pemilih Kartu · `/kartu` | Cari dan pilih mahasiswa. | Daftar pilihan, keadaan pencarian kosong atau gagal. | UC-14 |
| Kartu · `/kartu/[id]` | Buka dan tinjau kartu, Kembali. | Nama, NIM, fakultas, serta foto/siluet. | UC-14 |
| Riwayat · `/mahasiswa?sort=recent` | Pilih entri, cari atau saring daftar. | Daftar dari waktu pencatatan terbaru dan akses detail. | UC-15 |
| Statistik · `/statistik` | Segarkan atau Coba lagi saat gagal. | Total mahasiswa dan distribusi per fakultas serta per jenis kelamin. | UC-16 |
| Laporan · `/laporan` | Cakupan fakultas, Siapkan PDF, Cetak, Bagikan. | Pratinjau, tanggal, total, baris dengan foto/siluet, PDF A4 atau status gagal/kosong. | UC-17–19 |
| Shell privat | Tab Beranda, Mahasiswa dan Laporan. Tombol Kembali Android menelusuri stack atau riwayat tab. | Verifikasi token di awal, layar Masuk ketika sesi tidak aktif, toast sebelum keluar pada tab akar. | FR-02, FR-03, FR-15 |

[Spesifikasi GUI](../UX-SPEC.md) · [Sistem desain](../../DESIGN.md) · [Direktori route Android](../../src/app/) · [Contoh PDF laporan](../../artifacts/Laporan-Mahasiswa-contoh.pdf)

### Catatan penggunaan dokumen

Untuk presentasi, jelaskan keterkaitan kebutuhan dengan satu skenario end-to-end. Tunjukkan **FR-05 → UC-10 → AD-02 → kolom unik `students.nim` → layar Tambah → QA-07**. Peragakan simpan NIM baru, coba simpan NIM yang sama, lalu cari kembali catatan awal. Lanjutkan dengan **FR-10 → UC-17–19 → AD-04 → SnapshotLaporan → layar Laporan → QA-11/QA-12** untuk memperlihatkan bagaimana pratinjau dan PDF memakai informasi yang sama. Gunakan data fiktif.

Diagram UML tersedia sebagai SVG siap tampil, kode PlantUML (`.puml` dan inline), serta versi Mermaid.js inline; **Flowchart Alur Aplikasi** (bagian 2.5) tersedia sebagai SVG berstandar ANSI/ISO dan sumber Mermaid.js (`.mmd` serta inline) yang siap dirender di GitHub maupun dipindahkan ke draw.io / StarUML. Hasil pengujian aplikasi dan pemeriksaan perangkat mengikuti bukti pada rencana pengujian. [Rencana pengujian](../TEST-PLAN.md) · [Catatan implementasi](../TASKS.md)
