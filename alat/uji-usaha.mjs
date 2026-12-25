/** Alur lengkap tiap jenis usaha di Chrome asli, tanpa layar: meja, dapur, titipan, nomor seri, resep, komisi, pemasok, cabang. Jalankan: node alat/uji-usaha.mjs */
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const cacheDir = join(tmpdir(), `manki-vite-${process.pid}`)
const server = await createServer({ server: { port: 0, hmr: false, watch: null }, logLevel: 'error', cacheDir })
await server.listen()
const chrome = await chromium.launch({ channel: 'chrome' })
setTimeout(() => (console.error('Macet lebih dari 55 detik.'), process.exit(1)), 55_000).unref()

/** Toko baru di profil browser kosong. */
async function toko(jenis, barang, ubah = {}) {
  const page = await (await chrome.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta' })).newPage()
  page.on('pageerror', (e) => console.error('HALAMAN:', e.message))
  await page.goto(server.resolvedUrls.local[0] + 'tes/kosong.html')
  await page.evaluate(async ([jenis, barang, ubah]) => {
    const [d, k, aksi, usaha, db, dok, pes] = await Promise.all([
      import('/src/aplikasi/data.svelte.ts'), import('/src/aplikasi/kasir.svelte.ts'), import('/src/aplikasi/aksi.ts'), import('/src/aplikasi/usaha.ts'),
      import('/src/data/db.ts'), import('/src/inti/dokumen.ts'), import('/src/inti/pesanan.ts'),
    ])
    const { data } = d, { kasir } = k
    Object.assign(window, { data, kasir, aksi, usaha, db, buat: dok.buat, pes, tiket: [] })
    await data.mulai()
    await aksi.mulaiToko({ jenis, nama: 'Toko Uji', contoh: barang.map(([nama, kategori, harga, modal, stok, lain]) => ({
      barang: { nama, harga, satuan: 'pcs', kategori, warna: 'kunyit', lacak: stok !== null, ...lain }, modal, stok: stok ?? undefined,
    })) })
    kasir.jaga()
    kasir.keDapur = (p, isi) => tiket.push(isi.map((x) => `${x.batal ? 'BATAL ' : ''}${x.stasiun} ${x.jumlah / 1000} ${x.nama}`).join(', '))
    if (Object.keys(ubah).length) await aksi.aturSetelan(ubah)
    if (data.punya('shift')) await aksi.bukaShift(100000)
    window.id = (nama) => data.barang.find((b) => b.nama === nama).id
    window.tambah = (nama, jumlah = 1000, lain = {}) => kasir.masukkan({ id: id(nama), jumlah, ...lain })
    window.bayar = async (cara = 'tunai') => {
      kasir.bukaBayar()
      if (kasir.layar !== 'bayar') throw new Error(`Bayar tertahan: ${JSON.stringify(kasir.lembar)}`)
      kasir.cara = cara
      await kasir.selesaikan()
      return kasir.terakhir.isi
    }
    window.stok = (nama) => data.stok.get(id(nama)).jumlah / 1000
    /** Dokumen dari perangkat lain toko ini. */
    window.sana = (jenis, isi) => data.terima([buat(jenis, isi, { capTerakhir: data.lokal.cap, kini: Date.now(), hariMulai: 0, perangkat: 'zzzz', pengguna: data.saya.id, cabang: data.lokal.cabang })])
    window.laci = async () => (await import('/src/inti/proyeksi.ts')).uangLaci(data.shift)
  }, [jenis, barang, ubah])
  return page
}
/** Tabel yang tersimpan harus sama dengan hitung ulang dari semua dokumennya. */
async function tutup(page, nama) {
  assert.equal(await page.evaluate(() => aksi.periksaData()), 0, `${nama}: tabel berbeda dari dokumennya`)
  await page.context().close()
  console.log('  ok', nama)
}

const uji = {
  async kafe() {
    const page = await toko('kafe', [
      ['Kopi susu', 'Kopi', 18000, 0, null], ['Nasi goreng', 'Makanan', 25000, 0, null], ['Kerupuk', 'Camilan', 3000, 1000, 20],
    ])
    const r = await page.evaluate(async () => {
      const hasil = {}
      await kasir.mulaiMeja('m4')
      tambah('Kopi susu', 2000), tambah('Nasi goreng', 3000), tambah('Kerupuk')
      let p = await kasir.simpanPesanan()
      hasil.awal = [p.nomor, p.buka, kasir.layar, kasir.keranjang.length, usaha.sisaTagihan(p), usaha.antreDapur().map((t) => [t.judul, t.baris.length]), usaha.antreDapur('Bar')[0].baris.length]
      // Pelayan lain menambah dari HP-nya selagi pesanan terbuka di sini.
      await kasir.bukaPesanan(p.id)
      tambah('Nasi goreng')
      await sana('pesanan', { id: p.id, ubah: { 'b:lain': { id: id('Kopi susu'), jumlah: 1000, pilihan: [], tambah: 0, urut: '9' }, 'd:lain': { kirim: 1 } } })
      hasil.gabung = [kasir.keranjang.length, kasir.total]
      // Yang sudah di dapur tidak bertambah di tempat; menguranginya dicatat batal.
      const kopi = kasir.keranjang.find((k) => k.id === id('Kopi susu') && k.jumlah === 2000).kunci
      await kasir.ubahBaris(kopi, { jumlah: 1000 })
      await kasir.simpanPesanan()
      p = data.pesanan.get(p.id)
      hasil.semula = p[`d:${kopi}`].semula
      // Dua porsi nasi dibayar sendiri.
      await kasir.bukaPesanan(p.id)
      const nasi = kasir.keranjang.find((k) => k.id === id('Nasi goreng') && k.jumlah === 3000).kunci
      await kasir.bagiTagihan({ [nasi]: 2000 })
      hasil.sebagian = [kasir.layar, kasir.total, kasir.pesanan.sebagian]
      kasir.pindah('jual')
      hasil.kembali = [kasir.keranjang.length, kasir.total]
      await kasir.bagiTagihan({ [kasir.keranjang.find((k) => k.jumlah === 2000).kunci]: 2000 })
      kasir.diterima = 50000
      await kasir.selesaikan()
      p = data.pesanan.get(p.id)
      hasil.sisa = [kasir.terakhir.isi.total, kasir.terakhir.isi.meja, kasir.sisaPesanan === p.id, usaha.sisaTagihan(p), usaha.antreDapur()[0].baris.length]
      // Sisanya dibayar selagi dapur masih memasak: mejanya baru kosong sesudah semuanya siap.
      await kasir.bukaPesanan(p.id)
      hasil.lunas = [(await bayar()).total, data.pesanan.has(p.id), pes.belumDibayar(data.pesanan.get(p.id)).length]
      const antre = usaha.antreDapur()[0]
      await usaha.tandaiSiap(antre.pesanan, antre.baris.map((b) => b.kunci))
      hasil.siap = [data.pesanan.has(p.id), usaha.antreDapur().length]
      hasil.tiket = tiket.splice(0)

      // Bawa pulang: langsung dibayar, tetap masuk antrean dapur.
      kasir.transaksiBaru()
      tambah('Nasi goreng')
      const j = await bayar()
      hasil.antrean = [j.antrean, j.pesanan === usaha.antreDapur()[0].pesanan.id, usaha.antreDapur()[0].judul]

      // Dua meja digabung, lalu dibatalkan.
      kasir.transaksiBaru()
      await kasir.mulaiMeja('m1'), tambah('Kopi susu')
      const satu = await kasir.simpanPesanan()
      await kasir.mulaiMeja('m2'), tambah('Nasi goreng')
      const dua = await kasir.simpanPesanan()
      await usaha.gabungPesanan(satu, dua)
      const g = data.pesanan.get(dua.id)
      hasil.satu = [data.pesanan.has(satu.id), pes.barisPesanan(g).length, usaha.sisaTagihan(g), usaha.pesananMeja('m1').length]
      await usaha.batalkanPesanan(g, 'Tamu pergi')
      hasil.batal = [data.pesanan.has(g.id), (await usaha.pesananLama()).map((x) => x.batal ?? 'selesai')]
      // Dibayar di perangkat lain selagi terbuka di sini: yang belum tersimpan tidak hilang.
      kasir.kosongkan()
      await kasir.mulaiMeja('m3'), tambah('Kerupuk')
      const tiga = await kasir.simpanPesanan()
      await kasir.bukaPesanan(tiga.id)
      tambah('Kerupuk', 1000, { catatan: 'baru' })
      await sana('jual', { nomor: 'Z-1', baris: [{ sku: id('Kerupuk'), nama: 'Kerupuk', jumlah: 1000, isi: 1000, total: 3000, pajak: 0, modal: 1000, lacak: true, dari: pes.barisPesanan(tiga)[0].kunci }], kotor: 3000, potongan: 0, layanan: 0, pajak: 0, bulat: 0, total: 3000, bayar: [{ metode: 'tunai', nilai: 3000 }], pesanan: tiga.id, tuntas: true })
      hasil.susul = [kasir.keranjang.length, kasir.keranjang[0].catatan, kasir.pesanan.meja, !!kasir.pesanan.dasar]
      hasil.uang = [await laci(), data.hari.total]
      return hasil
    })
    assert.deepEqual(r.awal, ['A1', 1, 'meja', 0, 114000, [['Meja 4', 2]], 1])
    assert.deepEqual(r.gabung, [5, 157000])
    assert.equal(r.semula, 2000)
    assert.deepEqual(r.sebagian, ['bayar', 50000, true])
    // 1 kopi + 1 nasi + 2 nasi + kerupuk + 1 nasi baru + 1 kopi dari HP lain.
    assert.deepEqual(r.kembali, [6, 139000])
    assert.deepEqual(r.sisa, [50000, '4', true, 89000, 5])
    assert.deepEqual(r.lunas, [89000, true, 0])
    assert.deepEqual(r.siap, [false, 0])
    assert.deepEqual(r.tiket, ['Bar 2 Kopi susu, Dapur 3 Nasi goreng', 'Dapur 1 Nasi goreng, BATAL Bar 1 Kopi susu'])
    assert.deepEqual(r.antrean, ['A2', true, 'Antrean A2'])
    assert.deepEqual(r.satu, [false, 2, 43000, 0])
    assert.deepEqual(r.batal, [false, ['Tamu pergi', 'Digabung ke Meja 2', 'selesai']])
    assert.deepEqual(r.susul, [1, 'baru', 'm3', false])
    assert.deepEqual(r.uang, [100000 + 139000 + 25000, 139000 + 25000 + 3000])
    await tutup(page, 'kafe: meja, dapur, bagi tagihan, antrean, gabung meja, dua HP')
  },

  async laundry() {
    const page = await toko('laundry', [['Cuci setrika', 'Kiloan', 7000, 0, null, { satuan: 'kg', timbang: true }], ['Selimut', 'Satuan', 25000, 0, null]])
    const r = await page.evaluate(async () => {
      const hasil = {}
      tambah('Cuci setrika', 3500), tambah('Selimut')
      kasir.aturPesanan({ titip: true, nama: 'Bu Rini', telepon: '0812', janji: Date.now() + 86400000 })
      let p = await kasir.simpanPesanan({ metode: 'tunai', nilai: 20000 })
      hasil.nota = [p.nomor, p.tahap, p.dp, kasir.layar, usaha.sisaTagihan(p), usaha.ketBayar(p), usaha.isiNota(p).some((b) => b.teks === 'PA-0001')]
      hasil.belum = await usaha.aturTahap(p, 't5').catch((e) => e.message)
      for (const t of ['t2', 't3', 't4']) await usaha.aturTahap(data.pesanan.get(p.id), t)
      await kasir.bukaPesanan(p.id)
      kasir.bukaBayar()
      hasil.tagihan = [kasir.total, kasir.dariDp, kasir.tagihan]
      kasir.diterima = 30000
      hasil.kembalian = kasir.kembalian
      await kasir.selesaikan()
      hasil.lunas = [kasir.terakhir.isi.bayar, kasir.terakhir.isi.nota, data.pesanan.has(p.id)]
      const struk = kasir.terakhir
      hasil.laci = await laci()
      // Struknya dibatalkan: pesanannya terbuka lagi dan uang mukanya kembali.
      await aksi.retur(struk, { alasan: 'salah', batal: true })
      p = data.pesanan.get(p.id)
      hasil.balik = [p.dp, pes.belumDibayar(p).length, await laci()]
      // Barangnya berkurang jadi lebih murah dari uang mukanya: sisanya dikembalikan.
      await kasir.bukaPesanan(p.id)
      await kasir.hapus(kasir.keranjang.find((k) => k.id === id('Selimut')).kunci)
      await kasir.ubahBaris(kasir.keranjang[0].kunci, { jumlah: 2000 })
      hasil.lebih = [kasir.tagihan, kasir.dpKembali]
      await bayar()
      hasil.lebihLaci = [await laci(), data.pesanan.has(p.id)]
      // Dibayar di muka: tetap jadi pesanan sampai diambil.
      kasir.transaksiBaru()
      tambah('Selimut')
      kasir.aturPesanan({ titip: true, nama: 'Pak Jaya' })
      const j = await bayar('qris')
      const q = data.pesanan.get(j.pesanan)
      hasil.muka = [j.nota, q.tahap, usaha.ketBayar(q), usaha.semuaTitipan().length]
      await usaha.aturTahap(q, 't5')
      hasil.ambil = [usaha.semuaTitipan().length, (await usaha.cariPesanan('pa-0002'))[0].id === q.id, (await usaha.riwayatPesanan(p.id)).map((d) => d.jenis)]
      return hasil
    })
    assert.deepEqual(r.nota, ['PA-0001', 't1', 20000, 'pesanan', 29500, 'Uang muka Rp20.000, sisa Rp29.500', true])
    assert.match(r.belum, /belum lunas/)
    assert.deepEqual(r.tagihan, [49500, 20000, 29500])
    assert.equal(r.kembalian, 500)
    assert.deepEqual(r.lunas, [[{ metode: 'dp', nilai: 20000 }, { metode: 'tunai', nilai: 29500 }], 'PA-0001', false])
    assert.equal(r.laci, 149500)
    assert.deepEqual(r.balik, [20000, 2, 120000])
    assert.deepEqual(r.lebih, [0, 6000])
    assert.deepEqual(r.lebihLaci, [114000, false])
    assert.deepEqual(r.muka, ['PA-0002', 't1', 'Lunas', 1])
    assert.deepEqual(r.ambil, [0, true, ['dp', 'jual', 'retur', 'jual', 'dp']])
    await tutup(page, 'laundry: uang muka, tahap, batal struk, kembali uang muka, bayar di muka')
  },

  async elektronik() {
    const page = await toko('elektronik', [['HP Nusa 5', 'HP', 2500000, 2200000, 0, { seri: true, garansi: 365 }], ['Kabel', 'Aksesori', 30000, 12000, 10]])
    const r = await page.evaluate(async () => {
      const hasil = {}
      const hp = id('HP Nusa 5')
      await aksi.terimaBarang([{ sku: hp, jumlah: 3000, biaya: 6600000, seri: ['IMEI1', 'IMEI2', 'IMEI3'] }])
      hasil.dobel = await aksi.terimaBarang([{ sku: hp, jumlah: 1000, biaya: 1, seri: ['IMEI2'] }]).catch((e) => e.message)
      kasir.pilih({ barang: data.barangnya(hp) })
      hasil.lembar = kasir.lembar.jenis
      kasir.lembar = null
      const pindai = async (kode) => (kasir.pindai(kode), await new Promise((r) => setTimeout(r, 60)))
      await pindai('imei1'), await pindai('IMEI2'), await pindai('IMEI1')
      hasil.isi = [kasir.keranjang.length, kasir.keranjang[0].jumlah, [...kasir.keranjang[0].seri]]
      const j = await bayar('transfer')
      hasil.jual = [j.baris[0].seri, !!j.baris[0].garansi, stok('HP Nusa 5'), (await usaha.unitAda(hp)).map((s) => s.kode)]
      const s = await usaha.cekSeri(' imei1 ')
      hasil.cek = [s.keadaan, s.nomor, s.garansi === j.baris[0].garansi]
      const struk = kasir.terakhir
      kasir.transaksiBaru()
      await pindai('IMEI1')
      hasil.garansi = kasir.lembar.jenis
      kasir.lembar = null
      await aksi.retur(struk, { alasan: 'rusak', ambil: [{ i: 0, jumlah: 1000, masukStok: true, seri: ['IMEI2'] }] })
      hasil.retur = [(await usaha.unitAda(hp)).map((x) => x.kode), stok('HP Nusa 5')]
      await pindai('TIDAKADA')
      hasil.takdikenal = kasir.lembar.jenis
      return hasil
    })
    assert.match(r.dobel, /IMEI2 masih tercatat/)
    assert.equal(r.lembar, 'seri')
    assert.deepEqual(r.isi, [1, 2000, ['IMEI1', 'IMEI2']])
    assert.deepEqual(r.jual, [['IMEI1', 'IMEI2'], true, 1, ['IMEI3']])
    assert.deepEqual(r.cek, ['terjual', 'A-000001', true])
    assert.equal(r.garansi, 'garansi')
    assert.deepEqual(r.retur, [['IMEI3', 'IMEI2'], 2])
    assert.equal(r.takdikenal, 'takdikenal')
    await tutup(page, 'elektronik: terima IMEI, scan, garansi, retur unit')
  },

  async roti() {
    const page = await toko('roti', [
      ['Tepung', 'Bahan', 0, 12, 5000, { satuan: 'gram' }], ['Telur', 'Bahan', 0, 2000, 40], ['Roti sobek', 'Roti', 18000, 0, 0, { kedaluwarsa: true }], ['Paket sarapan', 'Roti', 25000, 0, null],
    ])
    const r = await page.evaluate(async () => {
      const hasil = {}
      const [tepung, telur, roti, paket] = ['Tepung', 'Telur', 'Roti sobek', 'Paket sarapan'].map(id)
      const pasang = (x, ubah) => data.catat('barang', { barang: [{ id: x, ubah }] })
      await pasang(roti, { resep: [{ sku: tepung, jumlah: 250000 }, { sku: telur, jumlah: 1500 }] })
      await pasang(paket, { resep: [{ sku: roti, jumlah: 1000 }, { sku: telur, jumlah: 2000 }] })
      const besok = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('sv')
      await usaha.produksi(roti, undefined, 10000, besok(3))
      hasil.buat = [stok('Tepung'), stok('Telur'), stok('Roti sobek'), data.stok.get(roti).modal / 1000]
      await usaha.produksi(roti, undefined, 4000, besok(1))
      tambah('Paket sarapan', 2000)
      const j = await bayar()
      hasil.paket = [stok('Roti sobek'), stok('Telur'), j.baris[0].modal]
      hasil.exp = (await usaha.daftarKedaluwarsa()).map((x) => [x.nama, x.sisa, x.hari])
      await aksi.sesuaikanStok('kedaluwarsa', [{ sku: roti, ubah: -2000 }])
      hasil.buang = [data.hari.susut, (await usaha.daftarKedaluwarsa()).map((x) => [x.sisa, x.hari])]
      return hasil
    })
    assert.deepEqual(r.buat, [2500, 25, 10, 6000])
    assert.deepEqual(r.paket, [12, 15, 20000])
    assert.deepEqual(r.exp, [['Roti sobek', 2000, 1], ['Roti sobek', 10000, 3]])
    assert.deepEqual(r.buang, [12000, [[10000, 3]]])
    await tutup(page, 'roti: produksi, paket mengurangi bahan, kedaluwarsa, buang')
  },

  async salon() {
    const page = await toko('salon', [['Potong rambut', 'Rambut', 50000, 0, null], ['Sampo', 'Produk', 40000, 25000, 10]])
    const r = await page.evaluate(async () => {
      const hasil = {}
      await aksi.simpanPengguna(null, { nama: 'Budi', peran: 'petugas' })
      const budi = data.pengguna.find((p) => p.nama === 'Budi').id
      const modul = [...data.setelan.modul, 'poin', 'promo']
      await aksi.aturSetelan({ modul, poin: { per: 10000, nilai: 1000 }, promo: [{ id: 'x', nama: 'Sampo hemat', jenis: 'persen', nilai: 1000, barang: [id('Sampo')] }] })
      const rini = await aksi.simpanPelanggan(null, { nama: 'Rini', member: true })
      tambah('Potong rambut'), tambah('Sampo')
      kasir.idPelanggan = rini
      kasir.bukaBayar()
      hasil.tanya = kasir.lembar
      kasir.petugas = budi
      const j = await bayar()
      hasil.jual = [j.total, j.baris[1].promo, j.baris[0].komisi, j.baris[1].komisi, j.poin, data.saldo.get(rini).poin]
      hasil.komisi = data.hari.petugas[budi]
      kasir.transaksiBaru()
      tambah('Potong rambut')
      kasir.idPelanggan = rini
      kasir.petugas = null
      kasir.pakaiPoin = true
      const k = await bayar('qris')
      hasil.poin = [k.bayar, k.poin, data.saldo.get(rini).poin]
      return hasil
    })
    assert.deepEqual(r.tanya, { jenis: 'petugas', lanjut: true })
    assert.deepEqual(r.jual, [86000, 'Sampo hemat', 15000, undefined, { dapat: 8, pakai: 0 }, 8])
    assert.deepEqual(r.komisi, [2, 86000, 15000])
    assert.deepEqual(r.poin, [[{ metode: 'poin', nilai: 8000 }, { metode: 'qris', nilai: 42000 }], { dapat: 4, pakai: 8 }, 4])
    await tutup(page, 'salon: petugas, komisi, promo, poin')
  },

  async grosir() {
    const page = await toko('grosir', [['Gula', 'Sembako', 17000, 15000, 10, { timbang: true, satuan: 'kg', barcode: ['42'] }], ['Mi', 'Sembako', 3500, 0, 0]])
    const r = await page.evaluate(async () => {
      const hasil = {}
      const maju = await usaha.simpanPemasok(null, { nama: 'CV Maju', telepon: '081' })
      await aksi.terimaBarang([{ sku: id('Mi'), jumlah: 80000, biaya: 232000 }], { pemasok: 'CV Maju', idPemasok: maju, utang: 232000, tempo: '2026-12-30' })
      await aksi.terimaBarang([{ sku: id('Mi'), jumlah: 40000, biaya: 120000 }], { pemasok: 'CV Maju', idPemasok: maju, utang: 100000, tempo: '2027-01-15' })
      await usaha.bayarUtang(maju, 250000, 'transfer')
      hasil.utang = [data.saldo.get(maju).utang, (await usaha.jatuhTempo()).map((t) => [t.pemasok.nama, t.sisa, t.tempo]), await laci(), data.stok.get(id('Mi')).beli.harga]
      hasil.lebih = await usaha.bayarUtang(maju, 999999, 'tunai').catch((e) => e.message)
      await aksi.catatKas(-150000, 'Listrik', 'listrik', 'transfer')
      hasil.kas = [await laci(), data.hari.kas]
      kasir.pindai('2000042012502')
      hasil.label = [kasir.keranjang[0].jumlah, kasir.total]

      // Cabang kedua.
      kasir.kosongkan()
      const c2 = await usaha.simpanCabang({ nama: 'Pasar Baru', alamat: 'Jl. Baru 1' })
      await usaha.kirimCabang(c2, [{ sku: id('Mi'), jumlah: 30000 }])
      hasil.kirim = [stok('Mi'), (await usaha.stokCabang(id('Mi'))).map((s) => [s.cabang.nama, s.jumlah])]
      tambah('Mi', 10000)
      await bayar()
      hasil.tahan = await usaha.pakaiCabang(c2).catch((e) => e.message)
      await aksi.tutupShift(await laci())
      kasir.transaksiBaru()
      await usaha.pakaiCabang(c2)
      await aksi.bukaShift(0)
      tambah('Mi', 5000)
      await bayar()
      const t = data.tgl
      hasil.cabang = [stok('Mi'), data.stok.get(id('Mi')).modal / 1000, (await aksi.laporan(t, t)).total.total, (await aksi.laporan(t, t, '')).total.total, aksi.setelanCabang().alamat]
      hasil.saran = usaha.saranSekarang().length
      hasil.janggal = (await usaha.tandaJanggal(t, t)).length
      return hasil
    })
    assert.deepEqual(r.utang, [82000, [['CV Maju', 82000, '2027-01-15']], 100000, 3000])
    assert.match(r.lebih, /sebesar utangnya/)
    assert.deepEqual(r.kas, [100000, { listrik: -150000 }])
    assert.deepEqual(r.label, [1250, 21300])
    assert.deepEqual(r.kirim, [90, [['Pusat', 90000], ['Pasar Baru', 30000]]])
    assert.match(r.tahan, /Tutup shift/)
    assert.deepEqual(r.cabang, [25, 2933.333, 17500, 52500, 'Jl. Baru 1'])
    await tutup(page, 'grosir: pemasok tempo, kas dari rekening, label timbangan, dua cabang')
  },
}

try {
  // Tiap toko memakai profil browser sendiri, jadi aman dijalankan bersamaan.
  const hasil = await Promise.allSettled(Object.entries(uji).filter(([nama]) => !process.argv[2] || process.argv.includes(nama)).map(([, f]) => f()))
  for (const h of hasil) if (h.status === 'rejected') console.error(h.reason)
  if (hasil.some((h) => h.status === 'rejected')) process.exitCode = 1
  else console.log('Semua lulus.')
} finally {
  await chrome.close()
  await server.close()
  rmSync(cacheDir, { recursive: true, force: true })
}
