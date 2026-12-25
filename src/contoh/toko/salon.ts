import { t } from '../../inti/bahasa.ts'
import { b, grup } from '../bantu.ts'

export default [
  b(t('Potong rambut pria', "Men's haircut"), t('Rambut', 'Hair'), 30000, 5000, 0, t('kali', 'service'), { lacak: false, member: 25000, pilihan: [grup('tb', t('Tambahan', 'Extras'), [[t('Keramas', 'Hair wash'), 10000], [t('Cukur jenggot', 'Beard shave'), 10000]], true)] }),
  b(t('Potong rambut wanita', "Women's haircut"), t('Rambut', 'Hair'), 50000, 8000, 0, t('kali', 'service'), { lacak: false, pilihan: [panjang(15000)] }),
  b(t('Creambath', 'Hair spa'), t('Rambut', 'Hair'), 70000, 22000, 0, t('kali', 'service'), { lacak: false, member: 65000, pilihan: [panjang(15000)] }),
  b(t('Cat rambut', 'Hair coloring'), t('Rambut', 'Hair'), 150000, 60000, 0, t('kali', 'service'), { lacak: false, pilihan: [panjang(50000)] }),
  b(t('Smoothing', 'Hair smoothing'), t('Rambut', 'Hair'), 250000, 90000, 0, t('kali', 'service'), { lacak: false, pilihan: [panjang(75000)] }),
  b('Facial', t('Wajah', 'Face'), 100000, 35000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Totok wajah', 'Face massage'), t('Wajah', 'Face'), 60000, 10000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Pijat badan 60 menit', '60-minute body massage'), t('Badan', 'Body'), 100000, 40000, 0, t('kali', 'service'), { lacak: false, member: 90000 }),
  b(t('Lulur badan', 'Body scrub'), t('Badan', 'Body'), 120000, 45000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Manikur', 'Manicure'), t('Kuku', 'Nails'), 60000, 15000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Pedikur', 'Pedicure'), t('Kuku', 'Nails'), 70000, 18000, 0, t('kali', 'service'), { lacak: false }),
  b('Pomade', t('Produk', 'Products'), 65000, 42000, 18, 'pcs', { kode: 1 }),
  b(t('Vitamin rambut', 'Hair serum'), t('Produk', 'Products'), 45000, 28000, 20, t('botol', 'bottle'), { isi: '60 ml', kode: 2 }),
  b(t('Sampo salon 250 ml', 'Salon shampoo 250 ml'), t('Produk', 'Products'), 75000, 52000, 12, t('botol', 'bottle'), { kode: 3 }),
]

function panjang(selisih: number) {
  return grup('pj', t('Panjang rambut', 'Hair length'), [t('Pendek', 'Short'), [t('Sedang', 'Medium'), selisih], [t('Panjang', 'Long'), selisih * 2]])
}
