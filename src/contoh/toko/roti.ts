import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Roti tawar', 'White bread'), t('Roti', 'Bread'), 17000, 11500, 20, 'pcs', { warna: 'gandum', foto: 'roti' }),
  b(t('Roti manis cokelat', 'Chocolate bun'), t('Roti', 'Bread'), 7000, 4000, 40, 'pcs', { warna: 'kopi' }),
  b(t('Roti keju', 'Cheese bun'), t('Roti', 'Bread'), 8000, 4800, 30, 'pcs', { warna: 'kunyit' }),
  b(t('Croissant mentega', 'Butter croissant'), t('Roti', 'Bread'), 18000, 10500, 15, 'pcs', { warna: 'gandum', foto: 'croissant' }),
  b(t('Kue lapis', 'Layer cake'), t('Kue basah', 'Fresh cakes'), 3500, 2000, 35, 'pcs'),
  b(t('Risoles', 'Rissoles'), t('Kue basah', 'Fresh cakes'), 4000, 2400, 40, 'pcs'),
  b(t('Lemper ayam', 'Chicken sticky rice roll'), t('Kue basah', 'Fresh cakes'), 4500, 2800, 30, 'pcs', { warna: 'pandan' }),
  b(t('Bolu pandan', 'Pandan sponge cake'), t('Kue basah', 'Fresh cakes'), 55000, 33000, 6, t('loyang', 'tray'), { warna: 'pandan' }),
  b(t('Nastar', 'Pineapple cookies'), t('Kue kering', 'Cookies'), 95000, 62000, 18, t('toples', 'jar'), { isi: '500 g', kode: 1, warna: 'kunyit' }),
  b(t('Kastengel', 'Cheese cookies'), t('Kue kering', 'Cookies'), 100000, 68000, 14, t('toples', 'jar'), { isi: '500 g', kode: 2 }),
  b(t('Keripik pisang', 'Banana chips'), t('Kue kering', 'Cookies'), 90000, 65000, 8, 'kg', { timbang: true, warna: 'kunyit', foto: 'pisang' }),
  b(t('Kue keju panggang', 'Baked cheesecake'), t('Tart', 'Cakes'), 185000, 110000, 4, t('loyang', 'tray'), { foto: 'kuekeju' }),
  b(t('Tart cokelat 20 cm', 'Chocolate cake 20 cm'), t('Tart', 'Cakes'), 210000, 125000, 3, t('loyang', 'tray'), { warna: 'kopi' }),
  b(t('Lapis legit kemasan', 'Boxed spice cake'), t('Tart', 'Cakes'), 160000, 115000, 6, t('dus', 'box'), { kode: 3 }),
  b(t('Air mineral', 'Bottled water'), t('Minuman', 'Drinks'), 4000, 2500, 48, 'pcs', { isi: '600 ml', kode: 4, warna: 'langit' }),
  b(t('Teh kotak', 'Tea drink box'), t('Minuman', 'Drinks'), 6000, 4500, 24, 'pcs', { isi: '250 ml', kode: 5 }),
]
