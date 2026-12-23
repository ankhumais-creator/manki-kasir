/** Toko sungguhan di tiga Chrome terpisah lewat Worker lokal: daftar, pasangkan, jual saat offline, ganti toko, cabut, hapus. */
import assert from 'node:assert/strict'
import { siapkan } from './bantu-uji.mjs'
import { nyalakanServer, UNDANGAN } from './server-uji.mjs'

const server = await nyalakanServer()
const uji = await siapkan({ batas: 90_000, server: server.alamat })
const langkah = (n) => console.log('  ok ' + n)
const pasangOnline = (page) => page.evaluate(async () => (manki.online = (await import('/src/aplikasi/online.svelte.ts')).online))
const tunggu = (page, f, arg, apa) =>
  page.waitForFunction(f, arg, { timeout: 15_000, polling: 30 }).catch(async (e) => {
    const isi = await page.evaluate(() => ({ tahap: manki.data.tahap, keadaan: manki.online?.keadaan, menunggu: manki.online?.menunggu, lokal: manki.data.lokal }))
    throw new Error(`${apa}: ${e.message.split('\n')[0]}\n${JSON.stringify(isi).slice(0, 900)}\n${page.salah.join('\n')}\n${server.catatan().slice(-1500)}`)
  })
/** Semua tabel sebagai teks yang bisa dibandingkan antar perangkat, sekaligus dicocokkan dengan hitung ulangnya. */
const isiTabel = (page) =>
  page.evaluate(async () => {
    const { db } = manki
    if (await db.bandingkan(await db.hitungUlang())) throw new Error('Tabel berbeda dari hitung ulangnya')
    const urut = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, urut(x[k])])) : x)
    const hasil = {}
    for (const t of ['setelan', 'pengguna', 'barang', 'pelanggan', 'saldo', 'stok', 'harian', 'shift', 'jual']) hasil[t] = urut(Object.fromEntries(await db.semuaIsi(t)))
    return JSON.stringify(hasil)
  })
const jual = (page, n = 1) =>
  page.evaluate(async (n) => {
    const { data, kasir } = manki
    for (let i = 0; i < n; i++) {
      kasir.transaksiBaru()
      const b = data.urut.filter((b) => b.harga && b.harga !== 99000 && !b.varian && !b.pilihan && !b.timbang)[i % 5]
      kasir.masukkan({ id: b.id, jumlah: 1000 })
      kasir.bukaBayar()
      kasir.diterima = kasir.total
      await kasir.selesaikan()
      if (kasir.terakhir?.isi.baris[0].sku !== b.id) throw new Error('Penjualan tidak tersimpan: ' + JSON.stringify(kasir.pesan ?? kasir.lembar))
    }
    kasir.transaksiBaru()
  }, n)

const { page: a } = await uji.toko({ hari: 3, lebar: 1200 })
await pasangOnline(a)
const login = '0812-0000-1111', sandi = 'rahasia toko 1'
assert.match(await a.evaluate(([l, s]) => manki.online.daftar({ login: l, sandi: s, langganan: 'SALAH' }).catch((e) => e.message), [login, sandi]), /langganan/)
const pulih = await a.evaluate(([l, s, u]) => manki.online.daftar({ login: l, sandi: s, langganan: u }), [login, sandi, UNDANGAN])
assert.match(pulih, /^[A-Z2-9]{16}$/)
await tunggu(a, () => manki.online.keadaan === 'tersambung' && manki.online.menunggu === 0, null, 'A terkirim semua')
langkah('toko yang sudah berjalan dijadikan online')

const { page: b, konteks: kb } = await uji.toko({ isi: false, lebar: 390, tinggi: 844 })
await pasangOnline(b)
const { kode, alamat } = await a.evaluate(() => manki.online.kodePasangan())
assert.match(alamat, /#sambung=[A-Z2-9]{4}-[A-Z2-9]{4}$/)
assert.equal((await b.evaluate((k) => manki.online.pasangkan(k, 'HP Rina'), kode)).tokoLain, undefined)
await tunggu(b, () => manki.data.tahap === 'siap', null, 'B siap')
assert.equal(await b.evaluate(() => manki.data.setelan.nama), 'Toko Berkah')
assert.equal(await b.evaluate(() => manki.data.lokal.huruf), 'B')
assert.equal(await isiTabel(b), await isiTabel(a))
langkah('perangkat kosong dipasangkan dengan kode dan isinya sama persis')

await b.evaluate(() => manki.aksi.bukaShift(100000))
await tunggu(b, () => manki.online.keadaan === 'tersambung', null, 'B tersambung')
await kb.setOffline(true)
await Promise.all([jual(a, 4), jual(b, 3)])
await a.evaluate(() => manki.aksi.simpanBarang(manki.data.urut[0].id, { barang: { ...manki.data.urut[0], harga: 99000 } }))
await tunggu(b, () => manki.online.keadaan === 'luring', null, 'B tahu offline')
assert.equal(await b.evaluate(() => manki.online.menunggu >= 3), true)
await kb.setOffline(false)
const sama = async (...hal) => {
  for (const p of hal) await tunggu(p, () => manki.online.keadaan === 'tersambung' && manki.online.menunggu === 0, null, 'terkirim')
  const n = Math.max(...(await Promise.all(hal.map((p) => p.evaluate(() => manki.db.banyakDokumen())))))
  for (const p of hal) await tunggu(p, async (n) => (await manki.db.banyakDokumen()) === n, n, 'jumlah catatan sama')
  const isi = await Promise.all(hal.map(isiTabel))
  for (const x of isi) assert.equal(x, isi[0])
}
await sama(a, b)
assert.equal(await b.evaluate(() => manki.data.urut.some((x) => x.harga === 99000)), true)
langkah('jualan saat offline menyusul, dan kedua perangkat kembali sama')

// Perangkat yang sudah berisi toko lain.
const { page: c } = await uji.toko({ lebar: 900, jenis: 'kafe' })
await pasangOnline(c)
const usahaC = await c.evaluate(() => manki.data.setelan.usaha)
const hasil = await c.evaluate(async ([l, s]) => {
  const h = await manki.online.masuk({ login: l, sandi: s })
  const utuh = manki.data.setelan.usaha
  await h.tokoLain.ganti()
  return utuh
}, [login, sandi])
assert.equal(hasil, usahaC, 'isi lama tidak diganti sebelum disetujui')
await tunggu(c, () => manki.data.tahap === 'siap', null, 'C siap')
await sama(a, b, c)
langkah('perangkat berisi toko lain diganti sesudah disetujui')

const daftar = await a.evaluate(() => manki.online.daftarPerangkat())
assert.deepEqual(daftar.map((p) => p.huruf), ['A', 'B', 'C'])
assert.equal(daftar.every((p) => p.tersambung), true)
await a.evaluate((id) => manki.online.cabut(id), daftar[1].id)
await tunggu(b, () => manki.data.tahap === 'dicabut', null, 'B dicabut')
await b.reload()
await b.evaluate(async () => {
  const d = await import('/src/aplikasi/data.svelte.ts')
  while (d.data.tahap === 'memuat') await new Promise((r) => setTimeout(r, 10))
  window.manki = { data: d.data, online: (await import('/src/aplikasi/online.svelte.ts')).online }
})
assert.equal(await b.evaluate(() => manki.data.tahap), 'dicabut', 'tetap tertutup sesudah dibuka ulang')
// Dipasangkan lagi: toko yang sama, isinya dipertahankan.
const lagi = await a.evaluate(() => manki.online.kodePasangan())
await b.evaluate((k) => manki.online.pasangkan(k, 'HP Rina'), lagi.kode)
await tunggu(b, () => manki.data.tahap === 'siap' && manki.online.keadaan === 'tersambung', null, 'B kembali')
assert.equal(await b.evaluate(() => manki.data.lokal.huruf), 'B')
langkah('perangkat dicabut langsung tertutup, dan bisa dipasangkan lagi')

const pulihBaru = await a.evaluate(() => manki.online.gantiSandi('password baru 2'))
assert.notEqual(pulihBaru, pulih)
assert.match(await a.evaluate(() => manki.online.hapusDariServer('password salah').catch((e) => e.message)), /salah/)
await a.evaluate(() => manki.online.hapusDariServer('password baru 2'))
for (const p of [a, b, c]) await tunggu(p, () => manki.online.keadaan === 'mati' && manki.data.tahap === 'siap', null, 'lanjut tanpa online')
await jual(a)
// Didaftarkan lagi sesudah dihapus: catatan yang dulu datang dari perangkat lain ikut dikirim ulang.
await a.evaluate(([l, s, u]) => manki.online.daftar({ login: l, sandi: s, langganan: u }), [login, sandi, UNDANGAN])
await tunggu(a, () => manki.online.keadaan === 'tersambung' && manki.online.menunggu === 0, null, 'A daftar ulang')
const { page: d } = await uji.toko({ isi: false, lebar: 900 })
await pasangOnline(d)
await d.evaluate(([l, s]) => manki.online.masuk({ login: l, sandi: s }), [login, sandi])
await tunggu(d, () => manki.data.tahap === 'siap', null, 'D siap')
await sama(a, d)
langkah('hapus dari server lalu daftar lagi: isinya lengkap di perangkat baru')

const salah = [a, b, c, d].flatMap((p) => p.salah).filter((x) => !/ERR_INTERNET_DISCONNECTED|WebSocket connection|status of 4/.test(x))
assert.deepEqual(salah, [])
await uji.selesai()
server.tutup()
console.log('Semua lulus.')
process.exit(0)
