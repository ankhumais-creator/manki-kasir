import { b } from '../bantu.ts'

export default [
  b('Makanan kucing dewasa curah', 'Pakan kucing', 32000, 25000, 45, 'kg', { timbang: true, warna: 'jeruk', member: 30000 }),
  b('Makanan anak kucing curah', 'Pakan kucing', 40000, 32000, 20, 'kg', { timbang: true }),
  b('Makanan kucing basah sachet', 'Pakan kucing', 7000, 5200, 120, 'bungkus', { isi: '85 g', kode: 1 }),
  b('Makanan kucing 20 kg', 'Pakan kucing', 520000, 450000, 6, 'karung', { kode: 2 }),
  b('Makanan anjing curah', 'Pakan anjing', 38000, 29000, 25, 'kg', { timbang: true, warna: 'kopi' }),
  b('Makanan anjing 1,5 kg', 'Pakan anjing', 75000, 58000, 12, 'bungkus', { kode: 3 }),
  b('Camilan tulang anjing', 'Pakan anjing', 25000, 17000, 30, 'bungkus', { kode: 4 }),
  b('Pasir gumpal wangi 5 L', 'Pasir', 35000, 26000, 35, 'bungkus', { kode: 5, member: 33000 }),
  b('Pasir gumpal 25 kg', 'Pasir', 110000, 85000, 10, 'karung', { kode: 6, warna: 'batu' }),
  b('Kalung lonceng', 'Perlengkapan', 12000, 6000, 40, 'pcs'),
  b('Tempat makan', 'Perlengkapan', 20000, 12000, 25, 'pcs'),
  b('Kandang lipat sedang', 'Perlengkapan', 250000, 185000, 4, 'pcs'),
  b('Sampo kucing 250 ml', 'Grooming', 35000, 23000, 18, 'pcs', { kode: 7 }),
  b('Grooming mandi kucing', 'Grooming', 65000, 15000, 0, 'pcs', { lacak: false }),
  b('Grooming kutu dan jamur', 'Grooming', 90000, 25000, 0, 'pcs', { lacak: false }),
]
