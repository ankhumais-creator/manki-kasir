import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bacaUang, susunImpor, tebakKolom, tulisCsv, uraiTabel } from '../src/inti/csv.ts'

test('urai tabel: BOM, pemisah, kutip, baris baru, baris kosong', () => {
  assert.deepEqual(uraiTabel('\uFEFFa;b\r\n"x;""y""";"1\n2"\r\n;\r\n\r\nc;d'), [['a', 'b'], ['x;"y"', '1\n2'], ['c', 'd']])
  assert.deepEqual(uraiTabel('a\tb,c\n1\t2'), [['a', 'b,c'], ['1', '2']])
  assert.deepEqual(uraiTabel('"a;b;c",d\n1,2\n'), [['a;b;c', 'd'], ['1', '2']])
  assert.deepEqual(uraiTabel(''), [])
})

test('baca uang', () => {
  const benar = { 'Rp 12.500': 12_500, '12500': 12_500, '12.500,00': 12_500, '12,500.00': 12_500, '12500.5': 12_501,
    'Rp1.250.000,-': 1_250_000, '0': 0 }
  for (const [t, n] of Object.entries(benar)) assert.equal(bacaUang(t), n, t)
  for (const t of ['', '-500', 'abc', '8,99E+12', '1.25.000', '1,000,00']) assert.equal(bacaUang(t), null, t)
})

test('impor', () => {
  const t = uraiTabel(
    'Nama Barang;Harga Jual;Harga Beli;Stok;Barcode;Satuan;Stok Minimum\n' +
    'Beras;Rp 12.000;10000;1,5;111;kg;2\n' +
    '\n' +
    'Gula;;;1.250;222;;\n' +
    ';500;;;;;\n' +
    'Teh;500;;;8,99E+12;;\n' +
    'Kopi;500;;;111;;\n',
  )
  const kolom = tebakKolom(t[0])
  assert.deepEqual(kolom, { nama: 0, harga: 1, modal: 2, stok: 3, barcode: 4, satuan: 5, batasStok: 6 })
  const h = susunImpor(t, kolom)
  assert.deepEqual(h.barang, [
    { nama: 'Beras', harga: 12_000, modal: 10_000, stok: 1500, batasStok: 2000, barcode: ['111'], satuan: 'kg' },
    { nama: 'Gula', harga: 0, stok: 1_250_000, barcode: ['222'] },
  ])
  assert.deepEqual(h.salah, [
    { baris: 5, sebab: 'Nama kosong' },
    { baris: 6, sebab: 'Barcode rusak oleh Excel, ubah kolomnya jadi Teks' },
    { baris: 7, sebab: 'Barcode 111 sudah dipakai di baris 2' },
  ])
})

test('tulis CSV: rumus dilumpuhkan dan bisa dibaca lagi', () => {
  const teks = tulisCsv([['nama', 'n'], ['=1+1', -5], ['a;"b"', 2]])
  assert.equal(teks, '\uFEFFnama;n\r\n\'=1+1;-5\r\n"a;""b""";2\r\n')
  assert.deepEqual(uraiTabel(teks)[2], ['a;"b"', '2'])
})
