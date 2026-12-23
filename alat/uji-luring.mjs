/**
 * Uji tanpa internet memakai hasil bangunan, bukan server Vite: internet diputus, Chrome dimatikan paksa tepat sesudah
 * pembayaran, semua layar dibuka tanpa jaringan, lalu versi baru dipasang. Jalankan: node alat/uji-luring.mjs
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bukaChrome, nyalakanBangunan } from './server-bangun.mjs'

setTimeout(() => (console.error('Macet lebih dari 90 detik.'), process.exit(1)), 90_000).unref()
const pastikan = (nama, benar) => {
  if (!benar) throw Error(`GAGAL: ${nama}`)
  console.log(`  ok ${nama}`)
}
const profil = mkdtempSync(join(tmpdir(), 'manki-profil-'))
const server = await nyalakanBangunan()
let chrome = await bukaChrome(profil)
let { page } = chrome
const tombol = (nama, exact = false) => page.getByRole('button', { name: nama, exact }).last()
const ketuk = (nama, exact) => tombol(nama, exact).click({ timeout: 8000 })
const buka = async () => {
  await page.goto(server.alamat)
  await page.locator('.kepala, .mulai, h1').first().waitFor({ timeout: 8000 })
}
/** Isi database dibaca langsung, tanpa lewat aplikasinya. */
const nomor = () =>
  page.evaluate(async () => {
    const db = await new Promise((ya, tidak) => { const r = indexedDB.open('manki'); r.onsuccess = () => ya(r.result); r.onerror = () => tidak(r.error) })
    const semua = await new Promise((ya) => { const r = db.transaction('dok').objectStore('dok').getAll(); r.onsuccess = () => ya(r.result) })
    db.close()
    return semua.filter((d) => d.jenis === 'jual').map((d) => d.isi.nomor).sort()
  })
async function jual() {
  await page.locator('.barang').first().click()
  const lembar = page.locator('dialog[open]')
  await page.waitForTimeout(150)
  if (await lembar.count()) await lembar.getByRole('button').last().click()
  await ketuk('Bayar', true)
  await page.waitForTimeout(150)
  if (await tombol('Buka tanpa uang awal').count()) await ketuk('Buka tanpa uang awal')
  await ketuk(/^Uang pas/)
  await tombol('Transaksi baru').waitFor({ timeout: 8000 })
}

try {
  await page.goto(server.alamat)
  await ketuk(/^Kelontong/)
  await page.getByLabel('Nama toko').fill('Toko Luring')
  await page.getByLabel('Nama pemilik').fill('Bu Sri')
  await ketuk('Mulai jualan')
  await page.locator('.barang').first().waitFor({ timeout: 8000 })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    while (!navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 20))
  })
  pastikan('berkas aplikasi tersimpan di perangkat', true)

  server.putuskan()
  await jual()
  // Struk sudah tampil berarti transaksinya sudah tertulis; listrik padam detik itu juga.
  await chrome.matikan()
  chrome = await bukaChrome(profil)
  ;({ page } = chrome)
  await buka()
  await page.locator('.barang').first().waitFor({ timeout: 8000 })
  pastikan('dibuka lagi tanpa internet sesudah mati listrik, penjualannya utuh', (await nomor()).join() === 'A-000001')

  await jual()
  await ketuk('Transaksi baru')
  pastikan('nomor struk lanjut', (await nomor()).join() === 'A-000001,A-000002')

  // Keranjang yang belum dibayar juga selamat.
  await page.locator('.barang').first().click()
  await page.waitForTimeout(300)
  await chrome.matikan()
  chrome = await bukaChrome(profil)
  ;({ page } = chrome)
  await buka()
  await page.locator('.lempeng [data-total]').waitFor({ timeout: 8000 })
  await page.waitForFunction(() => /[1-9]/.test(document.querySelector('[data-total]').textContent), null, { timeout: 8000 })
  pastikan('keranjang yang belum dibayar kembali', true)

  const belum = page.getByText('Bagian ini belum terunduh')
  const layar = []
  // Bilah atas hanya memuat yang muat di lebar HP. Yang tidak muat (Hari ini) dibuka lewat Lainnya di bawah.
  for (const nama of ['Riwayat', 'Barang', 'Hari ini', 'Jual']) {
    const tombol = page.getByRole('navigation', { name: 'Layar' }).getByRole('button', { name: nama, exact: true })
    if (!(await tombol.count())) continue
    await tombol.click()
    await page.waitForTimeout(200)
    layar.push([nama, await belum.count()])
  }
  const menu = page.getByRole('navigation', { name: 'Lainnya' }).getByRole('button')
  const lainnya = async () => {
    await page.getByRole('button', { name: /^Lainnya/ }).click()
    await menu.first().waitFor({ timeout: 8000 })
  }
  await lainnya()
  for (let i = 0, n = await menu.count(); i < n; i++) {
    const nama = await menu.nth(i).locator('b').innerText()
    await menu.nth(i).click()
    await page.waitForTimeout(250)
    layar.push([nama, await belum.count()])
    await lainnya()
  }
  pastikan(`semua layar terbuka tanpa internet (${layar.map(([n]) => n).join(', ')})`, layar.every(([, n]) => !n) && layar.length > 7)

  // Internet kembali dan ada versi baru: ditawarkan, dipakai hanya kalau diminta, dan datanya tetap.
  const sw = join(server.folder, 'sw.js')
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(/manki-[0-9a-f]{12}/, 'manki-versibaru001'))
  writeFileSync(join(server.folder, 'index.html'), readFileSync(join(server.folder, 'index.html'), 'utf8').replace('<title>', '<meta name="uji" content="baru"><title>'))
  server.putuskan(false)
  await page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration()).update()))
  await menu.filter({ hasText: 'Pengaturan' }).filter({ hasText: 'Versi baru siap dipakai' }).waitFor({ timeout: 8000 })
  pastikan('versi baru menunggu, tidak berganti sendiri', !(await page.locator('meta[name=uji]').count()))
  await page.getByRole('navigation', { name: 'Layar' }).getByRole('button', { name: 'Jual', exact: true }).click()
  pastikan('selama keranjang berisi, tawarannya tidak mengganggu', !(await tombol('Pakai sekarang').count()))
  await ketuk('Bayar', true)
  await ketuk(/^Uang pas/)
  await ketuk('Transaksi baru')
  await Promise.all([page.waitForEvent('load', { timeout: 8000 }), ketuk('Pakai sekarang')])
  await page.locator('.barang').first().waitFor({ timeout: 8000 })
  pastikan('versi baru dipakai, datanya tetap', (await page.locator('meta[name=uji]').count()) === 1 && (await nomor()).length === 3)
  const simpanan = await page.evaluate(() => caches.keys())
  pastikan('simpanan versi lama dibuang', !simpanan.some((n) => /manki-[0-9a-f]{12}$/.test(n)))
  const salah = page.salah.filter((s) => !/ERR_(EMPTY_RESPONSE|CONNECTION|FAILED|INTERNET)|Failed to load resource/.test(s))
  pastikan(`tanpa pesan kesalahan${salah.length ? `: ${salah.join(' | ')}` : ''}`, !salah.length)
  console.log('Semua lulus.')
} catch (e) {
  console.error(e.message)
  await page.screenshot({ path: join(tmpdir(), 'manki-luring-gagal.png') }).catch(() => {})
  console.error(`Foto: ${join(tmpdir(), 'manki-luring-gagal.png')}`)
  process.exitCode = 1
} finally {
  await chrome.matikan().catch(() => {})
  await server.tutup()
  for (let i = 0; i < 5; i++)
    try {
      rmSync(profil, { recursive: true, force: true })
      break
    } catch {
      await new Promise((r) => setTimeout(r, 400))
    }
}
process.exit()
