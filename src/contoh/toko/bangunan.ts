import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Semen portland 40 kg', 'Portland cement 40 kg'), t('Semen dan pasir', 'Cement and sand'), 58000, 52000, 120, t('sak', 'sack'), { warna: 'batu', grosir: [[20, 56500], [50, 55500]] }),
  b(t('Semen putih 1 kg', 'White cement 1 kg'), t('Semen dan pasir', 'Cement and sand'), 7000, 5200, 40, 'pcs', { kode: 1 }),
  b(t('Pasir pasang karung', 'Bagged masonry sand'), t('Semen dan pasir', 'Cement and sand'), 18000, 13000, 80, t('sak', 'sack'), { warna: 'gandum' }),
  b(t('Besi beton 8 mm', 'Rebar 8 mm'), t('Besi dan kayu', 'Steel and wood'), 55000, 47000, 90, t('batang', 'length'), { isi: '12 m', warna: 'batu', grosir: [[20, 53000]] }),
  b(t('Kayu kaso 4x6', 'Timber 4x6'), t('Besi dan kayu', 'Steel and wood'), 32000, 26000, 70, t('batang', 'length'), { isi: '4 m', warna: 'kopi' }),
  b(t('Triplek 9 mm', 'Plywood 9 mm'), t('Besi dan kayu', 'Steel and wood'), 105000, 90000, 25, t('lembar', 'sheet'), { isi: '122 x 244 cm' }),
  b(t('Cat tembok', 'Wall paint'), t('Cat', 'Paint'), 45000, 37000, 0, 'pcs', { kode: 2, varian: [[t('Putih 1 kg', 'White 1 kg'), 24], [t('Krem 1 kg', 'Cream 1 kg'), 10], [t('Putih 5 kg', 'White 5 kg'), 8, 175000]] }),
  b(t('Cat kayu dan besi 1 kg', 'Wood and metal paint 1 kg'), t('Cat', 'Paint'), 72000, 62000, 0, 'pcs', { kode: 3, varian: [[t('Hitam', 'Black'), 9], [t('Putih', 'White'), 12], [t('Cokelat', 'Brown'), 6]] }),
  b(t('Kuas cat 3 inci', '3 inch paintbrush'), t('Cat', 'Paint'), 12000, 8000, 30, 'pcs', { kode: 4 }),
  b(t('Pipa PVC', 'PVC pipe'), t('Pipa dan keran', 'Pipes and faucets'), 32000, 26000, 0, t('batang', 'length'), { isi: '4 m', varian: [[t('1/2 inci', '1/2 inch'), 45], [t('3/4 inci', '3/4 inch'), 30, 42000], [t('1 inci', '1 inch'), 24, 55000]] }),
  b(t('Keran air 1/2 inci', 'Faucet 1/2 inch'), t('Pipa dan keran', 'Pipes and faucets'), 25000, 18000, 35, 'pcs', { kode: 5 }),
  b(t('Lem pipa PVC', 'PVC pipe glue'), t('Pipa dan keran', 'Pipes and faucets'), 9000, 6500, 40, 'pcs', { kode: 6 }),
  b(t('Kabel listrik 2x1,5 mm', 'Electrical cable 2x1.5 mm'), t('Listrik', 'Electrical'), 11000, 8500, 300, 'meter', { timbang: true, warna: 'kunyit', grosir: [[50, 10000]] }),
  b(t('Lampu LED 9 watt', 'LED bulb 9 watt'), t('Listrik', 'Electrical'), 22000, 16000, 48, 'pcs', { kode: 7, lain: [[t('Dus', 'Box'), 50, 950000]] }),
  b(t('Stop kontak 2 lubang', '2-outlet power socket'), t('Listrik', 'Electrical'), 18000, 13000, 25, 'pcs', { kode: 8 }),
  b(t('Paku kayu', 'Wood nails'), t('Paku dan baut', 'Nails and bolts'), 22000, 18000, 40, 'kg', { timbang: true, warna: 'batu' }),
  b(t('Kawat bendrat', 'Binding wire'), t('Paku dan baut', 'Nails and bolts'), 24000, 19500, 25, 'kg', { timbang: true }),
  b(t('Sekrup gipsum', 'Drywall screws'), t('Paku dan baut', 'Nails and bolts'), 35000, 27000, 18, t('dus', 'box'), { isi: '500 pcs', kode: 9 }),
]
