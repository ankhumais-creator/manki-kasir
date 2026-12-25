import { t } from '../../inti/bahasa.ts'
import { b } from '../bantu.ts'

export default [
  b(t('Fotokopi A4 hitam putih', 'A4 black and white copy'), t('Fotokopi', 'Copies'), 300, 150, 0, t('lembar', 'sheet'), { lacak: false, grosir: [[100, 250], [500, 200]] }),
  b(t('Fotokopi F4 hitam putih', 'F4 black and white copy'), t('Fotokopi', 'Copies'), 350, 180, 0, t('lembar', 'sheet'), { lacak: false, grosir: [[100, 300]] }),
  b(t('Fotokopi warna A4', 'A4 color copy'), t('Fotokopi', 'Copies'), 2000, 800, 0, t('lembar', 'sheet'), { lacak: false, grosir: [[50, 1500]] }),
  b(t('Print hitam putih A4', 'A4 black and white print'), t('Cetak', 'Printing'), 1000, 300, 0, t('lembar', 'sheet'), { lacak: false, grosir: [[50, 700]] }),
  b(t('Print warna A4', 'A4 color print'), t('Cetak', 'Printing'), 2500, 900, 0, t('lembar', 'sheet'), { lacak: false }),
  b(t('Kartu nama', 'Business cards'), t('Cetak', 'Printing'), 45000, 25000, 0, 'box', { lacak: false, isi: t('100 lembar', '100 pcs'), grosir: [[5, 40000]] }),
  b(t('Cetak undangan', 'Invitation printing'), t('Cetak', 'Printing'), 0, 0, 0, t('lembar', 'sheet'), { lacak: false }),
  b(t('Banner flexi 280 g', 'Flex banner 280 g'), t('Banner', 'Banners'), 25000, 13000, 0, 'meter', { lacak: false, timbang: true, warna: 'jeruk', grosir: [[10, 22000]] }),
  b(t('Stiker vinyl', 'Vinyl sticker'), t('Banner', 'Banners'), 85000, 48000, 0, 'meter', { lacak: false, timbang: true }),
  b(t('Jilid lakban', 'Tape binding'), t('Jilid', 'Binding'), 5000, 2000, 0, 'pcs', { lacak: false }),
  b(t('Jilid spiral', 'Spiral binding'), t('Jilid', 'Binding'), 12000, 6000, 0, 'pcs', { lacak: false }),
  b(t('Laminating A4', 'A4 lamination'), t('Jilid', 'Binding'), 6000, 2500, 0, t('lembar', 'sheet'), { lacak: false }),
  b(t('Pulpen hitam', 'Black pen'), t('Alat tulis', 'Stationery'), 3000, 1800, 72, 'pcs', { kode: 1 }),
  b(t('Map plastik', 'Plastic folder'), t('Alat tulis', 'Stationery'), 4000, 2500, 60, 'pcs', { kode: 2 }),
  b(t('Amplop cokelat', 'Brown envelope'), t('Alat tulis', 'Stationery'), 1500, 800, 150, 'pcs'),
  b(t('Materai 10.000', 'Revenue stamp Rp10.000'), t('Alat tulis', 'Stationery'), 12000, 10000, 50, t('lembar', 'sheet')),
]
