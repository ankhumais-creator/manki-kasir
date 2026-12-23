/**
 * Memeriksa server yang sudah terpasang: berkas aplikasi, pendaftaran, pasangan, dan sinkron langsung antara dua perangkat.
 * Tokonya dibuat khusus untuk uji ini dan dihapus lagi di akhir. Jalankan: node alat/uji-asli.mjs [alamat]
 */
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { buat } from '../src/inti/dokumen.ts'

const SERVER = process.argv[2] ?? 'https://manki.kodokapp.com'
const { KUNCI_KELOLA } = JSON.parse(readFileSync('rahasia/server.json', 'utf8'))
setTimeout(() => (console.error('Kelamaan.'), process.exit(1)), 60_000).unref()

const halaman = await fetch(SERVER)
assert.equal(halaman.status, 200)
assert.match(halaman.headers.get('content-security-policy') ?? '', /default-src 'self'/)
const html = await halaman.text()
const js = /assets\/index-[\w-]+\.js/.exec(html)[0]
const berkas = await fetch(`${SERVER}/${js}`)
assert.match(berkas.headers.get('cache-control'), /immutable/)
assert.equal((await fetch(`${SERVER}/sw.js`)).status, 200)
assert.equal((await fetch(`${SERVER}/.vite/manifest.json`)).status, 404)
console.log(`  ok aplikasi terpasang, ${js} dikirim ${berkas.headers.get('content-encoding') ?? 'tanpa'} mampat`)

const api = async (jalan, isi, token) => {
  const r = await fetch(`${SERVER}/api/${jalan}`, { method: 'POST', body: JSON.stringify(isi), headers: token ? { authorization: `Bearer ${token}` } : {} })
  return { status: r.status, ...(await r.json()) }
}
const usaha = 'ujiasli' + randomBytes(8).toString('hex'), kunci = randomBytes(32).toString('hex')
const login = `uji-${randomBytes(4).toString('hex')}@contoh.test`
const perangkat = (id) => ({ id, usaha, nama: `Uji ${id}`, huruf: 'A' })
assert.equal((await api('daftar', { login, kunci, usaha, perangkat: perangkat('aaaa'), kode: 'SALAH' })).status, 403)
const kelola = (isi) => api('kelola', isi, KUNCI_KELOLA)
const langganan = await kelola({ aksi: 'buat', nama: 'Uji otomatis', hari: 1 })
assert.equal(langganan.status, 200, langganan.pesan)
try {
  const a = await api('daftar', { login, kunci, usaha, perangkat: perangkat('aaaa'), kode: langganan.kode })
  assert.equal(a.status, 200, JSON.stringify(a))
  try {
    const { kode } = await api('kode', { cabang: 'utama' }, a.token)
    const b = await api('pasangkan', { kode, perangkat: perangkat('bbbb') })
    assert.equal(b.status, 200, JSON.stringify(b))
    console.log('  ok pendaftaran dengan kode langganan dan pasangan perangkat')

    const sambung = (token) => new Promise((ya, tidak) => {
      const ws = new WebSocket(`${SERVER.replace(/^http/, 'ws')}/api/sambung`, ['manki', token])
      ws.onopen = () => ya(ws)
      ws.onerror = () => tidak(Error('WebSocket ditolak'))
    })
    const [wa, wb] = await Promise.all([sambung(a.token), sambung(b.token)])
    const waktu = []
    let cap = ''
    for (let i = 0; i < 15; i++) {
      const d = buat('kas', { shift: 's1', nilai: 1000 + i, alasan: 'uji' }, { capTerakhir: cap, kini: Date.now(), hariMulai: 0, perangkat: 'aaaa', pengguna: 'u1', cabang: 'utama' })
      cap = d.cap
      const tiba = new Promise((ya) => wb.addEventListener('message', function dengar(e) {
        if (!String(e.data).includes(d.id)) return
        wb.removeEventListener('message', dengar)
        ya()
      }))
      const mulai = performance.now()
      wa.send(JSON.stringify({ t: 'kirim', i, dok: [d] }))
      await tiba
      waktu.push(performance.now() - mulai)
    }
    wa.close()
    wb.close()
    console.log(`  ok sinkron langsung antar perangkat: ${Math.round(waktu.sort((x, y) => x - y)[7])} ms (tengah), terlama ${Math.round(waktu.at(-1))} ms`)
    const isi = await (await fetch(`${SERVER}/api/tarik?n=0`, { headers: { authorization: `Bearer ${b.token}` } })).json()
    assert.equal(isi.dok.length, 15)
  } finally {
    assert.equal((await api('hapus', { login, kunci }, a.token)).status, 200)
  }
  assert.equal((await api('perangkat', {}, a.token)).status, 410)
} finally {
  // Sesudah tokonya dihapus kodenya tidak terpakai, jadi barisnya ikut hilang.
  assert.equal((await kelola({ aksi: 'hentikan', kode: langganan.kode })).status, 200)
}
console.log('  ok toko uji dihapus dari server\nSemua lulus.')
process.exit()
