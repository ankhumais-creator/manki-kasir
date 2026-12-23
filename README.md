# Manki

Kasir untuk semua jenis toko. Tetap jalan tanpa internet, dan bisa dipakai bersama di banyak perangkat kalau dijadikan online.

- Web, bisa dipasang di HP, tablet, dan PC: https://manki.kodokapp.com
- Android: https://manki.kodokapp.com/manki.apk
- Penjelasan: https://kodokapp.com/manki

Gratis di satu perangkat. Mode online di manki.kodokapp.com berlangganan karena servernya perlu biaya; tulis ke support@kodokapp.com. Kode servernya ada di sini, jadi kamu juga bisa menjalankannya sendiri.

## Cara kerjanya

Setiap kejadian di toko (penjualan, retur, barang masuk, ganti harga) disimpan di perangkat sebagai dokumen yang tidak pernah diubah. Stok, laporan, dan kasbon dihitung dari dokumen itu dan bisa dibangun ulang kapan saja.

Kalau tokonya online, dokumen yang sama dikirim ke server lalu ke perangkat lain. Server hanya menyimpan dan meneruskan, tidak menghitung. Urutan sampainya tidak berpengaruh: semua perangkat berakhir dengan angka yang sama.

Aplikasi mengirim hitungan pemakaian tanpa identitas ke api.kodokapp.com: pertama kali dipakai, dipakai pada hari itu dan bulan itu, dan masih dipakai setelah 7 hari, beserta jenisnya (web atau APK), versi Android, dan versi aplikasi. Isi toko tidak ikut. Hitungan ini hanya dikirim oleh aplikasi di manki.kodokapp.com dan APK-nya; server yang kamu jalankan sendiri tidak mengirimnya.

Tidak ada kode khusus per jenis toko. Kafe, laundry, atau toko HP hanya berbeda modul yang menyala (`src/inti/modul.ts`), dan pemiliknya bisa mengubahnya di Pengaturan, Cara jualan.

| Folder | Isi |
|---|---|
| `src/inti` | Hitungan murni: uang, pajak, promo, stok, struk. Uang dalam rupiah utuh, jumlah barang per seribu (1,25 kg = 1250). |
| `src/data` | Penyimpanan di perangkat, sinkron, cadangan |
| `src/aplikasi` | Keadaan dan tindakan aplikasi |
| `src/layar`, `src/komponen`, `src/tema`, `src/rupa` | Tampilan. Aturannya di `contoh/DESAIN.md`. |
| `src/perangkat` | Printer, kamera, pemindai barcode, jembatan ke Android |
| `server` | Cloudflare Worker, satu penyimpanan per toko |
| `android` | Pembungkus APK |
| `alat` | Bangun, terbit, dan uji |

## Perintah

| Perintah | Gunanya |
|---|---|
| `npm run dev` | Menjalankan di komputer sendiri |
| `npm run build` | Membangun. Gagal kalau unduhan pertama lewat 150 KB. |
| `npm run periksa`, `npm run tes` | Cek tipe, tes hitungan |
| `npm run uji`, `node alat/uji-*.mjs` | Uji di Chrome asli. Kepala tiap berkas menjelaskan yang diuji. |
| `node alat/uji-sinkron.ts` | Lima perangkat dengan jaringan buruk |
| `MESIN=webkit node alat/uji-alur.mjs` | Alur semua jenis usaha di mesin Safari |
| `npm run apk`, `npm run apk -- uji` | APK rilis, atau APK uji untuk emulator (`node alat/uji-apk.mjs`) |

## Menjalankan server sendiri

Mode online memakai Cloudflare Workers dan Durable Objects. Butuh akun Cloudflare dan Node.js 24 ke atas.

```
npm ci
npm run build
npx wrangler deploy --config server/wrangler.jsonc
npx wrangler secret put KODE_UNDANGAN --config server/wrangler.jsonc
npx wrangler secret put KUNCI_TOKEN --config server/wrangler.jsonc
```

- `KODE_UNDANGAN`: kode yang diminta saat toko baru dijadikan online, berlaku tanpa batas waktu.
- `KUNCI_TOKEN`: teks acak yang panjang. Kalau diganti, semua perangkat harus masuk lagi.
- `KUNCI_KELOLA` (opsional): teks acak yang panjang. Dengan ini, `POST /api/kelola` bisa membuat kode per toko dengan masa aktif. Contoh pemakaiannya ada di `alat/uji-langganan.mjs`.

Kalau memakai alamat sendiri, tambahkan alamat itu ke `connect-src` di `public/_headers`. Untuk APK, ganti `https://manki.kodokapp.com` di `alat/apk.mjs` dan `android/app/src/main/java/id/manki/kasir/Berkas.kt`.

APK rilis butuh tanda tangan sendiri di `rahasia/android.properties`; untuk mencoba cukup `npm run apk -- uji`.

## Lisensi

GPL-3.0, lihat [LICENSE](LICENSE). Huruf, ikon, foto contoh, dan pustaka punya lisensi sendiri, tercatat di [contoh/LISENSI.md](contoh/LISENSI.md) dan folder [lisensi](lisensi).

Pertanyaan dan laporan: support@kodokapp.com
