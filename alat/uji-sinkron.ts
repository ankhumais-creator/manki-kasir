/**
 * Lima perangkat tiruan berjualan bersamaan lewat Worker sungguhan (wrangler dev) dan jaringan yang sengaja buruk:
 * terputus, jawaban hilang sesudah server menyimpan, dan aplikasi ditutup paksa. Di akhir semua harus punya angka yang sama.
 * Jalankan: node alat/uji-sinkron.ts [detik] [benih]
 */
import assert from 'node:assert/strict'
import net from 'node:net'
import type { Barang, SembarangDokumen } from '../src/inti/jenis.ts'
import { Sinkron, type Gudang, type Keadaan } from '../src/data/sinkron.ts'
import { nyalakanServer } from './server-uji.mjs'
import { acakTetap, aksiAcak, barang, Buku, Perangkat, type Penjualan } from '../tes/bantu.ts'

const LAMA = Number(process.argv[2] ?? 15) * 1000
const a = acakTetap(Number(process.argv[3] ?? Date.now() % 100_000))
const tidur = (ms: number) => new Promise((ya) => setTimeout(ya, ms))

// ---------- server ----------

const server = await nyalakanServer()
const { port: PORT, alamat: SERVER } = server
setTimeout(() => (console.error('Kelamaan.\n' + server.catatan().slice(-3000)), process.exit(1)), LAMA + 60_000).unref()

const api = async (jalan: string, isi: unknown, token?: string) => {
  const r = await fetch(`${SERVER}/api/${jalan}`, { method: 'POST', body: JSON.stringify(isi), headers: token ? { authorization: `Bearer ${token}` } : {} })
  return { status: r.status, ...((await r.json()) as Record<string, any>) }
}

// ---------- akun dan perangkat ----------

const usaha = 'usahauji' + Date.now().toString(36).padStart(9, '0')
const k1 = 'ab'.repeat(32), k2 = 'cd'.repeat(32)
const p = (id: string, huruf?: string) => ({ id, usaha, nama: `HP ${id}`, huruf })
const dasarDaftar = { login: '6281200001111', kunci: k1, usaha, perangkat: p('aaaa', 'A') }
assert.equal((await api('daftar', { ...dasarDaftar, kode: 'SALAH' })).status, 403)
assert.equal((await api('daftar', { ...dasarDaftar, kode: 'UJILOKAL', kunci: 'pendek' })).status, 400)
const utama = await api('daftar', { ...dasarDaftar, kode: ' ujilokal ' })
assert.equal(utama.status, 200, JSON.stringify(utama))
assert.equal(utama.huruf, 'A')
assert.match(utama.pulih, /^[A-Z2-9]{16}$/)
assert.equal((await api('daftar', { ...dasarDaftar, kode: 'UJILOKAL' })).status, 409)
assert.equal((await api('masuk', { login: '6281200001111', kunci: k2, perangkat: p('zzzz') })).status, 403)
const token: Record<string, string> = { aaaa: utama.token }
for (const id of ['bbbb', 'cccc', 'dddd', 'eeee']) {
  const { kode } = await api('kode', { cabang: 'utama' }, utama.token)
  assert.match(kode, /^[A-Z2-9]{8}$/)
  const hasil = await api('pasangkan', { kode: `${kode.slice(0, 4)}-${kode.slice(4)}`.toLowerCase(), perangkat: p(id, 'A') })
  assert.equal(hasil.status, 200, JSON.stringify(hasil))
  assert.equal(hasil.jilid, utama.jilid)
  assert.notEqual(hasil.huruf, 'A')
  assert.equal((await api('pasangkan', { kode, perangkat: p('yyyy') })).status, 403, 'kode hanya sekali pakai')
  assert.equal(hasil.perangkat, id)
  token[id] = hasil.token
}
// Perangkat yang berisi toko lain (atau kosong) mendapat pengenal baru, supaya dokumen buatannya sendiri dulu tetap ikut terkirim.
const asing = await api('pasangkan', { kode: (await api('kode', { cabang: 'utama' }, utama.token)).kode, perangkat: { ...p('aaaa'), usaha: 'tokolaintokolain' } })
assert.notEqual(asing.perangkat, 'aaaa')
assert.equal((await api('cabut', { id: asing.perangkat }, asing.token)).status, 200, 'perangkat boleh mengeluarkan dirinya sendiri')
assert.equal((await api('kode', { cabang: 'utama' }, token.bbbb)).status, 403, 'perangkat biasa tidak bisa menambah perangkat')
assert.equal((await api('perangkat', {}, token.bbbb.replace(/.$/, (x) => (x === '0' ? '1' : '0')))).status, 401)
assert.equal((await api('perangkat', {}, utama.token)).perangkat.length, 5)
console.log('akun, kode pasangan, dan token: benar')

// ---------- jaringan buruk ----------

class Jaringan {
  mati = false
  /** Peluang jawaban server hilang di jalan. */
  bocor = 0
  port = 0
  private soket = new Set<net.Socket>()
  private server = net.createServer((klien) => {
    klien.on('error', () => {})
    if (this.mati) return void klien.destroy()
    const hulu = net.connect(PORT, '127.0.0.1')
    hulu.on('error', () => klien.destroy())
    this.soket.add(klien)
    klien.on('close', () => (this.soket.delete(klien), hulu.end()))
    hulu.on('close', () => klien.destroy())
    klien.on('data', (d) => hulu.write(d))
    hulu.on('data', (d) => (a.angka() < this.bocor ? klien.destroy() : klien.write(d)))
  })
  buka = () => new Promise<void>((ya) => this.server.listen(0, '127.0.0.1', () => ((this.port = (this.server.address() as net.AddressInfo).port), ya())))
  putus() {
    for (const s of this.soket) s.destroy()
  }
  tutup = () => (this.putus(), this.server.close())
}

const semua: Barang[] = Array.from({ length: 12 }, (_, i) => barang({ id: `b${i}`, nama: `Barang ${i}`, harga: a.bulat(5, 400) * 100, lacak: i < 9 }))
const bersama: Penjualan[] = []
let kirimLagi = 0

class Alat implements Gudang {
  buku = new Buku()
  isi: { d: SembarangDokumen; s: boolean }[] = []
  penunjuk = { tarik: 0, dorong: 0 }
  keadaan: Keadaan = 'menyambung'
  net = new Jaringan()
  sinkron!: Sinkron
  hp: Perangkat
  urut = 0
  siap = false
  id: string
  constructor(id: string) {
    this.id = id
    this.hp = new Perangkat(id, Date.now(), `u${id[0]}`)
  }
  mulai() {
    this.sinkron = new Sinkron({
      server: `http://127.0.0.1:${this.net.port}`, token: token[this.id], ...this.penunjuk, gudang: this,
      kabar: (k) => (this.keadaan = k), ditolak: (isi, pesan) => assert.fail(`ditolak: ${pesan} ${isi}`),
    })
    this.sinkron.mulai()
  }
  catat(d: SembarangDokumen) {
    this.isi.push({ d, s: false })
    this.buku.catat(d)
    this.sinkron.adaBaru()
  }
  aksi() {
    const d = aksiAcak(a, this.hp, this.buku, semua, bersama.filter((x) => this.buku.sudah.has(x.id)), `s${this.id}`, this.urut++, a.bulat(0, 50))
    if (!d) return
    if (d.jenis === 'jual') bersama.push(d)
    this.catat(d)
  }
  async antrean(n: number, maks: number) {
    await tidur(a.bulat(0, 3))
    const isi: string[] = []
    let besar = 0, i = n
    for (; i < this.isi.length && besar < maks; i++) if (!this.isi[i].s) besar += isi[isi.push(JSON.stringify(this.isi[i].d)) - 1].length
    return { isi, n: i }
  }
  async terima(dok: SembarangDokumen[], tarik: number) {
    await tidur(a.bulat(0, 3))
    const sebelum = this.isi.length
    for (const d of dok) {
      if (this.buku.sudah.has(d.id)) {
        kirimLagi++
        continue
      }
      if (d.cap > this.hp.cap) this.hp.cap = d.cap
      this.isi.push({ d, s: true })
      this.buku.catat(d)
    }
    this.penunjuk.tarik = tarik
    return this.isi.length > sebelum ? { sebelum, akhir: this.isi.length } : null
  }
  async tandai(p: { tarik: number; dorong: number }) {
    this.penunjuk = { ...p }
  }
}

const alat = Object.keys(token).map((id) => new Alat(id))
for (const x of alat) await x.net.buka()
const [induk] = alat
induk.mulai()
// Isi awal yang sudah ada sebelum toko dibuat online.
induk.catat(induk.hp.buat('barang', { barang: semua.map(({ id, ...ubah }) => ({ id, ubah })) }))
induk.catat(induk.hp.buat('stok', { alasan: 'awal', baris: semua.map((b) => ({ sku: b.id, ubah: b.lacak ? 100_000 : 0, modal: 5_000_000 })) }))
for (let i = 0; i < 700; i++) induk.aksi()
for (const x of alat.slice(1)) x.mulai()
const tunggu = async (apa: string, benar: () => boolean, maks = 30_000) => {
  for (const mulai = Date.now(); !benar(); await tidur(20)) if (Date.now() - mulai > maks) assert.fail(`Menunggu ${apa} terlalu lama: ${alat.map((x) => `${x.id} ${x.isi.length} ${x.keadaan} ${JSON.stringify(x.penunjuk)}`).join(', ')}\n${server.catatan().slice(-2000)}`)
}
await tunggu('isi awal sampai', () => alat.every((x) => x.isi.length === induk.isi.length))
console.log(`isi awal: ${induk.isi.length} dokumen sampai di 5 perangkat`)

let putus = 0, tutupPaksa = 0
const selesai = Date.now() + LAMA
await Promise.all(alat.map(async (x) => {
  while (Date.now() < selesai) {
    await tidur(a.bulat(5, 120))
    x.aksi()
    const r = a.angka()
    if (r < 0.03) {
      putus++
      x.net.mati = true
      x.net.putus()
      setTimeout(() => ((x.net.mati = false), x.sinkron.segera()), a.bulat(100, 3000))
    } else if (r < 0.05) x.net.bocor = a.pilih([0, 0.1, 0.5])
    else if (r < 0.06) {
      // Aplikasi ditutup paksa lalu dibuka lagi: yang tersisa hanya yang sudah tersimpan.
      tutupPaksa++
      x.sinkron.henti()
      x.mulai()
    }
  }
}))
for (const x of alat) Object.assign(x.net, { mati: false, bocor: 0 }), x.sinkron.segera()
const total = () => new Set(alat.flatMap((x) => x.isi.map((i) => i.d.id))).size
await tunggu('semua perangkat sama', () => alat.every((x) => x.isi.length === total()))

const acuan = new Buku()
for (const { d } of alat[3].isi.toSorted((x, y) => (x.d.cap < y.d.cap ? -1 : 1))) acuan.catat(structuredClone(d))
for (const x of alat) assert.deepEqual(x.buku.tabel, acuan.tabel, `perangkat ${x.id} berbeda`)
for (const x of alat) assert.equal(new Set(x.isi.map((i) => i.d.id)).size, x.isi.length)
const diServer = (await (await fetch(`${SERVER}/api/tarik?n=0`, { headers: { authorization: `Bearer ${(await (async () => {
  const { kode } = await api('kode', { cabang: 'utama' }, utama.token)
  return (await api('pasangkan', { kode, perangkat: p('ffff') })).token
})())}` } })).json()) as { akhir: number }
assert.equal(diServer.akhir, total(), 'server tidak menyimpan dokumen dobel')
console.log(`${total()} dokumen, ${putus} kali putus, ${tutupPaksa} kali tutup paksa, ${kirimLagi} kiriman dobel diabaikan: 5 perangkat dan server sama persis`)

// ---------- kecepatan sampai ke perangkat lain ----------

await tunggu('semua tersambung', () => alat.every((x) => x.keadaan === 'tersambung'))
await tidur(300)
const lama: number[] = []
for (let i = 0; i < 20; i++) {
  const mulai = performance.now(), n = total()
  alat[i % 5].catat(alat[i % 5].hp.buat('kas', { nilai: 1000, alasan: 'uji', shift: 'x' }, 1))
  while (!alat.every((x) => x.isi.length === n + 1)) await tidur(1)
  lama.push(performance.now() - mulai)
}
console.log(`sampai di 4 perangkat lain: ${Math.round(lama.toSorted((x, y) => x - y)[10])} ms (tengah)`)

// ---------- cabut ----------

assert.equal((await api('cabut', { id: 'cccc' }, token.bbbb)).status, 403, 'perangkat biasa tidak bisa mencabut yang lain')
assert.equal((await api('cabut', { id: 'cccc' }, utama.token)).status, 200)
await tunggu('perangkat c tahu dicabut', () => alat[2].keadaan === 'dicabut', 3000)
assert.equal((await api('perangkat', {}, token.cccc)).status, 401)
// Yang sedang tidak tersambung tahu waktu membuka lagi.
alat[3].sinkron.henti()
await api('cabut', { id: 'dddd' }, utama.token)
alat[3].mulai()
await tunggu('perangkat d tahu dicabut', () => alat[3].keadaan === 'dicabut', 5000)

// ---------- sandi, pemulihan, tebakan beruntun, hapus ----------

const ganti = await api('sandi', { kunci: k2 }, utama.token)
assert.equal((await api('masuk', { login: '6281200001111', kunci: k1, perangkat: p('gggg') })).status, 403)
assert.equal((await api('pulihkan', { login: '6281200001111', kunci: k1, pulih: utama.pulih, perangkat: p('gggg') })).status, 403, 'kode pemulihan lama hangus')
const pulih = await api('pulihkan', { login: '6281200001111', kunci: k1, pulih: ganti.pulih, perangkat: p('gggg') })
assert.equal(pulih.status, 200)
assert.equal((await api('masuk', { login: '6281200001111', kunci: k1, perangkat: p('hhhh') })).tingkat, 'utama')
let terakhir = 0
for (let i = 0; i < 10; i++) terakhir = (await api('masuk', { login: '6289999999999', kunci: k2, perangkat: p('zzzz') })).status
assert.equal(terakhir, 429, 'tebakan beruntun ditahan')
await tidur(10)
assert.equal((await api('hapus', { login: '6281200001111', kunci: k2 }, utama.token)).status, 403)
assert.equal((await api('hapus', { login: '6281200001111', kunci: k1 }, utama.token)).status, 200)
await tunggu('perangkat lain tahu tokonya dihapus', () => alat[4].keadaan === 'dihapus', 3000)
alat[1].sinkron.henti()
alat[1].mulai()
await tunggu('yang membuka belakangan juga tahu', () => alat[1].keadaan === 'dihapus', 5000)
console.log('cabut, ganti sandi, pemulihan, tahan tebakan, dan hapus toko: benar')
const salah = server.catatan().split('\n').filter((b) => /error/i.test(b))
if (salah.length) console.log('Catatan server:\n' + salah.slice(0, 10).join('\n'))
for (const x of alat) x.sinkron.henti(), x.net.tutup()
process.exit(0)
