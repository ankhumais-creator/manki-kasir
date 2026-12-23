import { b, grup } from '../bantu.ts'

export default [
  b('Potong rambut pria', 'Rambut', 30000, 5000, 0, 'kali', { lacak: false, member: 25000, pilihan: [grup('tb', 'Tambahan', [['Keramas', 10000], ['Cukur jenggot', 10000]], true)] }),
  b('Potong rambut wanita', 'Rambut', 50000, 8000, 0, 'kali', { lacak: false, pilihan: [panjang(15000)] }),
  b('Creambath', 'Rambut', 70000, 22000, 0, 'kali', { lacak: false, member: 65000, pilihan: [panjang(15000)] }),
  b('Cat rambut', 'Rambut', 150000, 60000, 0, 'kali', { lacak: false, pilihan: [panjang(50000)] }),
  b('Smoothing', 'Rambut', 250000, 90000, 0, 'kali', { lacak: false, pilihan: [panjang(75000)] }),
  b('Facial', 'Wajah', 100000, 35000, 0, 'kali', { lacak: false }),
  b('Totok wajah', 'Wajah', 60000, 10000, 0, 'kali', { lacak: false }),
  b('Pijat badan 60 menit', 'Badan', 100000, 40000, 0, 'kali', { lacak: false, member: 90000 }),
  b('Lulur badan', 'Badan', 120000, 45000, 0, 'kali', { lacak: false }),
  b('Manikur', 'Kuku', 60000, 15000, 0, 'kali', { lacak: false }),
  b('Pedikur', 'Kuku', 70000, 18000, 0, 'kali', { lacak: false }),
  b('Pomade', 'Produk', 65000, 42000, 18, 'pcs', { kode: 1 }),
  b('Vitamin rambut', 'Produk', 45000, 28000, 20, 'botol', { isi: '60 ml', kode: 2 }),
  b('Sampo salon 250 ml', 'Produk', 75000, 52000, 12, 'botol', { kode: 3 }),
]

function panjang(selisih: number) {
  return grup('pj', 'Panjang rambut', ['Pendek', ['Sedang', selisih], ['Panjang', selisih * 2]])
}
