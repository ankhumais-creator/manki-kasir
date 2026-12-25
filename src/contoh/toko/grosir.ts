import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Beras medium karung 25 kg', 'Rice, 25 kg sack'), t('Sembako', 'Staples'), 355000, 335000, 40, t('karung', 'sack'), { warna: 'gandum', foto: 'beras', grosir: [[5, 350000], [20, 345000]], member: 352000 }),
  b(t('Gula pasir', 'Sugar'), t('Sembako', 'Staples'), 17800, 16800, 250, 'kg', { timbang: true, warna: 'kapas', grosir: [[10, 17500], [50, 17200]] }),
  b(t('Telur ayam', 'Eggs'), t('Sembako', 'Staples'), 28500, 26500, 90, 'kg', { timbang: true, warna: 'jeruk', foto: 'telur', grosir: [[15, 27800]] }),
  b(t('Minyak goreng 1 L', 'Cooking oil 1 L'), t('Sembako', 'Staples'), 20000, 18800, 240, 'pcs', { kode: 1, lain: [[t('Dus', 'Box'), 12, 232000]], grosir: [[6, 19500]] }),
  b(t('Mi goreng', 'Instant noodles'), t('Sembako', 'Staples'), 3200, 2800, 800, 'pcs', { isi: '85 g', kode: 2, lain: [[t('Dus', 'Box'), 40, 118000]] }),
  b(t('Tepung terigu 1 kg', 'Wheat flour 1 kg'), t('Sembako', 'Staples'), 12000, 10800, 120, 'pcs', { kode: 3, lain: [[t('Dus', 'Box'), 12, 136000]] }),
  b(t('Air mineral gelas', 'Mineral water cups'), t('Minuman', 'Drinks'), 26000, 22500, 60, t('dus', 'box'), { isi: t('48 gelas', '48 cups'), kode: 4, grosir: [[10, 24500]], member: 25000 }),
  b(t('Air mineral 600 ml', 'Bottled water 600 ml'), t('Minuman', 'Drinks'), 3000, 2500, 480, 'pcs', { kode: 5, lain: [[t('Dus', 'Box'), 24, 66000]] }),
  b(t('Kopi sachet', 'Instant coffee packets'), t('Minuman', 'Drinks'), 14000, 12300, 90, t('renceng', 'strip'), { isi: t('10 sachet', '10 packets'), kode: 6, lain: [[t('Dus', 'Box'), 12, 160000]] }),
  b(t('Susu kental manis sachet', 'Condensed milk packets'), t('Minuman', 'Drinks'), 9500, 8200, 70, t('renceng', 'strip'), { isi: t('6 sachet', '6 packets'), kode: 7 }),
  b(t('Wafer cokelat', 'Chocolate wafers'), t('Makanan ringan', 'Snacks'), 18000, 15500, 45, t('pak', 'pack'), { isi: t('10 bungkus', '10 packs'), kode: 8, lain: [[t('Dus', 'Box'), 6, 102000]] }),
  b(t('Biskuit kelapa', 'Coconut cookies'), t('Makanan ringan', 'Snacks'), 7500, 6400, 120, 'pcs', { kode: 9, grosir: [[12, 7000], [48, 6800]] }),
  b(t('Permen aneka rasa', 'Assorted candy'), t('Makanan ringan', 'Snacks'), 9000, 7500, 55, t('pak', 'pack'), { isi: t('50 butir', '50 pieces'), kode: 10 }),
  b(t('Sabun cuci piring sachet', 'Dish soap packets'), t('Rumah tangga', 'Household'), 5500, 4600, 100, t('renceng', 'strip'), { isi: t('6 sachet', '6 packets'), kode: 11 }),
  b(t('Deterjen bubuk 800 g', 'Laundry powder 800 g'), t('Rumah tangga', 'Household'), 20500, 18500, 72, 'pcs', { kode: 12, lain: [[t('Dus', 'Box'), 12, 234000]] }),
  b(t('Sampo sachet', 'Shampoo packets'), t('Rumah tangga', 'Household'), 10000, 8600, 80, t('renceng', 'strip'), { isi: t('12 sachet', '12 packets'), kode: 13, member: 9700 }),
]
