import { b } from '../bantu.ts'

export default [
  b('Servis ringan motor', 'Jasa', 60000, 0, 0, 'kali', { lacak: false }),
  b('Ganti oli', 'Jasa', 10000, 0, 0, 'kali', { lacak: false }),
  b('Tambal ban tubeless', 'Jasa', 20000, 5000, 0, 'kali', { lacak: false }),
  b('Cuci motor', 'Jasa', 18000, 6000, 0, 'kali', { lacak: false, warna: 'langit' }),
  b('Cuci mobil', 'Jasa', 50000, 18000, 0, 'kali', { lacak: false }),
  b('Servis besar', 'Jasa', 0, 0, 0, 'kali', { lacak: false }),
  b('Oli motor matik 0,8 L', 'Oli', 58000, 47000, 36, 'botol', { kode: 1 }),
  b('Oli motor bebek 0,8 L', 'Oli', 52000, 42000, 30, 'botol', { kode: 2 }),
  b('Oli gardan matik', 'Oli', 18000, 12500, 24, 'botol', { kode: 3 }),
  b('Busi motor', 'Suku cadang', 25000, 16000, 40, 'pcs', { kode: 4 }),
  b('Kampas rem depan', 'Suku cadang', 55000, 36000, 20, 'set', { kode: 5 }),
  b('Filter udara matik', 'Suku cadang', 60000, 42000, 15, 'pcs', { kode: 6 }),
  b('V-belt matik', 'Suku cadang', 135000, 98000, 8, 'pcs', { kode: 7 }),
  b('Ban luar 80/90-14', 'Ban', 215000, 170000, 10, 'pcs', { kode: 8, warna: 'batu' }),
  b('Ban dalam ring 17', 'Ban', 40000, 28000, 18, 'pcs', { kode: 9 }),
  b('Aki kering 12V 5Ah', 'Aki', 235000, 190000, 6, 'pcs', { kode: 10 }),
]
