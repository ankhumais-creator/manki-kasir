import { b } from '../bantu.ts'

export default [
  b('Beras ramos', 'Sembako', 15500, 14000, 86, 'kg', { timbang: true, warna: 'gandum', foto: 'beras' }),
  b('Gula pasir', 'Sembako', 18500, 17000, 31, 'kg', { timbang: true, warna: 'kapas' }),
  b('Telur ayam', 'Sembako', 30000, 27000, 12, 'kg', { timbang: true, warna: 'jeruk', foto: 'telur' }),
  b('Mi goreng', 'Sembako', 3500, 2900, 112, 'bungkus', { isi: '85 g', kode: 1, lain: [['Dus', 40, 127000]] }),
  b('Mi kuah soto', 'Sembako', 3500, 2900, 74, 'bungkus', { isi: '75 g', kode: 2, lain: [['Dus', 40, 127000]] }),
  b('Minyak goreng', 'Sembako', 21000, 19000, 23, 'botol', { isi: '1 L', kode: 3, warna: 'kunyit', lain: [['Dus', 12, 240000]] }),
  b('Air mineral', 'Minuman', 4000, 2700, 48, 'botol', { isi: '600 ml', kode: 4, warna: 'langit', lain: [['Dus', 24, 72000]] }),
  b('Teh botol', 'Minuman', 5000, 3900, 34, 'botol', { isi: '350 ml', kode: 5 }),
  b('Kopi bubuk sachet', 'Minuman', 2000, 1500, 88, 'bungkus', { isi: '25 g', kode: 6, warna: 'kopi' }),
  b('Wafer cokelat', 'Makanan ringan', 2500, 1900, 47, 'bungkus', { kode: 7 }),
  b('Kerupuk udang', 'Makanan ringan', 9000, 7000, 16, 'bungkus'),
  b('Bawang merah', 'Bumbu', 42000, 36000, 6, 'kg', { timbang: true, warna: 'terung', foto: 'bawang' }),
  b('Kecap manis', 'Bumbu', 10000, 8400, 14, 'botol', { isi: '135 ml', kode: 8, warna: 'kopi' }),
  b('Garam', 'Bumbu', 4000, 2800, 26, 'bungkus', { isi: '250 g', kode: 9 }),
  b('Sabun mandi', 'Rumah tangga', 5000, 3900, 28, 'pcs', { kode: 10 }),
  b('Deterjen bubuk', 'Rumah tangga', 22000, 19000, 11, 'bungkus', { isi: '800 g', kode: 11 }),
  b('Rokok kretek filter', 'Rokok', 27000, 25000, 30, 'bungkus', { isi: '12 batang', kode: 12 }),
  b('Rokok putih', 'Rokok', 38000, 35500, 15, 'bungkus', { isi: '20 batang', kode: 13 }),
]
