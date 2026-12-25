import { t } from '../../inti/bahasa.ts'
import { b, grup } from '../bantu.ts'

export default [
  b(t('Kopi susu aren', 'Palm sugar latte'), t('Kopi', 'Coffee'), 22000, 8500, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi', foto: 'kopisusu', pilihan: minum() }),
  b('Americano', t('Kopi', 'Coffee'), 20000, 5500, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi', pilihan: minum() }),
  b('Cappuccino', t('Kopi', 'Coffee'), 26000, 9000, 0, t('gelas', 'cup'), { lacak: false, warna: 'gandum', foto: 'cappuccino', pilihan: minum() }),
  b('Latte', t('Kopi', 'Coffee'), 27000, 9500, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi', pilihan: minum() }),
  b('Espresso', t('Kopi', 'Coffee'), 16000, 4800, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi' }),
  b(t('Biji kopi sangrai 200 g', 'Roasted coffee beans 200 g'), t('Kopi', 'Coffee'), 90000, 60000, 0, 'pcs', { lacak: false, warna: 'kopi', foto: 'bijikopi' }),
  b('Matcha latte', t('Non-kopi', 'Non-coffee'), 28000, 11000, 0, t('gelas', 'cup'), { lacak: false, warna: 'melon', pilihan: minum() }),
  b(t('Cokelat', 'Chocolate'), t('Non-kopi', 'Non-coffee'), 25000, 9000, 0, t('gelas', 'cup'), { lacak: false, warna: 'kopi', pilihan: minum() }),
  b(t('Teh leci', 'Lychee tea'), t('Non-kopi', 'Non-coffee'), 21000, 6500, 0, t('gelas', 'cup'), { lacak: false, pilihan: minum() }),
  b(t('Teh lemon', 'Lemon tea'), t('Non-kopi', 'Non-coffee'), 18000, 5000, 0, t('gelas', 'cup'), { lacak: false, warna: 'kunyit', pilihan: minum() }),
  b(t('Air mineral', 'Bottled water'), t('Non-kopi', 'Non-coffee'), 8000, 3000, 0, t('gelas', 'cup'), { lacak: false, warna: 'langit' }),
  b(t('Nasi goreng kampung', 'Fried rice'), t('Makanan', 'Food'), 32000, 14000, 0, t('porsi', 'serving'), { lacak: false, foto: 'nasigoreng', pilihan: makan() }),
  b(t('Ayam geprek', 'Smashed fried chicken'), t('Makanan', 'Food'), 30000, 13500, 0, t('porsi', 'serving'), { lacak: false, warna: 'saga', pilihan: makan() }),
  b(t('Mi godog', 'Noodle soup'), t('Makanan', 'Food'), 27000, 10500, 0, t('porsi', 'serving'), { lacak: false, pilihan: makan() }),
  b(t('Kentang goreng', 'French fries'), t('Camilan', 'Snacks'), 22000, 8500, 0, t('porsi', 'serving'), { lacak: false, warna: 'kunyit', foto: 'kentang' }),
  b(t('Roti bakar', 'Toast'), t('Camilan', 'Snacks'), 20000, 8000, 0, t('porsi', 'serving'), { lacak: false, foto: 'roti' }),
  b(t('Pisang goreng', 'Fried bananas'), t('Camilan', 'Snacks'), 18000, 6500, 0, t('porsi', 'serving'), { lacak: false, warna: 'kunyit', foto: 'pisang' }),
  b('Croissant', t('Camilan', 'Snacks'), 24000, 12000, 0, 'pcs', { lacak: false, warna: 'gandum', foto: 'croissant' }),
  b(t('Cheesecake', 'Cheesecake'), t('Camilan', 'Snacks'), 33000, 16000, 0, 'pcs', { lacak: false, foto: 'kuekeju' }),
]

function minum() {
  return [
    grup('uk', t('Ukuran', 'Size'), [t('Reguler', 'Regular'), [t('Besar', 'Large'), 5000]]),
    grup('gl', t('Gula', 'Sugar'), ['Normal', t('Sedikit', 'Less'), t('Tanpa gula', 'No sugar')]),
    grup('tp', t('Topping', 'Toppings'), [['Espresso', 6000], ['Boba', 5000], [t('Krim keju', 'Cream cheese'), 7000]], true),
  ]
}

function makan() {
  return [
    grup('pd', t('Level pedas', 'Spice level'), [t('Tidak pedas', 'Not spicy'), t('Sedang', 'Medium'), t('Pedas', 'Spicy')]),
    grup('tb', t('Tambahan', 'Extras'), [[t('Telur', 'Egg'), 5000], [t('Nasi', 'Rice'), 6000], [t('Keju', 'Cheese'), 6000]], true),
  ]
}
