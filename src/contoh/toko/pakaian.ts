import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Kaos polos katun', 'Plain cotton T-shirt'), t('Atasan', 'Tops'), 55000, 35000, 0, 'pcs', { member: 50000, grosir: [[6, 48000], [12, 45000]], varian: [[t('M / Hitam', 'M / Black'), 14], [t('L / Hitam', 'L / Black'), 12], [t('M / Putih', 'M / White'), 10], [t('L / Putih', 'L / White'), 8]] }),
  b(t('Kemeja lengan panjang', 'Long-sleeve shirt'), t('Atasan', 'Tops'), 145000, 95000, 0, 'pcs', { varian: [[t('M / Biru', 'M / Blue'), 5], [t('L / Biru', 'L / Blue'), 6], [t('XL / Biru', 'XL / Blue'), 3]] }),
  b(t('Blus wanita', "Women's blouse"), t('Atasan', 'Tops'), 120000, 75000, 0, 'pcs', { varian: [[t('M / Krem', 'M / Cream'), 6], [t('L / Krem', 'L / Cream'), 5], ['M / Sage', 4]] }),
  b(t('Jaket hoodie', 'Hoodie'), t('Atasan', 'Tops'), 175000, 115000, 0, 'pcs', { member: 165000, varian: [[t('M / Abu', 'M / Gray'), 4], [t('L / Abu', 'L / Gray'), 5], [t('XL / Hitam', 'XL / Black'), 3]] }),
  b(t('Celana jeans', 'Jeans'), t('Bawahan', 'Bottoms'), 185000, 125000, 0, 'pcs', { varian: [[t('29 / Biru', '29 / Blue'), 4], [t('31 / Biru', '31 / Blue'), 6], [t('33 / Biru', '33 / Blue'), 3]] }),
  b(t('Celana chino', 'Chinos'), t('Bawahan', 'Bottoms'), 150000, 98000, 0, 'pcs', { varian: [[t('30 / Krem', '30 / Cream'), 5], [t('32 / Krem', '32 / Cream'), 5], [t('32 / Hitam', '32 / Black'), 4]] }),
  b(t('Rok plisket', 'Pleated skirt'), t('Bawahan', 'Bottoms'), 85000, 52000, 0, 'pcs', { grosir: [[6, 75000]], varian: [[t('All size / Hitam', 'One size / Black'), 8], [t('All size / Mocca', 'One size / Mocha'), 6]] }),
  b(t('Hijab segi empat', 'Square hijab'), 'Hijab', 30000, 18000, 0, 'pcs', { member: 27000, grosir: [[12, 25000]], varian: [[t('Hitam', 'Black'), 20], [t('Krem', 'Cream'), 18], ['Navy', 12], ['Dusty pink', 10]] }),
  b('Pashmina', 'Hijab', 45000, 28000, 0, 'pcs', { varian: [[t('Cokelat', 'Brown'), 10], [t('Abu', 'Gray'), 8], ['Sage', 7]] }),
  b(t('Ciput rajut', 'Knit inner cap'), 'Hijab', 12000, 6500, 40, 'pcs', { kode: 1 }),
  b(t('Sepatu sneakers', 'Sneakers'), t('Sepatu', 'Shoes'), 250000, 170000, 0, t('pasang', 'pair'), { varian: [[t('39 / Putih', '39 / White'), 3], [t('40 / Putih', '40 / White'), 4], [t('42 / Hitam', '42 / Black'), 3]] }),
  b(t('Sandal selop', 'Slip-on sandals'), t('Sepatu', 'Shoes'), 65000, 40000, 0, t('pasang', 'pair'), { varian: [[t('38 / Cokelat', '38 / Brown'), 6], [t('40 / Cokelat', '40 / Brown'), 5]] }),
  b(t('Kaos kaki', 'Socks'), t('Aksesori', 'Accessories'), 12000, 7000, 60, t('pasang', 'pair'), { kode: 2, grosir: [[12, 9500]] }),
  b(t('Ikat pinggang', 'Belt'), t('Aksesori', 'Accessories'), 55000, 32000, 20, 'pcs', { kode: 3 }),
  b(t('Topi baseball', 'Baseball cap'), t('Aksesori', 'Accessories'), 45000, 27000, 18, 'pcs'),
  b(t('Setelan anak', "Kids' outfit"), t('Atasan', 'Tops'), 75000, 48000, 0, 'set', { varian: [[t('2 tahun', '2 years'), 6], [t('4 tahun', '4 years'), 5], [t('6 tahun', '6 years'), 4]] }),
]
