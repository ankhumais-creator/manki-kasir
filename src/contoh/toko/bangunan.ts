import { b } from '../bantu.ts'

export default [
  b('Semen portland 40 kg', 'Semen dan pasir', 58000, 52000, 120, 'sak', { warna: 'batu', grosir: [[20, 56500], [50, 55500]] }),
  b('Semen putih 1 kg', 'Semen dan pasir', 7000, 5200, 40, 'pcs', { kode: 1 }),
  b('Pasir pasang karung', 'Semen dan pasir', 18000, 13000, 80, 'sak', { warna: 'gandum' }),
  b('Besi beton 8 mm', 'Besi dan kayu', 55000, 47000, 90, 'batang', { isi: '12 m', warna: 'batu', grosir: [[20, 53000]] }),
  b('Kayu kaso 4x6', 'Besi dan kayu', 32000, 26000, 70, 'batang', { isi: '4 m', warna: 'kopi' }),
  b('Triplek 9 mm', 'Besi dan kayu', 105000, 90000, 25, 'lembar', { isi: '122 x 244 cm' }),
  b('Cat tembok', 'Cat', 45000, 37000, 0, 'pcs', { kode: 2, varian: [['Putih 1 kg', 24], ['Krem 1 kg', 10], ['Putih 5 kg', 8, 175000]] }),
  b('Cat kayu dan besi 1 kg', 'Cat', 72000, 62000, 0, 'pcs', { kode: 3, varian: [['Hitam', 9], ['Putih', 12], ['Cokelat', 6]] }),
  b('Kuas cat 3 inci', 'Cat', 12000, 8000, 30, 'pcs', { kode: 4 }),
  b('Pipa PVC', 'Pipa dan keran', 32000, 26000, 0, 'batang', { isi: '4 m', varian: [['1/2 inci', 45], ['3/4 inci', 30, 42000], ['1 inci', 24, 55000]] }),
  b('Keran air 1/2 inci', 'Pipa dan keran', 25000, 18000, 35, 'pcs', { kode: 5 }),
  b('Lem pipa PVC', 'Pipa dan keran', 9000, 6500, 40, 'pcs', { kode: 6 }),
  b('Kabel listrik 2x1,5 mm', 'Listrik', 11000, 8500, 300, 'meter', { timbang: true, warna: 'kunyit', grosir: [[50, 10000]] }),
  b('Lampu LED 9 watt', 'Listrik', 22000, 16000, 48, 'pcs', { kode: 7, lain: [['Dus', 50, 950000]] }),
  b('Stop kontak 2 lubang', 'Listrik', 18000, 13000, 25, 'pcs', { kode: 8 }),
  b('Paku kayu', 'Paku dan baut', 22000, 18000, 40, 'kg', { timbang: true, warna: 'batu' }),
  b('Kawat bendrat', 'Paku dan baut', 24000, 19500, 25, 'kg', { timbang: true }),
  b('Sekrup gipsum', 'Paku dan baut', 35000, 27000, 18, 'dus', { isi: '500 pcs', kode: 9 }),
]
