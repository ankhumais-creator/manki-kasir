import { t } from '../../inti/bahasa.ts'
import { b, grup } from '../bantu.ts'

export default [
  b(t('Nasi putih', 'Steamed rice'), t('Makanan', 'Food'), 6000, 2800, 0, t('porsi', 'serving'), { lacak: false, warna: 'kapas', foto: 'beras', pilihan: [grup('pr', t('Porsi', 'Portion'), [t('Biasa', 'Regular'), ['Jumbo', 3000]])] }),
  b(t('Nasi goreng', 'Fried rice'), t('Makanan', 'Food'), 18000, 9000, 0, t('porsi', 'serving'), { lacak: false, foto: 'nasigoreng', pilihan: [pedas(), tambahan()] }),
  b(t('Mi goreng', 'Fried noodles'), t('Makanan', 'Food'), 16000, 8000, 0, t('porsi', 'serving'), { lacak: false, pilihan: [pedas(), tambahan()] }),
  b(t('Soto ayam', 'Chicken soup'), t('Makanan', 'Food'), 18000, 9500, 0, t('porsi', 'serving'), { lacak: false, warna: 'kunyit', pilihan: [pedas()] }),
  b(t('Ayam goreng', 'Fried chicken'), t('Lauk', 'Sides'), 14000, 9000, 0, 'pcs', { lacak: false, warna: 'jeruk' }),
  b(t('Ayam geprek', 'Smashed fried chicken'), t('Lauk', 'Sides'), 16000, 9500, 0, t('porsi', 'serving'), { lacak: false, warna: 'saga', pilihan: [pedas()] }),
  b(t('Rendang sapi', 'Beef rendang'), t('Lauk', 'Sides'), 18000, 12500, 0, 'pcs', { lacak: false, warna: 'kopi' }),
  b(t('Ikan lele goreng', 'Fried catfish'), t('Lauk', 'Sides'), 12000, 7500, 0, 'pcs', { lacak: false }),
  b(t('Telur dadar', 'Omelet'), t('Lauk', 'Sides'), 7000, 3800, 0, 'pcs', { lacak: false, warna: 'kunyit' }),
  b(t('Tempe goreng', 'Fried tempeh'), t('Lauk', 'Sides'), 2000, 1000, 0, 'pcs', { lacak: false }),
  b(t('Sayur asem', 'Sour vegetable soup'), t('Lauk', 'Sides'), 7000, 3500, 0, t('porsi', 'serving'), { lacak: false, warna: 'pandan' }),
  b(t('Es teh manis', 'Iced sweet tea'), t('Minuman', 'Drinks'), 5000, 1800, 0, t('gelas', 'cup'), { lacak: false, pilihan: [gula()] }),
  b(t('Es jeruk', 'Iced orange juice'), t('Minuman', 'Drinks'), 8000, 3500, 0, t('gelas', 'cup'), { lacak: false, warna: 'jeruk', pilihan: [gula()] }),
  b(t('Kopi hitam', 'Black coffee'), t('Minuman', 'Drinks'), 6000, 2200, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi', pilihan: [gula()] }),
  b(t('Sambal', 'Chili sauce'), t('Tambahan', 'Extras'), 3000, 1200, 0, t('porsi', 'serving'), { lacak: false, warna: 'saga', foto: 'cabai' }),
  b(t('Kerupuk', 'Crackers'), t('Tambahan', 'Extras'), 2000, 1200, 0, 'pcs', { lacak: false }),
]

function pedas() {
  return grup('pd', t('Level pedas', 'Spice level'), [t('Tidak pedas', 'Not spicy'), t('Sedang', 'Medium'), t('Pedas', 'Spicy'), [t('Ekstra pedas', 'Extra spicy'), 2000]])
}

function tambahan() {
  return grup('tb', t('Topping', 'Toppings'), [[t('Telur ceplok', 'Fried egg'), 5000], [t('Ayam suwir', 'Shredded chicken'), 6000], [t('Bakso', 'Meatballs'), 5000]], true)
}

function gula() {
  return grup('gl', t('Gula', 'Sugar'), ['Normal', t('Sedikit', 'Less'), t('Tanpa gula', 'No sugar')])
}
