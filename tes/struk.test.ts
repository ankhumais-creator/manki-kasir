import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hitung } from '../src/inti/hitung.ts'
import type { Dokumen, IsiJual, Setelan } from '../src/inti/jenis.ts'
import { keEscpos, keHtml } from '../src/inti/cetakan.ts'
import { keTeks, keWhatsapp, susunStruk, type BarisCetak } from '../src/inti/struk.ts'
import { acakTetap, aturan, baris } from './bantu.ts'

const setelan = {
  nama: 'Toko Maju', alamat: 'Jl. Melati 5', telepon: '0812-3456', pajak: { cara: 'tambah', persen: 1100, nama: 'PPN' },
  struk: { kepala: '', kaki: 'Terima kasih' },
} as Setelan

const dok = (isi: IsiJual): Dokumen<'jual'> => ({
  id: 'x', jenis: 'jual', versi: 1, isi, cap: '', waktu: Date.UTC(2026, 11, 22, 7, 5), zona: 420, tgl: '2026-12-22',
  perangkat: 'aaaa', pengguna: 'u1', cabang: 'utama',
})

const contoh = dok({
  nomor: 'A-0001', kotor: 54_125, potongan: 8_600, layanan: 0, pajak: 0, bulat: -25, total: 45_500, diterima: 50_000,
  bayar: [{ metode: 'tunai', nilai: 45_500 }],
  baris: [
    { sku: 'a', nama: 'Kopi Susu Gula Aren Ukuran Besar Sekali', jumlah: 2000, satuan: 'gelas', isi: 1000, harga: 18_000,
      kotor: 36_000, potongan: 3_600, bagi: 5_000, layanan: 0, pajak: 0, total: 27_400, modal: 0, lacak: true,
      pilihan: ['Es sedikit'] },
    { sku: 'b', nama: 'Gula', jumlah: 1250, satuan: 'kg', isi: 1000, harga: 14_500, kotor: 18_125, potongan: 0, bagi: 0,
      layanan: 0, pajak: 0, total: 18_125, modal: 0, lacak: true },
  ],
})

test('struk hitungan tangan 32 kolom', () => {
  assert.deepEqual(keTeks(susunStruk(contoh, { setelan, kasir: 'Ani', salinan: true }), 32), [
    '            SALINAN',
    '           Toko Maju',
    '          Jl. Melati 5',
    '           0812-3456',
    '--------------------------------',
    'A-0001         22 Des 2026 14.05',
    'Kasir: Ani',
    '--------------------------------',
    'Kopi Susu Gula Aren Ukuran Besar',
    'Sekali',
    '2 gelas x 18.000          36.000',
    '  Es sedikit',
    '  Potongan                -3.600',
    'Gula',
    '1,25 kg x 14.500          18.125',
    '--------------------------------',
    'Subtotal                  50.525',
    'Potongan                  -5.000',
    'Pembulatan                   -25',
    'TOTAL                   Rp45.500',
    'Tunai                     45.500',
    'Diterima                  50.000',
    'Kembali                    4.500',
    '--------------------------------',
    '          Terima kasih',
  ])
  const wa = keWhatsapp(contoh, { setelan, kasir: 'Ani' })
  assert.match(wa, /^\*Toko Maju\*\nA-0001, 22 Des 2026 14\.05/)
  assert.match(wa, /1,25x Gula  Rp18\.125/)
  assert.match(wa, /\*Total Rp45\.500\*\nTunai Rp50\.000\nKembali Rp4\.500/)
})

test('300 struk acak tidak pernah melebihi kolom', () => {
  const a = acakTetap(11)
  const nama = () =>
    Array.from({ length: a.bulat(1, 12) }, () => 'x'.repeat(a.pilih([1, 3, 7, 12, 60]))).join(a.pilih([' ', '  ', '']))
  for (let n = 0; n < 300; n++) {
    const keranjang = Array.from({ length: a.bulat(1, 5) }, (_, i) =>
      baris({ id: `b${i}`, nama: nama(), harga: a.bulat(1, 99_000_000), satuan: a.pilih(['pcs', nama()]) },
        { jumlah: a.bulat(1, 999_999), pilihan: a.pilih([[], [nama()]]), catatan: a.pilih([undefined, nama()]) }))
    const h = hitung(keranjang, aturan({ layanan: 500, pajak: { cara: 'termasuk', persen: 1100, nama: 'PPN' } }))
    const d = dok({ nomor: nama(), ...h, pajakTermasuk: true, bayar: [{ metode: 'kasbon', nilai: h.total }] })
    const k = { setelan: { ...setelan, nama: nama(), alamat: nama() }, kasir: nama(), pelanggan: nama(), sisaUtang: h.total }
    for (const kolom of [32, 48])
      for (const t of keTeks(susunStruk(d, k), kolom)) assert.ok(t.length <= kolom, `${kolom}: "${t}"`)
  }
})

test('HTML di-escape', () => {
  const h = keHtml([{ teks: '<img src=x> & "a"' }, { qr: '00020101' }], 58)
  assert.ok(!h.includes('<img'))
  assert.ok(h.includes('&#60;img src=x&#62; &#38; &#34;a&#34;'))
  assert.ok(h.includes('<svg'))
  assert.ok(h.includes('size: 58mm auto'))
})

test('ESC/POS: awal, laci, potong, dan teks selalu ASCII', () => {
  const isi: BarisCetak[] = [{ teks: 'Café “enak” 2×1 – −5 ☕\x1bp', kanan: 'é', tebal: true, besar: true }]
  const b = [...keEscpos(isi, { kolom: 32, potong: true, laci: true })]
  assert.deepEqual(b.slice(0, 7), [0x1b, 0x40, 0x1b, 0x70, 0, 25, 250])
  assert.deepEqual(b.slice(-8), [10, 10, 10, 10, 0x1d, 0x56, 66, 0])
  assert.ok(b.every((x, i) => x <= 0x7f || i === 6))
  const teks = String.fromCharCode(...b)
  assert.ok(teks.includes('Cafe "enak" 2x1 - -5 ??p'))
  const tanpa = [...keEscpos([{ teks: 'a' }], { kolom: 32, potong: false, laci: false })]
  assert.deepEqual(tanpa, [0x1b, 0x40, 97, 10, 10, 10, 10, 10])
})
