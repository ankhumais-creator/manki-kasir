/** Satu hari toko tiruan di Chrome asli: penyimpanan, keranjang, shift, retur, cadangan. Jalankan: node alat/uji-data.mjs */
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
await server.listen()
const alamat = server.resolvedUrls.local[0] + 'tes/kosong.html'
const chrome = await chromium.launch({ channel: 'chrome' })
const konteks = await chrome.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' })
// Uji yang macet dianggap gagal, bukan ditunggu.
setTimeout(() => (console.error('Macet lebih dari 50 detik.'), process.exit(1)), 50_000).unref()

async function buka() {
  const page = await konteks.newPage()
  page.on('pageerror', (e) => console.error('HALAMAN:', e.message))
  await page.goto(alamat)
  await page.evaluate(async () => {
    const [d, k, a, db, c] = await Promise.all([
      import('/src/aplikasi/data.svelte.ts'), import('/src/aplikasi/kasir.svelte.ts'), import('/src/aplikasi/aksi.ts'),
      import('/src/data/db.ts'), import('/src/data/cadangan.ts'),
    ])
    Object.assign(window, { data: d.data, kasir: k.kasir, aksi: a, db, cadangan: c })
    await d.data.mulai()
    if (d.data.tahap === 'siap') k.kasir.jaga()
  })
  return page
}
const lulus = (nama) => console.log('  ok', nama)

try {
  let page = await buka()
  let r = await page.evaluate(async () => {
    const awal = data.tahap
    const barang = (nama, harga, modal, stok, lain = {}) => ({
      barang: { nama, harga, satuan: 'pcs', kategori: 'Sembako', warna: 'kunyit', lacak: true, ...lain }, modal, stok,
    })
    await aksi.mulaiToko({
      jenis: 'kelontong', nama: 'Toko Uji', pemilik: 'Bu Sri',
      contoh: [
        barang('Beras 5 kg', 74000, 68000, 20, { barcode: ['8991'] }),
        barang('Gula pasir', 17500, 15800, 50, { satuan: 'kg', timbang: true }),
        barang('Mi goreng', 3500, 2900, 80, { barcode: ['8992'], satuanLain: [{ id: 'dus', nama: 'Dus', isi: 40000, harga: 132000, barcode: ['8993'] }] }),
      ],
    })
    kasir.jaga()
    await aksi.aturSetelan({ bulat: { kelipatan: 100, arah: 'dekat' } })
    return { awal, tahap: data.tahap, barang: data.urut.length, saya: data.saya.nama, stok: [...data.stok.values()].map((s) => s.jumlah).sort((a, b) => a - b) }
  })
  assert.deepEqual(r, { awal: 'mulai', tahap: 'siap', barang: 3, saya: 'Bu Sri', stok: [20000, 50000, 80000] })
  lulus('mulai toko')

  r = await page.evaluate(async () => {
    kasir.pindai('8991')
    kasir.bukaBayar()
    const tanpaShift = kasir.lembar?.jenis
    await aksi.bukaShift(200000)
    kasir.lembar = null
    kasir.pindai('8992'), kasir.pindai('8992'), kasir.pindai('8993')
    const gula = data.urut.find((b) => b.timbang)
    const tanya = kasir.pilih({ barang: gula })
    kasir.masukkan({ id: gula.id, jumlah: 1250 })
    await kasir.potong(undefined, { jenis: 'rupiah', nilai: 5000 })
    const total = kasir.total
    kasir.bukaBayar()
    kasir.diterima = 250000
    await kasir.selesaikan()
    const d = kasir.terakhir
    const stok = Object.fromEntries(data.urut.map((b) => [b.nama, data.stok.get(b.id).jumlah]))
    return { tanpaShift, tanya, total, nomor: d.isi.nomor, isi: d.isi.total, diterima: d.isi.diterima, stok, hari: data.hari.total, laci: data.shift.bayar.tunai, layar: kasir.layar, keranjang: kasir.keranjang.length }
  })
  // 74.000 + 2 x 3.500 + 132.000 + 21.875 - 5.000 = 229.875 -> 229.900
  assert.deepEqual(r, {
    tanpaShift: 'bukashift', tanya: false, total: 229900, nomor: 'A-000001', isi: 229900, diterima: 250000,
    stok: { 'Beras 5 kg': 19000, 'Gula pasir': 48750, 'Mi goreng': 38000 }, hari: 229900, laci: 229900, layar: 'selesai', keranjang: 0,
  })
  lulus('jual tunai: total, stok, laci, hari')

  r = await page.evaluate(async () => {
    kasir.transaksiBaru()
    const id = await aksi.simpanPelanggan(null, { nama: 'Pak Budi', telepon: '0812-3456' })
    kasir.pindai('8991')
    kasir.idPelanggan = id
    kasir.bukaBayar()
    kasir.cara = 'kasbon'
    await kasir.selesaikan()
    const utang = data.saldo.get(id).utang
    await aksi.bayarKasbon(id, 24000, 'tunai')
    const jual = (await aksi.riwayatHari(data.tgl)).jual
    await aksi.retur(jual[0], { ambil: [{ i: 1, jumlah: 1000, masukStok: true }], alasan: 'salah ambil' })
    await aksi.retur(jual[1], { alasan: 'batal beli', batal: true })
    let dobel = ''
    try { await aksi.retur(jual[1], { alasan: 'lagi', batal: true }) } catch (e) { dobel = e.message }
    const h = data.hari
    return { utang, sisa: data.saldo.get(id).utang, dobel, nomor: jual.map((d) => d.isi.nomor), jual: h.jual, batal: h.batal, bersih: h.total - h.nilaiRetur, laci: data.shift.bayar.tunai, stokMi: data.stok.get(data.urut.find((b) => b.nama === 'Mi goreng').id).jumlah }
  })
  // Dua mi goreng dibayar 7.000 - 149 (bagian potongan struk) = 6.851, jadi retur satu = 3.426.
  assert.deepEqual(r, {
    utang: 74000, sisa: -24000, dobel: 'Struk ini sudah dibatalkan.', nomor: ['A-000001', 'A-000002'], jual: 2, batal: 1,
    bersih: 226474, laci: 226474, stokMi: 39000,
  })
  lulus('kasbon, cicilan, retur sebagian, batal')

  await page.evaluate(async () => {
    kasir.transaksiBaru()
    kasir.pindai('8992'), kasir.pindai('8991')
    await new Promise((r) => setTimeout(r, 400))
  })
  // Tab dibunuh tanpa pamit, seperti listrik padam.
  const cdp = await konteks.newCDPSession(page)
  const mati = new Promise((ya) => page.once('crash', ya))
  cdp.send('Page.crash').catch(() => {})
  await mati
  page = await buka()
  r = await page.evaluate(() => ({ keranjang: kasir.keranjang.length, total: kasir.total, hari: data.hari.jual, shift: !!data.shift, urut: data.lokal.urutJual }))
  assert.deepEqual(r, { keranjang: 2, total: 77500, hari: 2, shift: true, urut: 3 })
  lulus('keranjang dan shift pulih sesudah tab mati')

  r = await page.evaluate(async () => {
    let salah = ''
    try { await aksi.simpanPengguna(null, { nama: 'Rina', peran: 'kasir', pinBaru: '1234' }) } catch (e) { salah = e.message }
    await aksi.simpanPengguna(data.saya.id, { nama: 'Bu Sri', peran: 'pemilik', pinBaru: '9999' })
    await aksi.simpanPengguna(null, { nama: 'Rina', peran: 'kasir', pinBaru: '1234' })
    const rina = data.pengguna.find((p) => p.nama === 'Rina'), sri = data.pengguna.find((p) => p.nama === 'Bu Sri')
    const pinSalah = await aksi.masuk(rina.id, '0000'), pinBenar = await aksi.masuk(rina.id, '1234')
    const kecil = await kasir.potong(undefined, { jenis: 'persen', nilai: 500 })
    const besar = kasir.potong(undefined, { jenis: 'persen', nilai: 5000 })
    const ditanya = kasir.persetujuan?.izin
    const pinAtasanSalah = await kasir.setujui(sri.id, '1111')
    await kasir.setujui(sri.id, '9999')
    const hasil = await besar
    kasir.bukaBayar()
    await kasir.selesaikan()
    return { salah, pinSalah, pinBenar, kecil, ditanya, pinAtasanSalah, hasil, disetujui: kasir.terakhir.disetujui === sri.id, oleh: kasir.terakhir.pengguna === rina.id, total: kasir.terakhir.isi.total }
  })
  assert.deepEqual(r, {
    salah: 'Bikin PIN buat Bu Sri dulu.', pinSalah: false, pinBenar: true, kecil: true, ditanya: 'potongan', pinAtasanSalah: false,
    hasil: true, disetujui: true, oleh: true, total: 38800,
  })
  lulus('PIN, peran, dan persetujuan atasan')

  r = await page.evaluate(async () => {
    const mi = data.urut.find((b) => b.nama === 'Mi goreng')
    const s = { ...data.stok.get(mi.id) }
    await aksi.terimaBarang([{ sku: mi.id, jumlah: 40000, biaya: 120000 }])
    const sesudah = data.stok.get(mi.id)
    await aksi.simpanOpname([{ sku: mi.id, sistem: sesudah.jumlah, hitung: 70000 }])
    await aksi.catatKas(-15000, 'Es batu')
    const seharusnya = data.shift.kasAwal + data.shift.bayar.tunai + 24000 - 15000
    const shift = await aksi.tutupShift(seharusnya - 500)
    return { modal: sesudah.modal, harap: Math.round((s.modal * s.jumlah + 120000 * 1e6) / (s.jumlah + 40000)), stok: data.stok.get(mi.id).jumlah, sistem: shift.tutup.sistem === seharusnya, terbuka: data.shift, beda: await aksi.periksaData() }
  })
  assert.equal(r.modal, r.harap)
  assert.deepEqual([r.stok, r.sistem, r.terbuka, r.beda], [70000, true, null, 0])
  lulus('terima barang, opname, kas, tutup shift, periksa data')

  r = await page.evaluate(async () => {
    const berkas = await cadangan.buatCadangan({ usaha: data.setelan.usaha, toko: data.setelan.nama })
    const c = await cadangan.bacaCadangan(berkas)
    const sebelum = await db.hitungUlang()
    const potong = await cadangan.bacaCadangan(new Blob([new Uint8Array(await berkas.arrayBuffer()).slice(0, 300)])).catch((e) => e.message)
    const banyak = await aksi.pulihkanToko(c, true)
    const beda = await db.bandingkan(sebelum)
    const lagi = await aksi.pulihkanToko(c, false)
    return { nama: berkas.name.replace(/\d/g, '#'), kb: berkas.size < 20000, dok: c.dokumen.length === banyak, beda, lagi, potong, huruf: data.lokal.huruf, tahap: data.tahap }
  })
  assert.deepEqual(r, {
    nama: 'manki-toko-uji-########-####.manki', kb: true, dok: true, beda: 0, lagi: 0,
    potong: 'Berkas ini bukan cadangan Manki, atau rusak.', huruf: 'B', tahap: 'kunci',
  })
  lulus('cadangan, pulihkan ke perangkat kosong, pulihkan dua kali')

  const kedua = await buka()
  assert.equal(await kedua.evaluate(() => data.tahap), 'tablain')
  await kedua.evaluate(() => data.mulai(true))
  assert.deepEqual([await kedua.evaluate(() => data.tahap), await page.evaluate(() => data.tahap)], ['kunci', 'tablain'])
  lulus('tab kedua ditolak, lalu bisa mengambil alih')
  console.log('Semua lulus.')
} finally {
  await chrome.close()
  await server.close()
}
