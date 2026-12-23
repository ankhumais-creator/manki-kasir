import { b, grup } from '../bantu.ts'

export default [
  b('Nasi putih', 'Makanan', 6000, 2800, 0, 'porsi', { lacak: false, warna: 'kapas', foto: 'beras', pilihan: [grup('pr', 'Porsi', ['Biasa', ['Jumbo', 3000]])] }),
  b('Nasi goreng', 'Makanan', 18000, 9000, 0, 'porsi', { lacak: false, foto: 'nasigoreng', pilihan: [pedas(), tambahan()] }),
  b('Mi goreng', 'Makanan', 16000, 8000, 0, 'porsi', { lacak: false, pilihan: [pedas(), tambahan()] }),
  b('Soto ayam', 'Makanan', 18000, 9500, 0, 'porsi', { lacak: false, warna: 'kunyit', pilihan: [pedas()] }),
  b('Ayam goreng', 'Lauk', 14000, 9000, 0, 'pcs', { lacak: false, warna: 'jeruk' }),
  b('Ayam geprek', 'Lauk', 16000, 9500, 0, 'porsi', { lacak: false, warna: 'saga', pilihan: [pedas()] }),
  b('Rendang sapi', 'Lauk', 18000, 12500, 0, 'pcs', { lacak: false, warna: 'kopi' }),
  b('Ikan lele goreng', 'Lauk', 12000, 7500, 0, 'pcs', { lacak: false }),
  b('Telur dadar', 'Lauk', 7000, 3800, 0, 'pcs', { lacak: false, warna: 'kunyit' }),
  b('Tempe goreng', 'Lauk', 2000, 1000, 0, 'pcs', { lacak: false }),
  b('Sayur asem', 'Lauk', 7000, 3500, 0, 'porsi', { lacak: false, warna: 'pandan' }),
  b('Es teh manis', 'Minuman', 5000, 1800, 0, 'gelas', { lacak: false, pilihan: [gula()] }),
  b('Es jeruk', 'Minuman', 8000, 3500, 0, 'gelas', { lacak: false, warna: 'jeruk', pilihan: [gula()] }),
  b('Kopi hitam', 'Minuman', 6000, 2200, 0, 'gelas', { lacak: false, warna: 'kopi', pilihan: [gula()] }),
  b('Sambal', 'Tambahan', 3000, 1200, 0, 'porsi', { lacak: false, warna: 'saga', foto: 'cabai' }),
  b('Kerupuk', 'Tambahan', 2000, 1200, 0, 'pcs', { lacak: false }),
]

function pedas() {
  return grup('pd', 'Level pedas', ['Tidak pedas', 'Sedang', 'Pedas', ['Ekstra pedas', 2000]])
}

function tambahan() {
  return grup('tb', 'Topping', [['Telur ceplok', 5000], ['Ayam suwir', 6000], ['Bakso', 5000]], true)
}

function gula() {
  return grup('gl', 'Gula', ['Normal', 'Sedikit', 'Tanpa gula'])
}
