import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Servis ringan motor', 'Motorcycle tune-up'), t('Jasa', 'Services'), 60000, 0, 0, t('kali', 'service'), { lacak: false }),
  b(t('Ganti oli', 'Oil change'), t('Jasa', 'Services'), 10000, 0, 0, t('kali', 'service'), { lacak: false }),
  b(t('Tambal ban tubeless', 'Tubeless tire patch'), t('Jasa', 'Services'), 20000, 5000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Cuci motor', 'Motorcycle wash'), t('Jasa', 'Services'), 18000, 6000, 0, t('kali', 'service'), { lacak: false, warna: 'langit' }),
  b(t('Cuci mobil', 'Car wash'), t('Jasa', 'Services'), 50000, 18000, 0, t('kali', 'service'), { lacak: false }),
  b(t('Servis besar', 'Full service'), t('Jasa', 'Services'), 0, 0, 0, t('kali', 'service'), { lacak: false }),
  b(t('Oli motor matik 0,8 L', 'Scooter oil 0.8 L'), t('Oli', 'Oil'), 58000, 47000, 36, t('botol', 'bottle'), { kode: 1 }),
  b(t('Oli motor bebek 0,8 L', 'Moped oil 0.8 L'), t('Oli', 'Oil'), 52000, 42000, 30, t('botol', 'bottle'), { kode: 2 }),
  b(t('Oli gardan matik', 'Scooter gear oil'), t('Oli', 'Oil'), 18000, 12500, 24, t('botol', 'bottle'), { kode: 3 }),
  b(t('Busi motor', 'Spark plug'), t('Suku cadang', 'Parts'), 25000, 16000, 40, 'pcs', { kode: 4 }),
  b(t('Kampas rem depan', 'Front brake pads'), t('Suku cadang', 'Parts'), 55000, 36000, 20, 'set', { kode: 5 }),
  b(t('Filter udara matik', 'Scooter air filter'), t('Suku cadang', 'Parts'), 60000, 42000, 15, 'pcs', { kode: 6 }),
  b(t('V-belt matik', 'Scooter drive belt'), t('Suku cadang', 'Parts'), 135000, 98000, 8, 'pcs', { kode: 7 }),
  b(t('Ban luar 80/90-14', 'Tire 80/90-14'), t('Ban', 'Tires'), 215000, 170000, 10, 'pcs', { kode: 8, warna: 'batu' }),
  b(t('Ban dalam ring 17', 'Inner tube, 17 inch'), t('Ban', 'Tires'), 40000, 28000, 18, 'pcs', { kode: 9 }),
  b(t('Aki kering 12V 5Ah', 'Sealed battery 12V 5Ah'), t('Aki', 'Batteries'), 235000, 190000, 6, 'pcs', { kode: 10 }),
]
