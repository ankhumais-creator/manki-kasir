import { b } from '../bantu.ts'

export default [
  b('Parasetamol 500 mg', 'Obat bebas', 5000, 3200, 60, 'strip', { isi: '10 tablet', kode: 1, lain: [['Box', 10, 45000]] }),
  b('Obat maag tablet', 'Obat bebas', 9000, 6800, 30, 'strip', { isi: '10 tablet', kode: 2 }),
  b('Obat batuk sirup', 'Obat bebas', 18000, 14000, 18, 'botol', { isi: '60 ml', kode: 3 }),
  b('Minyak kayu putih', 'Obat bebas', 26000, 21000, 24, 'botol', { isi: '60 ml', kode: 4, member: 25000 }),
  b('Plester luka', 'Obat bebas', 8000, 5500, 25, 'box', { isi: '10 pcs', kode: 5 }),
  b('Vitamin C 500 mg', 'Vitamin', 10000, 7200, 40, 'strip', { isi: '10 tablet', kode: 6, lain: [['Box', 10, 92000]] }),
  b('Vitamin D3 1000 IU', 'Vitamin', 65000, 48000, 12, 'botol', { isi: '60 tablet', kode: 7, member: 62000 }),
  b('Multivitamin anak sirup', 'Vitamin', 38000, 29000, 14, 'botol', { isi: '100 ml', kode: 8 }),
  b('Sabun cuci muka', 'Kosmetik', 32000, 24000, 20, 'tube', { isi: '100 ml', kode: 9 }),
  b('Tabir surya SPF 50', 'Kosmetik', 55000, 39000, 18, 'tube', { isi: '50 ml', kode: 10, member: 52000 }),
  b('Pelembap wajah', 'Kosmetik', 45000, 32000, 15, 'pcs', { isi: '50 g', kode: 11 }),
  b('Lip balm', 'Kosmetik', 25000, 16000, 25, 'pcs', { kode: 12 }),
  b('Pasta gigi', 'Perawatan', 14000, 11000, 30, 'tube', { isi: '150 g', kode: 13 }),
  b('Losion tubuh', 'Perawatan', 30000, 23000, 16, 'botol', { isi: '200 ml', kode: 14 }),
  b('Popok bayi ukuran M', 'Bayi', 58000, 49000, 14, 'pcs', { isi: 'isi 30', kode: 15 }),
  b('Minyak telon', 'Bayi', 28000, 22000, 20, 'botol', { isi: '60 ml', kode: 16 }),
  b('Susu formula 1-3 tahun', 'Bayi', 95000, 84000, 10, 'box', { isi: '700 g', kode: 17 }),
]
