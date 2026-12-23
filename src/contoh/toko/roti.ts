import { b } from '../bantu.ts'

export default [
  b('Roti tawar', 'Roti', 17000, 11500, 20, 'pcs', { warna: 'gandum', foto: 'roti' }),
  b('Roti manis cokelat', 'Roti', 7000, 4000, 40, 'pcs', { warna: 'kopi' }),
  b('Roti keju', 'Roti', 8000, 4800, 30, 'pcs', { warna: 'kunyit' }),
  b('Croissant mentega', 'Roti', 18000, 10500, 15, 'pcs', { warna: 'gandum', foto: 'croissant' }),
  b('Kue lapis', 'Kue basah', 3500, 2000, 35, 'pcs'),
  b('Risoles', 'Kue basah', 4000, 2400, 40, 'pcs'),
  b('Lemper ayam', 'Kue basah', 4500, 2800, 30, 'pcs', { warna: 'pandan' }),
  b('Bolu pandan', 'Kue basah', 55000, 33000, 6, 'loyang', { warna: 'pandan' }),
  b('Nastar', 'Kue kering', 95000, 62000, 18, 'toples', { isi: '500 g', kode: 1, warna: 'kunyit' }),
  b('Kastengel', 'Kue kering', 100000, 68000, 14, 'toples', { isi: '500 g', kode: 2 }),
  b('Keripik pisang', 'Kue kering', 90000, 65000, 8, 'kg', { timbang: true, warna: 'kunyit', foto: 'pisang' }),
  b('Kue keju panggang', 'Tart', 185000, 110000, 4, 'loyang', { foto: 'kuekeju' }),
  b('Tart cokelat 20 cm', 'Tart', 210000, 125000, 3, 'loyang', { warna: 'kopi' }),
  b('Lapis legit kemasan', 'Tart', 160000, 115000, 6, 'dus', { kode: 3 }),
  b('Air mineral', 'Minuman', 4000, 2500, 48, 'pcs', { isi: '600 ml', kode: 4, warna: 'langit' }),
  b('Teh kotak', 'Minuman', 6000, 4500, 24, 'pcs', { isi: '250 ml', kode: 5 }),
]
