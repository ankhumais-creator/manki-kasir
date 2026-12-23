import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Dokumen, Harian, IsiJual, Item, Setelan } from '../src/inti/jenis.ts'
import { saranBelanja } from '../src/inti/belanja.ts'
import { Indeks } from '../src/inti/cari.ts'
import { cariJanggal } from '../src/inti/janggal.ts'
import { ambilBatch, sisaBatch } from '../src/inti/kedaluwarsa.ts'
import { kertasHtml } from '../src/inti/kertas.ts'
import { SETELAN } from '../src/inti/modul.ts'
import { barisPesanan, bedaBaris, belumDibayar, gabungBaris, keadaanDapur, type ItemBerkunci } from '../src/inti/pesanan.ts'
import { terbilang } from '../src/inti/uang.ts'
import { barang, Buku, Perangkat } from './bantu.ts'

const item = (id: string, jumlah = 1000, lain: Partial<Item> = {}): Item => ({ id, jumlah, pilihan: [], tambah: 0, ...lain })

test('dua orang menambah pesanan meja yang sama', () => {
  const a = new Perangkat('aaaa'), b = new Perangkat('bbbb'), buku = new Buku()
  const catat = (p: Perangkat, ubah: object) => buku.catat(p.buat('pesanan', { id: 'm1', ubah }))
  const kini = () => buku.ambil('pesanan', 'm1')!
  catat(a, { nomor: 'A-1', cabang: 'utama', dibuat: 1, oleh: 'u1', meja: 'm4', 'b:k1': { ...item('nasi'), urut: '1' }, 'b:k2': { ...item('teh'), urut: '2' } })
  assert.equal(kini().buka, 1)

  // Keduanya membuka isi yang sama. A mengubah nasi jadi 2, B menghapus teh dan menambah sate.
  const dasar = kini()
  const muat = (): ItemBerkunci[] => barisPesanan(dasar).map(({ urut: _, dapur: __, ...x }) => x)
  const keranjangA = muat().map((x) => (x.kunci === 'k1' ? { ...x, jumlah: 2000 } : x))
  const bedaB = bedaBaris(dasar, [...muat().filter((x) => x.kunci !== 'k2'), { ...item('sate'), kunci: 'k3' }], () => '3')
  assert.deepEqual(bedaB, { 'b:k2': null, 'b:k3': { ...item('sate'), urut: '3' } })
  catat(b, bedaB)
  // Keranjang A yang masih terbuka mengikuti perubahan B tanpa kehilangan miliknya sendiri.
  const gabungan = gabungBaris(dasar, keranjangA, kini())
  assert.deepEqual(gabungan.map((x) => [x.kunci, x.jumlah]), [['k1', 2000], ['k3', 1000]])
  catat(a, bedaBaris(kini(), gabungan, () => '4'))
  assert.deepEqual(barisPesanan(kini()).map((x) => [x.id, x.jumlah]), [['nasi', 2000], ['sate', 1000]])

  assert.equal(keadaanDapur(kini()), null)
  catat(a, { 'd:k1': { kirim: 1, siap: 2 }, 'd:k3': { kirim: 1 } })
  assert.equal(keadaanDapur(kini()), 'dimasak')
  // Satu orang membayar satenya: dapur tetap melihatnya, tetapi keranjang yang terbuka tidak lagi menagihnya.
  const baris = [{ sku: 'sate', jumlah: 1000, isi: 1000, lacak: false, total: 0, pajak: 0, modal: 0, dari: 'k3' }]
  buku.catat(a.buat('jual', { nomor: 'A-9', pesanan: 'm1', bayar: [], total: 0, baris } as unknown as IsiJual))
  assert.deepEqual(belumDibayar(kini()).map((x) => x.kunci), ['k1'])
  assert.equal(barisPesanan(kini()).length, 2)
  assert.deepEqual(gabungBaris(dasar, [...gabungan], kini()).map((x) => x.kunci), ['k1'])
  // Pesanan yang ditutup dengan sisa tagihan tetap terbuka sampai sisanya dibayar.
  catat(a, { selesai: 9 })
  assert.equal(kini().buka, 1)
  catat(a, { 'b:k1': null })
  assert.equal(kini().buka, undefined)
})

test('sisa kedaluwarsa: yang tanggalnya dekat dianggap keluar dulu', () => {
  const batch = { '2027-01-01': 10_000, '2027-03-01': 5_000, '2027-02-01': 8_000 }
  assert.deepEqual(sisaBatch(15_000, batch), [{ tgl: '2027-01-01', sisa: 2_000 }, { tgl: '2027-02-01', sisa: 8_000 }, { tgl: '2027-03-01', sisa: 5_000 }])
  assert.deepEqual(sisaBatch(4_000, batch), [{ tgl: '2027-03-01', sisa: 4_000 }])
  assert.deepEqual(sisaBatch(-1_000, batch), [])
  assert.deepEqual(ambilBatch(9_000, sisaBatch(15_000, batch)), [{ jumlah: 2_000, tgl: '2027-01-01' }, { jumlah: 7_000, tgl: '2027-02-01' }])
  assert.deepEqual(ambilBatch(3_000, []), [{ jumlah: 3_000 }])
})

test('saran belanja', () => {
  const dus = { id: 'd', nama: 'Dus', isi: 40_000, harga: 0 }
  const semua = [
    barang({ id: 'mi', satuanLain: [dus] }), barang({ id: 'gula', timbang: true }), barang({ id: 'diam' }),
    barang({ id: 'sabun', batasStok: 10_000 }), barang({ id: 'jasa', lacak: false }),
  ]
  const stok = { mi: 12_000, gula: 1_500, diam: 0, sabun: 4_000 } as Record<string, number>
  const laku = { mi: 20_000, gula: 1_000 } as Record<string, number>
  const s = saranBelanja(semua, (k) => ({ jumlah: stok[k], modal: 0, capModal: '', beli: { cap: '', tgl: '', harga: 2_900, pemasok: 'ps1' } }), (k) => laku[k] ?? 0)
  // Mi: 7 x 20 - 12 = 128 bungkus, dibulatkan ke 4 dus. Gula 7 - 1,5 = 5,5 kg. Sabun sampai batasnya.
  assert.deepEqual(s.map((x) => [x.sku, x.jumlah, x.kemasan?.nama]), [['mi', 160_000, 'Dus'], ['gula', 5_500, undefined], ['sabun', 6_000, undefined]])
  assert.equal(s[0].biaya, 464_000)
})

test('label timbangan', () => {
  const i = new Indeks([barang({ id: 'apel', barcode: ['42'] })])
  const t = SETELAN.timbangan
  assert.equal(i.timbangan('2000042012502', t)?.berat, 1_250)
  assert.equal(i.timbangan('2000042012502', { ...t, isi: 'harga' })?.harga, 1_250)
  assert.equal(i.timbangan('2000042012503', t), undefined)
  assert.equal(i.timbangan('8991001100017', t), undefined)
})

test('tanda transaksi janggal', () => {
  const jual = (id: string, isi: Partial<IsiJual>, waktu = 0, pengguna = 'u1') =>
    ({ id, waktu, zona: 420, pengguna, isi: { nomor: id, kotor: 100_000, potongan: 0, total: 100_000, baris: [], bayar: [], ...isi } }) as unknown as Dokumen<'jual'>
  const batal = (id: string, asal: string, waktu: number, nilai: number, pengguna = 'u2') =>
    ({ id, waktu, pengguna, isi: { jual: asal, nomorJual: asal, batal: true, total: nilai, kembali: [{ metode: 'tunai', nilai }] } }) as unknown as Dokumen<'retur'>
  const jam = 3_600_000
  const dipotong = (isi: object) => ({ baris: [{ harga: 100_000, potongan: 0, bagi: 0, total: 40_000, pajak: 0, modal: 0, ...isi }] as never })
  const h = cariJanggal({
    jual: [
      jual('A-1', {}), jual('A-2', {}), jual('A-3', dipotong({ bagi: 60_000 })),
      jual('A-4', { ...dipotong({ bagi: 60_000 }), promo: 'Lebaran' }), jual('A-6', dipotong({ potongan: 60_000, promo: 'Gajian' })),
      jual('A-5', { baris: [{ nama: 'Gula', harga: 5_000, semula: 17_500, potongan: 0, bagi: 0, total: 5_000, pajak: 0, modal: 16_000 }] as never }),
      ...Array.from({ length: 30 }, (_, i) => jual(`B-${i}`, {}, 5 * jam, 'u3')),
    ],
    retur: [batal('R-1', 'A-1', 3 * jam, 100_000), batal('R-2', 'A-2', 5 * 60_000, 50_000), ...Array.from({ length: 4 }, (_, i) => batal(`R-${i + 3}`, `B-${i}`, 5 * jam, 1_000))],
    tutup: [{ id: 't', waktu: 9 * jam, pengguna: 'u2', isi: { shift: 's', hitung: 100_000, sistem: 160_000 } } as unknown as Dokumen<'shift.tutup'>],
    kas: [], cetak: new Map([['A-2', 3]]), nama: (id) => ({ u1: 'Sri', u2: 'Rina', u3: 'Tono' })[id]!, batasPotongan: 1000,
    biasa: { jam: { 7: [500, 0], 12: [500, 0] } } as unknown as Harian,
  })
  assert.deepEqual(h.map((x) => [x.jenis, x.berat]), [
    ['laci', 3], ['seringbatal', 3], ['batal', 3], ['potongan', 3], ['harga', 3], ['cetak', 1], ['rugi', 1],
  ])
  assert.equal(h[0].teks, 'Uang laci kurang Rp60.000 saat Rina menutup shift.')
  assert.equal(h[2].teks, 'Struk A-1 senilai Rp100.000 dibatalkan 3 jam sesudah dibayar, uang tunainya dikeluarkan Rina.')
})

test('terbilang dan faktur', () => {
  assert.equal(terbilang(0), 'nol rupiah')
  assert.equal(terbilang(11_015), 'sebelas ribu lima belas rupiah')
  assert.equal(terbilang(1_111_100), 'satu juta seratus sebelas ribu seratus rupiah')
  assert.equal(terbilang(2_000_350_019), 'dua miliar tiga ratus lima puluh ribu sembilan belas rupiah')
  const html = kertasHtml({
    setelan: { ...SETELAN, nama: 'Toko <Maju>' } as Setelan, nomor: 'A-1', tgl: '2026-12-23', baris: [{ nama: 'Semen', jumlah: 10_000, satuan: 'sak' }],
  })
  assert.match(html, /Surat jalan A-1/)
  assert.match(html, /Toko &#60;Maju&#62;/)
  assert.doesNotMatch(html, /Terbilang/)
})
