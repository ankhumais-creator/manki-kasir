import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('HP Android 6,5 inci', '6.5-inch Android phone'), t('HP', 'Phones'), 1650000, 1480000, 0, 'unit', { varian: [[t('4/128 GB Hitam', '4/128 GB Black'), 4], [t('4/128 GB Biru', '4/128 GB Blue'), 3], [t('8/256 GB Hitam', '8/256 GB Black'), 2, 2250000]], seri: true, garansi: 365 }),
  b(t('HP tombol dual SIM', 'Dual SIM keypad phone'), t('HP', 'Phones'), 250000, 200000, 5, 'unit', { kode: 1, seri: true, garansi: 365 }),
  b(t('Kabel data USB-C 1 m', 'USB-C cable 1 m'), t('Aksesori', 'Accessories'), 25000, 13000, 40, 'pcs', { kode: 2 }),
  b(t('Kepala charger 20 watt', '20W wall charger'), t('Aksesori', 'Accessories'), 75000, 48000, 20, 'pcs', { kode: 3 }),
  b(t('Earphone kabel', 'Wired earphones'), t('Aksesori', 'Accessories'), 35000, 20000, 0, 'pcs', { kode: 4, varian: [[t('Hitam', 'Black'), 12], [t('Putih', 'White'), 15]] }),
  b(t('Kartu memori', 'Memory card'), t('Aksesori', 'Accessories'), 65000, 48000, 0, 'pcs', { kode: 5, varian: [['32 GB', 15], ['64 GB', 10, 95000], ['128 GB', 6, 165000]] }),
  b(t('Casing silikon', 'Silicone case'), t('Aksesori', 'Accessories'), 25000, 10000, 0, 'pcs', { varian: [[t('Bening', 'Clear'), 25], [t('Hitam', 'Black'), 18]] }),
  b(t('Tempered glass', 'Screen protector'), t('Aksesori', 'Accessories'), 25000, 7000, 50, 'pcs'),
  b('Power bank 10.000 mAh', t('Aksesori', 'Accessories'), 165000, 120000, 8, 'pcs', { kode: 6, garansi: 180 }),
  b(t('Pulsa 10.000', 'Airtime Rp10.000'), t('Pulsa dan data', 'Airtime and data'), 12000, 10300, 0, 'pcs', { lacak: false }),
  b(t('Pulsa 50.000', 'Airtime Rp50.000'), t('Pulsa dan data', 'Airtime and data'), 52000, 50100, 0, 'pcs', { lacak: false }),
  b(t('Kartu perdana data 10 GB', 'Data SIM card 10 GB'), t('Pulsa dan data', 'Airtime and data'), 45000, 36000, 20, 'pcs', { kode: 7 }),
  b(t('Voucher data 5 GB', 'Data voucher 5 GB'), t('Pulsa dan data', 'Airtime and data'), 30000, 26000, 30, 'pcs', { kode: 8 }),
  b(t('Jasa pasang antigores', 'Screen protector install'), t('Servis', 'Repairs'), 10000, 0, 0, 'unit', { lacak: false }),
  b(t('Servis HP', 'Phone repair'), t('Servis', 'Repairs'), 0, 0, 0, 'unit', { lacak: false }),
  b(t('Ganti baterai HP', 'Phone battery replacement'), t('Servis', 'Repairs'), 0, 0, 0, 'unit', { lacak: false }),
]
