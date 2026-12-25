import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Cuci setrika', 'Wash and iron'), t('Kiloan', 'By weight'), 8000, 3900, 0, 'kg', { lacak: false, timbang: true, warna: 'nila', member: 7500 }),
  b(t('Cuci kering', 'Wash and dry'), t('Kiloan', 'By weight'), 6000, 2900, 0, 'kg', { lacak: false, timbang: true, warna: 'langit' }),
  b(t('Setrika saja', 'Iron only'), t('Kiloan', 'By weight'), 5000, 2100, 0, 'kg', { lacak: false, timbang: true, warna: 'jambu' }),
  b(t('Kilat 6 jam', '6-hour express'), t('Kiloan', 'By weight'), 15000, 6800, 0, 'kg', { lacak: false, timbang: true, warna: 'saga' }),
  b('Bed cover', t('Satuan', 'By piece'), 35000, 14000, 0, 'pcs', { lacak: false, member: 32000 }),
  b(t('Selimut', 'Blanket'), t('Satuan', 'By piece'), 22000, 8500, 0, 'pcs', { lacak: false }),
  b(t('Sprei', 'Bed sheet'), t('Satuan', 'By piece'), 15000, 6000, 0, 'pcs', { lacak: false }),
  b(t('Jas', 'Suit jacket'), t('Satuan', 'By piece'), 40000, 15000, 0, 'pcs', { lacak: false }),
  b(t('Kebaya', 'Formal blouse'), t('Satuan', 'By piece'), 45000, 17000, 0, 'pcs', { lacak: false }),
  b(t('Gorden', 'Curtains'), t('Satuan', 'By piece'), 12000, 4800, 0, 'meter', { lacak: false, timbang: true }),
  b(t('Karpet', 'Carpet'), t('Satuan', 'By piece'), 18000, 7000, 0, 'meter', { lacak: false, timbang: true }),
  b(t('Boneka', 'Stuffed toy'), t('Satuan', 'By piece'), 25000, 9000, 0, 'pcs', { lacak: false }),
  b(t('Cuci sepatu', 'Shoe cleaning'), t('Sepatu dan tas', 'Shoes and bags'), 35000, 13000, 0, t('pasang', 'pair'), { lacak: false, member: 32000 }),
  b(t('Cuci tas', 'Bag cleaning'), t('Sepatu dan tas', 'Shoes and bags'), 45000, 17000, 0, 'pcs', { lacak: false }),
  b(t('Pewangi khusus', 'Premium scent'), t('Tambahan', 'Extras'), 3000, 1000, 0, 'pcs', { lacak: false }),
  b(t('Noda membandel', 'Tough stain removal'), t('Tambahan', 'Extras'), 7000, 2500, 0, 'pcs', { lacak: false }),
  b(t('Antar jemput', 'Pickup and delivery'), t('Tambahan', 'Extras'), 10000, 5000, 0, 'pcs', { lacak: false }),
]
