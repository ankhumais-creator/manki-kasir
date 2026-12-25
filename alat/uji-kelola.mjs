/**
 * Uji layar Hari ini, Pelanggan, Pengaturan, dan Lainnya di Chrome asli: node alat/uji-kelola.mjs [kata di judul uji]
 * Jamnya selalu Selasa, 22 Desember 2026 pukul 15.20, jadi hasilnya sama kapan pun dijalankan.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { siapkan } from './bantu-uji.mjs'

const mulai = Date.now()
const alat = await siapkan()
const UKURAN = { hp: [360, 740], hp2: [390, 844], tablet: [820, 1180], pc: [1440, 900] }

async function buka({ ukuran = 'pc', gelap = false, ...isi } = {}) {
  const [width, height] = UKURAN[ukuran]
  const sentuh = width < 760
  const konteks = await alat.chrome.newContext({
    viewport: { width, height }, hasTouch: sentuh, isMobile: sentuh, colorScheme: gelap ? 'dark' : 'light',
    reducedMotion: 'reduce', locale: 'id-ID', timezoneId: 'Asia/Jakarta', acceptDownloads: true,
  })
  await konteks.clock.install({ time: new Date('2026-12-22T15:20:00+07:00') })
  const { page } = await alat.toko({ konteks, ...isi })
  page.setDefaultTimeout(8000)
  return page
}

const rp = (n) => (n < 0 ? '−' : '') + 'Rp' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.')
const pindah = (h, layar) => h.evaluate((l) => manki.kasir.pindah(l), layar)
const tombol = (h, nama) => h.getByRole('button', { name: nama, exact: true })
const pesan = (h, teks) => h.getByRole('status').getByText(teks).first().waitFor()
const bagian = async (h, nama) => {
  await pindah(h, 'pengaturan')
  await h.locator('nav[aria-label="Bagian pengaturan"] button', { hasText: nama }).first().click()
}
/** Menunggu gambar dan huruf selesai, dua bingkai. */
const tenang = (h) => h.evaluate(async () => {
  await document.fonts.ready
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r))
})

const antrean = []
const uji = (nama, isi) => antrean.push({ nama, isi })

// ---------- laporan ----------

/** Dihitung langsung dari dokumennya, tanpa memakai ringkasan harian. */
const harap = (h, awal, akhir) =>
  h.evaluate(async ([awal, akhir]) => {
    const [jual, retur] = await Promise.all([manki.db.padaTanggal('jual', awal, akhir), manki.db.padaTanggal('retur', awal, akhir)])
    const t = (d, f) => d.reduce((n, x) => n + f(x), 0)
    const baris = (f) => t(jual.flatMap((d) => d.isi.baris), f) - t(retur.flatMap((d) => d.isi.baris), f)
    const omzet = t(jual, (d) => d.isi.total) - t(retur, (d) => d.isi.total)
    const cara = {}
    for (const b of jual.flatMap((d) => d.isi.bayar)) cara[b.metode] = (cara[b.metode] ?? 0) + b.nilai
    for (const b of retur.flatMap((d) => d.isi.kembali)) cara[b.metode] = (cara[b.metode] ?? 0) - b.nilai
    const barang = {}
    for (const b of jual.flatMap((d) => d.isi.baris)) barang[b.nama] = (barang[b.nama] ?? 0) + b.total - b.pajak
    for (const b of retur.flatMap((d) => d.isi.baris)) barang[manki.data.barangnya(b.sku).nama] -= b.total - b.pajak
    return {
      omzet, laba: omzet - baris((b) => b.pajak) - baris((b) => b.modal), tunai: cara.tunai,
      transaksi: jual.length - retur.filter((d) => d.isi.batal).length, struk: jual.length + retur.length,
      barang: Object.entries(barang).filter(([, n]) => n).sort((a, b) => b[1] - a[1]),
    }
  }, [awal, akhir])

const lempeng = (h) =>
  h.evaluate(() => {
    const a = document.querySelector('aside.lempeng')
    const pasangan = (s) => Object.fromEntries([...a.querySelectorAll(s)].map((x) => [x.children[0].textContent, x.children[1].textContent]))
    return { ...pasangan('dl > div'), ...pasangan('.cara li') }
  })
const omzetTampil = (h, n) => h.waitForFunction((t) => document.querySelector('aside.lempeng .besar')?.textContent.trim() === t, rp(n))

uji('angka laporan sama dengan transaksinya di semua rentang', async () => {
  const h = await buka({ hari: 40, kasir2: true })
  // Retur, batal, kas keluar, dan bayar kasbon ikut, supaya semua jalur hitungannya terpakai.
  await h.evaluate(async () => {
    const { aksi, db, data } = manki
    const [a, b] = await db.padaTanggal('jual', data.tgl)
    await aksi.retur(a, { ambil: [{ i: 0, jumlah: a.isi.baris[0].jumlah, masukStok: true }], alasan: 'Rusak' })
    await aksi.retur(b, { batal: true, alasan: 'Salah ketik' })
    await aksi.catatKas(-15000, 'Es batu')
    await aksi.bayarKasbon(data.pelanggan[0].id, 25000, 'tunai')
  })
  await pindah(h, 'hariini')
  const rentang = h.getByRole('group', { name: 'Rentang laporan' })
  const cek = async (nama, awal, akhir) => {
    const x = await harap(h, awal, akhir)
    await omzetTampil(h, x.omzet)
    const l = await lempeng(h)
    assert.deepEqual([l['Laba kotor'], l.Transaksi, l.Tunai], [rp(x.laba), String(x.transaksi), rp(x.tunai)], nama)
    return x
  }
  for (const [nama, awal, akhir] of [
    ['Kemarin', '2026-12-21', '2026-12-21'], ['7 hari', '2026-12-16', '2026-12-22'], ['Bulan ini', '2026-12-01', '2026-12-22'],
    ['Bulan lalu', '2026-11-01', '2026-11-30'], ['Hari ini', '2026-12-22', '2026-12-22'],
  ]) {
    await rentang.getByRole('button', { name: nama, exact: true }).click()
    await cek(nama, awal, akhir)
  }
  const isi = await h.locator('.halaman').innerText()
  assert.match(isi, /Sampai jam\s15, penjualan .* Selasa biasanya\./)
  assert.match(isi, /Kas keluar\s+Rp15\.000/)
  assert.match(isi, /Kasbon dibayar\s+Rp25\.000/)
  assert.match(isi, /1 retur .*1 dibatalkan/)

  // Tanggal sendiri; yang terbalik ditukar.
  await rentang.getByRole('button', { name: 'Pilih tanggal' }).click()
  await h.getByLabel('Dari').fill('2026-12-03')
  await h.getByLabel('sampai').fill('2026-12-09')
  await cek('3 sampai 9', '2026-12-03', '2026-12-09')
  await h.getByLabel('Dari').fill('2026-12-15')
  const x = await cek('9 sampai 15', '2026-12-09', '2026-12-15')

  // Grafik dengan papan ketik, lalu daftarnya membuka satu hari.
  const grafik = h.getByRole('slider', { name: 'Omzet per hari' })
  await grafik.focus()
  await h.keyboard.press('Home')
  assert.match(await grafik.getAttribute('aria-valuetext'), /Rabu, 9 Desember/)
  // Seluruh barang.
  await h.getByRole('button', { name: /^Lihat semua \d+ barang$/ }).click()
  const pertama = h.locator('.semua .baris').first().locator('b')
  assert.deepEqual([await pertama.first().innerText(), await pertama.last().innerText()], [x.barang[0][0], rp(x.barang[0][1])])
  assert.equal(await h.locator('.semua h2').innerText(), `${x.barang.length} barang terjual`)
  await h.keyboard.press('Escape')

  // CSV: jumlah tiap berkas sama dengan omzetnya.
  const csv = async (nama) => {
    await h.getByLabel('Simpan buat Excel').click()
    const [berkas] = await Promise.all([h.waitForEvent('download'), h.getByRole('button', { name: nama }).click()])
    const baris = readFileSync(await berkas.path(), 'utf8').replace(/^\uFEFF/, '').trim().split('\r\n').map((b) => b.split(';'))
    await h.locator('dialog').waitFor({ state: 'detached' })
    const jumlah = (kolom) => baris.slice(1).reduce((t, b) => t + Number(b[baris[0].indexOf(kolom)]), 0)
    return { nama: berkas.suggestedFilename(), baris, jumlah }
  }
  const harian = await csv(/Ringkasan per hari/)
  assert.equal(harian.nama, 'manki-per-hari-2026-12-09-sampai-2026-12-15.csv')
  assert.deepEqual([harian.baris.length, harian.jumlah('Omzet'), harian.jumlah('Laba kotor')], [8, x.omzet, x.laba])
  const barang = await csv(/Per barang/)
  assert.deepEqual([barang.baris.length - 1, barang.jumlah('Omzet tanpa pajak')], [x.barang.length, x.barang.reduce((t, [, n]) => t + n, 0)])
  await rentang.getByRole('button', { name: 'Hari ini' }).click()
  const y = await cek('hari ini lagi', '2026-12-22', '2026-12-22')
  const transaksi = await csv(/Daftar transaksi/)
  assert.deepEqual([transaksi.baris.length - 1, transaksi.jumlah('Total')], [y.struk, y.omzet])

  return h
})

// ---------- pelanggan ----------

uji('bayar kasbon mengurangi utang dan masuk laci', async () => {
  const h = await buka({ hari: 40 })
  await h.evaluate(() => (window.open = (u) => ((window.dibuka = u), null)))
  const kini = (nama) =>
    h.evaluate((nama) => {
      const { data } = manki, s = data.shift
      return {
        utang: data.saldo.get(data.pelanggan.find((p) => p.nama === nama).id)?.utang ?? 0,
        laci: s && s.kasAwal + (s.bayar.tunai ?? 0) + (s.kasbonDibayar.tunai ?? 0) + s.kasMasuk - s.kasKeluar,
      }
    }, nama)
  await pindah(h, 'pelanggan')
  const awal = await kini('Pak Budi')
  assert.ok(awal.utang > 100000)
  await h.locator('.daftar button.baris', { hasText: 'Pak Budi' }).click()

  await tombol(h, 'Tagih WhatsApp').click()
  const wa = decodeURIComponent(await h.evaluate(() => window.dibuka))
  assert.match(wa, /^https:\/\/wa\.me\/6281211112222\?text=Halo Pak Budi, ini dari Toko Berkah\./)
  assert.ok(wa.includes(`*${rp(awal.utang)}*`), wa)
  const rinci = [...wa.matchAll(/^- .*: Rp([\d.]+)$/gm)].map((m) => Number(m[1].replaceAll('.', '')))
  assert.equal(rinci.reduce((a, b) => a + b, 0), awal.utang, 'rinciannya berjumlah sebesar utangnya')

  await tombol(h, 'Bayar kasbon').click()
  await h.keyboard.type('50000')
  await h.getByText(`Sisa kasbon ${rp(awal.utang - 50000)}`).waitFor()
  await h.keyboard.press('Enter')
  await pesan(h, `Rp50.000 diterima, sisa kasbon Pak Budi ${rp(awal.utang - 50000)}`)
  assert.deepEqual(await kini('Pak Budi'), { utang: awal.utang - 50000, laci: awal.laci + 50000 })

  await tombol(h, 'Bayar kasbon').click()
  await h.getByRole('button', { name: /^Lunas/ }).click()
  await tombol(h, 'QRIS').click()
  await h.getByRole('button', { name: /^Terima/ }).click()
  await pesan(h, 'Kasbon Pak Budi lunas')
  assert.deepEqual(await kini('Pak Budi'), { utang: 0, laci: awal.laci + 50000 }, 'QRIS tidak masuk laci')
  assert.equal(await h.locator('.panel .baris', { hasText: 'Bayar kasbon' }).count(), 2)
  assert.equal(await tombol(h, 'Bayar kasbon').count(), 0)

  // Tanpa shift, uang tunai diminta punya laci dulu.
  await h.evaluate(() => manki.aksi.tutupShift(0))
  await h.locator('.daftar button.baris', { hasText: 'Bu Ratna' }).click()
  await tombol(h, 'Bayar kasbon').click()
  await h.keyboard.type('10000')
  await h.keyboard.press('Enter')
  await h.getByRole('dialog', { name: 'Buka shift' }).waitFor()
  await h.keyboard.press('Enter')
  await h.getByRole('dialog', { name: 'Buka shift' }).waitFor({ state: 'detached' })
  await h.getByRole('button', { name: /^Terima Rp10\.000/ }).click()
  await pesan(h, /Rp10\.000 diterima/)
  assert.equal((await kini('Bu Ratna Kusumaningrum')).laci, 10000)
  return h
})

uji('pelanggan: tambah, isian yang ditinggal kembali, nonaktif, jadi pembeli', async () => {
  const h = await buka()
  await pindah(h, 'pelanggan')
  await h.getByRole('button', { name: 'Pelanggan baru' }).click()
  await h.getByLabel('Nama', { exact: true }).fill('Bu Tini')
  await h.keyboard.press('Enter')
  await h.getByRole('region', { name: 'Bu Tini' }).waitFor()
  await tombol(h, 'Ubah').click()
  await h.getByLabel('Nomor HP', { exact: true }).fill('0813 9999 0000')
  await h.locator('.daftar button.baris', { hasText: 'Pak Budi' }).click()
  await tombol(h, 'Kembalikan').click()
  await h.getByRole('region', { name: 'Bu Tini' }).waitFor()
  assert.equal(await h.getByLabel('Nomor HP', { exact: true }).inputValue(), '0813 9999 0000')
  await h.getByLabel('Batas kasbon').fill('200000')
  await tombol(h, 'Simpan').click()
  await tombol(h, 'Jadikan pembeli').waitFor()
  assert.deepEqual(
    await h.evaluate(() => (({ telepon, batasUtang }) => ({ telepon, batasUtang }))(manki.data.pelanggan.find((p) => p.nama === 'Bu Tini'))),
    { telepon: '0813 9999 0000', batasUtang: 200000 },
  )
  await tombol(h, 'Ubah').click()
  await tombol(h, 'Nonaktifkan pelanggan ini').click()
  await h.locator('.daftar button.baris', { hasText: 'Bu Tini' }).waitFor({ state: 'detached' })
  // Yang dikembalikan tetap Bu Tini, walaupun layarnya sudah membuka orang lain.
  await h.locator('.daftar button.baris', { hasText: 'Pak Budi' }).click()
  await tombol(h, 'Kembalikan').click()
  await h.locator('.daftar button.baris', { hasText: 'Bu Tini' }).waitFor()
  assert.equal(await h.locator('.daftar button.baris', { hasText: 'Pak Budi' }).count(), 1)
  await h.getByLabel('Cari nama atau nomor').fill('9999')
  assert.equal(await h.locator('.daftar button.baris').count(), 1)
  await h.keyboard.press('Enter')
  await tombol(h, 'Jadikan pembeli').click()
  assert.deepEqual(await h.evaluate(() => [manki.kasir.layar, manki.kasir.pelanggan.nama]), ['jual', 'Bu Tini'])
  return h
})

// ---------- pengaturan ----------

uji('pajak dan pembulatan yang diubah langsung berlaku di keranjang', async () => {
  const h = await buka()
  await bagian(h, 'Harga dan pajak')
  await tombol(h, 'Ditambah').click()
  await h.getByLabel('Besarnya').fill('11')
  await tombol(h, 'Rp1.000').click()
  await tombol(h, 'Ke atas').click()
  assert.match(await h.locator('.panel').innerText(), /Dibayar tunai\s+Rp27\.000/, '23.870 + 11% = 26.496, dibulatkan ke atas')
  await tombol(h, 'Simpan').click()
  await pesan(h, 'Tersimpan')
  const total = await h.evaluate(() => {
    const { kasir, data } = manki
    kasir.pindah('jual')
    kasir.masukkan(data.barang.find((b) => b.nama === 'Kecap manis'))
    kasir.bukaBayar()
    kasir.cara = 'tunai'
    const tunai = kasir.total
    kasir.cara = 'qris'
    return [tunai, kasir.total]
  })
  assert.deepEqual(total, [11000, 10545], '9.500 + 11% = 10.545; hanya tunai yang dibulatkan')
  return h
})

const bidang = (tanda, isi) => tanda + String(isi.length).padStart(2, '0') + isi
/** QRIS statis yang sah, disusun sendiri supaya CRC di aplikasi benar-benar diuji. */
function buatQris(nama) {
  const penerbit = bidang('00', 'ID.DANA.WWW') + bidang('01', '936009153000000000') + bidang('02', '000000000') + bidang('03', 'UMI')
  const badan = bidang('00', '01') + bidang('01', '11') + bidang('26', penerbit) + bidang('52', '5411') + bidang('53', '360') + bidang('58', 'ID') + bidang('59', nama) + bidang('60', 'SLEMAN') + '6304'
  let c = 0xffff
  for (const h of badan) {
    c ^= h.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff
  }
  return badan + c.toString(16).toUpperCase().padStart(4, '0')
}
const gambarQr = async (h, teks) =>
  Buffer.from((await h.evaluate(async (teks) => {
    const { encode } = await import('/node_modules/uqr/dist/index.mjs')
    const { data } = encode(teks, { border: 4 })
    const kanvas = Object.assign(document.createElement('canvas'), { width: data.length * 8, height: data.length * 8 })
    const g = kanvas.getContext('2d')
    data.forEach((baris, y) => baris.forEach((hitam, x) => ((g.fillStyle = hitam ? '#000' : '#fff'), g.fillRect(x * 8, y * 8, 8, 8))))
    return kanvas.toDataURL('image/png').split(',')[1]
  }, teks)), 'base64')

uji('QRIS toko dari gambar, cara bayar dimatikan dan diurutkan', async () => {
  const h = await buka()
  await h.evaluate(() => manki.aksi.aturSetelan({ qris: '' }))
  await bagian(h, 'Cara bayar')
  const berkas = h.locator('.panel input[type=file]')
  await berkas.setInputFiles({ name: 'bukan.png', mimeType: 'image/png', buffer: await gambarQr(h, 'https://contoh.id') })
  await h.getByText('Kode ini bukan QRIS.').waitFor()
  const kode = buatQris('WARUNG BU SRI')
  await berkas.setInputFiles({ name: 'qris.png', mimeType: 'image/png', buffer: await gambarQr(h, kode) })
  await h.getByText('WARUNG BU SRI').waitFor()
  await h.getByRole('switch', { name: 'Transfer' }).click()
  await h.getByLabel('Naikkan QRIS').click()
  await tombol(h, 'Simpan').click()
  await pesan(h, 'Tersimpan')
  assert.deepEqual(await h.evaluate(() => [manki.data.setelan.qris, manki.kasir.caraTersedia]), [kode, ['qris', 'tunai', 'kasbon']])
  return h
})

uji('modul mati hilang dari layar, datanya tetap, dan bisa dikembalikan', async () => {
  const h = await buka({ hari: 5 })
  await bagian(h, 'Cara jualan')
  await h.getByRole('switch', { name: 'Kasbon' }).click()
  await pesan(h, 'Kasbon dimatikan, datanya tetap tersimpan')
  assert.equal(await h.evaluate(() => manki.kasir.caraTersedia.includes('kasbon')), false)
  await tombol(h, 'Kembalikan').click()
  await h.waitForFunction(() => manki.kasir.caraTersedia.includes('kasbon'))
  // Shift yang sedang berjalan tidak bisa ditinggal mati.
  await h.getByRole('switch', { name: 'Shift dan laci' }).click()
  await pesan(h, /Tutup shift yang berjalan dulu/)
  assert.equal(await h.evaluate(() => manki.data.punya('shift')), true)
  return h
})

uji('pengguna, PIN, dan kasir tidak melihat laba', async () => {
  const h = await buka({ hari: 3 })
  await bagian(h, 'Pengguna')
  const tambah = async (nama, peran) => {
    await tombol(h, 'Tambah pengguna').click()
    await h.getByLabel('Nama', { exact: true }).fill(nama)
    await h.getByRole('group', { name: 'Peran' }).getByRole('button', { name: new RegExp(`^${peran}`) }).click()
  }
  // Petugas tidak perlu PIN, dan tidak memaksa pemilik membuatnya.
  await tambah('Mas Joko', 'Petugas')
  assert.equal(await h.getByLabel('PIN', { exact: true }).count(), 0)
  await tombol(h, 'Simpan').click()
  await h.locator('.panel li', { hasText: 'Mas Joko' }).waitFor()
  assert.equal(await h.evaluate(() => manki.data.saya.pin), undefined)

  await tambah('Dewi', 'Kasir')
  await h.getByLabel('PIN', { exact: true }).fill('2222')
  await tombol(h, 'Simpan').click()
  await h.getByText('Isi juga PIN Bu Sri.').waitFor()
  await h.getByLabel('PIN Bu Sri').fill('1234')
  await tombol(h, 'Simpan').click()
  await h.locator('.panel li', { hasText: 'Dewi' }).waitFor()
  const masuk = (nama, pin) => h.evaluate(([nama, pin]) => manki.aksi.masuk(manki.data.pengguna.find((p) => p.nama === nama).id, pin), [nama, pin])
  assert.deepEqual([await masuk('Mas Joko', ''), await masuk('Dewi', '9999'), await masuk('Dewi', '2222')], [false, false, true])

  // Satu penjualan oleh Dewi, dan hanya itu yang terlihat olehnya.
  const total = await h.evaluate(async () => {
    const { kasir, data } = manki
    kasir.pindah('jual')
    kasir.masukkan(data.barang.find((b) => b.nama === 'Kecap manis'))
    kasir.bukaBayar()
    kasir.cara = 'qris'
    await kasir.selesaikan()
    return kasir.terakhir.isi.total
  })
  await pindah(h, 'hariini')
  await omzetTampil(h, total)
  const teks = await h.locator('.laporan').innerText()
  assert.match(teks, /Penjualanmu/)
  assert.doesNotMatch(teks, /[Ll]aba|[Mm]odal|Kemarin|laci|Excel/)
  await pindah(h, 'lainnya')
  await h.locator('nav[aria-label="Lainnya"]').waitFor()
  assert.deepEqual(await h.locator('nav[aria-label="Lainnya"] b').allInnerTexts(), ['Penjualanku', 'Pelanggan', 'Shift', 'Pengaturan'])
  await pindah(h, 'pengaturan')
  await h.locator('nav[aria-label="Bagian pengaturan"]').waitFor()
  assert.deepEqual(await h.locator('nav[aria-label="Bagian pengaturan"] b').allInnerTexts(), ['Struk dan printer', 'Tampilan', 'Tentang'])
  assert.equal(await h.getByLabel('Di bawah nama toko').count(), 0, 'tulisan di struk hanya untuk pemilik')

  // Pemilik menonaktifkan Dewi.
  assert.equal(await masuk('Bu Sri', '1234'), true)
  await pindah(h, 'jual')
  await bagian(h, 'Pengguna')
  await h.locator('.panel li', { hasText: 'Dewi' }).click()
  await tombol(h, 'Nonaktifkan pengguna ini').click()
  await h.getByText('Nggak aktif').waitFor()
  assert.equal(await masuk('Dewi', '2222'), false)
  await tombol(h, 'Kembalikan').click()
  await h.getByText('Nggak aktif').waitFor({ state: 'detached' })
  assert.deepEqual([await masuk('Dewi', '2222'), await h.evaluate(() => manki.data.pengguna.length)], [true, 3])
  return h
})

uji('cadangkan lalu pulihkan: digabung tanpa dobel, atau menggantikan toko lain', async () => {
  const [h, lain] = await Promise.all([buka({ hari: 20 }), buka({ hari: 2 })])
  await pindah(h, 'lainnya')
  await h.getByText('20 hari berjualan tanpa cadangan').waitFor()
  const [unduhan] = await Promise.all([h.waitForEvent('download'), tombol(h, 'Cadangkan sekarang').click()])
  await h.getByText('Terakhir dicadangkan hari ini jam 15.20').waitFor()
  const berkas = { name: unduhan.suggestedFilename(), mimeType: 'application/gzip', buffer: readFileSync(await unduhan.path()) }
  assert.match(berkas.name, /^manki-toko-berkah-20261222-1520\.manki$/)

  const isi = (h) =>
    h.evaluate(async () => ({ nama: manki.data.setelan.nama, jual: await manki.db.banyakJual(), hari: manki.data.hari.total, saldo: [...manki.data.saldo.values()].reduce((t, s) => t + s.utang, 0) }))
  const asal = await isi(h)
  const pilih = async (h, berkas) => {
    await bagian(h, 'Data toko')
    await h.locator('.panel input[type=file]').setInputFiles(berkas)
  }
  await pilih(h, berkas)
  await tombol(h, 'Gabungkan').click()
  await pesan(h, /Nggak ada yang baru/)
  assert.deepEqual(await isi(h), asal)
  await pilih(h, { ...berkas, buffer: berkas.buffer.subarray(0, 900) })
  await h.locator('.panel').getByRole('alert').waitFor()
  await tombol(h, 'Periksa sekarang').click()
  await h.getByText(/Semuanya cocok\./).waitFor()

  await lain.evaluate(() => manki.aksi.aturSetelan({ nama: 'Warung Lama' }))
  const banyak = (await isi(lain)).jual
  await pilih(lain, berkas)
  await lain.getByText(`Warung Lama dengan ${banyak} transaksi akan dihapus dari perangkat ini, lalu diganti Toko Berkah.`).waitFor()
  const ganti = tombol(lain, 'Hapus dan pakai Toko Berkah')
  assert.equal(await ganti.isDisabled(), true)
  await lain.getByRole('switch', { name: 'Ya, hapus Warung Lama' }).click()
  await ganti.click()
  await pesan(lain, 'Toko Berkah sudah terpasang di perangkat ini')
  assert.deepEqual(await isi(lain), asal)
  await pindah(lain, 'lainnya')
  await lain.getByText('Terakhir dicadangkan hari ini jam 15.20').waitFor()
  assert.deepEqual(lain.salah, [])
  return h
})

// ---------- tata letak ----------

const periksaTata = (h, sentuh) =>
  h.evaluate((sentuh) => {
    const temuan = new Set()
    const warna = (t) => {
      const [r, g, b, a = 1] = t.match(/[\d.]+/g).map(Number)
      return { r, g, b, a }
    }
    const terang = ({ r, g, b }) => [r, g, b].map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0)
    // Latar di bawah teks: leluhur berlatar yang kotaknya bersinggungan dengan teks. Label grafik yang menjorok keluar
    // dari garisnya (em di Batang) berdiri di atas latar di belakangnya, bukan warna garisnya. Teks di luar wadah yang
    // memotong isinya (overflow) tidak terlihat, jadi tidak diperiksa (null).
    const alas = (e) => {
      const p = e.getBoundingClientRect()
      for (let x = e; x; x = x.parentElement) {
        const k = x.getBoundingClientRect()
        if (p.right <= k.left || p.left >= k.right || p.bottom <= k.top || p.top >= k.bottom) {
          const s = getComputedStyle(x)
          if (s.overflowX !== 'visible' || s.overflowY !== 'visible') return null
          continue
        }
        const w = warna(getComputedStyle(x).backgroundColor)
        if (w.a > 0.99) return w
      }
      return warna(getComputedStyle(document.body).backgroundColor)
    }
    const dialog = [...document.querySelectorAll('dialog[open]')].at(-1)
    for (const e of (dialog ?? document.body).querySelectorAll('*')) {
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height || e instanceof SVGElement || e.closest('.hanya-pembaca, [inert], [hidden]')) continue
      const s = getComputedStyle(e)
      const nama = `${e.tagName}.${String(e.className).replace(/svelte-\S+/g, '').trim()} "${e.textContent.trim().slice(0, 30)}"`
      const bergulir = e.closest('.kategori, .kata, .rentang')
      if ((r.right > innerWidth + 1 || r.left < -1) && !bergulir) temuan.add(`keluar layar: ${nama}`)
      // Kaki dan contoh di formulir memang melebar sampai tepi panel.
      const tepi = e.matches('form, .kolom') ? 24 : 1
      if (e.scrollWidth > e.clientWidth + tepi && s.overflowX === 'visible' && s.display !== 'inline' && !e.closest('.grafik'))
        temuan.add(`meluber ${e.scrollWidth}>${e.clientWidth}: ${nama}`)
      if (e.scrollWidth > e.clientWidth + 1 && s.overflowX === 'hidden' && !e.matches('.potong') && !bergulir && s.display !== 'inline' && !e.closest('.cip'))
        temuan.add(`terpotong ${e.scrollWidth}>${e.clientWidth}: ${nama}`)
      if (sentuh && e.matches('button, a, select, summary, input:not([type=file])') && !e.closest('.cari') && (r.height < 43.5 || r.width < 38) && s.display !== 'inline')
        temuan.add(`sasaran kecil ${Math.round(r.width)}x${Math.round(r.height)}: ${nama}`)
      const teks = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
      if (teks && !e.closest(':disabled, .samar, [aria-hidden=true]')) {
        const latar = alas(e)
        if (latar) {
          const a = terang(warna(s.color)), b = terang(latar)
          const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          if (k < 4.45) temuan.add(`kontras ${k.toFixed(1)}: ${nama}`)
        }
      }
    }
    return [...temuan].slice(0, 6)
  }, sentuh)

for (const ukuran of Object.keys(UKURAN))
  for (const gelap of [false, true])
    uji(`tata letak ${ukuran} ${gelap ? 'gelap' : 'terang'}`, async () => {
      const h = await buka({ ukuran, gelap, hari: 40, kasir2: true })
      const lebar = UKURAN[ukuran][0]
      await h.evaluate(async (qris) => {
        const { aksi, data } = manki
        const [a] = data.pelanggan
        await aksi.simpanPelanggan(a.id, { nama: 'Ibu Hajah Siti Nurhaliza Kusumaningrum', telepon: '0812-1111-2222', alamat: 'Perumahan Griya Asri Blok C7 No. 12, Sleman', catatan: 'Biasa ambil gas dan galon tiap hari Jumat', batasUtang: 50000 })
        await aksi.aturSetelan({ nama: 'Toko Sembako Berkah Jaya Sentosa', qris, rekening: 'BCA 123 456 7890 atas nama Sri Rahayu', metode: ['tunai', 'qris', 'transfer', 'kartu'], pajak: { cara: 'tambah', persen: 1100, nama: 'PPN' } })
        const [j] = await manki.db.padaTanggal('jual', data.tgl)
        await aksi.retur(j, { batal: true, alasan: 'Salah ketik' })
      }, buatQris('TOKO SEMBAKO BERKAH JAYA'))
      const temuan = {}
      const cek = async (nama) => {
        let t
        // Ukuran huruf dan petak menyusul beberapa bingkai sesudah angkanya berganti.
        for (let i = 0; i < 10 && (!t || t.length); i++) {
          await tenang(h)
          t = await periksaTata(h, lebar < 1100)
        }
        if (t.length) temuan[nama] = t
      }
      await pindah(h, 'lainnya')
      await h.getByText('hari berjualan tanpa cadangan').waitFor()
      await cek('lainnya')

      await pindah(h, 'pelanggan')
      await cek('pelanggan')
      await h.locator('.daftar button.baris', { hasText: 'Ibu Hajah' }).click()
      await h.locator('.panel .baris').first().waitFor()
      await cek('pelanggan dibuka')
      await tombol(h, 'Bayar kasbon').click()
      await h.keyboard.type('1000')
      await cek('bayar kasbon')
      await h.keyboard.press('Escape')
      await tombol(h, 'Ubah').click()
      await cek('ubah pelanggan')

      await pindah(h, 'hariini')
      await h.locator('aside.lempeng').waitFor()
      await cek('hari ini')
      const rentang = h.getByRole('group', { name: 'Rentang laporan' })
      for (const [nama, waktu] of [['7 hari', '16 sampai 22 Desember'], ['Bulan lalu', 'November'], ['Pilih tanggal', 'November']]) {
        await rentang.getByRole('button', { name: nama }).click()
        await h.locator('aside.lempeng .waktu').getByText(waktu).waitFor()
        await cek(nama)
      }
      await h.getByLabel('Tampilkan sebagai daftar').first().click()
      await h.getByLabel('Tampilkan sebagai daftar').click()
      await cek('sebagai daftar')
      await h.getByRole('button', { name: /^Lihat semua \d+ barang$/ }).first().click()
      await cek('semua barang')
      await h.getByLabel('Kembali ke laporan').click()
      await h.getByLabel('Simpan buat Excel').click()
      await cek('simpan untuk Excel')
      await h.keyboard.press('Escape')

      await pindah(h, 'pengaturan')
      const daftar = h.locator('nav[aria-label="Bagian pengaturan"] button')
      if (lebar < 760) await cek('pengaturan')
      for (let i = 0; i < 9; i++) {
        await daftar.nth(i).click()
        const nama = await h.locator('.panel h2').innerText()
        await h.locator('.panel .badan > *').first().waitFor()
        await cek(nama)
        if (nama === 'Toko') {
          await h.getByLabel('Nama toko').fill('Toko')
          await cek('Toko diubah')
        }
        if (nama === 'Pengguna') {
          await tombol(h, 'Tambah pengguna').click()
          await cek('tambah pengguna')
        }
        if (nama === 'Tentang') {
          await h.locator('summary').first().click()
          await cek('lisensi')
        }
        if (lebar < 760) await h.getByLabel('Kembali ke daftar').click()
      }
      assert.deepEqual(temuan, {})
      return h
    })

// ---------- menjalankan ----------

const saring = process.argv[2]
const daftar = saring ? antrean.filter((u) => u.nama.includes(saring)) : antrean
let gagal = 0
// Enam sekaligus: cukup cepat tanpa membebani mesin.
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let u; (u = daftar.shift()); ) {
    const t = Date.now()
    try {
      const h = await u.isi()
      assert.deepEqual(h.salah, [], 'galat di konsol')
      await h.context().close()
      console.log(`lulus ${((Date.now() - t) / 1000).toFixed(1)} dtk  ${u.nama}`)
    } catch (e) {
      gagal++
      console.error(`GAGAL ${u.nama}\n  ${e.stack.split('\n').slice(0, 30).join('\n  ')}`)
    }
  }
}))
await alat.selesai()
console.log(`${gagal ? `${gagal} gagal` : 'Semua lulus'}, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`)
process.exit(gagal ? 1 : 0)
