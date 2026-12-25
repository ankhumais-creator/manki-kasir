import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Makanan kucing dewasa curah', 'Loose adult cat food'), t('Pakan kucing', 'Cat food'), 32000, 25000, 45, 'kg', { timbang: true, warna: 'jeruk', member: 30000 }),
  b(t('Makanan anak kucing curah', 'Loose kitten food'), t('Pakan kucing', 'Cat food'), 40000, 32000, 20, 'kg', { timbang: true }),
  b(t('Makanan kucing basah sachet', 'Wet cat food pouch'), t('Pakan kucing', 'Cat food'), 7000, 5200, 120, t('bungkus', 'pack'), { isi: '85 g', kode: 1 }),
  b(t('Makanan kucing 20 kg', 'Cat food 20 kg'), t('Pakan kucing', 'Cat food'), 520000, 450000, 6, t('karung', 'sack'), { kode: 2 }),
  b(t('Makanan anjing curah', 'Loose dog food'), t('Pakan anjing', 'Dog food'), 38000, 29000, 25, 'kg', { timbang: true, warna: 'kopi' }),
  b(t('Makanan anjing 1,5 kg', 'Dog food 1.5 kg'), t('Pakan anjing', 'Dog food'), 75000, 58000, 12, t('bungkus', 'pack'), { kode: 3 }),
  b(t('Camilan tulang anjing', 'Dog chew bones'), t('Pakan anjing', 'Dog food'), 25000, 17000, 30, t('bungkus', 'pack'), { kode: 4 }),
  b(t('Pasir gumpal wangi 5 L', 'Scented clumping litter 5 L'), t('Pasir', 'Cat litter'), 35000, 26000, 35, t('bungkus', 'pack'), { kode: 5, member: 33000 }),
  b(t('Pasir gumpal 25 kg', 'Clumping litter 25 kg'), t('Pasir', 'Cat litter'), 110000, 85000, 10, t('karung', 'sack'), { kode: 6, warna: 'batu' }),
  b(t('Kalung lonceng', 'Collar with bell'), t('Perlengkapan', 'Supplies'), 12000, 6000, 40, 'pcs'),
  b(t('Tempat makan', 'Food bowl'), t('Perlengkapan', 'Supplies'), 20000, 12000, 25, 'pcs'),
  b(t('Kandang lipat sedang', 'Medium folding cage'), t('Perlengkapan', 'Supplies'), 250000, 185000, 4, 'pcs'),
  b(t('Sampo kucing 250 ml', 'Cat shampoo 250 ml'), 'Grooming', 35000, 23000, 18, 'pcs', { kode: 7 }),
  b(t('Grooming mandi kucing', 'Cat bath'), 'Grooming', 65000, 15000, 0, 'pcs', { lacak: false }),
  b(t('Grooming kutu dan jamur', 'Flea and fungus treatment'), 'Grooming', 90000, 25000, 0, 'pcs', { lacak: false }),
]
