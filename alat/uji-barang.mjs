/**
 * Menguji layar Barang dan Stok di Chrome.
 *   node alat/uji-barang.mjs                 semua bagian
 *   node alat/uji-barang.mjs alur stok       bagian tertentu: alur, impor, stok, tata
 *   FOTO=folder node alat/uji-barang.mjs tata   menyimpan foto layarnya juga
 */
import { siapkan } from './bantu-uji.mjs'

const bagian = process.argv.slice(2)
const pakai = (b) => !bagian.length || bagian.includes(b)
const uji = await siapkan({ batas: 170_000 })
let gagal = 0
const cek = (nama, ya, rinci = '') => {
  if (!ya) gagal++
  console.log(`${ya ? 'ok    ' : 'GAGAL '} ${nama}${rinci !== '' ? `  (${rinci})` : ''}`)
}
const buka = async (page, layar) => {
  await page.evaluate((l) => manki.kasir.pindah(l), layar)
  await page.getByRole('navigation', { name: 'Layar' }).first().waitFor()
}
const barangnya = (page, nama) => page.evaluate((n) => { const b = manki.data.barang.find((b) => b.nama === n); return b && { ...b, stok: manki.data.semuaSku(b).map((s) => manki.data.stok.get(s) ?? null) } }, nama)
const bagianStok = (page, nama) => page.getByRole('navigation', { name: 'Bagian stok' }).getByRole('button', { name: nama }).click()
const tunggu = (page, f, arg) => page.waitForFunction(f, arg, { polling: 30, timeout: 8000 })
const bersih = (page, nama) => cek(`${nama}: tidak ada galat di konsol`, !page.salah.length, page.salah.join(' | '))
async function babak(nama, kerja) {
  if (!pakai(nama)) return
  const mulai = Date.now()
  try {
    await kerja()
  } catch (e) {
    cek(`${nama} berjalan sampai selesai`, false, e.message.split('\n').slice(0, 3).join(' '))
  }
  console.log(`       ${nama}: ${((Date.now() - mulai) / 1000).toFixed(1)} detik`)
}

// ---------- barang satu per satu ----------

await babak('alur', async () => {
  const { page: p } = await uji.toko({})
  p.setDefaultTimeout(6000)
  await p.evaluate(() => manki.aksi.aturSetelan({ modul: [...new Set([...manki.data.setelan.modul, 'stok', 'satuan', 'grosir', 'varian', 'member', 'pilihan'])] }))
  await buka(p, 'barang')
  const panel = p.locator('section.panel')
  const baru = async (nama, harga) => {
    await p.getByRole('button', { name: 'Barang baru' }).click()
    await panel.getByLabel('Nama', { exact: true }).fill(nama)
    await panel.getByLabel('Harga jual', { exact: true }).first().fill(harga)
  }
  /** Daftarnya hanya membuat baris yang terlihat, jadi dicari dulu. */
  const pilih = async (nama) => {
    await p.getByRole('textbox', { name: 'Cari barang' }).fill(nama)
    await p.getByRole('button', { name: new RegExp(`^${nama}`) }).click()
    await p.getByRole('textbox', { name: 'Cari barang' }).fill('')
  }
  const simpan = async (nama) => {
    await panel.getByRole('button', { name: 'Simpan', exact: true }).click()
    await tunggu(p, (n) => manki.data.barang.some((b) => b.nama === n), nama)
  }

  await baru('Sirup Marjan', '24500')
  await p.keyboard.press('Enter')
  await tunggu(p, () => manki.data.barang.some((b) => b.nama === 'Sirup Marjan'))
  cek('barang sederhana: nama, harga, Enter', (await barangnya(p, 'Sirup Marjan')).harga === 24500)

  await baru('Kopi susu sachet', '2000')
  await panel.getByLabel('Harga modal').fill('1500')
  await panel.getByLabel('Satuan', { exact: true }).selectOption({ label: 'Satuan lain...' })
  await panel.getByLabel('Satuan', { exact: true }).fill('sachet')
  await panel.getByRole('button', { name: /^Banyak satuan/ }).click()
  await panel.getByRole('button', { name: 'Tambah satuan' }).click()
  const dus = panel.locator('.satu')
  await dus.getByLabel('Nama satuan').fill('Dus')
  await dus.getByLabel('Isinya').fill('40')
  await dus.getByLabel('Harga jual').fill('72000')
  cek('harga per satuan dasar terlihat', (await dus.innerText()).includes('Rp1.800 per sachet, lebih murah Rp200'))
  await panel.getByRole('button', { name: /^Harga bertingkat/ }).click()
  await panel.getByRole('button', { name: 'Tambah tingkat' }).click()
  await panel.getByLabel('Beli mulai').fill('10')
  await panel.getByLabel('Harga per sachet').fill('1900')
  await simpan('Kopi susu sachet')
  const kopi = await barangnya(p, 'Kopi susu sachet')
  cek('dus dan harga bertingkat tersimpan', kopi.satuan === 'sachet' && kopi.satuanLain[0].isi === 40000 && kopi.satuanLain[0].harga === 72000 && kopi.grosir[0].mulai === 10000 && kopi.grosir[0].harga === 1900 && kopi.stok[0].modal === 1500000)

  await baru('Kemeja flanel', '120000')
  await panel.getByLabel('Harga modal').fill('80000')
  await panel.getByRole('button', { name: /^Varian/ }).click()
  await panel.getByLabel('Pilihan pertama').fill('M, L')
  await panel.getByLabel('Pilihan kedua').fill('Hitam, Putih')
  await panel.getByRole('button', { name: 'Buat 4 varian' }).click()
  await panel.getByLabel('Stok awal M / Hitam').fill('5')
  await simpan('Kemeja flanel')
  const kemeja = await barangnya(p, 'Kemeja flanel')
  cek('varian 2x2 dengan stok dan modalnya', kemeja.varian.map((v) => v.nama).join() === 'M / Hitam,M / Putih,L / Hitam,L / Putih' && kemeja.stok[0].jumlah === 5000 && kemeja.stok.every((s) => s.modal === 80_000_000), kemeja.varian.length + ' varian')

  const png = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 1200 }), g = c.getContext('2d')
    for (let i = 0; i < 400; i++) (g.fillStyle = `hsl(${i * 37} 70% 50%)`), g.fillRect((i * 97) % 1600, (i * 53) % 1200, 220, 160)
    return c.toDataURL('image/png').split(',')[1]
  })
  await pilih('Kemeja flanel')
  await panel.locator('[data-foto]').setInputFiles({ name: 'kemeja.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await panel.getByAltText(/^Foto/).waitFor()
  await panel.getByRole('button', { name: 'Simpan', exact: true }).click()
  await tunggu(p, () => manki.data.barang.find((b) => b.nama === 'Kemeja flanel').foto)
  const foto = await p.evaluate(async () => {
    const isi = await manki.db.ambil('foto', manki.data.barang.find((b) => b.nama === 'Kemeja flanel').foto)
    const g = await createImageBitmap(await (await fetch(isi)).blob())
    return { jenis: isi.slice(5, 15), sisi: Math.max(g.width, g.height), kb: Math.round((isi.length * 0.75) / 1024) }
  })
  cek('foto diperkecil', foto.jenis === 'image/webp' && foto.sisi <= 320 && foto.kb <= 26, `${foto.sisi} px, ${foto.kb} KB`)

  await pilih('Sirup Marjan')
  await panel.getByLabel('Barcode', { exact: true }).fill('8991001201235')
  await p.keyboard.press('Enter')
  cek('barcode dobel ditolak dengan nama pemiliknya', (await panel.getByRole('alert').first().innerText()).includes('Minyak goreng'))
  await panel.getByLabel('Barcode', { exact: true }).fill('')

  // Perangkat lain mengubah kolom yang sama barangnya selagi isian terbuka.
  await p.evaluate(() => {
    const id = manki.data.barang.find((b) => b.nama === 'Sirup Marjan').id
    return manki.data.catat('barang', { barang: [{ id, ubah: { harga: 26000, garansi: 30, resep: [{ sku: 'x', jumlah: 500 }] } }] })
  })
  await panel.getByLabel('Nama', { exact: true }).fill('Sirup Marjan Melon')
  await simpan('Sirup Marjan Melon')
  const sirup = await barangnya(p, 'Sirup Marjan Melon')
  cek('kolom yang tidak disentuh dan tidak dikenal tidak terbuang', sirup.harga === 26000 && sirup.garansi === 30 && sirup.resep?.length === 1)

  await panel.getByLabel('Harga jual', { exact: true }).fill('27000')
  await p.getByRole('button', { name: /^Beras ramos/ }).click()
  await p.getByRole('button', { name: 'Lanjut mengisi' }).click()
  cek('perubahan yang belum disimpan ditanya dulu', (await panel.getByLabel('Harga jual', { exact: true }).inputValue()) === '27.000')
  await p.evaluate(() => manki.kasir.pindah('jual'))
  await p.getByRole('button', { name: 'Buang perubahan' }).click()
  await tunggu(p, () => manki.kasir.layar === 'jual')
  cek('pindah layar ditahan sampai dijawab', (await barangnya(p, 'Sirup Marjan Melon')).harga === 26000)

  await p.evaluate(() => manki.kasir.bukaBarang({ barcode: '777000111222' }))
  await panel.getByLabel('Nama', { exact: true }).fill('Barang dari kasir')
  await p.evaluate(() => manki.kasir.terimaKode('777000111333'))
  await simpan('Barang dari kasir')
  cek('barang baru dari barcode asing, scan kedua ikut masuk', (await barangnya(p, 'Barang dari kasir')).barcode?.join() === '777000111222,777000111333')
  await p.evaluate(() => manki.kasir.terimaKode('8991001100099'))
  cek('scan barang yang dikenal membukanya', (await panel.getByLabel('Nama', { exact: true }).inputValue()) === 'Mi goreng')

  await pilih('Kaos polos')
  const kaos = await barangnya(p, 'Kaos polos')
  await panel.getByRole('button', { name: /^Sesuaikan stok/ }).click()
  await p.getByRole('dialog').getByLabel('Varian').selectOption({ index: 1 })
  await p.getByRole('dialog').getByRole('button', { name: 'Betulkan' }).click()
  await p.getByLabel('Stok yang benar').fill('9')
  await p.keyboard.press('Enter')
  await tunggu(p, (id) => manki.data.stok.get(id).jumlah === 9000, `${kaos.id}:${kaos.varian[1].id}`)
  cek('stok satu varian dibetulkan dari isian barang', true)

  await pilih('Garam')
  await panel.getByRole('button', { name: 'Nonaktifkan' }).click()
  await tunggu(p, () => manki.data.barang.find((b) => b.nama === 'Garam').nonaktif)
  await p.getByRole('button', { name: 'Kembalikan' }).click()
  await tunggu(p, () => !manki.data.barang.find((b) => b.nama === 'Garam').nonaktif)
  cek('nonaktifkan lalu kembalikan', true)

  await p.getByRole('button', { name: 'Kelola barang' }).click()
  await p.getByRole('button', { name: /^Kategori/ }).click()
  await panel.getByRole('button', { name: /^Bumbu/ }).click()
  await panel.getByRole('button', { name: 'Pindahkan barangnya, lalu hapus' }).click()
  await tunggu(p, () => !manki.data.setelan.kategori.some((k) => k.nama === 'Bumbu'))
  await panel.getByLabel('Kategori baru').fill('Alat tulis')
  await p.keyboard.press('Enter')
  await tunggu(p, () => manki.data.setelan.kategori.at(-1).nama === 'Alat tulis')
  cek('kategori dihapus, barangnya pindah', await p.evaluate(() => manki.data.barang.every((b) => manki.data.kategorinya(b.kategori))))

  await p.getByRole('button', { name: 'Kelola barang' }).click()
  await p.getByRole('button', { name: /^Label harga/ }).click()
  await p.getByRole('button', { name: 'Satu tiap barang' }).click()
  const halaman = p.waitForFunction(() => document.querySelector('iframe')?.srcdoc?.match(/class="label"/g)?.length, null, { timeout: 5000 })
  await p.getByRole('button', { name: 'Cetak label' }).click()
  cek('label dicetak lewat iframe', (await (await halaman).jsonValue()) >= 20, `${await (await halaman).jsonValue()} label`)
  bersih(p, 'alur')
  await p.context().close()
})

// ---------- impor dan ekspor ----------

const tempel = (page, teks) =>
  page.evaluate((t) => {
    const isi = new DataTransfer()
    isi.setData('text/plain', t)
    document.querySelector('textarea').dispatchEvent(new ClipboardEvent('paste', { clipboardData: isi, bubbles: true, cancelable: true }))
  }, teks)
const bukaImpor = async (page) => {
  await buka(page, 'barang')
  await page.getByRole('button', { name: 'Kelola barang' }).click()
  await page.getByRole('button', { name: /^Impor barang/ }).click()
  await page.locator('textarea').waitFor()
}
const hasilImpor = async (page) => (await page.getByRole('group', { name: 'Hasil pemeriksaan' }).innerText()).replace(/\s+/g, ' ')
const simpanImpor = async (page) => {
  await page.getByRole('button', { name: 'Simpan semua' }).click()
  await page.getByRole('button', { name: 'Kelola barang' }).waitFor({ timeout: 60_000 })
}

await babak('impor', async () => {
  const { page: p } = await uji.toko({ hari: 3 })
  p.setDefaultTimeout(6000)
  await bukaImpor(p)
  await tempel(p, [
    'Nama Barang\tHarga Jual\tHarga Beli\tStok\tKategori\tSatuan\tKode',
    'Spidol hitam\t8.500\t6000\t24\tAlat tulis\tpcs\t899700000001',
    'Buku tulis\tRp 5.000\t3.800\t40\tAlat tulis\tpcs\t',
    'Garam\t3500\t\t\t\t\t',
    'Minyak goreng 1 liter\t19000\t\t\t\t\t8991001201235',
    'Penghapus\tseribu\t\t\t\t\t',
    '\t5000\t\t\t\t\t',
  ].join('\n'))
  cek('tempelan dari Excel dikenali kolomnya', (await hasilImpor(p)) === 'Barang baru 2 Diperbarui 2 Bermasalah 2', await hasilImpor(p))
  await p.getByRole('button', { name: /^Bermasalah/ }).click()
  const salah = (await p.locator('.baris').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).join(' | ')
  cek('yang bermasalah menyebut baris dan sebabnya', salah.includes('6 Harga "seribu" bukan angka') && salah.includes('7 Nama kosong'), salah)
  await simpanImpor(p)
  const [spidol, garam, minyak] = [await barangnya(p, 'Spidol hitam'), await barangnya(p, 'Garam'), await barangnya(p, 'Minyak goreng 1 liter')]
  cek('barang baru, stok, modal, dan kategorinya', spidol.harga === 8500 && spidol.stok[0].jumlah === 24000 && spidol.stok[0].modal === 6_000_000 && (await p.evaluate((k) => manki.data.kategorinya(k), spidol.kategori)) === 'Alat tulis')
  cek('yang sudah ada diperbarui, bukan digandakan', garam.harga === 3500 && garam.stok[0].jumlah > 0 && minyak.harga === 19000 && !(await barangnya(p, 'Minyak goreng')))

  const ekspor = await p.evaluate(async () => (await import('/src/aplikasi/impor.ts')).berkasBarang().text())
  await bukaImpor(p)
  await p.locator('[data-berkas]').setInputFiles({ name: 'barang.csv', mimeType: 'text/csv', buffer: Buffer.from(ekspor) })
  await p.getByRole('group', { name: 'Hasil pemeriksaan' }).waitFor()
  cek('hasil ekspor diimpor lagi tanpa perubahan', (await hasilImpor(p)) === 'Barang baru 0 Diperbarui 0 Bermasalah 0', await hasilImpor(p))
  await p.locator('.tutup, header button').first().click()
  await p.locator('[data-berkas]').setInputFiles({ name: 'barang.xlsx', mimeType: 'application/zip', buffer: Buffer.from('PK\x03\x04') })
  cek('berkas .xlsx dijelaskan', (await p.getByRole('alert').innerText()).includes('Simpan Sebagai'))
  bersih(p, 'impor')
  await p.context().close()

  const { page: q } = await uji.toko({})
  await bukaImpor(q)
  const banyak = ['Nama\tHarga\tModal\tStok\tKategori\tBarcode', ...Array.from({ length: 10_000 }, (_, i) => `Barang impor ${i}\t${1000 + (i % 300) * 100}\t${800 + (i % 300) * 90}\t${i % 80}\tRak ${i % 12}\t${8980000000000 + i}`)].join('\n')
  const baca = Date.now()
  await tempel(q, banyak)
  await q.getByRole('group', { name: 'Hasil pemeriksaan' }).waitFor()
  cek('10.000 baris dibaca dan diperiksa', (await hasilImpor(q)).startsWith('Barang baru 10.000'), `${Date.now() - baca} ms`)
  await q.evaluate(() => {
    window.jeda = []
    let lalu = performance.now()
    const catat = (t) => (jeda.push(t - lalu), (lalu = t), requestAnimationFrame(catat))
    requestAnimationFrame(catat)
  })
  const tulis = Date.now()
  await simpanImpor(q)
  const lama = Date.now() - tulis
  const beku = await q.evaluate(() => Math.round(Math.max(...jeda.slice(1))))
  cek('10.000 barang tersimpan', await q.evaluate(() => manki.data.barang.filter((b) => b.nama.startsWith('Barang impor')).length === 10_000), `${(lama / 1000).toFixed(1)} detik`)
  cek('layar tidak membeku selama impor', beku < 400, `jeda gambar terpanjang ${beku} ms`)
  await q.getByRole('textbox', { name: 'Cari barang' }).fill('impor 9999')
  await q.getByRole('button', { name: /^Barang impor 9999/ }).waitFor()
  await q.evaluate(() => (jeda.length = 0))
  await q.getByRole('textbox', { name: 'Cari barang' }).fill('')
  await q.keyboard.type('impor 77', { delay: 60 })
  const cari = await q.evaluate(() => Math.round(Math.max(...jeda)))
  await buka(q, 'stok')
  await bagianStok(q, 'Opname')
  await q.getByRole('textbox', { name: 'Cari barang yang mau dihitung' }).fill('impor 9999')
  await q.getByLabel('Hitungan Barang impor 9999').fill('12')
  cek('dengan 10.000 barang, cari dan opname tetap ringan', cari < 120 && (await q.locator('.beda, .pas').count()) >= 1, `jeda terpanjang saat mengetik ${cari} ms`)
  bersih(q, 'impor 10.000')
  await q.context().close()
})

// ---------- stok ----------

await babak('stok', async () => {
  let { page: p, konteks } = await uji.toko({ hari: 5 })
  p.setDefaultTimeout(6000)
  const muatUlang = async () => {
    await p.waitForTimeout(250)
    await p.close()
    ;({ page: p } = await uji.toko({ konteks }))
    p.setDefaultTimeout(6000)
    await buka(p, 'stok')
  }
  const scan = (kode) => p.evaluate((k) => manki.kasir.terimaKode(k), kode)

  await buka(p, 'stok')
  await bagianStok(p, 'Terima')
  const cari = p.getByRole('textbox', { name: 'Cari barang yang datang' })
  await cari.fill('minyak')
  await p.keyboard.press('Enter')
  const minyak = p.locator('li', { hasText: 'Minyak goreng' })
  await minyak.getByLabel('Jumlah').fill('10')
  await p.keyboard.press('Enter')
  await p.keyboard.type('20000')
  const dulu = await barangnya(p, 'Minyak goreng')
  cek('harga beli naik ditandai', (await minyak.innerText()).includes('Harga beli naik 20%'), (await minyak.locator('.naik > p').innerText()).trim())
  await minyak.getByRole('button', { name: /^Jadikan/ }).click()
  await scan('8991001100099')
  await scan('8991001100099')
  await scan('000111222333')
  cek('barcode asing ditawarkan jadi barang baru', await p.getByRole('button', { name: 'Tambah barang' }).isVisible())
  await p.getByLabel('Pemasok').fill('Toko Agung')
  await muatUlang()
  cek('isian terima barang selamat dari tutup paksa', (await p.getByLabel('Pemasok').inputValue()) === 'Toko Agung' && (await p.locator('li', { hasText: 'Mi goreng' }).getByLabel('Jumlah').inputValue()) === '2')
  const mi = await barangnya(p, 'Mi goreng')
  await p.getByRole('button', { name: 'Masukkan ke stok' }).click()
  await p.getByText('Barang apa yang datang?').waitFor()
  const kini = await barangnya(p, 'Minyak goreng')
  const s = dulu.stok[0], rata = Math.round((Math.max(0, s.jumlah) * s.modal + 200_000 * 1_000_000) / (Math.max(0, s.jumlah) + 10_000))
  cek('stok bertambah dan modalnya jadi rata-rata', kini.stok[0].jumlah === s.jumlah + 10_000 && Math.abs(kini.stok[0].modal - rata) <= 1, `Rp${s.modal / 1000} jadi Rp${Math.round(kini.stok[0].modal / 1000)}`)
  cek('harga jual ikut naik dalam simpanan yang sama', kini.harga === 22500, kini.harga)
  cek('dua dus lewat scan jadi 80 bungkus', (await barangnya(p, 'Mi goreng')).stok[0].jumlah === mi.stok[0].jumlah + 80_000)
  cek('drafnya bersih', !(await p.evaluate(() => manki.data.lokal.draf?.terima?.baris?.length)))

  await bagianStok(p, 'Opname')
  const [garam, gula] = [await barangnya(p, 'Garam'), await barangnya(p, 'Gula pasir')]
  const hitung = (nama) => p.getByLabel(`Hitungan ${nama}`)
  cek('stok sistem tersembunyi sebelum dihitung', !(await p.locator('.baris').first().innerText()).includes('catatan'))
  await p.getByRole('button', { name: /^Belum/ }).click()
  await p.locator('.baris input').first().fill('5')
  const kedua = await p.locator('.baris input').nth(1).getAttribute('id')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(80)
  cek('Enter pindah ke barang berikutnya, yang sudah dihitung keluar dari Belum', await p.evaluate((id) => document.activeElement.id === id && document.querySelector('.baris input').id === id, kedua))
  await p.getByRole('button', { name: 'Hapus semua hitungan' }).click()
  await p.getByRole('button', { name: /^Semua\s*\d/ }).click()
  await p.getByRole('textbox', { name: 'Cari barang yang mau dihitung' }).fill('gula')
  await hitung('Gula pasir').fill(String(gula.stok[0].jumlah / 1000).replace('.', ','))
  await p.getByRole('textbox', { name: 'Cari barang yang mau dihitung' }).fill('garam')
  await hitung('Garam').fill(String(garam.stok[0].jumlah / 1000 - 3))
  await p.getByRole('textbox', { name: 'Cari barang yang mau dihitung' }).fill('')
  // Terjual sesudah dihitung: tidak boleh dianggap selisih.
  await p.evaluate((id) => manki.aksi.sesuaikanStok('dipakai', [{ sku: id, ubah: -1000 }]), garam.id)
  await muatUlang()
  cek('hitungan opname selamat dari tutup paksa', (await p.locator('aside').innerText()).includes('2 dihitung'))
  await p.getByRole('button', { name: 'Simpan opname' }).click()
  await tunggu(p, () => !manki.data.lokal.draf?.opname)
  cek('opname membetulkan yang selisih saja', (await barangnya(p, 'Garam')).stok[0].jumlah === garam.stok[0].jumlah - 4000 && (await barangnya(p, 'Gula pasir')).stok[0].jumlah === gula.stok[0].jumlah)

  await bagianStok(p, 'Sesuaikan')
  await p.getByRole('textbox', { name: 'Cari barangnya' }).fill('kaos polos xl')
  await p.keyboard.press('Enter')
  const xl = await barangnya(p, 'Kaos polos')
  await p.getByLabel('Berapa yang rusak').fill('1')
  await p.keyboard.press('Enter')
  await tunggu(p, (n) => manki.data.stok.get(manki.data.semuaSku(manki.data.barang.find((b) => b.nama === 'Kaos polos'))[2]).jumlah === n - 1000, xl.stok[2].jumlah)
  cek('penyesuaian satu varian', true)

  await bagianStok(p, 'Menipis')
  const air = await barangnya(p, 'Air mineral')
  await p.evaluate(({ id, stok }) => manki.aksi.sesuaikanStok('hilang', [{ sku: id, ubah: 2000 - stok[0].jumlah }]), air)
  cek('usul belanja sampai dua kali batas stok', Number(await p.getByLabel('Beli Air mineral').inputValue()) >= 22, `${await p.getByLabel('Beli Air mineral').inputValue()} botol`)
  await p.locator('footer').getByRole('button', { name: 'Terima barang' }).click()
  await p.getByRole('button', { name: 'Masukkan ke stok' }).waitFor()
  cek('daftar belanja jadi isian terima barang', (await p.locator('li').count()) > 0, `${await p.locator('li').count()} barang`)

  await bagianStok(p, 'Riwayat')
  const baris = p.locator('button', { hasText: 'Kaos polos XL' }).first()
  cek('riwayat menyebut sebab dan sisanya', (await baris.innerText()).includes('Rusak') && (await baris.innerText()).includes('sisa 3'), (await baris.innerText()).replace(/\s+/g, ' '))
  await baris.click()
  await p.locator('section.panel li').first().waitFor()
  const asal = (await barangnya(p, 'Garam')).stok[0].jumlah / 1000
  await p.evaluate(async ([garam, gula]) => {
    const { data } = manki
    await data.catat('stok', { alasan: 'produksi', baris: [{ sku: gula, ubah: 1000 }, { sku: garam, ubah: -2000 }] })
    await data.catat('pindah', { ke: 'c2', baris: [{ sku: garam, jumlah: 1000, modal: 0 }, { sku: garam, jumlah: 2000, modal: 0, exp: '2027-01-01' }] })
    const jual = { nomor: 'UJI-1', kotor: 0, potongan: 0, layanan: 0, pajak: 0, bulat: 0, total: 0, modal: 0, bayar: [] }
    await data.catat('jual', { ...jual, baris: [{ sku: gula, nama: 'Es teh', jumlah: 1000, isi: 1000, harga: 0, total: 0, pajak: 0, modal: 0, lacak: false, bahan: [{ sku: garam, jumlah: 500, modal: 0 }] }] })
  }, [garam.id, gula.id])
  await p.locator('button', { hasText: 'struk UJI-1' }).waitFor()
  const garamnya = (await p.locator('.gulir button', { hasText: 'Garam' }).allInnerTexts()).slice(0, 3).map((t) => t.replace(/\s+/g, ' '))
  const sisa = (n) => `sisa ${n.toLocaleString('id-ID')}`
  cek('riwayat menghitung bahan, kiriman cabang, dan produksi',
    garamnya[0].includes('Terpakai jadi bahan') && garamnya[0].endsWith(sisa(asal - 5.5)) &&
    garamnya[1].includes('Dikirim') && garamnya[1].endsWith(sisa(asal - 5)) && garamnya[2].endsWith(sisa(asal - 2)), garamnya.join(' | '))
  bersih(p, 'stok')
  await p.context().close()

  const { page: k } = await uji.toko({ kasir2: true, hari: 2 })
  k.setDefaultTimeout(6000)
  await k.evaluate(async () => manki.aksi.masuk(manki.data.pengguna.find((x) => x.nama === 'Rina').id, '1111'))
  await buka(k, 'barang')
  await k.getByRole('button', { name: /^Beras ramos/ }).click()
  const layar = await k.locator('body').innerText()
  cek('kasir tidak melihat modal dan tidak bisa langsung mengubah', !/modal|untung/i.test(layar) && (await k.getByLabel('Harga jual').count()) === 0)
  await k.getByRole('button', { name: 'Ubah barang' }).click()
  await k.getByText(/PIN/).first().waitFor()
  cek('mengubah barang minta PIN atasan', true)
  await k.keyboard.press('Escape')
  await buka(k, 'stok')
  await bagianStok(k, 'Terima')
  await k.getByRole('textbox', { name: 'Cari barang yang datang' }).fill('beras')
  await k.keyboard.press('Enter')
  cek('kasir menerima barang tanpa kolom harga', (await k.getByLabel(/Harga (beli )?per|Total/).count()) === 0)
  bersih(k, 'kasir')
  await k.context().close()
})

// ---------- tata letak ----------

const UKURAN = { kecil: [360, 740], hp: [390, 844], tablet: [820, 1180], pc: [1440, 900] }
await babak('tata', async () => {
  await Promise.all(Object.entries(UKURAN).map(async ([ukuran, [lebar, tinggi]]) => {
    const { page: p } = await uji.toko({ lebar, tinggi, sentuh: lebar < 1100, hari: 14 })
    p.setDefaultTimeout(8000)
    const temuan = []
    let gelap = false
    const periksa = async (nama) => {
      for (gelap of [false, true]) {
        await p.emulateMedia({ colorScheme: gelap ? 'dark' : 'light', reducedMotion: 'reduce' })
        await p.waitForTimeout(60)
        if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/${nama}-${ukuran}${gelap ? '-gelap' : ''}.png`, scale: 'css' })
      }
      await p.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
      temuan.push(...(await p.evaluate((nama) => {
        const salah = [], tampak = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert], .hanya-pembaca')
        if (document.documentElement.scrollWidth > innerWidth) salah.push(`${nama}: halaman bergeser ke samping`)
        for (const e of document.querySelectorAll('.gulir, aside, section, footer, li, .baris, .kaki')) if (tampak(e) && e.scrollWidth > e.clientWidth + 1) salah.push(`${nama}: isi ${e.className || e.tagName} lebih lebar dari tempatnya`)
        if (matchMedia('(pointer: coarse)').matches)
          for (const e of document.querySelectorAll('button, select, input, textarea')) {
            if (!tampak(e)) continue
            const { width: w, height: h } = e.getBoundingClientRect()
            if (w && (w < 43.5 || h < 43.5)) salah.push(`${nama}: ${e.tagName} "${(e.ariaLabel || e.innerText || e.placeholder || '').slice(0, 20)}" ${Math.round(w)}x${Math.round(h)}`)
          }
        return [...new Set(salah)]
      }, nama)))
    }
    await buka(p, 'barang')
    await periksa('daftar')
    await p.evaluate(() => manki.aksi.aturSetelan({ modul: [...new Set([...manki.data.setelan.modul, 'grosir', 'varian', 'member', 'pilihan'])] }))
    await p.getByRole('button', { name: /^Mi goreng/ }).click()
    for (const lipat of ['Banyak satuan', 'Varian', 'Pilihan dan topping']) await p.getByRole('button', { name: new RegExp(`^${lipat}`) }).click()
    await p.getByLabel('Harga modal', { exact: true }).first().fill('12450000')
    await periksa('isian')
    await p.evaluate(() => manki.kasir.pindah('stok'))
    await p.getByRole('button', { name: 'Buang perubahan' }).waitFor()
    await periksa('tanya')
    await p.getByRole('button', { name: 'Buang perubahan' }).click()
    await p.getByRole('navigation', { name: 'Bagian stok' }).waitFor()
    await periksa('menipis')
    await p.evaluate(() => {
      const id = (n) => manki.data.barang.find((b) => b.nama.startsWith(n)).id
      const dus = manki.data.barangnya(id('Mi goreng')).satuanLain[0].id
      return manki.data.aturLokal({ draf: {
        terima: { pemasok: 'CV Sumber Rejeki', catatan: '', baris: [{ sku: id('Mi goreng'), satuan: dus, jumlah: 12000, harga: 128000 }, { sku: id('Wafer'), jumlah: 48000 }, { sku: id('Beras'), jumlah: 950000, total: 12450000 }] },
        opname: { kategori: '', catatan: '', isi: { [id('Garam')]: { sistem: 9000, hitung: 6000 }, [id('Wafer')]: { sistem: 47000, hitung: 47000 }, [id('Beras')]: { sistem: 37750, hitung: 31500 } } },
      } })
    })
    await bagianStok(p, 'Terima')
    if (lebar < 1240) await p.getByRole('button', { name: /^Mi goreng/ }).click()
    await periksa('terima')
    await bagianStok(p, 'Opname')
    await periksa('opname')
    await bagianStok(p, 'Sesuaikan')
    await p.getByRole('button', { name: /^Beras ramos/ }).click()
    await periksa('sesuaikan')
    if (lebar < 760) await p.getByRole('button', { name: 'Kembali ke daftar' }).click()
    await bagianStok(p, 'Riwayat')
    await p.locator('h3').first().waitFor()
    await periksa('riwayat')
    await bukaImpor(p)
    await periksa('impor')
    await tempel(p, 'Nama\tHarga\tStok\tKategori\nSpidol hitam permanen ujung bulat warna biru tua isi dua belas\t8500\t24\tAlat tulis\nGaram\t3500\t\t\nPenghapus\tseribu\t\t')
    await p.getByRole('group', { name: 'Hasil pemeriksaan' }).waitFor()
    await periksa('periksa')
    await buka(p, 'jual')
    await buka(p, 'barang')
    await p.getByRole('button', { name: 'Kelola barang' }).click()
    await periksa('kelola')
    await p.getByRole('button', { name: /^Label harga/ }).click()
    await p.getByRole('button', { name: 'Satu tiap barang' }).click()
    await periksa('label')
    cek(`tata letak ${lebar}x${tinggi}, terang dan gelap`, !temuan.length, temuan.slice(0, 12).join(' | '))
    bersih(p, `tata ${ukuran}`)
    await p.context().close()
  }))
})

await uji.selesai()
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus')
process.exit(gagal ? 1 : 0)
