# Manki

[Bahasa Indonesia](#bahasa-indonesia)

A point of sale app for any kind of shop. It works offline, and several devices can share one shop if you turn on online mode. In English and Indonesian. Prices are in Indonesian rupiah for now.

- Web, installable on phones, tablets, and PCs: https://manki.kodokapp.com
- Android: https://manki.kodokapp.com/manki.apk
- About the app: https://kodokapp.com/en/manki

Free on one device. Online mode on manki.kodokapp.com is a paid subscription because the server costs money. Email support@kodokapp.com for that. The server code is in this repo, so you can also run your own.

## How it works

Everything that happens in the shop (a sale, a return, a delivery, a price change) is saved on the device as a document that never changes. Stock, reports, and tabs are worked out from those documents and can be rebuilt at any time.

If the shop is online, the same documents go to the server and on to the other devices. The server only stores and forwards, it doesn’t calculate anything. The order they arrive in doesn’t matter: every device ends up with the same numbers.

The app sends an anonymous usage count to api.kodokapp.com: first use, used that day and that month, and still used after 7 days, along with the type (web or APK), Android version, and app version. Nothing from the shop is included. Only the app on manki.kodokapp.com and its APK send this count. A server you run yourself doesn’t.

There’s no special code per shop type. A cafe, a laundry, and a phone shop only differ in which modules are on (`src/inti/modul.ts`), and the owner can change them in Settings.

| Folder | What’s in it |
|---|---|
| `src/inti` | Pure calculations: money, tax, promos, stock, receipts. Money is whole rupiah, quantities are in thousandths (1.25 kg = 1250). |
| `src/data` | On-device storage, sync, backups |
| `src/aplikasi` | App state and actions |
| `src/layar`, `src/komponen`, `src/tema`, `src/rupa` | The interface. Its rules are in `contoh/DESAIN.md`. |
| `src/perangkat` | Printer, camera, barcode scanner, Android bridge |
| `server` | Cloudflare Worker, one storage per shop |
| `android` | The APK wrapper |
| `alat` | Build, publish, and test scripts |

Text in both languages sits side by side in the code, as `t('Indonesian', 'English')`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs it on your computer |
| `npm run build` | Builds it. Fails if the first download goes over 175 KB. |
| `npm run periksa`, `npm run tes` | Type checks, calculation tests |
| `npm run uji`, `node alat/uji-*.mjs` | Tests in real Chrome. Each file starts with what it tests. |
| `node alat/uji-sinkron.ts` | Five devices on a bad network |
| `MESIN=webkit node alat/uji-alur.mjs` | Flows for every shop type in Safari’s engine |
| `npm run apk`, `npm run apk -- uji` | Release APK, or a test APK for the emulator (`node alat/uji-apk.mjs`) |

## Run your own server

Online mode uses Cloudflare Workers and Durable Objects. You need a Cloudflare account and Node.js 24 or newer.

```
npm ci
npm run build
npx wrangler deploy --config server/wrangler.jsonc
npx wrangler secret put KODE_UNDANGAN --config server/wrangler.jsonc
npx wrangler secret put KUNCI_TOKEN --config server/wrangler.jsonc
```

- `KODE_UNDANGAN`: the code asked for when a shop goes online. It never expires.
- `KUNCI_TOKEN`: a long random string. If you change it, every device has to sign in again.
- `KUNCI_KELOLA` (optional): a long random string. With it, `POST /api/kelola` can create per-shop codes with an end date. See `alat/uji-langganan.mjs` for an example.

If you use your own address, add it to `connect-src` in `public/_headers`. For the APK, replace `https://manki.kodokapp.com` in `alat/apk.mjs` and `android/app/src/main/java/id/manki/kasir/Berkas.kt`.

A release APK needs your own signing key in `rahasia/android.properties`. To try it out, `npm run apk -- uji` is enough.

## License

GPL-3.0, see [LICENSE](LICENSE). Fonts, icons, sample photos, and libraries have their own licenses, listed in [contoh/LISENSI.md](contoh/LISENSI.md) and the [lisensi](lisensi) folder.

Questions and reports: support@kodokapp.com

## Bahasa Indonesia

Kasir buat semua jenis toko. Nggak ada internet juga tetap jalan, dan bisa dipakai bareng di banyak perangkat kalau dijadikan online. Bahasa Indonesia dan Inggris.

- Web, bisa dipasang di HP, tablet, dan PC: https://manki.kodokapp.com
- Android: https://manki.kodokapp.com/manki.apk
- Penjelasan: https://kodokapp.com/manki

Gratis di satu perangkat. Mode online di manki.kodokapp.com berlangganan karena servernya butuh biaya. Kirim email ke support@kodokapp.com. Kode servernya ada di sini, jadi kamu juga bisa jalanin sendiri.

### Cara kerjanya

Setiap kejadian di toko (penjualan, retur, barang masuk, ganti harga) disimpan di perangkat sebagai dokumen yang nggak pernah diubah. Stok, laporan, dan kasbon dihitung dari dokumen itu dan bisa dibangun ulang kapan saja.

Kalau tokonya online, dokumen yang sama dikirim ke server lalu ke perangkat lain. Server cuma menyimpan dan meneruskan, nggak menghitung. Urutan sampainya nggak berpengaruh: semua perangkat berakhir dengan angka yang sama.

Aplikasi mengirim hitungan pemakaian tanpa identitas ke api.kodokapp.com: pertama kali dipakai, dipakai hari itu dan bulan itu, dan masih dipakai setelah 7 hari, plus jenisnya (web atau APK), versi Android, dan versi aplikasi. Isi toko nggak ikut. Hitungan ini cuma dikirim oleh aplikasi di manki.kodokapp.com dan APK-nya; server yang kamu jalankan sendiri nggak mengirimnya.

Nggak ada kode khusus per jenis toko. Kafe, laundry, atau toko HP cuma beda modul yang nyala (`src/inti/modul.ts`), dan pemiliknya bisa mengubahnya di Pengaturan, Cara jualan.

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

Teks dua bahasa ditulis bersebelahan di kode: `t('Indonesia', 'Inggris')`.

### Perintah

| Perintah | Gunanya |
|---|---|
| `npm run dev` | Menjalankan di komputer sendiri |
| `npm run build` | Membangun. Gagal kalau unduhan pertama lewat 175 KB. |
| `npm run periksa`, `npm run tes` | Cek tipe, tes hitungan |
| `npm run uji`, `node alat/uji-*.mjs` | Uji di Chrome asli. Kepala tiap berkas menjelaskan yang diuji. |
| `node alat/uji-sinkron.ts` | Lima perangkat dengan jaringan buruk |
| `MESIN=webkit node alat/uji-alur.mjs` | Alur semua jenis usaha di mesin Safari |
| `npm run apk`, `npm run apk -- uji` | APK rilis, atau APK uji untuk emulator (`node alat/uji-apk.mjs`) |

### Menjalankan server sendiri

Mode online pakai Cloudflare Workers dan Durable Objects. Butuh akun Cloudflare dan Node.js 24 ke atas.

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

Kalau pakai alamat sendiri, tambahkan alamat itu ke `connect-src` di `public/_headers`. Untuk APK, ganti `https://manki.kodokapp.com` di `alat/apk.mjs` dan `android/app/src/main/java/id/manki/kasir/Berkas.kt`.

APK rilis butuh tanda tangan sendiri di `rahasia/android.properties`; buat nyoba cukup `npm run apk -- uji`.

### Lisensi

GPL-3.0, lihat [LICENSE](LICENSE). Huruf, ikon, foto contoh, dan pustaka punya lisensi sendiri, tercatat di [contoh/LISENSI.md](contoh/LISENSI.md) dan folder [lisensi](lisensi).

Pertanyaan dan laporan: support@kodokapp.com
