import { b, grup } from '../bantu.ts'

export default [
  b('Kopi susu aren', 'Kopi', 22000, 8500, 0, 'gelas', { lacak: false, warna: 'kopi', foto: 'kopisusu', pilihan: minum() }),
  b('Americano', 'Kopi', 20000, 5500, 0, 'gelas', { lacak: false, warna: 'kopi', pilihan: minum() }),
  b('Cappuccino', 'Kopi', 26000, 9000, 0, 'gelas', { lacak: false, warna: 'gandum', foto: 'cappuccino', pilihan: minum() }),
  b('Latte', 'Kopi', 27000, 9500, 0, 'gelas', { lacak: false, warna: 'kopi', pilihan: minum() }),
  b('Espresso', 'Kopi', 16000, 4800, 0, 'gelas', { lacak: false, warna: 'kopi' }),
  b('Biji kopi sangrai 200 g', 'Kopi', 90000, 60000, 0, 'pcs', { lacak: false, warna: 'kopi', foto: 'bijikopi' }),
  b('Matcha latte', 'Bukan kopi', 28000, 11000, 0, 'gelas', { lacak: false, warna: 'melon', pilihan: minum() }),
  b('Cokelat', 'Bukan kopi', 25000, 9000, 0, 'gelas', { lacak: false, warna: 'kopi', pilihan: minum() }),
  b('Teh leci', 'Bukan kopi', 21000, 6500, 0, 'gelas', { lacak: false, pilihan: minum() }),
  b('Teh lemon', 'Bukan kopi', 18000, 5000, 0, 'gelas', { lacak: false, warna: 'kunyit', pilihan: minum() }),
  b('Air mineral', 'Bukan kopi', 8000, 3000, 0, 'gelas', { lacak: false, warna: 'langit' }),
  b('Nasi goreng kampung', 'Makanan', 32000, 14000, 0, 'porsi', { lacak: false, foto: 'nasigoreng', pilihan: makan() }),
  b('Ayam geprek', 'Makanan', 30000, 13500, 0, 'porsi', { lacak: false, warna: 'saga', pilihan: makan() }),
  b('Mi godog', 'Makanan', 27000, 10500, 0, 'porsi', { lacak: false, pilihan: makan() }),
  b('Kentang goreng', 'Camilan', 22000, 8500, 0, 'porsi', { lacak: false, warna: 'kunyit', foto: 'kentang' }),
  b('Roti bakar', 'Camilan', 20000, 8000, 0, 'porsi', { lacak: false, foto: 'roti' }),
  b('Pisang goreng', 'Camilan', 18000, 6500, 0, 'porsi', { lacak: false, warna: 'kunyit', foto: 'pisang' }),
  b('Croissant', 'Camilan', 24000, 12000, 0, 'pcs', { lacak: false, warna: 'gandum', foto: 'croissant' }),
  b('Kue keju', 'Camilan', 33000, 16000, 0, 'pcs', { lacak: false, foto: 'kuekeju' }),
]

function minum() {
  return [
    grup('uk', 'Ukuran', ['Reguler', ['Besar', 5000]]),
    grup('gl', 'Gula', ['Normal', 'Sedikit', 'Tanpa gula']),
    grup('tp', 'Topping', [['Espresso', 6000], ['Boba', 5000], ['Krim keju', 7000]], true),
  ]
}

function makan() {
  return [
    grup('pd', 'Pedas', ['Tidak pedas', 'Sedang', 'Pedas']),
    grup('tb', 'Tambahan', [['Telur', 5000], ['Nasi', 6000], ['Keju', 6000]], true),
  ]
}
