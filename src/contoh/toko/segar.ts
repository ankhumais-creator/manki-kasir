import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Pisang ambon', 'Bananas'), t('Buah', 'Fruit'), 22000, 16000, 18, 'kg', { timbang: true, warna: 'kunyit', foto: 'pisang' }),
  b(t('Jeruk medan', 'Oranges'), t('Buah', 'Fruit'), 28000, 22000, 25, 'kg', { timbang: true, warna: 'jeruk' }),
  b(t('Apel merah', 'Red apples'), t('Buah', 'Fruit'), 45000, 37000, 12, 'kg', { timbang: true, warna: 'saga' }),
  b(t('Semangka', 'Watermelon'), t('Buah', 'Fruit'), 10000, 7000, 40, 'kg', { timbang: true, warna: 'melon' }),
  b(t('Alpukat', 'Avocado'), t('Buah', 'Fruit'), 35000, 27000, 10, 'kg', { timbang: true, warna: 'pandan' }),
  b(t('Tomat', 'Tomatoes'), t('Sayur', 'Vegetables'), 16000, 11500, 14, 'kg', { timbang: true, warna: 'saga', foto: 'tomat' }),
  b(t('Kentang', 'Potatoes'), t('Sayur', 'Vegetables'), 20000, 16000, 22, 'kg', { timbang: true, warna: 'gandum', foto: 'kentang' }),
  b(t('Kangkung', 'Water spinach'), t('Sayur', 'Vegetables'), 4000, 2500, 30, t('ikat', 'bunch'), { warna: 'pandan' }),
  b(t('Bayam', 'Spinach'), t('Sayur', 'Vegetables'), 4000, 2500, 25, t('ikat', 'bunch'), { warna: 'pandan' }),
  b(t('Daging ayam', 'Chicken'), t('Daging', 'Meat'), 40000, 34000, 20, 'kg', { timbang: true, warna: 'jambu' }),
  b(t('Daging sapi', 'Beef'), t('Daging', 'Meat'), 140000, 122000, 8, 'kg', { timbang: true, warna: 'saga' }),
  b(t('Ikan lele', 'Catfish'), t('Ikan', 'Fish'), 30000, 24000, 15, 'kg', { timbang: true, warna: 'batu' }),
  b(t('Ikan kembung', 'Mackerel'), t('Ikan', 'Fish'), 48000, 39000, 10, 'kg', { timbang: true, warna: 'langit' }),
  b(t('Udang segar', 'Fresh shrimp'), t('Ikan', 'Fish'), 95000, 80000, 5, 'kg', { timbang: true, warna: 'jambu' }),
  b(t('Cabai rawit', "Bird's eye chili"), t('Bumbu', 'Spices'), 70000, 58000, 6, 'kg', { timbang: true, warna: 'saga', foto: 'cabai' }),
  b(t('Bawang merah', 'Shallots'), t('Bumbu', 'Spices'), 42000, 35000, 12, 'kg', { timbang: true, warna: 'terung', foto: 'bawang' }),
  b(t('Bawang putih', 'Garlic'), t('Bumbu', 'Spices'), 40000, 33000, 10, 'kg', { timbang: true, warna: 'kapas' }),
  b(t('Paket bumbu dapur', 'Cooking spice pack'), t('Bumbu', 'Spices'), 5000, 3000, 20, t('pak', 'pack')),
]
