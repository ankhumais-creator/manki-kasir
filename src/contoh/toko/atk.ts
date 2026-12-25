import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Pulpen hitam', 'Black pen'), t('Alat tulis', 'Stationery'), 3000, 1800, 144, 'pcs', { kode: 1, lain: [[t('Lusin', 'Dozen'), 12, 30000]], grosir: [[6, 2700]] }),
  b(t('Pensil 2B', '2B pencil'), t('Alat tulis', 'Stationery'), 3000, 1700, 120, 'pcs', { kode: 2, lain: [[t('Lusin', 'Dozen'), 12, 30000]] }),
  b(t('Penghapus', 'Eraser'), t('Alat tulis', 'Stationery'), 2000, 1100, 80, 'pcs', { kode: 3 }),
  b(t('Penggaris 30 cm', '30 cm ruler'), t('Alat tulis', 'Stationery'), 5000, 3000, 40, 'pcs', { kode: 4 }),
  b(t('Spidol papan tulis', 'Whiteboard marker'), t('Alat tulis', 'Stationery'), 9000, 6500, 48, 'pcs', { kode: 5, lain: [[t('Lusin', 'Dozen'), 12, 96000]] }),
  b(t('Buku tulis 38 lembar', 'Notebook, 38 sheets'), t('Buku', 'Books'), 4500, 3300, 200, 'pcs', { kode: 6, lain: [[t('Pak', 'Pack'), 10, 40000]], grosir: [[50, 3800]] }),
  b(t('Buku gambar A4', 'A4 sketchbook'), t('Buku', 'Books'), 6000, 4200, 60, 'pcs', { kode: 7 }),
  b(t('Buku kas folio', 'Cash ledger'), t('Buku', 'Books'), 18000, 13000, 25, 'pcs', { kode: 8 }),
  b(t('Kertas HVS A4 70 gsm', 'A4 copy paper 70 gsm'), t('Kertas', 'Paper'), 55000, 48000, 30, t('rim', 'ream'), { isi: t('500 lembar', '500 sheets'), kode: 9, warna: 'kapas', grosir: [[5, 53000]] }),
  b(t('Kertas karton', 'Poster board'), t('Kertas', 'Paper'), 4000, 2500, 100, 'pcs'),
  b(t('Kertas lipat', 'Origami paper'), t('Kertas', 'Paper'), 5000, 3200, 70, t('pak', 'pack'), { kode: 10 }),
  b(t('Amplop putih', 'White envelopes'), t('Kertas', 'Paper'), 22000, 16000, 20, t('pak', 'pack'), { isi: t('100 lembar', '100 pcs'), kode: 11 }),
  b(t('Mobil-mobilan plastik', 'Plastic toy car'), t('Mainan', 'Toys'), 25000, 16000, 18, 'pcs'),
  b(t('Balok susun', 'Building blocks'), t('Mainan', 'Toys'), 55000, 38000, 10, 'pcs', { kode: 12 }),
  b(t('Kertas kado', 'Wrapping paper'), t('Kado', 'Gifts'), 3000, 1600, 90, 'pcs', { grosir: [[10, 2500]] }),
  b(t('Kotak kado', 'Gift box'), t('Kado', 'Gifts'), 15000, 9000, 25, 'pcs'),
]
