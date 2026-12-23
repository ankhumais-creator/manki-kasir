/** Kode langganan per toko lewat Worker lokal: buat, daftar, hentikan, perpanjang, lalu yang dilihat kasir saat habis (Chrome). */
import assert from 'node:assert/strict'
import { siapkan } from './bantu-uji.mjs'
import { KELOLA, nyalakanServer, UNDANGAN } from './server-uji.mjs'
import { buat } from '../src/inti/dokumen.ts'

const server = await nyalakanServer()
setTimeout(() => (console.error('Kelamaan.\n' + server.catatan().slice(-3000)), process.exit(1)), 60_000).unref()
const langkah = (n) => console.log('  ok ' + n)
const HARI = 86_400_000

const api = async (jalan, isi, token) => {
  const r = await fetch(`${server.alamat}/api/${jalan}`, { method: 'POST', body: JSON.stringify(isi), headers: token ? { authorization: `Bearer ${token}` } : {} })
  return { status: r.status, ...(await r.json()) }
}
const kelola = async (isi) => {
  const h = await api('kelola', isi, KELOLA)
  assert.equal(h.status, 200, JSON.stringify(h))
  return h
}
const baris = async (kode) => (await kelola({ aksi: 'daftar' })).langganan.find((l) => l.kode === kode)
const kunci = 'ab'.repeat(32)
const toko = (n) => {
  const usaha = `ujilangganan000${n}`, login = `uji${n}@contoh.test`
  return { login, usaha, isi: (kode) => ({ login, kunci, usaha, kode, perangkat: { id: 'aaaa', usaha, nama: 'Uji', huruf: 'A' } }) }
}
const catatan = () => [buat('kas', { shift: 's1', nilai: 1000, alasan: 'uji' }, { capTerakhir: '', kini: Date.now(), hariMulai: 0, perangkat: 'aaaa', pengguna: 'u1', cabang: 'utama' })]
const tarik = async (token) => (await fetch(`${server.alamat}/api/tarik?n=0`, { headers: { authorization: `Bearer ${token}` } })).json()
const sambung = (token) =>
  new Promise((ya) => {
    const ws = new WebSocket(`${server.alamat.replace(/^http/, 'ws')}/api/sambung`, ['manki', token])
    const tutup = new Promise((t) => (ws.onclose = (e) => t(e.code)))
    ws.onopen = () => ya({ ws, tutup })
    ws.onerror = () => ya(null)
  })

assert.equal((await api('kelola', { aksi: 'daftar' }, 'salah')).status, 403)
const { kode } = await kelola({ aksi: 'buat', nama: ' Toko Satu ', hari: 30 })
assert.match(kode, /^[A-Z2-9]{12}$/)
assert.equal((await baris(kode)).nama, 'Toko Satu')
langkah('kunci kelola salah ditolak; kode baru 12 huruf')

const satu = toko(1)
const a = await api('daftar', satu.isi(`${kode.slice(0, 4)}-${kode.slice(4, 8)}-${kode.slice(8)}`.toLowerCase()))
assert.equal(a.status, 200, JSON.stringify(a))
const { sampai } = await api('perangkat', {}, a.token)
assert.ok(Math.abs(sampai - Date.now() - 30 * HARI) < 60_000, String(sampai))
assert.equal((await baris(kode)).login, satu.login)
langkah('daftar dengan kode; berlaku 30 hari')

const dua = toko(2)
assert.equal((await api('daftar', dua.isi(kode))).status, 409)
const { kode: kodeDua } = await kelola({ aksi: 'buat', nama: 'Toko Dua', hari: 0 })
const b = await api('daftar', dua.isi(kodeDua))
assert.equal(b.status, 200, JSON.stringify(b))
assert.equal((await api('perangkat', {}, b.token)).sampai, null)
langkah('kode yang sudah dipakai ditolak, dan tokonya tidak nyangkut')

const sambungan = await sambung(a.token)
assert.ok(sambungan)
await kelola({ aksi: 'hentikan', kode })
assert.equal(await sambungan.tutup, 4002)
assert.equal((await api('kirim', catatan(), a.token)).status, 402)
assert.equal(await sambung(a.token), null)
assert.equal((await api('kode', { cabang: 'utama' }, a.token)).status, 402)
assert.equal((await tarik(a.token)).berakhir, true)
// Perangkat lain, supaya token perangkat pertama tidak diganti.
assert.equal((await api('masuk', { login: satu.login, kunci, perangkat: { id: 'bbbb', nama: 'Uji dua' } })).status, 200)
langkah('dihentikan: kirim dan sambung ditolak, tarik dan masuk tetap bisa')

await kelola({ aksi: 'perpanjang', kode, hari: 30 })
assert.equal((await api('kirim', catatan(), a.token)).status, 200)
assert.equal((await tarik(a.token)).berakhir, undefined)
assert.equal((await api('kelola', { aksi: 'perpanjang', kode: 'TIDAKADA', hari: 1 }, KELOLA)).status, 404)
langkah('diperpanjang: jalan lagi')

const batas = (await baris(kode)).sampai
assert.equal((await api('hapus', satu.isi(), a.token)).status, 200)
assert.equal((await baris(kode)).login, null)
const lagi = await api('daftar', satu.isi(kode))
assert.equal(lagi.status, 200, JSON.stringify(lagi))
assert.equal((await api('perangkat', {}, lagi.token)).sampai, batas)
const { kode: nganggur } = await kelola({ aksi: 'buat', nama: 'Batal', hari: 7 })
await kelola({ aksi: 'hentikan', kode: nganggur })
assert.equal(await baris(nganggur), undefined)
langkah('hapus toko melepas kodenya dengan batas yang sama; kode yang belum dipakai terhapus')

const tiga = toko(3)
const c = await api('daftar', tiga.isi(UNDANGAN.toLowerCase()))
assert.equal(c.status, 200, JSON.stringify(c))
assert.equal((await api('perangkat', {}, c.token)).sampai, null)
assert.deepEqual((await kelola({ aksi: 'daftar' })).lama, [tiga.login])
langkah('kode bersama tetap jalan, tanpa batas')

// ---------- di browser ----------

const uji = await siapkan({ batas: 50_000, server: server.alamat })
const pasangOnline = (page) => page.evaluate(async () => (manki.online = (await import('/src/aplikasi/online.svelte.ts')).online))
const tunggu = (page, f, apa) =>
  page.waitForFunction(f, null, { timeout: 15_000, polling: 30 }).catch(async (e) => {
    const isi = await page.evaluate(() => ({ tahap: manki.data.tahap, keadaan: manki.online?.keadaan, menunggu: manki.online?.menunggu }))
    throw new Error(`${apa}: ${e.message.split('\n')[0]}\n${JSON.stringify(isi)}\n${page.salah.join('\n')}\n${server.catatan().slice(-1500)}`)
  })

const { kode: kodeHp } = await kelola({ aksi: 'buat', nama: 'Toko Browser', hari: 3 })
const { page } = await uji.toko({ lebar: 1200 })
await pasangOnline(page)
const masuk = ['0812-0000-2222', 'rahasia toko 2']
await page.evaluate(([[l, s], k]) => manki.online.daftar({ login: l, sandi: s, langganan: k }), [masuk, kodeHp])
await tunggu(page, () => manki.online.keadaan === 'tersambung' && manki.online.menunggu === 0, 'terkirim semua')
await kelola({ aksi: 'hentikan', kode: kodeHp })
await tunggu(page, () => manki.online.keadaan === 'berakhir', 'berakhir')
await page.evaluate(async () => {
  const { data, kasir } = manki
  kasir.transaksiBaru()
  kasir.masukkan({ id: data.urut.find((b) => b.harga && !b.varian && !b.pilihan && !b.timbang).id, jumlah: 1000 })
  kasir.bukaBayar()
  kasir.diterima = kasir.total
  await kasir.selesaikan()
})
await tunggu(page, () => manki.online.menunggu > 0, 'penjualan menunggu')
// Dicoba lagi saat masih habis: keadaannya tidak boleh berkedip.
const terlihat = await page.evaluate(async () => {
  const hasil = new Set()
  const catat = setInterval(() => hasil.add(manki.online.keadaan), 2)
  dispatchEvent(new Event('online'))
  await new Promise((r) => setTimeout(r, 2000))
  clearInterval(catat)
  return [...hasil]
})
assert.deepEqual(terlihat, ['berakhir'])
langkah('habis: kasir tetap jualan, catatannya menunggu')

const { page: baru } = await uji.toko({ isi: false, lebar: 900 })
await pasangOnline(baru)
await baru.evaluate(([l, s]) => manki.online.masuk({ login: l, sandi: s }), masuk)
await tunggu(baru, () => manki.data.tahap === 'siap' && manki.online.keadaan === 'berakhir' && !manki.data.lokal.online.belum, 'perangkat baru mengambil isi toko')
langkah('habis: perangkat baru tetap bisa mengambil seluruh isi toko')

await kelola({ aksi: 'perpanjang', kode: kodeHp, hari: 30 })
await page.evaluate(() => dispatchEvent(new Event('online')))
await tunggu(page, () => manki.online.keadaan === 'tersambung' && manki.online.menunggu === 0, 'tersambung lagi')
langkah('diperpanjang: tersambung lagi dan yang tertahan terkirim')

assert.deepEqual([page, baru].flatMap((p) => p.salah).filter((x) => !/WebSocket connection|status of 4/.test(x)), [])
await uji.selesai()
server.tutup()
console.log('Semua lulus.')
process.exit(0)
