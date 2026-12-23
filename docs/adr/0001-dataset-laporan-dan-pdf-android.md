# Dataset laporan dari backend dan PDF dari Android

**Status** — Keputusan rancangan

Laporan perlu cocok dengan pratinjau dan berfungsi dengan dialog cetak Android. Backend mengembalikan satu dataset dari pembacaan yang konsisten. Android memakai dataset tersebut untuk pratinjau dan PDF, sehingga perubahan data setelah pratinjau tidak memengaruhi PDF yang sedang dicetak. Pendekatan ini menghindari layanan render PDF serta penyimpanan dokumen pada server, dengan konsekuensi tata halaman dan konsumsi memori perlu dibuktikan pada Android. Beralih ke render server akan mengubah kontrak pratinjau, penanganan berkas, dan pengujian pencetakan.

Snapshot menyertakan JPEG kecil yang dibuat saat foto disimpan. Android menyematkan JPEG itu ke PDF agar ekspor tidak memerlukan pembacaan foto kedua. Foto yang kosong menggunakan siluet lokal pada kedua tampilan.
