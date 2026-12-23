# Desain Manki: arah "Katalog Presisi" (UI 08) & Logo "Roll Punch" (Logo 05)

Antarmuka kasir bersih berbasis label inventaris presisi: judul barang tampil hingga dua baris utuh, satuan dan sisa stok langsung terlihat tanpa membuka detail, dan panel keranjang putih/gelap terpisah rapi oleh garis tipis `1px`.

## Identitas & Logo
- **Logo 05 — Roll Punch**: siluet kertas struk thermal bergigi bawah dengan huruf `M` tegas, bar hijau `#137343`, dan titik merah `#c2291f` di latar `#17191c`.
- Berkas master ukuran penuh tersimpan di `aset/logo/` (SVG `1024×1024` & wordmark `1560×512`, plus PNG `2048×2048` / `2400×768`).
- Ikon aplikasi web/PWA (`public/ikon.svg`, `public/ikon-*.png`, `public/apple-touch-icon.png`) dibuat dari `public/ikon.svg` dan `alat/ikon-penuh.svg` lewat `node alat/ikon.mjs`. Ikon Android adaptif berada di `android/app/src/main/res/drawable/ikon_depan.xml` dan `ikon_satu_warna.xml`.

## Aturan pokok
1. **Nama barang utuh dan jelas.** Kartu etalase menampilkan pil satuan (`b.satuan`), kode/isi, judul 2 baris tanpa terpotong dini, bilah mikro stok, harga tebal sejajar kanan-kiri, dan status `Stok X` / `Habis`.
2. **Satu aksen utama teal.** Hijau-teal (`#0b6e66` terang, `#38cfc1` gelap) menandai navigasi aktif, kategori aktif, sorotan barang di keranjang, bilah stok sehat, dan tombol utama (`Bayar`, `Terima uang`, `Transaksi baru`).
3. **Merah khusus stok rendah/habis & bahaya.** Bilah stok dan angka sisa otomatis berubah menjadi `#b91c1c` (terang) / `#ff9c90` (gelap) saat stok menipis atau habis.
4. **Lempeng terpisah garis tipis.** Panel keranjang dan ringkasan laporan memakai permukaan kertas (`#ffffff` / `#111d1d`) dengan pembatas `1px` (`--garis`), bukan blok kontras berat.
5. **Navigasi berupa pil ringkas.** Logo di kiri mengembalikan ke layar `Jual`, kata navigasi aktif mendapat latar tint teal `14%`.
6. **Angka penting tetap `Pas`.** Total, kembalian, dan omzet besar tetap memakai `src/komponen/Pas.svelte` agar pas dari ribuan hingga jutaan rupiah.

## Warna (`src/tema/token.css`)
| Peran | Terang | Gelap |
|---|---|---|
| latar, kertas, kertas redup | `#edf2f1`, `#ffffff`, `#f4f8f7` | `#0d1616`, `#142222`, `#101b1b` |
| tinta, tinta redup | `#102a27`, `#4f6b67` | `#e8f4f3`, `#8cb2ae` |
| garis | `#cad7d4` | `#253d3c` |
| lempeng, naik, garis | `#ffffff`, `#eef5f4`, `#d1ddda` | `#111d1d`, `#192b2b`, `#26403f` |
| aksi, tekan, tinta aksi | `#0b6e66`, `#085852`, `#ffffff` | `#38cfc1`, `#26b7a9`, `#072220` |
| lunas (bidang, huruf) | `#0b6e66`, `#ffffff` | `#0d3a37`, `#7ff0e4` |
| bahaya, baik, fokus | `#b91c1c`, `#0b6e66`, `#0b6e66` | `#ff9c90`, `#5ce1d4`, `#38cfc1` |
| batang grafik | `#0b6e66` | `#38cfc1` |

## Huruf, Jarak, Sudut
- **Manki Lebar** (Anybody, 780): angka besar `Pas` dan tombol utama besar.
- **Manki Teks** (Instrument Sans, 400–700, angka sejajar): judul barang, navigasi, formulir, dan rincian.
- Jarak kelipatan 4 (`4, 8, 12, 16, 24, 32, 48`), sela kartu `7px`, sudut `6px` (`--sudut`) dan `8px` (`--sudut-luar`).
- Daftar warna kemasan lama (`src/tema/kemasan.css`) tetap dipakai pada lencana uang kembalian, avatar toko/barang (`Cip`), dan layar `Mulai`.
