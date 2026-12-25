import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Kantong plastik besar', 'Large plastic bag'), t('Barang', 'Items'), 1000, 600, 200, 'pcs'),
  b(t('Air mineral 600 ml', 'Bottled water 600 ml'), t('Barang', 'Items'), 4000, 2700, 48, 'pcs', { kode: 1, warna: 'langit' }),
  b(t('Tisu 250 lembar', 'Tissues, 250 sheets'), t('Barang', 'Items'), 12000, 9000, 24, 'pcs', { kode: 2 }),
  b(t('Baterai AA isi 2', 'AA batteries, 2-pack'), t('Barang', 'Items'), 10000, 7000, 30, 'pcs', { kode: 3 }),
  b(t('Korek api gas', 'Lighter'), t('Barang', 'Items'), 4000, 2500, 50, 'pcs', { kode: 4 }),
  b(t('Lakban bening', 'Clear packing tape'), t('Barang', 'Items'), 10000, 7000, 24, 'pcs', { kode: 5 }),
  b(t('Payung lipat', 'Folding umbrella'), t('Barang', 'Items'), 45000, 30000, 12, 'pcs'),
  b(t('Sandal jepit', 'Flip-flops'), t('Barang', 'Items'), 15000, 9500, 20, 'pcs'),
]
