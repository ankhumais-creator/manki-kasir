import { b } from '../bantu.ts'

export default [
  b('Beras medium karung 25 kg', 'Sembako', 355000, 335000, 40, 'karung', { warna: 'gandum', foto: 'beras', grosir: [[5, 350000], [20, 345000]], member: 352000 }),
  b('Gula pasir', 'Sembako', 17800, 16800, 250, 'kg', { timbang: true, warna: 'kapas', grosir: [[10, 17500], [50, 17200]] }),
  b('Telur ayam', 'Sembako', 28500, 26500, 90, 'kg', { timbang: true, warna: 'jeruk', foto: 'telur', grosir: [[15, 27800]] }),
  b('Minyak goreng 1 L', 'Sembako', 20000, 18800, 240, 'pcs', { kode: 1, lain: [['Dus', 12, 232000]], grosir: [[6, 19500]] }),
  b('Mi goreng', 'Sembako', 3200, 2800, 800, 'pcs', { isi: '85 g', kode: 2, lain: [['Dus', 40, 118000]] }),
  b('Tepung terigu 1 kg', 'Sembako', 12000, 10800, 120, 'pcs', { kode: 3, lain: [['Dus', 12, 136000]] }),
  b('Air mineral gelas', 'Minuman', 26000, 22500, 60, 'dus', { isi: '48 gelas', kode: 4, grosir: [[10, 24500]], member: 25000 }),
  b('Air mineral 600 ml', 'Minuman', 3000, 2500, 480, 'pcs', { kode: 5, lain: [['Dus', 24, 66000]] }),
  b('Kopi sachet', 'Minuman', 14000, 12300, 90, 'renceng', { isi: '10 sachet', kode: 6, lain: [['Dus', 12, 160000]] }),
  b('Susu kental manis sachet', 'Minuman', 9500, 8200, 70, 'renceng', { isi: '6 sachet', kode: 7 }),
  b('Wafer cokelat', 'Makanan ringan', 18000, 15500, 45, 'pak', { isi: '10 bungkus', kode: 8, lain: [['Dus', 6, 102000]] }),
  b('Biskuit kelapa', 'Makanan ringan', 7500, 6400, 120, 'pcs', { kode: 9, grosir: [[12, 7000], [48, 6800]] }),
  b('Permen aneka rasa', 'Makanan ringan', 9000, 7500, 55, 'pak', { isi: '50 butir', kode: 10 }),
  b('Sabun cuci piring sachet', 'Rumah tangga', 5500, 4600, 100, 'renceng', { isi: '6 sachet', kode: 11 }),
  b('Deterjen bubuk 800 g', 'Rumah tangga', 20500, 18500, 72, 'pcs', { kode: 12, lain: [['Dus', 12, 234000]] }),
  b('Sampo sachet', 'Rumah tangga', 10000, 8600, 80, 'renceng', { isi: '12 sachet', kode: 13, member: 9700 }),
]
