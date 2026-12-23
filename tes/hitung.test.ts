import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bagiKembali, bulatkan, hitung, hitungRetur, modalRataRata, poinDapat, poinRetur, type BarisKeranjang } from '../src/inti/hitung.ts'
import type { Bayar, IsiJual, StatusJual } from '../src/inti/jenis.ts'
import { acakTetap, aturan, baris } from './bantu.ts'

const dus = { id: 'dus', nama: 'Dus', isi: 40_000, harga: 100_000 }

test('struk hitungan tangan: potongan baris, potongan struk, layanan, pajak', () => {
  // 2 x 18.000 = 36.000, potongan 10% = 3.600 -> 32.400
  // 1,25 kg x 14.500 = 18.125 -> subtotal 50.525
  // potongan struk 5.000 -> 45.525; layanan 5% = 2.276; pajak 11% dari 47.801 = 5.258
  const h = hitung(
    [
      baris({ id: 'a', harga: 18_000 }, { jumlah: 2000, potongan: { jenis: 'persen', nilai: 1000 } }),
      baris({ id: 'b', harga: 14_500, satuan: 'kg', timbang: true }, { jumlah: 1250 }),
    ],
    aturan({ potongan: { jenis: 'rupiah', nilai: 5000 }, layanan: 500, pajak: { cara: 'tambah', persen: 1100, nama: 'PPN' } }),
  )
  assert.equal(h.kotor, 54_125)
  assert.equal(h.subtotal, 50_525)
  assert.equal(h.potongan, 8_600)
  assert.equal(h.layanan, 2_276)
  assert.equal(h.pajak, 5_258)
  assert.equal(h.total, 53_059)
})

test('pajak yang sudah termasuk tidak menambah total', () => {
  const h = hitung([baris({ harga: 11_100 })], aturan({ pajak: { cara: 'termasuk', persen: 1100, nama: 'PPN' } }))
  assert.equal(h.total, 11_100)
  assert.equal(h.pajak, 1_100)
})

test('barang bebas pajak tidak kena pajak', () => {
  const h = hitung(
    [baris({ id: 'a', harga: 10_000 }), baris({ id: 'b', harga: 10_000, bebasPajak: true })],
    aturan({ pajak: { cara: 'tambah', persen: 1100, nama: 'PPN' } }),
  )
  assert.deepEqual(h.baris.map((b) => b.pajak), [1_100, 0])
})

test('harga: bertingkat, member, satuan lain, varian, pilihan', () => {
  const grosir = [{ mulai: 12_000, harga: 9_000 }, { mulai: 24_000, harga: 8_500 }]
  const harga = (b: BarisKeranjang[], member = false) => hitung(b, aturan({ member })).baris.map((x) => x.harga)
  assert.deepEqual(harga([baris({ grosir }, { jumlah: 11_000 })]), [10_000])
  assert.deepEqual(harga([baris({ grosir }, { jumlah: 12_000 })]), [9_000])
  assert.deepEqual(harga([baris({ grosir, hargaMember: 8_800 }, { jumlah: 12_000 })], true), [8_800])
  assert.deepEqual(harga([baris({ grosir, hargaMember: 8_800 }, { jumlah: 24_000 })], true), [8_500])
  // Dua ukuran baju berbeda dijumlahkan untuk harga grosir, dan selisih XL tetap ikut.
  const s = { id: 's', nama: 'S' }, xl = { id: 'xl', nama: 'XL', harga: 12_000 }
  assert.deepEqual(harga([baris({ grosir }, { jumlah: 6000, varian: s }), baris({ grosir }, { jumlah: 6000, varian: xl })]), [9_000, 11_000])
  // Satu dus isi 40 membuat bungkus eceran di struk yang sama ikut harga grosir.
  assert.deepEqual(harga([baris({ grosir }, { satuan: dus }), baris({ grosir })]), [100_000, 8_500])
  assert.deepEqual(harga([baris({}, { tambah: 3_000, pilihan: ['Besar'] })]), [13_000])
  assert.deepEqual(harga([baris({ grosir }, { jumlah: 24_000, harga: 7_000 })]), [7_000])
})

test('modal dan stok memakai satuan dasar', () => {
  const [b] = hitung([baris({}, { satuan: dus, jumlah: 2000 })], aturan({ modal: () => 2_300_000 })).baris
  assert.equal(b.modal, 184_000)
  assert.equal(b.satuan, 'Dus')
  assert.equal(b.isi, 40_000)
})

test('beli seharga uang tertentu tetap tepat', () => {
  const h = hitung([baris({ harga: 17_500, satuan: 'kg' }, { jumlah: 571, seharga: 10_000 })], aturan())
  assert.equal(h.total, 10_000)
})

test('pembulatan hanya untuk tunai', () => {
  const b = [baris({ harga: 18_125 })]
  const bulat = { kelipatan: 100, arah: 'dekat' } as const
  assert.equal(hitung(b, aturan({ bulat })).total, 18_100)
  assert.equal(hitung(b, aturan({ bulat, tunai: false })).total, 18_125)
  assert.equal(bulatkan(18_125, { kelipatan: 500, arah: 'atas' }), 375)
  assert.equal(bulatkan(18_125, { kelipatan: 500, arah: 'bawah' }), -125)
})

test('acak: jumlah baris selalu sama dengan total, dan retur dicicil habis tanpa sisa', () => {
  const a = acakTetap(7)
  for (let n = 0; n < 1500; n++) {
    const keranjang = Array.from({ length: a.bulat(1, 7) }, (_, i) =>
      baris(
        { id: `b${i}`, harga: a.bulat(1, 90_000), bebasPajak: a.angka() < 0.2 },
        {
          jumlah: a.angka() < 0.5 ? a.bulat(1, 9) * 1000 : a.bulat(1, 9999),
          tambah: a.pilih([0, 0, 2_500]),
          potongan: a.pilih([undefined, { jenis: 'persen', nilai: a.bulat(0, 10_000) }, { jenis: 'rupiah', nilai: a.bulat(0, 50_000) }]),
        },
      ),
    )
    const at = aturan({
      potongan: a.pilih([null, { jenis: 'persen', nilai: a.bulat(0, 10_000) }, { jenis: 'rupiah', nilai: a.bulat(0, 100_000) }]),
      layanan: a.pilih([0, 500, 1000]),
      pajak: { cara: a.pilih(['tanpa', 'tambah', 'termasuk']), persen: 1100, nama: 'PPN' },
      bulat: { kelipatan: a.pilih([0, 100, 500]), arah: a.pilih(['dekat', 'atas', 'bawah']) },
      modal: () => 3_333_333,
    })
    const h = hitung(keranjang, at)
    const jumlahkan = (f: (b: (typeof h.baris)[0]) => number) => h.baris.reduce((t, b) => t + f(b), 0)
    assert.equal(jumlahkan((b) => b.total) + h.bulat, h.total)
    assert.equal(h.kotor - h.potongan + h.layanan + (at.pajak.cara === 'tambah' ? h.pajak : 0) + h.bulat, h.total)
    assert.equal(jumlahkan((b) => b.pajak), h.pajak)
    assert.ok(h.total >= 0 && h.baris.every((b) => b.total >= 0))

    const jual: IsiJual = { nomor: 'A-1', ...h, bayar: [{ metode: 'tunai', nilai: h.total }] }
    const status: StatusJual = { retur: {}, nilai: 0, kali: 0, batal: false, cetak: 0 }
    let kembali = 0, modal = 0, putaran = 0
    while (jual.baris.some((b, i) => (status.retur[i] ?? 0) < b.jumlah)) {
      const r = hitungRetur(jual, status, jual.baris.map((b, i) => ({
        i, jumlah: putaran > 6 ? b.jumlah : a.bulat(0, b.jumlah), masukStok: true,
      })))
      for (const b of r.baris) status.retur[b.i] = (status.retur[b.i] ?? 0) + b.jumlah, (modal += b.modal)
      kembali += r.total
      putaran++
    }
    assert.equal(kembali, h.total)
    assert.equal(modal, jumlahkan((b) => b.modal))
  }
})

test('retur mengurangi utang struk itu dulu', () => {
  const jual = { bayar: [{ metode: 'tunai', nilai: 30_000 }, { metode: 'kasbon', nilai: 20_000 }] } as IsiJual
  const pertama = bagiKembali(jual, [], 25_000, 'tunai')
  assert.deepEqual(pertama, [{ metode: 'kasbon', nilai: 20_000 }, { metode: 'tunai', nilai: 5_000 }])
  assert.deepEqual(bagiKembali(jual, pertama, 5_000, 'transfer'), [{ metode: 'transfer', nilai: 5_000 }])
})

test('belanja yang dibayar poin tidak bisa diuangkan lewat retur', () => {
  const jual = { total: 100_000, bayar: [{ metode: 'poin', nilai: 20_000 }, { metode: 'tunai', nilai: 80_000 }], poin: { dapat: 8, pakai: 200 } } as IsiJual
  const sudah: Bayar[] = []
  const ambil = (total: number) => {
    const nilai = sudah.reduce((t, b) => t + b.nilai, 0)
    const kembali = bagiKembali(jual, sudah, total, 'tunai')
    const poin = poinRetur(jual, nilai, total, kembali)
    sudah.push(...kembali)
    return [kembali.map((b) => [b.metode, b.nilai]), poin]
  }
  assert.deepEqual(ambil(30_000), [[['tunai', 30_000]], { dapat: 2, pakai: 0 }])
  assert.deepEqual(ambil(60_000), [[['tunai', 50_000], ['poin', 10_000]], { dapat: 5, pakai: 100 }])
  assert.deepEqual(ambil(10_000), [[['poin', 10_000]], { dapat: 1, pakai: 100 }])
  assert.equal(poinDapat(57_000, 7_000, 10_000), 5)
  assert.equal(poinDapat(57_000, 7_000, 0), 0)
})

test('resep mengurangi bahan dan modalnya dari bahan', () => {
  // Kopi Rp150 per gram, susu Rp20 per ml. Satu gelas: 18 g dan 120 ml = 2.700 + 2.400.
  const resep = [{ sku: 'kopi', jumlah: 18_000 }, { sku: 'susu', jumlah: 120_000 }]
  const modal = (sku: string) => ({ kopi: 150_000, susu: 20_000 })[sku] ?? 0
  const h = hitung([baris({ harga: 15_000, lacak: false, resep }, { jumlah: 2000 })], aturan({ modal }))
  assert.equal(h.baris[0].modal, 10_200)
  assert.deepEqual(h.baris[0].bahan, [{ sku: 'kopi', jumlah: 36_000, modal: 5_400 }, { sku: 'susu', jumlah: 240_000, modal: 4_800 }])
  const jual = { nomor: 'A-1', ...h, bayar: [] } as IsiJual
  const satu = hitungRetur(jual, undefined, [{ i: 0, jumlah: 1000, masukStok: true }]).baris[0]
  assert.deepEqual([satu.masukStok, satu.modal, satu.bahan?.map((b) => b.jumlah)], [false, 5_100, [18_000, 120_000]])
  assert.equal(hitungRetur(jual, undefined, [{ i: 0, jumlah: 1000, masukStok: false }]).baris[0].bahan, undefined)
  // Barang yang dihitung stoknya mengurangi bahan waktu dibuat, bukan waktu dijual.
  assert.equal(hitung([baris({ resep })], aturan({ modal })).baris[0].bahan, undefined)
})

test('komisi dihitung dari yang dibayar pembeli', () => {
  const potong = baris({ harga: 50_000, lacak: false, komisi: { jenis: 'persen', nilai: 4000 } }, { petugas: 'u2' })
  const h = hitung([potong], aturan({ potongan: { jenis: 'persen', nilai: 1000 } }))
  assert.equal(h.baris[0].komisi, 18_000)
  // Pajak yang sudah termasuk di harga bukan bagian petugas: 55.500 berisi 5.500.
  const kenaPajak = hitung([baris({ harga: 55_500, lacak: false }, { petugas: 'u2' })], aturan({ pajak: { cara: 'termasuk', persen: 1100, nama: 'PPN' }, komisi: { jenis: 'persen', nilai: 1000 } }))
  assert.equal(kenaPajak.baris[0].komisi, 5_000)
  assert.equal(hitung([baris({ komisi: { jenis: 'rupiah', nilai: 5_000 } }, { petugas: 'u2', jumlah: 2000 })], aturan()).baris[0].komisi, 10_000)
  assert.equal(hitung([baris({ komisi: { jenis: 'rupiah', nilai: 5_000 } })], aturan()).baris[0].komisi, undefined)
})

test('modal rata-rata', () => {
  // 10 pcs @2.000 lalu masuk 30 pcs seharga 72.000 -> 92.000 / 40 = 2.300
  assert.equal(modalRataRata(10_000, 2_000_000, 30_000, 72_000), 2_300_000)
  // Stok minus tidak merusak modal.
  assert.equal(modalRataRata(-5_000, 2_000_000, 10_000, 25_000), 2_500_000)
})
