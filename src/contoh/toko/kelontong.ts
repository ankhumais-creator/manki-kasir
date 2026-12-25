import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Beras ramos', 'Ramos rice'), t('Sembako', 'Staples'), 15500, 14000, 86, 'kg', { timbang: true, warna: 'gandum', foto: 'beras' }),
  b(t('Gula pasir', 'Sugar'), t('Sembako', 'Staples'), 18500, 17000, 31, 'kg', { timbang: true, warna: 'kapas' }),
  b(t('Telur ayam', 'Eggs'), t('Sembako', 'Staples'), 30000, 27000, 12, 'kg', { timbang: true, warna: 'jeruk', foto: 'telur' }),
  b(t('Mi goreng', 'Stir-fry instant noodles'), t('Sembako', 'Staples'), 3500, 2900, 112, t('bungkus', 'pack'), { isi: '85 g', kode: 1, lain: [[t('Dus', 'Box'), 40, 127000]] }),
  b(t('Mi kuah soto', 'Instant noodle soup'), t('Sembako', 'Staples'), 3500, 2900, 74, t('bungkus', 'pack'), { isi: '75 g', kode: 2, lain: [[t('Dus', 'Box'), 40, 127000]] }),
  b(t('Minyak goreng', 'Cooking oil'), t('Sembako', 'Staples'), 21000, 19000, 23, t('botol', 'bottle'), { isi: '1 L', kode: 3, warna: 'kunyit', lain: [[t('Dus', 'Box'), 12, 240000]] }),
  b(t('Air mineral', 'Bottled water'), t('Minuman', 'Drinks'), 4000, 2700, 48, t('botol', 'bottle'), { isi: '600 ml', kode: 4, warna: 'langit', lain: [[t('Dus', 'Box'), 24, 72000]] }),
  b(t('Teh botol', 'Bottled tea'), t('Minuman', 'Drinks'), 5000, 3900, 34, t('botol', 'bottle'), { isi: '350 ml', kode: 5 }),
  b(t('Kopi bubuk sachet', 'Coffee packet'), t('Minuman', 'Drinks'), 2000, 1500, 88, t('bungkus', 'pack'), { isi: '25 g', kode: 6, warna: 'kopi' }),
  b(t('Wafer cokelat', 'Chocolate wafers'), t('Makanan ringan', 'Snacks'), 2500, 1900, 47, t('bungkus', 'pack'), { kode: 7 }),
  b(t('Kerupuk udang', 'Shrimp crackers'), t('Makanan ringan', 'Snacks'), 9000, 7000, 16, t('bungkus', 'pack')),
  b(t('Bawang merah', 'Shallots'), t('Bumbu', 'Spices'), 42000, 36000, 6, 'kg', { timbang: true, warna: 'terung', foto: 'bawang' }),
  b(t('Kecap manis', 'Sweet soy sauce'), t('Bumbu', 'Spices'), 10000, 8400, 14, t('botol', 'bottle'), { isi: '135 ml', kode: 8, warna: 'kopi' }),
  b(t('Garam', 'Salt'), t('Bumbu', 'Spices'), 4000, 2800, 26, t('bungkus', 'pack'), { isi: '250 g', kode: 9 }),
  b(t('Sabun mandi', 'Bath soap'), t('Rumah tangga', 'Household'), 5000, 3900, 28, 'pcs', { kode: 10 }),
  b(t('Deterjen bubuk', 'Laundry powder'), t('Rumah tangga', 'Household'), 22000, 19000, 11, t('bungkus', 'pack'), { isi: '800 g', kode: 11 }),
  b(t('Rokok kretek filter', 'Clove cigarettes'), t('Rokok', 'Cigarettes'), 27000, 25000, 30, t('bungkus', 'pack'), { isi: t('12 batang', '12 cigarettes'), kode: 12 }),
  b(t('Rokok putih', 'Regular cigarettes'), t('Rokok', 'Cigarettes'), 38000, 35500, 15, t('bungkus', 'pack'), { isi: t('20 batang', '20 cigarettes'), kode: 13 }),
]
