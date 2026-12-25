/**
 * Alur tiap jenis usaha dari awal sampai lunas, lewat layar sungguhan: node alat/uji-alur.mjs [nama alur]
 * FOTO=folder menyimpan foto layar yang dilewati, LEBAR=1366 memakai layar PC, MESIN=webkit memakai mesin Safari.
 */
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { siapkan } from './bantu-uji.mjs'

const alat = await siapkan({ batas: 110_000 })
const { FOTO } = process.env
if (FOTO) mkdirSync(FOTO, { recursive: true })

async function toko(jenis, { lebar = +(process.env.LEBAR ?? 390), tinggi = lebar < 760 ? 844 : 768, modul = [] } = {}) {
  const { page: h, konteks } = await alat.toko({ lebar, tinggi, isi: false })
  h.setDefaultTimeout(6000)
  await h.evaluate(async ([jenis, modul]) => {
    const { contohBarang } = await import('/src/contoh/index.ts')
    await manki.aksi.mulaiToko({ jenis, nama: 'Toko Uji', pemilik: 'Bu Sri', contoh: await contohBarang(jenis) })
    if (modul.length) await manki.aksi.aturSetelan({ modul: [...new Set([...manki.data.setelan.modul, ...modul])] })
    if (manki.data.punya('shift')) await manki.aksi.bukaShift(100000)
  }, [jenis, modul])
  await h.locator('.barang').first().waitFor()
  const layar = (id) => h.evaluate((l) => manki.kasir.pindah(l), id)
  const tombol = (nama) => h.getByRole('button', { name: nama }).last()
  const lembar = h.locator('dialog[open]').last()
  let n = 0
  return {
    h, konteks, layar, tombol, lembar,
    dalam: (nama) => lembar.getByRole('button', { name: nama }).first(),
    /** Barang pertama yang cocok dengan syaratnya; kolomnya dibaca dari data. */
    ketukBarang: (syarat) => h.evaluate((s) => manki.data.dijual.find((b) => new Function('b', `return ${s}`)(b)).nama, syarat)
      .then((nama) => h.evaluate((x) => (manki.kasir.cari = x), nama)).then(() => h.locator('.barang').first().click())
      .then(() => h.evaluate(() => (manki.kasir.cari = ''))),
    kasir: (f) => h.evaluate(new Function(`const { kasir, data } = manki; return ${f}`)),
    async foto(nama) {
      if (!FOTO) return
      await h.waitForTimeout(350)
      await h.screenshot({ path: `${FOTO}/${jenis}-${++n}-${nama}.png` })
    },
    async bayarPas() {
      await tombol(/^Bayar/).click()
      await tombol(/^Uang pas/).click()
      await h.locator('.selesai').waitFor()
    },
  }
}

const alur = {
  async kafe() {
    const t = await toko('kafe'), { h, layar, tombol, dalam, lembar, kasir } = t
    await layar('meja')
    await h.locator('.petak button').nth(1).click()
    await t.ketukBarang('b.pilihan?.length')
    await lembar.waitFor()
    await t.foto('pilihan')
    await lembar.getByRole('button', { name: /^Tambah|^Masuk/ }).last().click()
    await t.ketukBarang('!b.pilihan?.length && b.kategori')
    await t.ketukBarang('!b.pilihan?.length && b.kategori')
    await t.foto('keranjang')
    await tombol(/^Kirim ke dapur/).click()
    await h.locator('.meja .petak').waitFor()
    assert.equal(await kasir('data.pesanan.size'), 1)
    await t.foto('meja')
    await layar('dapur')
    await h.locator('article').waitFor()
    await t.foto('dapur')
    await h.locator('article li button').first().click()
    await h.locator('article li button.siap').first().waitFor()
    await tombol('Semua siap').click()
    await h.getByText('Nggak ada yang harus dibuat').waitFor()
    await layar('meja')
    await h.locator('.petak button').nth(1).click()
    await h.locator('.pesanan .milik').click()
    await dalam(/^Bagi tagihan/).waitFor()
    await t.foto('aksi')
    await dalam(/^Pindah meja/).click()
    await lembar.locator('.petak button').nth(4).click()
    await h.getByText(/Dipindah ke meja/).waitFor()
    await h.locator('.pesanan .milik').click()
    await dalam(/^Bagi tagihan/).click()
    await lembar.locator('li button').first().click()
    await t.foto('bagi')
    await lembar.getByRole('button', { name: /^Bayar Rp/ }).click()
    await tombol(/^Uang pas/).click()
    await h.locator('.selesai').waitFor()
    await t.foto('selesai-sebagian')
    await tombol('Bayar sisanya').click()
    await t.bayarPas()
    assert.equal(await kasir('data.pesanan.size'), 0, 'mejanya kosong lagi')
    // Dibawa pulang: langsung dibayar, dapat nomor antrean, tetap masuk dapur.
    await tombol('Transaksi baru').click()
    await layar('jual')
    await t.ketukBarang('!b.pilihan?.length && b.kategori')
    await t.bayarPas()
    await h.locator('.tanda', { hasText: 'Antrean' }).waitFor()
    await t.foto('antrean')
    assert.equal(await kasir('data.pesanan.size'), 1, 'pesanan lunas menunggu dapur')
  },
  async laundry() {
    const t = await toko('laundry'), { h, tombol, lembar, kasir } = t
    await t.ketukBarang('!b.timbang && !b.varian && !b.pilihan?.length && b.harga')
    await h.locator('.pesanan .milik').click()
    await lembar.getByLabel('Atas nama').fill('Bu Ratna')
    await lembar.getByLabel('Nomor WhatsApp').fill('081234567890')
    await lembar.getByRole('button', { name: 'Besok' }).click()
    await lembar.getByLabel('Uang muka').first().fill('5000')
    await t.foto('titip')
    await lembar.getByRole('button', { name: /^Terima Rp5\.000/ }).click()
    await h.locator('.kartu').waitFor()
    await t.foto('papan')
    await h.locator('.kartu').click()
    await t.foto('rinci')
    // Diterima, dicuci, disetrika, siap diambil.
    const utama = (nama) => h.locator('.panel footer').getByRole('button', { name: nama }).click()
    for (const tahap of ['Tandai dicuci', 'Tandai disetrika', 'Tandai siap diambil']) await utama(tahap)
    await utama(/^Terima Rp/)
    await tombol(/^Uang pas/).click()
    await h.locator('.selesai').waitFor()
    const s = await kasir('({ n: data.pesanan.size, bayar: kasir.terakhir.isi.bayar.map((b) => b.metode), nota: kasir.terakhir.isi.nota })')
    assert.deepEqual([s.n, s.bayar[0]], [0, 'dp'])
    await tombol('Transaksi baru').click()
    await t.layar('pesanan')
    await tombol('Sudah diambil').click()
    await h.locator('.kartu', { hasText: 'Bu Ratna' }).waitFor()
  },
  async elektronik() {
    const t = await toko('elektronik'), { h, tombol, lembar, layar } = t
    await t.ketukBarang('b.seri && !b.varian')
    await lembar.locator('li button').first().waitFor()
    const nomor = await lembar.locator('li b').first().textContent()
    await t.foto('seri')
    await lembar.locator('li button').first().click()
    await t.bayarPas()
    await tombol('Transaksi baru').click()
    await layar('lainnya')
    await t.foto('lainnya')
    await tombol(/^Cek nomor seri/).click()
    await lembar.getByRole('textbox').fill(nomor)
    await lembar.getByRole('button', { name: 'Cek', exact: true }).click()
    await lembar.getByText(/terjual|bergaransi/i).first().waitFor()
    await t.foto('garansi')
    await tombol('Buka struknya').click()
    await tombol('Retur').click()
    await lembar.getByRole('button', { name: nomor }).click()
    await lembar.getByRole('button', { name: 'Rusak', exact: true }).click()
    await lembar.getByRole('button', { name: /^Kembalikan Rp/ }).click()
    await h.getByText(/^Retur .* dicatat/).first().waitFor()
    assert.equal(await h.evaluate((k) => manki.db.ambil('seri', k).then((s) => s.keadaan), nomor), 'ada')
  },
  async salon() {
    const t = await toko('salon'), { h, tombol, lembar, layar } = t
    await h.evaluate(() => manki.aksi.simpanPengguna(null, { nama: 'Rina', peran: 'petugas' }))
    await t.ketukBarang('!b.lacak && b.harga && !b.pilihan?.length && !b.varian')
    await tombol(/^Bayar/).click()
    await lembar.getByRole('button', { name: 'Rina' }).waitFor()
    await t.foto('petugas')
    await lembar.getByRole('button', { name: 'Rina' }).click()
    await tombol(/^Uang pas/).click()
    await h.locator('.selesai').waitFor()
    await tombol('Transaksi baru').click()
    await layar('hariini')
    await h.getByRole('heading', { name: 'Per petugas' }).waitFor()
    await t.foto('laporan')
  },
  async grosir() {
    const t = await toko('grosir', { lebar: 1366, tinggi: 768, modul: ['suratjalan', 'pemasok', 'poin', 'member', 'pelanggan'] }), { h, konteks, tombol, layar, kasir } = t
    await h.evaluate(async () => {
      window.print = () => {}
      await manki.aksi.aturSetelan({ poin: { per: 1000, nilai: 100 } })
      const { simpanPemasok } = await import('/src/aplikasi/usaha.ts')
      manki.pemasok = await simpanPemasok(null, { nama: 'CV Sumber', telepon: '0811' })
      manki.member = await manki.aksi.simpanPelanggan(null, { nama: 'Pak Budi', telepon: '', member: true })
    })
    const kedua = await konteks.newPage()
    await kedua.goto(`${alat.alamat}?pelanggan`)
    const { siarkan } = { siarkan: () => h.evaluate(() => import('/src/aplikasi/pelanggan-lihat.svelte.ts').then((p) => p.siarkan())) }
    await siarkan()
    await kedua.getByText('Selamat datang').waitFor()
    await h.evaluate(() => (manki.kasir.idPelanggan = manki.member))
    await t.ketukBarang('b.harga && !b.varian && !b.timbang && !b.pilihan?.length')
    await kedua.locator('.belanja li').first().waitFor()
    if (FOTO) await kedua.screenshot({ path: `${FOTO}/grosir-0-pelanggan.png` })
    await t.bayarPas()
    await tombol('Surat jalan').waitFor()
    await t.foto('selesai')
    await tombol('Transaksi baru').click()
    await h.evaluate(() => (manki.kasir.idPelanggan = manki.member))
    await t.ketukBarang('b.harga && !b.varian && !b.timbang && !b.pilihan?.length')
    await tombol(/^Bayar/).click()
    await h.locator('.poin').click()
    assert.ok(await kasir('kasir.poin.nilai > 0'))
    await t.foto('poin')
    await tombol(/^Uang pas|^Selesaikan/).click()
    await h.locator('.selesai').waitFor()
    // Beli barang dengan utang ke pemasok, lalu dibayar.
    await h.evaluate(async () => {
      const b = manki.data.dijual.find((x) => x.lacak && !x.varian)
      await manki.data.catat('terima', { pemasok: 'CV Sumber', idPemasok: manki.pemasok, total: 50000, utang: 50000, tempo: manki.data.tgl, baris: [{ sku: b.id, jumlah: 10000, biaya: 50000, modal: 5000 }] })
    })
    await layar('pemasok')
    await h.locator('.daftar li button').first().click()
    await t.foto('pemasok')
    await tombol('Bayar utang').click()
    await t.lembar.getByRole('button', { name: /^Lunas/ }).click()
    await t.lembar.getByRole('button', { name: /^Bayar Rp50\.000/ }).click()
    await h.getByText(/dibayar ke CV Sumber/).first().waitFor()
    assert.equal(await h.evaluate(() => manki.data.saldo.get(manki.pemasok).utang), 0)
  },
  /** Membuat dari resep, membuang yang kedaluwarsa, cabang kedua, kiriman antar cabang, dan promo: semuanya diketik. */
  async gudang() {
    const t = await toko('roti', { lebar: 1366, tinggi: 768, modul: ['resep', 'kedaluwarsa', 'promo'] }), { h, layar, tombol, dalam, lembar, kasir } = t
    const isi = (nama, nilai) => h.getByLabel(nama, { exact: true }).last().fill(nilai)
    const bagian = (nama) => h.getByRole('group', { name: 'Bagian stok' }).or(h.locator('[aria-label="Bagian stok"]')).getByText(nama, { exact: true }).first().click()
    const stok = (nama) => kasir(`data.stok.get(data.urut.find((b) => b.nama === '${nama}').id)?.jumlah ?? 0`)
    await h.evaluate(async () => {
      const { aksi, data } = manki
      const kategori = data.setelan.kategori[0].id
      const dasar = { kategori, warna: data.urut[0].warna, lacak: true, satuan: 'pcs' }
      const tepung = await aksi.simpanBarang(null, { barang: { ...dasar, nama: 'Tepung Uji', harga: 12000, satuan: 'kg', timbang: true }, modal: { '': 9000 }, stok: { '': 5000 } })
      await aksi.simpanBarang(null, { barang: { ...dasar, nama: 'Donat Uji', harga: 6000, resep: [{ sku: tepung, jumlah: 50 }] } })
      const susu = await aksi.simpanBarang(null, { barang: { ...dasar, nama: 'Susu Uji', harga: 8000, kedaluwarsa: true } })
      await aksi.terimaBarang([{ sku: susu, jumlah: 6000, biaya: 30000, exp: '2020-01-31' }])
    })
    await layar('stok')
    await bagian('Buat')
    await h.getByRole('button', { name: /Donat Uji/ }).first().click()
    await isi('Berapa yang dibuat', '20')
    await t.foto('buat')
    await tombol(/^Buat 20/).click()
    await h.waitForFunction(() => manki.data.stok.get(manki.data.urut.find((b) => b.nama === 'Donat Uji').id)?.jumlah === 20000)
    assert.equal(await stok('Tepung Uji'), 4000, 'bahan tidak berkurang sesuai resep')
    await bagian('Kedaluwarsa')
    await t.foto('kedaluwarsa')
    await h.getByRole('button', { name: /^Buang Susu Uji/ }).click()
    await dalam(/^Buang 6/).click()
    await h.waitForFunction(() => (manki.data.stok.get(manki.data.urut.find((b) => b.nama === 'Susu Uji').id)?.jumlah ?? 0) === 0)

    await layar('pengaturan')
    await h.locator('nav[aria-label="Bagian pengaturan"]').getByRole('button', { name: /^Cabang/ }).click()
    await tombol('Tambah cabang').click()
    await isi('Nama cabang', 'Pasar Kota')
    await tombol('Simpan').click()
    await h.waitForFunction(() => manki.data.setelan.cabang.length === 2)
    await t.foto('cabang')
    await layar('stok')
    await bagian('Kirim')
    await h.getByRole('searchbox').or(h.getByLabel('Cari barang yang mau dikirim')).first().fill('donat uji')
    await h.getByRole('button', { name: /Donat Uji/ }).first().click()
    await isi('Jumlah Donat Uji', '5')
    await t.foto('kirim')
    await tombol(/^Kirim/).click()
    await lembar.waitFor()
    await dalam('Selesai').click()
    assert.equal(await stok('Donat Uji'), 15000, 'stok cabang asal salah')
    const diSana = await h.evaluate(async () => {
      const { stokCabang } = await import('/src/aplikasi/usaha.ts')
      return (await stokCabang(manki.data.urut.find((b) => b.nama === 'Donat Uji').id)).map((x) => [x.cabang.nama, x.jumlah])
    })
    assert.deepEqual(diSana.sort(), [['Pasar Kota', 5000], ['Pusat', 15000]])

    await layar('pengaturan')
    await h.locator('nav[aria-label="Bagian pengaturan"]').getByRole('button', { name: /^Promo/ }).click()
    await tombol('Tambah promo').click()
    await isi('Nama promo', 'Donat hemat')
    await h.getByLabel('Jenisnya').selectOption({ label: 'Harga khusus' })
    await isi('Harga khusus', '5000')
    await tombol('Pilih barang atau kategori').click()
    await lembar.waitFor()
    await lembar.getByRole('searchbox').or(lembar.locator('input')).first().fill('donat uji')
    await lembar.getByText('Donat Uji').first().click()
    await lembar.getByRole('button', { name: /^Selesai|^Pakai|^Pilih|^Tutup/ }).last().click()
    await t.foto('promo')
    await tombol('Simpan').click()
    await h.waitForFunction(() => manki.data.setelan.promo.length === 1)
    await layar('jual')
    await t.ketukBarang("b.nama === 'Donat Uji'")
    await h.waitForFunction(() => manki.kasir.total === 5000, null, { timeout: 3000 }).catch(async () => assert.fail('harga promo tidak dipakai: ' + (await kasir('kasir.total'))))
    await t.foto('jual-promo')
    await t.bayarPas()
  },
  /** Semua bagian Pengaturan bisa dibuka tanpa galat, dengan semua modul menyala. */
  async setelan() {
    const t = await toko('resto', { lebar: 1366, tinggi: 768 }), { h } = t
    await h.evaluate(async () => {
      const { MODUL } = await import('/src/inti/modul.ts')
      await manki.aksi.aturSetelan({ modul: Object.keys(MODUL) })
      manki.kasir.pindah('pengaturan')
    })
    const daftar = h.locator('nav[aria-label="Bagian pengaturan"] button')
    await daftar.first().waitFor()
    const banyak = await daftar.count()
    assert.ok(banyak >= 17, `hanya ${banyak} bagian`)
    for (let i = 0; i < banyak; i++) {
      await daftar.nth(i).click()
      await h.waitForTimeout(60)
      assert.ok((await h.locator('.panel .badan').innerText()).length > 20, `bagian ke-${i + 1} kosong`)
      if (i < 12) await t.foto('setelan')
    }
    for (const l of ['stok', 'pelanggan', 'pemasok', 'shift', 'riwayat', 'barang', 'hariini', 'meja', 'pesanan', 'dapur', 'lainnya']) {
      await t.layar(l)
      await h.waitForFunction(() => document.querySelector('#app').innerText.length > 30, null, { timeout: 5000 }).catch(() => assert.fail(`layar ${l} kosong`))
    }
  },
}

const pilih = process.argv[2]
let gagal = 0
await Promise.all(
  Object.entries(alur).filter(([nama]) => !pilih || nama === pilih).map(async ([nama, jalankan]) => {
    const awal = Date.now()
    try {
      await jalankan()
      console.log(`lulus  ${nama} (${((Date.now() - awal) / 1000).toFixed(1)} dtk)`)
    } catch (e) {
      gagal++
      console.log(`GAGAL  ${nama}: ${e.message.split('\n').slice(0, 6).join(' | ')}\n   ${e.stack.split('\n').find((b) => b.includes('uji-alur')) ?? ''}`)
      for (const p of alat.chrome.contexts().flatMap((k) => k.pages())) if (p.salah?.length) console.log('   galat halaman:', [...new Set(p.salah)].slice(0, 3).join(' | '))
    }
  }),
)
const salah = alat.chrome.contexts().flatMap((k) => k.pages()).flatMap((p) => p.salah ?? [])
if (salah.length) (gagal++, console.log('Galat di halaman:', [...new Set(salah)].slice(0, 5).join('\n')))
await alat.selesai()
process.exit(gagal ? 1 : 0)
