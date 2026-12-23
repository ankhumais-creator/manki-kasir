/**
 * Alat bersama untuk menguji aplikasi di Chrome asli: server Vite sendiri, toko berisi data, dan foto layar.
 *
 *   const uji = await siapkan()
 *   const { page, konteks } = await uji.toko({ lebar: 390, tinggi: 844, hari: 14 })
 *   await uji.selesai()
 *
 * Di halaman tersedia window.manki: { data, kasir, aksi, db }.
 * MESIN=webkit memakai mesin Safari (sekali: npx playwright-core install webkit). GELAP=1 memakai tema gelap.
 */
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { createServer } from 'vite'

export async function siapkan({ batas = 55_000, server: api } = {}) {
  // Uji yang macet dianggap gagal, bukan ditunggu.
  const henti = setTimeout(() => (console.error(`Macet lebih dari ${batas / 1000} detik.`), process.exit(1)), batas)
  const cacheDir = join(tmpdir(), `manki-vite-${process.pid}`)
  const server = await createServer({
    server: { port: 0, hmr: false, watch: null, ...(api && { proxy: { '/api': { target: api, ws: true } } }) }, logLevel: 'error', cacheDir,
  })
  await server.listen()
  const alamat = server.resolvedUrls.local[0]
  const chrome = await (process.env.MESIN === 'webkit' ? webkit.launch() : chromium.launch({ channel: 'chrome' }))

  /** Membuka aplikasi. `isi: false` untuk perangkat kosong (layar Mulai). */
  async function toko({ lebar = 1440, tinggi = 900, gelap = !!process.env.GELAP, sentuh = lebar < 760, isi = true, konteks, ...pilihan } = {}) {
    konteks ??= await chrome.newContext({
      viewport: { width: lebar, height: tinggi }, hasTouch: sentuh, isMobile: sentuh, deviceScaleFactor: sentuh ? 2 : 1,
      colorScheme: gelap ? 'dark' : 'light', reducedMotion: 'reduce', locale: 'id-ID', timezoneId: 'Asia/Jakarta',
    })
    const page = await konteks.newPage()
    page.salah = []
    page.on('pageerror', (e) => page.salah.push(e.message))
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('interactive-widget') && page.salah.push(m.text()))
    await page.goto(alamat)
    await page.evaluate(async () => {
      const [d, k, aksi, db] = await Promise.all([
        import('/src/aplikasi/data.svelte.ts'), import('/src/aplikasi/kasir.svelte.ts'), import('/src/aplikasi/aksi.ts'), import('/src/data/db.ts'),
      ])
      window.manki = { data: d.data, kasir: k.kasir, aksi, db }
      while (d.data.tahap === 'memuat') await new Promise((r) => setTimeout(r, 10))
    })
    if (isi && (await page.evaluate(() => manki.data.tahap)) === 'mulai') {
      await page.evaluate(isiToko, pilihan)
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    }
    return { page, konteks }
  }

  return {
    alamat, chrome, toko,
    async selesai() {
      clearTimeout(henti)
      await chrome.close()
      await server.close()
      rmSync(cacheDir, { recursive: true, force: true })
    },
  }
}

/** Dijalankan di halaman. `hari`: penjualan sekian hari ke belakang, `banyak`: barang tambahan tiruan. */
async function isiToko({ jenis = 'kelontong', hari = 0, perHari = 14, banyak = 0, kasir2 = false, shift = true }) {
  const { data, aksi } = manki
  const [{ hitung }, { buat }, { idBaru }, { warnaOtomatis }] = await Promise.all([
    import('/src/inti/hitung.ts'), import('/src/inti/dokumen.ts'), import('/src/inti/jam.ts'), import('/src/inti/warna.ts'),
  ])
  const b = (nama, kategori, harga, modal, stok, satuan = 'bungkus', lain = {}) => ({
    barang: { nama, kategori, harga, satuan, warna: warnaOtomatis(nama), lacak: stok !== null, ...lain }, modal, stok: stok ?? 0,
  })
  const isi = [
    b('Beras ramos', 'Sembako', 14500, 12800, 86, 'kg', { timbang: true }),
    b('Minyak goreng', 'Sembako', 18500, 16700, 23, 'botol', { isi: '1 L', barcode: ['8991001201235'] }),
    b('Gula pasir', 'Sembako', 17500, 16000, 31, 'kg', { timbang: true }),
    b('Telur ayam', 'Sembako', 29000, 26200, 4.5, 'kg', { timbang: true }),
    b('Mi goreng', 'Sembako', 3500, 2900, 112, 'bungkus', { isi: '85 g', barcode: ['8991001100017'], satuanLain: [{ id: 'dus', nama: 'Dus', isi: 40000, harga: 132000, barcode: ['8991001100099'] }] }),
    b('Mi kuah soto', 'Sembako', 3500, 2900, 74, 'bungkus', { isi: '75 g', barcode: ['8991001100024'], grosir: [{ mulai: 10000, harga: 3300 }] }),
    b('Tepung terigu', 'Sembako', 12000, 10400, 18, 'bungkus', { isi: '1 kg' }),
    b('Garam', 'Bumbu', 3000, 2100, 26, 'bungkus', { isi: '250 g' }),
    b('Kecap manis', 'Bumbu', 9500, 8100, 14, 'botol', { isi: '135 ml' }),
    b('Teh botol', 'Minuman', 6000, 4600, 34, 'botol', { isi: '350 ml', barcode: ['8991001500013'] }),
    b('Air mineral', 'Minuman', 4000, 2700, 9, 'botol', { isi: '600 ml', batasStok: 12000 }),
    b('Kopi bubuk', 'Minuman', 2000, 1500, 88, 'sachet'),
    b('Es teh', 'Minuman', 4000, 1200, null, 'gelas', { pilihan: [{ id: 'u', nama: 'Ukuran', isi: [{ nama: 'Biasa', tambah: 0 }, { nama: 'Jumbo', tambah: 2000 }] }, { id: 't', nama: 'Tambahan', banyak: true, isi: [{ nama: 'Susu', tambah: 2000 }, { nama: 'Lemon', tambah: 1500 }] }] }),
    b('Kerupuk udang', 'Makanan ringan', 9000, 7000, 16),
    b('Wafer cokelat lapis krim vanila kemasan ekonomis', 'Makanan ringan', 2500, 1900, 47),
    b('Kaos polos', 'Rumah tangga', 45000, 31000, 0, 'pcs', { varian: [{ id: 's', nama: 'S' }, { id: 'm', nama: 'M' }, { id: 'xl', nama: 'XL', harga: 50000 }] }),
    b('Sabun mandi', 'Rumah tangga', 4500, 3600, 28, 'batang'),
    b('Sampo', 'Rumah tangga', 1000, 750, 140, 'sachet'),
    b('Isi pulsa', 'Rumah tangga', 0, 0, null, 'kali'),
    ...Array.from({ length: banyak }, (_, i) =>
      b(`Barang tiruan ${i} ${['merah', 'besar', 'isi ulang', 'premium'][i % 4]}`, ['Sembako', 'Minuman', 'Bumbu'][i % 3], 1000 + (i % 90) * 500, 800 + (i % 90) * 400, 5 + (i % 60), 'pcs', { barcode: [String(8990000000000 + i)] })),
  ]
  await aksi.mulaiToko({ jenis, nama: 'Toko Berkah', alamat: 'Jl. Melati No. 12, Sleman', telepon: '0812-3456-7890', pemilik: 'Bu Sri', contoh: isi })
  await aksi.aturSetelan({ qris: '00020101021126570011ID.DANA.WWW011893600915300000000002090000000000303UMI51440014ID.CO.QRIS.WWW0215ID10200000000000303UMI5204541153033605802ID5911TOKO BERKAH6006SLEMAN61055528162070703A016304C5C2' })
  const kaos = data.urut.find((x) => x.nama === 'Kaos polos')
  await aksi.simpanBarang(kaos.id, { barang: (({ id, ...x }) => x)(kaos), modal: { s: 31000, m: 31000, xl: 33000 }, stok: { s: 6000, m: 2000, xl: 4000 } })
  const orang = []
  for (const [nama, telepon, member] of [['Pak Budi', '0812-1111-2222', false], ['Bu Ratna Kusumaningrum', '0857-3333-4444', true], ['Warung Mbak Yuni', '', false]])
    orang.push(await aksi.simpanPelanggan(null, { nama, telepon, member }))
  if (kasir2) {
    await aksi.simpanPengguna(data.saya.id, { nama: 'Bu Sri', peran: 'pemilik', pinBaru: '1234' })
    await aksi.simpanPengguna(null, { nama: 'Rina', peran: 'kasir', pinBaru: '1111' })
  }
  if (hari) {
    // Acak yang selalu sama, supaya foto layar bisa dibandingkan.
    let s = 7
    const acak = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const kini = Date.now(), dok = []
    const jual = data.barang.filter((x) => !x.varian && x.harga && !x.nama.startsWith('Barang tiruan'))
    let cap = data.lokal.cap, urut = 1
    for (let h = hari; h >= 0; h--) {
      const pagi = new Date(kini - h * 86400000).setHours(7, 0, 0, 0)
      for (let n = 0; n < perHari; n++) {
        const waktu = pagi + Math.floor(((n + acak()) / perHari) * 13.5 * 3600000)
        if (waktu > kini) break
        const baris = Array.from({ length: 1 + Math.floor(acak() * 4) }, () => jual[Math.floor(acak() ** 1.6 * jual.length)])
          .filter((x, i, a) => a.indexOf(x) === i)
          .map((x) => ({ kunci: x.id, barang: x, jumlah: x.timbang ? 250 * (1 + Math.floor(acak() * 8)) : 1000 * (1 + Math.floor(acak() * 3)), pilihan: [], tambah: 0 }))
        const r = acak(), metode = r < 0.62 ? 'tunai' : r < 0.86 ? 'qris' : r < 0.94 ? 'transfer' : 'kasbon'
        const { subtotal, potonganStruk, ...x } = hitung(baris, { pajak: data.setelan.pajak, layanan: 0, bulat: data.setelan.bulat, member: false, tunai: metode === 'tunai', potongan: acak() < 0.1 ? { jenis: 'rupiah', nilai: 1000 } : null, modal: (k) => data.stok.get(k)?.modal ?? 0 })
        const d = buat('jual', { nomor: `A-${String(urut++).padStart(6, '0')}`, ...x, bayar: [{ metode, nilai: x.total }], ...(metode === 'tunai' && { diterima: Math.ceil(x.total / 10000) * 10000 }), ...(metode === 'kasbon' && { pelanggan: orang[n % 3] }) },
          { capTerakhir: '', kini: waktu, hariMulai: 0, perangkat: data.lokal.perangkat, pengguna: data.pengguna.at(-1 - (n % data.pengguna.length)).id, cabang: 'utama' })
        dok.push(d)
      }
    }
    // Barang masuk dulu, supaya stoknya tidak minus.
    await aksi.terimaBarang(jual.filter((x) => x.lacak).map((x) => ({ sku: x.id, jumlah: 40000, biaya: Math.round((data.stok.get(x.id).modal / 1000) * 40) })), { pemasok: 'CV Sumber Rejeki' })
    for (let i = 0; i < dok.length; i += 500) await data.terima(dok.slice(i, i + 500), { urutJual: urut })
  }
  if (shift) await aksi.bukaShift(200000)
  await data.muatIsi()
  if (data.tahap === 'kunci') await aksi.masuk(data.pengguna[0].id, '1234')
}
