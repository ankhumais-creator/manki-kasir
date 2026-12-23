/**
 * Uji layar jualan di Chrome asli.
 *   node alat/uji.mjs            semua bagian, satu per satu
 *   node alat/uji.mjs jual       satu bagian: mulai, jual, bayar, berat, tata
 *   MANKI_FOTO=folder node alat/uji.mjs tata    sekalian menyimpan foto layarnya
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siapkan } from './bantu-uji.mjs'

const BAGIAN = { mulai, jual, bayar, berat, tata }
const minta = process.argv[2]
if (!minta) {
  const gagal = Object.keys(BAGIAN).filter((b) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), b], { stdio: 'inherit' }).status)
  if (gagal.length) console.error(`\nGagal: ${gagal.join(', ')}`)
  process.exit(gagal.length ? 1 : 0)
}

let salah = 0, benar = 0
const cek = (nama, nilai, harap = true) => {
  if (JSON.stringify(nilai) === JSON.stringify(harap)) return void benar++
  salah++
  console.error(`  X ${nama}: ${JSON.stringify(nilai)}, seharusnya ${JSON.stringify(harap)}`)
}

let uji

// ---------- alat ----------

/** Menunggu keadaan aplikasi, bukan waktu. */
const tunggu = (page, f, arg) => page.waitForFunction(f, arg, { timeout: 6000 })
const baca = (page, f, arg) => page.evaluate(f, arg)
const tombol = (page, nama, exact = false) => page.getByRole('button', { name: nama, exact }).last()
const ketuk = (page, nama, exact) => tombol(page, nama, exact).click({ timeout: 6000 })
async function tekan(page, ...kunci) {
  for (const k of kunci) await page.keyboard.press(k)
}
async function scan(page, kode) {
  await page.keyboard.type(kode)
  await page.keyboard.press('Enter')
}
const isiKeranjang = (page) => baca(page, () => manki.kasir.hitungan.baris.map((b) => `${b.nama} ${b.jumlah / 1000} ${b.satuan} ${b.kotor - b.potongan}`))
const total = (page) => baca(page, () => manki.kasir.total)
/** Mencari di layar jual lalu Enter: hasil pertama. */
async function cari(page, teks) {
  await page.keyboard.press('F2')
  await tunggu(page, () => document.activeElement?.matches('[data-cari]'))
  await page.keyboard.type(teks, { delay: 70 })
  await page.keyboard.press('Enter')
}
const lembar = (page, jenis) => tunggu(page, (j) => (j ? manki.kasir.lembar?.jenis === j && !!document.querySelector('dialog[open]') : !manki.kasir.lembar), jenis)
const tanpaSalah = (nama, page) => cek(`${nama}: tanpa pesan kesalahan`, page.salah, [])

// ---------- bagian ----------

async function mulai() {
  const { page, konteks } = await uji.toko({ isi: false, lebar: 390, tinggi: 844 })
  await ketuk(page, /^Kafe/)
  await page.getByLabel('Nama toko').fill('Kopi Senja')
  await page.getByLabel('Nama pemilik').fill('Dewi')
  await ketuk(page, 'Mulai jualan')
  await tunggu(page, () => manki.data.tahap === 'siap')
  cek('nama toko', await baca(page, () => [manki.data.setelan.nama, manki.data.saya.nama, manki.data.setelan.jenis]), ['Kopi Senja', 'Dewi', 'kafe'])
  cek('barang contoh ada', await baca(page, () => manki.data.urut.length > 8))
  // Barang pertama yang langsung masuk, dibayar uang pas.
  await baca(page, () => {
    const b = manki.data.urut.find((b) => b.harga && !b.varian && !b.pilihan && !b.timbang)
    manki.kasir.pilih({ barang: b })
  })
  await ketuk(page, 'Bayar', true)
  if (await baca(page, () => manki.kasir.lembar?.jenis === 'bukashift')) await ketuk(page, 'Buka tanpa uang awal')
  await tunggu(page, () => manki.kasir.layar === 'bayar')
  await ketuk(page, 'Uang pas')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  cek('struk pertama', await baca(page, () => manki.kasir.terakhir.isi.nomor), 'A-000001')
  tanpaSalah('mulai', page)

  // Berkas cadangannya dipulihkan di perangkat lain.
  const [unduh] = await Promise.all([page.waitForEvent('download'), baca(page, () => void ((matchMedia = () => ({ matches: false })), manki.aksi.cadangkan()))])
  const berkas = await unduh.path()
  await konteks.pages()[0].close()
  const baru = await uji.toko({ isi: false })
  await baru.page.locator('input[type=file]').setInputFiles({ name: 'cadangan.manki', mimeType: 'application/gzip', buffer: (await import('node:fs')).readFileSync(berkas) })
  await ketuk(baru.page, 'Pulihkan toko ini')
  await tunggu(baru.page, () => manki.data.tahap === 'siap')
  cek('cadangan pulih', await baca(baru.page, async () => [manki.data.setelan.nama, (await manki.db.bernomor('A-000001')).length]), ['Kopi Senja', 1])
  tanpaSalah('pulihkan', baru.page)
}

async function jual() {
  let { page, konteks } = await uji.toko({ kasir2: true })
  const masuk = async (nama, pin) => {
    await page.getByRole('button', { name: new RegExp(`^${nama}`) }).click()
    await page.keyboard.type(pin)
    await page.keyboard.press('Enter')
  }
  await baca(page, () => manki.aksi.kunciLayar())
  await masuk('Rina', '2222')
  await page.getByText('PIN salah').waitFor()
  await masuk('Rina', '1111')
  await tunggu(page, () => manki.data.saya?.nama === 'Rina')
  cek('kasir tidak melihat Barang', await page.getByRole('navigation').getByRole('button').allInnerTexts(), ['Jual', 'Riwayat'])

  await scan(page, '8991001100017')
  await scan(page, '8991001100017')
  await scan(page, '8991001100099')
  cek('scan satuan dan dus', await isiKeranjang(page), ['Mi goreng 2 bungkus 7000', 'Mi goreng 1 Dus 132000'])
  await cari(page, 'gula')
  await lembar(page, 'timbang')
  await tekan(page, '1', ',', '2', '5', 'Enter')
  await lembar(page)
  await cari(page, 'kaos')
  await lembar(page, 'varian')
  await ketuk(page, /^XL/)
  await cari(page, 'es teh')
  await lembar(page, 'pilihan')
  await ketuk(page, /^Jumbo/)
  await ketuk(page, /^Susu/)
  await ketuk(page, /^Masukkan Rp8.000/)
  await cari(page, 'isi pulsa')
  await lembar(page, 'harga')
  await tekan(page, '1', '2')
  await ketuk(page, '000', true)
  await tekan(page, 'Enter')
  cek('keranjang campur', (await isiKeranjang(page)).slice(2), ['Gula pasir 1.25 kg 21875', 'Kaos polos XL 1 pcs 50000', 'Es teh 1 gelas 8000', 'Isi pulsa 1 kali 12000'])
  cek('total dibulatkan', await total(page), 230900)

  // Scan saat lembar terbuka tidak mengacaukan angka yang sedang diketik.
  await cari(page, 'beras')
  await lembar(page, 'timbang')
  await tekan(page, '2')
  await page.waitForTimeout(80)
  await scan(page, '8991001100017')
  cek('scan tidak mengubah takaran', await page.locator('dialog .pas').innerText(), '2 kg')
  await tekan(page, 'Escape')
  await lembar(page)

  await tekan(page, 'F8')
  await lembar(page, 'potongan')
  await tekan(page, '5', '0', 'Enter')
  await tunggu(page, () => !!manki.kasir.persetujuan)
  await page.getByText('PIN Bu Sri').waitFor()
  await page.keyboard.type('1234')
  await tekan(page, 'Enter')
  await lembar(page)
  cek('diskon disetujui', [await total(page), await baca(page, () => manki.data.namaPengguna(manki.kasir.disetujui))], [115400, 'Bu Sri'])

  // Listrik padam di tengah transaksi.
  await tunggu(page, () => manki.data.lokal.keranjang?.potongan)
  await page.close()
  ;({ page } = await uji.toko({ konteks, isi: false }))
  await tunggu(page, () => manki.data.tahap === 'kunci')
  await masuk('Rina', '1111')
  await tunggu(page, () => manki.kasir.total === 115400)
  await page.locator('.kunci').waitFor({ state: 'detached' })

  await tekan(page, 'F4')
  await tunggu(page, () => !manki.kasir.keranjang.length && manki.kasir.ditahan.length === 1)
  await ketuk(page, '1 transaksi ditahan')
  await lembar(page, 'ditahan')
  await ketuk(page, /^Pembeli umum/)
  await lembar(page)
  cek('ditahan dilanjutkan', await total(page), 115400)

  await tekan(page, 'F9')
  await tunggu(page, () => manki.kasir.layar === 'bayar')
  // Diketik secepat jari, bukan secepat alat scan.
  await page.keyboard.type('120000', { delay: 70 })
  await tekan(page, 'Enter')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  await page.getByText('Rp4.600').first().waitFor()
  await tekan(page, 'F9')
  cek('kembali ke jual', await baca(page, () => [manki.kasir.layar, manki.kasir.keranjang.length]), ['jual', 0])

  // Tambah, kurang, dan hapus dengan pembatalan.
  await scan(page, '8991001500013')
  await tekan(page, '+', '+', '-')
  cek('tambah kurang', await isiKeranjang(page), ['Teh botol 2 botol 12000'])
  await ketuk(page, 'Hapus Teh botol')
  await ketuk(page, 'Kembalikan')
  cek('hapus dikembalikan', await isiKeranjang(page), ['Teh botol 2 botol 12000'])
  await tekan(page, 'Escape')

  // Kasir menghitung lacinya sendiri: uang menurut catatan tidak pernah terlihat, juga sesudah tutup.
  const rahasia = await baca(page, async () => {
    const { uangLaci } = await import('/src/inti/proyeksi.ts')
    const { rp } = await import('/src/inti/uang.ts')
    const s = manki.data.shift
    return [rp(uangLaci(s)), rp(s.total), rp(uangLaci(s) - 1000)]
  })
  const bocor = async () => {
    const teks = await page.locator('body').innerText()
    return [...rahasia, 'eharusnya', 'enjualan', 'Kurang Rp', 'kurang Rp'].filter((t) => teks.includes(t))
  }
  await baca(page, () => manki.kasir.pindah('shift'))
  await tombol(page, 'Tutup shift', true).waitFor()
  cek('shift kasir tanpa uang sistem', await bocor(), [])
  await ketuk(page, 'Tutup shift', true)
  await lembar(page, 'tutupshift')
  await tekan(page, '1')
  await ketuk(page, '000', true)
  await tekan(page, 'Enter')
  await page.getByText('sudah dicatat').waitFor()
  cek('sesudah tutup tetap tanpa selisih', [await bocor(), await page.getByRole('button', { name: /Cetak/ }).count()], [[], 0])
  await tekan(page, 'Enter')
  await page.locator('.riwayat .satu').first().waitFor()
  cek('riwayat shift kasir', [await bocor(), await page.locator('.riwayat .satu:enabled').count()], [[], 0])
  tanpaSalah('jual', page)
}

async function bayar() {
  const { page } = await uji.toko({ shift: false })
  await scan(page, '8991001100017')
  await tekan(page, 'F9')
  await lembar(page, 'bukashift')
  await tekan(page, '1')
  await ketuk(page, '000', true)
  await ketuk(page, '0', true)
  await ketuk(page, '0', true)
  await tekan(page, 'Enter')
  await tunggu(page, () => manki.kasir.layar === 'bayar')
  cek('kas awal', await baca(page, () => manki.data.shift.kasAwal), 100000)

  await ketuk(page, 'QRIS', true)
  await page.locator('main svg path').first().waitFor()
  await tekan(page, 'F9')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  cek('QRIS', await baca(page, () => manki.kasir.terakhir.isi.bayar), [{ metode: 'qris', nilai: 3500 }])

  await tekan(page, 'F9')
  await scan(page, '8991001201235')
  await tekan(page, 'F9')
  await ketuk(page, 'Kasbon', true)
  await tekan(page, 'F9')
  await lembar(page, 'pelanggan')
  await ketuk(page, 'Pelanggan baru')
  await page.getByLabel('Nama', { exact: true }).fill('Mas Joko')
  await ketuk(page, 'Simpan dan pakai')
  await lembar(page)
  await tekan(page, 'F9')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  cek('utang', await baca(page, () => manki.data.saldo.get(manki.data.pelanggan.find((p) => p.nama === 'Mas Joko').id).utang), 18500)

  await tekan(page, 'F9')
  await scan(page, '8991001500013')
  await scan(page, '8991001100024')
  await tekan(page, 'F9')
  await ketuk(page, 'Campur')
  await tekan(page, '5')
  await ketuk(page, '000', true)
  await tekan(page, 'F9')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  cek('campuran', await baca(page, () => manki.kasir.terakhir.isi.bayar), [{ metode: 'tunai', nilai: 5000 }, { metode: 'qris', nilai: 4500 }])

  // Barcode baru dipasangkan ke barang yang sudah ada.
  await scan(page, '8997777000011')
  await lembar(page, 'takdikenal')
  await page.locator('dialog input').fill('garam')
  await ketuk(page, /^Garam/)
  await lembar(page)
  cek('barcode dipasangkan', await isiKeranjang(page), ['Garam 1 bungkus 3000'])
  await tekan(page, 'F9', 'F9')
  await tunggu(page, () => manki.kasir.layar === 'selesai')

  await tekan(page, 'F9')
  await ketuk(page, 'Riwayat', true)
  await page.locator('.satu').nth(3).waitFor()
  await page.locator('[data-cari]').fill('3')
  await ketuk(page, /A-000003/)
  await ketuk(page, 'Retur', true)
  await ketuk(page, 'Tambah Teh botol')
  await ketuk(page, 'Tidak jadi')
  const stok = () => baca(page, () => manki.data.stok.get(manki.data.barang.find((b) => b.nama === 'Teh botol').id).jumlah)
  const semula = await stok()
  await ketuk(page, /^Kembalikan Rp/)
  await page.getByText('Diretur jam').waitFor()
  cek('stok kembali', (await stok()) - semula, 1000)
  await ketuk(page, 'Batalkan', true)
  await ketuk(page, 'Salah ketik')
  await ketuk(page, 'Batalkan struk')
  await page.getByText('Dibatalkan jam').waitFor()
  cek('tidak bisa diretur lagi', await page.getByRole('button', { name: 'Retur', exact: true }).count(), 0)

  await baca(page, () => manki.kasir.pindah('shift'))
  await ketuk(page, 'Kas masuk atau keluar')
  await lembar(page, 'kas')
  await tekan(page, '2')
  await ketuk(page, '000', true)
  await ketuk(page, 'Diambil pemilik', true)
  await tekan(page, 'Enter')
  await lembar(page)
  await ketuk(page, 'Kas masuk atau keluar')
  await lembar(page, 'kas')
  await tekan(page, '5')
  await ketuk(page, '000', true)
  await ketuk(page, 'Lewat rekening')
  await ketuk(page, 'Listrik, air', true)
  await tekan(page, 'Enter')
  await lembar(page)
  // Tanpa kategori, uang yang diambil pemilik terhitung sebagai biaya. Yang lewat rekening tidak mengurangi isi laci.
  cek('kas berkategori', await baca(page, async () => [
    (await manki.db.padaTanggal('kas', manki.data.tgl)).map((d) => [d.isi.nilai, d.isi.kategori, d.isi.metode]), manki.data.shift.kasKeluar,
  ]), [[[-2000, 'prive', null], [-5000, 'listrik', 'transfer']], 2000])
  // 100.000 + garam 3.000 + tunai campuran 5.000 - retur dan batal tunai - kas keluar 2.000
  const laci = await baca(page, async () => (await import('/src/inti/proyeksi.ts')).uangLaci(manki.data.shift))
  await ketuk(page, 'Tutup shift', true)
  await lembar(page, 'tutupshift')
  await ketuk(page, 'Per lembar')
  await tekan(page, '1')
  cek('laci tidak dibocorkan', await page.locator('dialog').innerText().then((t) => t.includes('seharusnya')), false)
  await page.locator('dialog footer button').click()
  await page.getByText(laci === 100000 ? 'Cocok' : /^(Kurang|Lebih) Rp/).first().waitFor()
  await tekan(page, 'Enter')
  await tunggu(page, () => !manki.data.shift && !manki.kasir.lembar)
  await page.locator('.riwayat .satu').waitFor()

  // Poin mengurangi yang harus dibayar, dan kembaliannya dihitung dari sisanya: 20.000 untuk 18.500 - 5.500.
  await baca(page, async () => {
    const { data, aksi, kasir } = manki
    await aksi.bukaShift(0)
    await aksi.aturSetelan({ modul: [...data.setelan.modul, 'poin', 'member'], poin: { per: 1000, nilai: 100 } })
    const isi = (jumlah) => {
      kasir.idPelanggan = data.pelanggan.find((p) => p.member).id
      kasir.masukkan({ id: data.barang.find((b) => b.nama === 'Minyak goreng').id, jumlah })
    }
    kasir.pindah('jual')
    isi(3000)
    kasir.bukaBayar()
    await kasir.selesaikan()
    kasir.transaksiBaru()
    isi(1000)
    kasir.pakaiPoin = true
  })
  await tekan(page, 'F9')
  await page.keyboard.type('20000', { delay: 70 })
  await tekan(page, 'Enter')
  await tunggu(page, () => manki.kasir.layar === 'selesai')
  cek('kembalian sesudah poin', await page.locator('.selesai .judul').innerText(), 'Rp7.000')
  tanpaSalah('bayar', page)
}

/** Sepuluh ribu barang di HP, lalu memindai dengan kamera tiruan. */
async function berat() {
  const { page } = await uji.toko({ lebar: 390, tinggi: 844, banyak: 10_000 })
  const gulir = await baca(page, async () => {
    const el = document.querySelector('.etalase')
    const bingkai = () => new Promise((r) => requestAnimationFrame(r))
    let terlama = 0
    await bingkai()
    for (let i = 0; i < 90; i++) {
      const mulai = performance.now()
      el.scrollTop += 1400
      await bingkai()
      await bingkai()
      terlama = Math.max(terlama, performance.now() - mulai)
    }
    return { terlama: Math.round(terlama), petak: document.querySelectorAll('.barang').length, sampai: el.scrollTop > 50_000 }
  })
  console.log(`  gulir 10.000 barang: dua bingkai terlama ${gulir.terlama} ms, ${gulir.petak} petak dibuat`)
  cek('hanya petak yang terlihat dibuat', [gulir.petak < 60, gulir.sampai, gulir.terlama < 150], [true, true, true])
  await page.locator('[data-cari]').fill('tiruan 9999')
  await tunggu(page, () => manki.kasir.hasilCari.length === 1)
  await page.locator('[data-cari]').fill('')

  await baca(page, async () => {
    const { encode } = await import('/@id/uqr')
    const kanvas = Object.assign(document.createElement('canvas'), { width: 640, height: 480 })
    const g = kanvas.getContext('2d')
    window.gambar = (kode) => (window.kini = kode && encode(kode, { border: 2 }).data)
    setInterval(() => {
      g.fillStyle = '#fff'
      g.fillRect(0, 0, 640, 480)
      g.fillStyle = '#000'
      window.kini?.forEach((b, y) => b.forEach((x, i) => x && g.fillRect(180 + i * 9, 90 + y * 9, 9, 9)))
    }, 60)
    navigator.mediaDevices.getUserMedia = async () => (window.aliran = kanvas.captureStream(15))
    gambar('8991001500013')
  })
  await ketuk(page, 'Pindai barcode dengan kamera')
  await page.waitForFunction(() => manki.kasir.keranjang.length === 1, null, { timeout: 15_000 })
  await page.waitForTimeout(2500)
  cek('dipegang terus tetap satu', await isiKeranjang(page), ['Teh botol 1 botol 6000'])
  await baca(page, () => gambar('8991001100017'))
  await tunggu(page, () => manki.kasir.keranjang.length === 2)
  cek('dua barang dipindai', await isiKeranjang(page), ['Teh botol 1 botol 6000', 'Mi goreng 1 bungkus 3500'])
  await baca(page, () => new Promise((r) => setTimeout(r, 350)))
  if (process.env.MANKI_FOTO) await page.screenshot({ path: join(process.env.MANKI_FOTO, '390-kamera.png') })
  await ketuk(page, 'Selesai, Rp9.500')
  await tunggu(page, () => !document.querySelector('dialog') && aliran.getTracks().every((t) => t.readyState === 'ended'))
  tanpaSalah('berat', page)
}

async function tata() {
  const foto = process.env.MANKI_FOTO
  if (foto) mkdirSync(foto, { recursive: true })
  const UKURAN = [[360, 740], [390, 844], [820, 1180], [1440, 900]]

  /** Keadaan yang diperiksa: [nama, cara membukanya]. */
  const isi = () => {
    const { data, kasir } = manki
    const b = (n) => data.barang.find((x) => x.nama.startsWith(n))
    kasir.masukkan({ id: b('Beras').id, jumlah: 2500 })
    kasir.masukkan({ id: b('Mi goreng').id, satuan: 'dus' })
    kasir.masukkan({ id: b('Wafer').id, jumlah: 12000 })
    kasir.masukkan({ id: b('Telur').id, jumlah: 6250, catatan: 'titip dulu' })
    kasir.potongan = { jenis: 'persen', nilai: 500 }
  }
  const buka = (l) => (manki.kasir.lembar = l)
  const id = (n) => manki.data.barang.find((x) => x.nama.startsWith(n)).id
  const KEADAAN = [
    ['jual-kosong', () => {}],
    ['jual', isi],
    ['keranjang', () => (manki.kasir.terbuka = true)],
    ['timbang', `(${buka})({ jenis: 'timbang', id: (${id})('Gula') })`],
    ['varian', `(${buka})({ jenis: 'varian', id: (${id})('Kaos') })`],
    ['pilihan', `(${buka})({ jenis: 'pilihan', id: (${id})('Es teh') })`],
    ['baris', () => (manki.kasir.lembar = { jenis: 'baris', kunci: manki.kasir.keranjang[1].kunci })],
    ['potongan', `(${buka})({ jenis: 'potongan' })`],
    ['pelanggan', `(${buka})({ jenis: 'pelanggan' })`],
    ['kas', `(${buka})({ jenis: 'kas' })`],
    ['kas-lainnya', () => [...document.querySelectorAll('dialog .segmen button')].at(-1).click()],
    ['tutupshift', `(${buka})({ jenis: 'tutupshift' })`],
    ['tutupshift-lembar', () => [...document.querySelectorAll('dialog .kata button')].at(-1).click()],
    ['takdikenal', `(${buka})({ jenis: 'takdikenal', kode: '8997777000011' })`],
    ['bayar', () => (manki.kasir.lembar = null, manki.kasir.bukaBayar())],
    ['bayar-qris', () => (manki.kasir.cara = 'qris')],
    ['bayar-kasbon', () => (manki.kasir.cara = 'kasbon', manki.kasir.idPelanggan = manki.data.pelanggan[1].id)],
    ['bayar-campuran', () => (manki.kasir.cara = 'campuran', manki.kasir.diterima = 100000)],
    ['selesai', () => (manki.kasir.cara = 'tunai', manki.kasir.diterima = 600000, manki.kasir.selesaikan())],
    ['riwayat', () => manki.kasir.pindah('riwayat')],
    ['riwayat-struk', () => document.querySelector('.daftar .satu').click()],
    ['retur', () => [...document.querySelectorAll('footer button')].find((b) => b.textContent.trim() === 'Retur').click()],
    ['shift', () => (document.querySelector('dialog button[aria-label=Tutup]').click(), manki.kasir.pindah('shift'))],
    ['kunci', () => manki.aksi.kunciLayar()],
  ]
  /** Tidak ada yang meluap ke samping, tulisan tombol tidak terpotong atau tertabrak, papan angka utuh, sasaran sentuh cukup besar. */
  const periksa = (sentuh) => {
    const hasil = []
    if (document.documentElement.scrollWidth > innerWidth) hasil.push(`halaman ${document.documentElement.scrollWidth}px`)
    const atas = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.querySelector('.kunci') ?? document
    for (const el of atas.querySelectorAll('button, input, [role=group], header, footer, p, h1, h2, dl, ul')) {
      const k = el.getBoundingClientRect()
      if (!k.width || !k.height || el.closest('[inert]') || getComputedStyle(el).visibility === 'hidden') continue
      const nama = `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.ariaLabel || el.textContent).trim().slice(0, 24)}"`
      const gulir = el.closest('.kata, .kategori')
      if (!gulir && (k.right > innerWidth + 1 || k.left < -1)) hasil.push(`${nama} keluar layar`)
      if (el.matches('footer button') && k.bottom > innerHeight + 1) hasil.push(`${nama} di bawah layar`)
      if (el.tagName === 'BUTTON') {
        const badan = el.closest('dialog .papan') && el.closest('.badan').getBoundingClientRect()
        if (badan && k.bottom > badan.bottom + 1) hasil.push(`${nama} tertutup ${Math.round(k.bottom - badan.bottom)}px`)
        const [tulisan, pintas] = [el.querySelector('span'), el.querySelector('kbd')]
        if (tulisan && pintas?.checkVisibility() && tulisan.getBoundingClientRect().right + 4 > pintas.getBoundingClientRect().left) hasil.push(`${nama} menabrak ${pintas.textContent}`)
        if (sentuh && !el.disabled && (k.height < 43.5 || k.width < 43.5)) hasil.push(`${nama} hanya ${Math.round(k.width)}x${Math.round(k.height)}`)
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'hidden') hasil.push(`${nama} meluap ${el.scrollWidth - el.clientWidth}px`)
      }
    }
    return [...new Set(hasil)]
  }
  const satu = async ([lebar, tinggi], gelap) => {
    const { page } = await uji.toko({ lebar, tinggi, gelap, sentuh: lebar < 1000, kasir2: true, hari: 1 })
    const nama = `${lebar}${gelap ? '-gelap' : ''}`
    for (const [keadaan, f] of KEADAAN) {
      await baca(page, f)
      await baca(page, () => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 60)))
      if (keadaan === 'selesai') await tunggu(page, () => manki.kasir.layar === 'selesai')
      cek(`${nama} ${keadaan}`, await baca(page, periksa, lebar < 1000), [])
      if (foto) await page.screenshot({ path: join(foto, `${nama}-${keadaan}.png`) })
    }
    tanpaSalah(nama, page)
    await page.context().close()
  }
  for (const gelap of [false, true]) await Promise.all(UKURAN.map((u) => satu(u, gelap)))

  await Promise.all(UKURAN.map(async ([lebar, tinggi]) => {
    const { page } = await uji.toko({ lebar, tinggi, sentuh: lebar < 1000, isi: false })
    await page.locator('.petak button').last().waitFor()
    await baca(page, () => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    cek(`${lebar} mulai`, await baca(page, periksa, lebar < 1000), [])
    if (foto) await page.screenshot({ path: join(foto, `${lebar}-mulai.png`) })
    await ketuk(page, /^Pakaian/)
    await page.getByLabel('Nama toko').fill('Butik Ayu Lestari')
    await baca(page, () => new Promise((r) => setTimeout(r, 60)))
    cek(`${lebar} mulai-isi`, await baca(page, periksa, lebar < 1000), [])
    if (foto) await page.screenshot({ path: join(foto, `${lebar}-mulai-isi.png`) })
    tanpaSalah(`${lebar} mulai`, page)
  }))
}

// ---------- jalankan ----------

uji = await siapkan()
try {
  await BAGIAN[minta]()
} catch (e) {
  salah++
  console.error(`  X ${e.stack.split('\n').slice(0, 6).join('\n')}`)
}
console.log(`${minta}: ${benar} benar, ${salah} salah`)
await uji.selesai()
process.exit(salah ? 1 : 0)
