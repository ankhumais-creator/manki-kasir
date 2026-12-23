/**
 * Aplikasi Android di emulator: node alat/uji-apk.mjs [nomor seri adb]
 * Emulatornya sudah menyala di server adb port 5038 (ANDROID_ADB_SERVER_PORT=5038), dan dist-apk/manki-uji.apk sudah dibuat (npm run apk -- uji).
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { _android } from 'playwright-core'

const SERI = process.argv[2] ?? 'emulator-5580'
const PAKET = 'id.manki.kasir.uji'
// Server adb khusus tes ini (port 5038), hanya berisi emulator. Server utama (5037) juga memuat HP pribadi, dan
// Playwright menjalankan perintah shell ke setiap perangkat di server yang dipakainya.
const PORT_ADB = 5038
const adb = (...a) => execFileSync(join(process.env.ANDROID_HOME, 'platform-tools/adb'), ['-P', String(PORT_ADB), '-s', SERI, ...a], { maxBuffer: 1 << 26 })
const sh = (perintah) => adb('shell', perintah).toString().trim()
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const langkah = (n) => console.log('  ok ' + n)
async function sampai(f, apa, batas = 8000) {
  for (const akhir = Date.now() + batas; Date.now() < akhir; await tidur(100)) {
    const hasil = await f()
    if (hasil) return hasil
  }
  assert.fail(apa)
}
const henti = setTimeout(() => (console.error('Macet lebih dari 100 detik.'), process.exit(1)), 100_000)

const alat = (await _android.devices({ port: PORT_ADB })).find((d) => d.serial() === SERI)
assert.ok(alat, `${SERI} tidak ditemukan`)
let h
async function buka() {
  const lama = /TotalTime: (\d+)/.exec(sh(`am start -W -n ${PAKET}/id.manki.kasir.Utama`))?.[1]
  // Sesudah ditutup paksa, WebView dari proses lama masih sebentar ada di daftar.
  const pid = +sh(`pidof ${PAKET}`)
  h = await (await sampai(() => alat.webViews().find((w) => w.pid() === pid), 'WebView tidak ditemukan')).page()
  h.setDefaultTimeout(8000)
  // Tanpa ini Playwright memaksakan tema terang.
  await h.emulateMedia({ colorScheme: null })
  return lama
}
const tombol = (nama, exact = false) => h.getByRole('button', { name: nama, exact }).last()
/** Satu pesan ke bagian asli, dari bingkai mana pun. */
const kirim = ([aksi, isi, bingkai]) =>
  new Promise((ya) => {
    const { mankiAsli } = bingkai ? document.querySelector(bingkai).contentWindow : window
    if (!mankiAsli) return ya('tidak ada')
    const id = 'uji-' + Math.random()
    const dengar = (e) => {
      const j = JSON.parse(e.data)
      if (j.id === id) (mankiAsli.removeEventListener('message', dengar), ya(j))
    }
    mankiAsli.addEventListener('message', dengar)
    mankiAsli.postMessage(JSON.stringify({ id, aksi, ...isi }))
    if (bingkai) setTimeout(() => ya('diam'), 800)
  })
const asli = async (aksi, isi = {}) => {
  const j = await h.evaluate(kirim, [aksi, isi])
  if (j.salah) throw new Error(j.salah)
  return j.hasil
}
const nomor = () =>
  h.evaluate(async () => {
    const db = await new Promise((ya) => { const r = indexedDB.open('manki'); r.onsuccess = () => ya(r.result) })
    const semua = await new Promise((ya) => { const r = db.transaction('dok').objectStore('dok').getAll(); r.onsuccess = () => ya(r.result) })
    db.close()
    return semua.filter((d) => d.jenis === 'jual').map((d) => d.isi.nomor).join()
  })
async function jual() {
  await h.locator('.barang').first().click()
  await tidur(300)
  if (await h.locator('dialog[open]').count()) await h.locator('dialog[open]').getByRole('button').last().click()
  await tombol('Bayar', true).click()
  await tidur(300)
  if (await tombol('Buka tanpa uang awal').count()) await tombol('Buka tanpa uang awal').click()
  await tombol(/^Uang pas/).click()
  await tombol('Transaksi baru').waitFor()
}
const didepan = () => sh('dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity"; true').split('\n')[0]

const printer = createServer((s) => {
  const potongan = []
  s.on('data', (d) => potongan.push(d)).on('end', () => (diterima.push(Buffer.concat(potongan)), s.end())).on('error', () => {})
})
const diterima = []
await new Promise((r) => printer.listen(0, '127.0.0.1', r))
const keKomputer = `10.0.2.2:${printer.address().port}`

try {
  adb('install', '-r', '-t', 'dist-apk/manki-uji.apk')
  sh(`pm clear ${PAKET}; cmd uimode night no; settings put system accelerometer_rotation 0; settings put system user_rotation 0`)
  sh('cmd connectivity airplane-mode enable')
  await buka()
  await tombol(/^Kelontong/).click()
  await h.getByLabel('Nama toko').fill('Toko Uji')
  await h.getByLabel('Nama pemilik').fill('Bu Sri')
  await tombol('Mulai jualan').click()
  await h.locator('.barang').first().waitFor()
  await jual()
  sh(`am force-stop ${PAKET}`)
  const lama = await buka()
  await h.locator('.barang').first().waitFor()
  assert.equal(await nomor(), 'A-000001')
  langkah(`tanpa internet: toko dibuat, menjual, ditutup paksa, dibuka lagi (${lama} ms), penjualannya utuh`)
  sh('cmd connectivity airplane-mode disable')

  const info = await asli('info')
  assert.ok(info.versi && info.kode && info.model, JSON.stringify(info))
  await h.evaluate(() => {
    const b = document.createElement('iframe')
    b.id = 'lain'
    b.src = './index.html?pelanggan'
    document.body.append(b)
    return new Promise((r) => (b.onload = r))
  })
  assert.notEqual(typeof (await h.evaluate(kirim, ['info', {}, '#lain'])), 'object')
  await h.evaluate(() => document.querySelector('#lain').remove())
  langkah(`jembatan menjawab halaman utama saja (${info.model}, versi ${info.versi})`)

  const besar = randomBytes(60_000)
  const cetak = (data, alamat = keKomputer) => asli('printer.cetak', { jalur: 'lan', alamat, data: data.toString('base64') })
  await sampai(() => cetak(besar).then(() => true, () => false), 'printer jaringan tidak terjangkau', 15_000)
  await sampai(() => diterima.length, 'cetakan tidak sampai')
  assert.ok(diterima.at(-1).equals(besar), 'isi cetakan berubah')
  diterima.length = 0
  await Promise.all(['satu', 'dua', 'tiga'].map((x) => cetak(Buffer.from(x))))
  await sampai(() => diterima.length === 3, 'tidak semua cetakan sampai')
  assert.deepEqual(diterima.map(String), ['satu', 'dua', 'tiga'])
  langkah('printer jaringan: 60 KB persis sama, tiga cetakan sampai berurutan')
  for (const alamat of ['10.0.2.2:1', '10.255.255.1']) {
    const awal = Date.now()
    await assert.rejects(cetak(Buffer.from('x'), alamat), /tidak menjawab/)
    assert.ok(Date.now() - awal < 5000, `${alamat} dijawab sesudah ${Date.now() - awal} ms`)
  }
  await assert.rejects(cetak(Buffer.from('x'), 'printer dapur'), /Contoh: 192/)
  await assert.rejects(asli('printer.cetak', { jalur: 'usb', alamat: '1:2', data: '' }), /Colokkan/)
  langkah('printer mati, alamat salah, dan USB lepas: pesannya jelas, paling lama 5 detik')

  const FOLDER = '/sdcard/Download/Manki'
  async function simpan(nama, isi, lain) {
    const { berkas } = await asli('berkas.buka', { nama, jenis: 'application/x-manki' })
    for (let i = 0; i < isi.length; i += 393_216) await asli('berkas.tulis', { berkas, isi: isi.subarray(i, i + 393_216).toString('base64') })
    return (await asli('berkas.tutup', { berkas, tujuan: 'unduhan', ...lain })).tempat.split('/').pop()
  }
  const isi = randomBytes(1_000_000)
  const nama = await simpan('uji/cadangan.manki', isi)
  assert.equal(nama, 'uji-cadangan.manki')
  assert.ok(adb('exec-out', `cat ${FOLDER}/${nama}`).equals(isi), 'isi berkas berubah')
  assert.notEqual(await simpan('uji/cadangan.manki', isi.subarray(0, 10)), nama)
  for (let i = 1; i <= 4; i++) await simpan(`uji-otomatis-${i}.manki`, isi.subarray(0, 100), { awalan: 'uji-otomatis-', sisakan: 2 })
  assert.deepEqual(sh(`ls ${FOLDER} | grep uji-otomatis`).split(/\s+/), ['uji-otomatis-3.manki', 'uji-otomatis-4.manki'])
  assert.ok(sh(`ls ${FOLDER}`).includes(nama), 'berkas lain ikut terhapus')
  langkah('berkas 1 MB tersimpan utuh di Download/Manki, cadangan lama dirapikan')

  await h.locator('.barang').first().click()
  await h.evaluate(() => (window.tanda = 'sama'))
  const lebar = await h.evaluate(() => innerWidth)
  sh('settings put system user_rotation 1')
  await sampai(() => h.evaluate((l) => innerWidth > l * 1.3, lebar), 'layar tidak ikut berputar')
  sh('settings put system user_rotation 0')
  await sampai(() => h.evaluate((l) => innerWidth === l, lebar), 'layar tidak kembali tegak')
  sh('cmd uimode night yes')
  await sampai(() => h.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), 'tema gelap tidak ikut berganti')
  sh('cmd uimode night no')
  await sampai(() => h.evaluate(() => !matchMedia('(prefers-color-scheme: dark)').matches), 'tema terang tidak kembali')
  assert.equal(await h.evaluate(() => window.tanda), 'sama')
  langkah('diputar dan ganti tema tanpa memuat ulang')

  await h.getByRole('button', { name: /^Lainnya/ }).click()
  await h.getByRole('navigation', { name: 'Lainnya' }).waitFor()
  sh('input keyevent 4')
  await h.locator('.barang').first().waitFor()
  assert.match(didepan(), /manki/)
  sh('input keyevent 4')
  await sampai(() => !didepan().includes('manki'), 'tombol kembali di layar utama tidak keluar')
  await buka()
  assert.equal(await h.evaluate(() => window.tanda), 'sama')
  langkah('tombol kembali: menutup layar dulu, baru keluar, dan keranjangnya tetap ada')

  sh('settings put global overlay_display_devices 1280x800/213')
  try {
    await sampai(async () => (await asli('layarKedua', { buka: true })).ada, 'layar kedua tidak terbuka')
    await sampai(() => sh('dumpsys window displays | grep -A400 "Display: mDisplayId=[1-9]" | grep -i manki; true'), 'layar kedua kosong')
    assert.equal((await asli('layarKedua', { buka: false })).ada, false)
  } finally {
    sh('settings delete global overlay_display_devices')
  }
  assert.equal((await asli('layarKedua', { buka: true })).ada, false)
  langkah('layar kedua terbuka dan tertutup')

  await asli('cetakHalaman', { html: '<h1>Label uji</h1>', nama: 'Uji' })
  await sampai(() => didepan().includes('printspooler'), 'dialog cetak tidak terbuka')
  sh('input keyevent 4')
  await sampai(() => didepan().includes('manki'), 'tidak kembali dari dialog cetak')
  langkah('dialog cetak Android terbuka')
  console.log('Semua lulus.')
} catch (e) {
  console.log('GAGAL', e.stack.split('\n').slice(0, 9).join('\n'))
  console.log(sh(`logcat -d -t 400 | grep -E "Manki|AndroidRuntime|chromium.*(ERROR|CONSOLE)" | tail -15; true`))
  process.exitCode = 1
} finally {
  sh(`am force-stop ${PAKET}; rm -rf /sdcard/Download/Manki; cmd connectivity airplane-mode disable`)
  clearTimeout(henti)
  printer.close()
  process.exit()
}
