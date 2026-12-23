import { b } from '../bantu.ts'

export default [
  b('Fotokopi A4 hitam putih', 'Fotokopi', 300, 150, 0, 'lembar', { lacak: false, grosir: [[100, 250], [500, 200]] }),
  b('Fotokopi F4 hitam putih', 'Fotokopi', 350, 180, 0, 'lembar', { lacak: false, grosir: [[100, 300]] }),
  b('Fotokopi warna A4', 'Fotokopi', 2000, 800, 0, 'lembar', { lacak: false, grosir: [[50, 1500]] }),
  b('Print hitam putih A4', 'Cetak', 1000, 300, 0, 'lembar', { lacak: false, grosir: [[50, 700]] }),
  b('Print warna A4', 'Cetak', 2500, 900, 0, 'lembar', { lacak: false }),
  b('Kartu nama', 'Cetak', 45000, 25000, 0, 'box', { lacak: false, isi: '100 lembar', grosir: [[5, 40000]] }),
  b('Cetak undangan', 'Cetak', 0, 0, 0, 'lembar', { lacak: false }),
  b('Banner flexi 280 g', 'Banner', 25000, 13000, 0, 'meter', { lacak: false, timbang: true, warna: 'jeruk', grosir: [[10, 22000]] }),
  b('Stiker vinyl', 'Banner', 85000, 48000, 0, 'meter', { lacak: false, timbang: true }),
  b('Jilid lakban', 'Jilid', 5000, 2000, 0, 'pcs', { lacak: false }),
  b('Jilid spiral', 'Jilid', 12000, 6000, 0, 'pcs', { lacak: false }),
  b('Laminating A4', 'Jilid', 6000, 2500, 0, 'lembar', { lacak: false }),
  b('Pulpen hitam', 'Alat tulis', 3000, 1800, 72, 'pcs', { kode: 1 }),
  b('Map plastik', 'Alat tulis', 4000, 2500, 60, 'pcs', { kode: 2 }),
  b('Amplop cokelat', 'Alat tulis', 1500, 800, 150, 'pcs'),
  b('Materai 10.000', 'Alat tulis', 12000, 10000, 50, 'lembar'),
]
