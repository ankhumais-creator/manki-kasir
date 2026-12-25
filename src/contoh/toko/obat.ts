import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Parasetamol 500 mg', 'Paracetamol 500 mg'), t('Obat bebas', 'Medicine'), 5000, 3200, 60, 'strip', { isi: t('10 tablet', '10 tablets'), kode: 1, lain: [['Box', 10, 45000]] }),
  b(t('Obat maag tablet', 'Antacid tablets'), t('Obat bebas', 'Medicine'), 9000, 6800, 30, 'strip', { isi: t('10 tablet', '10 tablets'), kode: 2 }),
  b(t('Obat batuk sirup', 'Cough syrup'), t('Obat bebas', 'Medicine'), 18000, 14000, 18, t('botol', 'bottle'), { isi: '60 ml', kode: 3 }),
  b(t('Minyak kayu putih', 'Eucalyptus oil'), t('Obat bebas', 'Medicine'), 26000, 21000, 24, t('botol', 'bottle'), { isi: '60 ml', kode: 4, member: 25000 }),
  b(t('Plester luka', 'Adhesive bandages'), t('Obat bebas', 'Medicine'), 8000, 5500, 25, 'box', { isi: '10 pcs', kode: 5 }),
  b('Vitamin C 500 mg', t('Vitamin', 'Vitamins'), 10000, 7200, 40, 'strip', { isi: t('10 tablet', '10 tablets'), kode: 6, lain: [['Box', 10, 92000]] }),
  b('Vitamin D3 1000 IU', t('Vitamin', 'Vitamins'), 65000, 48000, 12, t('botol', 'bottle'), { isi: t('60 tablet', '60 tablets'), kode: 7, member: 62000 }),
  b(t('Multivitamin anak sirup', "Kids' multivitamin syrup"), t('Vitamin', 'Vitamins'), 38000, 29000, 14, t('botol', 'bottle'), { isi: '100 ml', kode: 8 }),
  b(t('Sabun cuci muka', 'Face wash'), t('Kosmetik', 'Cosmetics'), 32000, 24000, 20, 'tube', { isi: '100 ml', kode: 9 }),
  b(t('Tabir surya SPF 50', 'Sunscreen SPF 50'), t('Kosmetik', 'Cosmetics'), 55000, 39000, 18, 'tube', { isi: '50 ml', kode: 10, member: 52000 }),
  b(t('Pelembap wajah', 'Face moisturizer'), t('Kosmetik', 'Cosmetics'), 45000, 32000, 15, 'pcs', { isi: '50 g', kode: 11 }),
  b('Lip balm', t('Kosmetik', 'Cosmetics'), 25000, 16000, 25, 'pcs', { kode: 12 }),
  b(t('Pasta gigi', 'Toothpaste'), t('Perawatan', 'Personal care'), 14000, 11000, 30, 'tube', { isi: '150 g', kode: 13 }),
  b(t('Body lotion', 'Body lotion'), t('Perawatan', 'Personal care'), 30000, 23000, 16, t('botol', 'bottle'), { isi: '200 ml', kode: 14 }),
  b(t('Popok bayi ukuran M', 'Baby diapers, size M'), t('Bayi', 'Baby'), 58000, 49000, 14, 'pcs', { isi: t('isi 30', '30 pcs'), kode: 15 }),
  b(t('Minyak telon', 'Baby massage oil'), t('Bayi', 'Baby'), 28000, 22000, 20, t('botol', 'bottle'), { isi: '60 ml', kode: 16 }),
  b(t('Susu formula 1-3 tahun', 'Toddler formula, 1-3 years'), t('Bayi', 'Baby'), 95000, 84000, 10, 'box', { isi: '700 g', kode: 17 }),
]
