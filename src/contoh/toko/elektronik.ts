import { b } from '../bantu.ts'

export default [
  b('HP Android 6,5 inci', 'HP', 1650000, 1480000, 0, 'unit', { varian: [['4/128 GB Hitam', 4], ['4/128 GB Biru', 3], ['8/256 GB Hitam', 2, 2250000]], seri: true, garansi: 365 }),
  b('HP tombol dual SIM', 'HP', 250000, 200000, 5, 'unit', { kode: 1, seri: true, garansi: 365 }),
  b('Kabel data USB-C 1 m', 'Aksesori', 25000, 13000, 40, 'pcs', { kode: 2 }),
  b('Kepala charger 20 watt', 'Aksesori', 75000, 48000, 20, 'pcs', { kode: 3 }),
  b('Earphone kabel', 'Aksesori', 35000, 20000, 0, 'pcs', { kode: 4, varian: [['Hitam', 12], ['Putih', 15]] }),
  b('Kartu memori', 'Aksesori', 65000, 48000, 0, 'pcs', { kode: 5, varian: [['32 GB', 15], ['64 GB', 10, 95000], ['128 GB', 6, 165000]] }),
  b('Casing silikon', 'Aksesori', 25000, 10000, 0, 'pcs', { varian: [['Bening', 25], ['Hitam', 18]] }),
  b('Kaca antigores', 'Aksesori', 25000, 7000, 50, 'pcs'),
  b('Power bank 10.000 mAh', 'Aksesori', 165000, 120000, 8, 'pcs', { kode: 6, garansi: 180 }),
  b('Pulsa 10.000', 'Pulsa dan data', 12000, 10300, 0, 'pcs', { lacak: false }),
  b('Pulsa 50.000', 'Pulsa dan data', 52000, 50100, 0, 'pcs', { lacak: false }),
  b('Kartu perdana data 10 GB', 'Pulsa dan data', 45000, 36000, 20, 'pcs', { kode: 7 }),
  b('Voucher data 5 GB', 'Pulsa dan data', 30000, 26000, 30, 'pcs', { kode: 8 }),
  b('Jasa pasang antigores', 'Servis', 10000, 0, 0, 'unit', { lacak: false }),
  b('Servis HP', 'Servis', 0, 0, 0, 'unit', { lacak: false }),
  b('Ganti baterai HP', 'Servis', 0, 0, 0, 'unit', { lacak: false }),
]
