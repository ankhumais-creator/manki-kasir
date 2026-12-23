/**
 * Mengukur kecepatan pada toko besar (10.000 barang, 100.000 transaksi) memakai hasil bangunan di Chrome asli.
 * Isi tokonya disimpan di folder sementara dan dipakai ulang selama cara menghitungnya tidak berubah.
 *   node alat/uji-cepat.mjs [barang] [transaksi]
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bukaChrome, nyalakanBangunan } from './server-bangun.mjs'

const [banyakBarang, banyakJual] = [Number(process.argv[2] ?? 10_000), Number(process.argv[3] ?? 100_000)]
const sidik = createHash('sha256')
for (const f of ['alat/isi-besar.ts', 'src/data/db.ts', 'src/inti/proyeksi.ts', 'src/inti/dokumen.ts', 'src/inti/hitung.ts']) sidik.update(readFileSync(f))
const profil = join(tmpdir(), `manki-besar-${banyakBarang}-${banyakJual}-${sidik.digest('hex').slice(0, 8)}`)
for (const f of readdirSync(tmpdir())) if (f.startsWith(`manki-besar-${banyakBarang}-${banyakJual}-`) && !profil.endsWith(f)) rmSync(join(tmpdir(), f), { recursive: true, force: true })
const siap = join(profil, 'siap.txt')
mkdirSync(profil, { recursive: true })

// Alamatnya harus selalu sama, karena database terikat pada alamat.
const server = await nyalakanBangunan({ gerbang: 47_817, tambahan: { isi: 'alat/isi-besar.ts' } })
let chrome = await bukaChrome(profil, { lebar: 1440, tinggi: 900 })
let { page } = chrome
const hasil = []
const catat = (nama, ms, batas) => hasil.push({ nama, ms: Math.round(ms), batas })
const tengah = (x) => x.sort((a, b) => a - b)[x.length >> 1]

if (!existsSync(siap)) {
  await page.goto(`${server.alamat}uji/isi.js`)
  await page.exposeFunction('kabar', (n) => n % 20_000 || console.log(`  mengisi ${n} transaksi`))
  const mulai = Date.now()
  const barcode = await page.evaluate(async ([b, j]) => (await import('/uji/isi.js')).isi(b, j, (n) => window.kabar(n)), [banyakBarang, banyakJual])
  writeFileSync(siap, barcode)
  console.log(`  toko besar terisi dalam ${Math.round((Date.now() - mulai) / 1000)} detik`)
}
const barcode = readFileSync(siap, 'utf8')
page.salah.length = 0

/** Mencatat kapan layar jual pertama kali tampil lengkap dengan barangnya. */
await page.addInitScript(() => {
  // Didaftarkan sebelum aplikasinya, karena pemindai menahan tombol Enter.
  addEventListener('keydown', (e) => e.key === 'Enter' && (window.enter = performance.now()), true)
  new MutationObserver((_, o) => {
    if (!document.querySelector('.barang')) return
    o.disconnect()
    requestAnimationFrame(() => setTimeout(() => (window.tampil = performance.now())))
  }).observe(document, { childList: true, subtree: true })
})
const buka = async () => {
  await page.goto(server.alamat)
  await page.waitForFunction(() => window.tampil, null, { timeout: 60_000 })
  return page.evaluate(() => window.tampil)
}
await buka()
await page.evaluate(async () => {
  await navigator.serviceWorker.ready
  while (!navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 20))
})
// Yang diukur: proses Chrome baru, seperti membuka aplikasi terpasang sesudah perangkat dinyalakan.
const cdp = async (lambat) => (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: lambat })
await cdp(4)
const kali = []
for (let i = 0; i < 5; i++) kali.push(await buka())
catat('Buka aplikasi terpasang, prosesor diperlambat 4x', tengah(kali), 1500)

/** Ketikan pemindai sungguhan: huruf beruntun lalu Enter; dihitung dari Enter sampai barangnya tergambar di keranjang. */
const scan = async (kode) => {
  await page.evaluate(() => {
    window.sampai = 0
    const awal = document.querySelector('[data-total]').textContent
    const o = new MutationObserver(() => {
      if (document.querySelector('[data-total]').textContent === awal) return
      o.disconnect()
      requestAnimationFrame(() => setTimeout(() => (window.sampai = performance.now())))
    })
    o.observe(document.querySelector('.lempeng'), { childList: true, subtree: true, characterData: true })
  })
  await page.keyboard.type(kode)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.sampai, null, { timeout: 10_000 })
  return page.evaluate(() => window.sampai - window.enter)
}
for (const lambat of [1, 4]) {
  await cdp(lambat)
  const kali = []
  for (let i = 0; i < 9; i++) kali.push(await scan(String(Number(barcode) - i * 7)))
  catat(`Scan sampai tampil${lambat > 1 ? ', prosesor diperlambat 4x' : ''}`, tengah(kali), 100)
}

/** Mencari: dari ketikan terakhir sampai hasilnya tergambar. */
await cdp(4)
await page.locator('[data-cari]').focus()
const cari = []
for (const huruf of 'kopi pedas') {
  cari.push(await page.evaluate((h) => new Promise((ya) => {
    const i = document.querySelector('[data-cari]'), t = performance.now()
    i.value += h
    i.dispatchEvent(new Event('input', { bubbles: true }))
    requestAnimationFrame(() => setTimeout(() => ya(performance.now() - t)))
  }), huruf))
}
catat('Satu ketikan di pencarian, prosesor diperlambat 4x (terlama)', Math.max(...cari), 150)
await page.locator('[data-cari]').fill('')

await cdp(1)
await page.getByRole('navigation', { name: 'Layar' }).getByRole('button', { name: 'Hari ini' }).click()
const rentang = page.getByRole('group', { name: 'Rentang laporan' })
await rentang.waitFor()
await page.waitForTimeout(400)
for (const lambat of [1, 4]) {
  await cdp(lambat)
  const kali = []
  for (let i = 0; i < 3; i++) {
    await rentang.getByRole('button', { name: 'Kemarin' }).click()
    await page.waitForTimeout(500)
    kali.push(await page.evaluate(() => new Promise((ya) => {
      const t = performance.now()
      const kabar = document.querySelector('.kabar').textContent
      const o = new MutationObserver(() => {
        if (document.querySelector('.kabar')?.textContent === kabar) return
        o.disconnect()
        requestAnimationFrame(() => setTimeout(() => ya(performance.now() - t)))
      })
      o.observe(document.querySelector('.laporan'), { childList: true, subtree: true, characterData: true })
      ;[...document.querySelectorAll('.rentang button')].find((b) => b.textContent === 'Bulan lalu').click()
    })))
  }
  catat(`Laporan sebulan${lambat > 1 ? ', prosesor diperlambat 4x' : ''}`, tengah(kali), lambat > 1 ? 1500 : 500)
}

console.log(`\n${banyakBarang.toLocaleString('id')} barang, ${banyakJual.toLocaleString('id')} transaksi`)
for (const h of hasil) console.log(`  ${h.ms <= h.batas ? 'ok' : 'LEWAT'}  ${h.nama}: ${h.ms} ms (batas ${h.batas})`)
if (page.salah.length) console.error(page.salah.join('\n'))
await chrome.matikan()
await server.tutup()
process.exit(hasil.every((h) => h.ms <= h.batas) && !page.salah.length ? 0 : 1)
