import { t } from './bahasa.ts'
import type { Setelan } from './jenis.ts'

/**
 * Semua yang membedakan satu usaha dari usaha lain. Tidak ada kode khusus per jenis toko:
 * jenis toko hanya menentukan modul dan kategori awal, dan semuanya bisa diubah kapan saja.
 */
export const MODUL = {
  stok: { nama: t('Stok', 'Stock'), ket: t('Hitung stok, terima barang, dan opname', 'Track stock, receive items, count stock') },
  shift: { nama: t('Shift dan laci', 'Shift and drawer'), ket: t('Kas awal, kas keluar masuk, dan hitung laci saat tutup', 'Starting cash, cash in and out, drawer count') },
  potongan: { nama: t('Potongan harga', 'Discounts'), ket: t('Per barang atau satu struk', 'Per item or whole receipt') },
  tahan: { nama: t('Tahan transaksi', 'Hold sales'), ket: t('Simpan keranjang dulu, layani pembeli berikutnya', 'Save a cart and serve the next customer') },
  pelanggan: { nama: t('Pelanggan', 'Customers'), ket: t('Catat siapa pembelinya', 'Track who buys from you') },
  kasbon: { nama: t('Kasbon', 'Tab'), ket: t('Bayar belakangan, cicilan, dan tagihan', 'Pay later, installments, and balances') },
  member: { nama: t('Harga member', 'Member price'), ket: t('Harga khusus buat pelanggan tetap', 'Special prices for regulars') },
  satuan: { nama: t('Banyak satuan', 'Multiple units'), ket: t('Jual per bungkus, renceng, atau dus', 'Sell by pack, strip, or box') },
  grosir: { nama: t('Harga bertingkat', 'Wholesale price'), ket: t('Beli banyak lebih murah', 'Buy more, pay less') },
  timbang: { nama: t('Timbang dan ukur', 'Sold by weight'), ket: t('Jual per kg, meter, atau liter', 'Sell by kg, meter, or liter') },
  varian: { nama: t('Varian', 'Variants'), ket: t('Ukuran dan warna dengan stok sendiri', 'Sizes and colors with their own stock') },
  pilihan: { nama: t('Pilihan dan topping', 'Options and toppings'), ket: t('Ukuran gelas, level pedas, tambahan', 'Cup size, spice level, extras') },
  meja: { nama: t('Meja', 'Tables'), ket: t('Pesanan per meja, bayar belakangan, bagi tagihan', 'Orders per table, pay later, split bills') },
  dapur: { nama: t('Dapur', 'Kitchen'), ket: t('Layar dan tiket dapur, nomor antrean', 'Kitchen screen, tickets, queue numbers') },
  pesanan: { nama: t('Pesanan dan uang muka', 'Orders and deposits'), ket: t('Pesanan yang diambil nanti: cucian, cetakan, servis', 'Jobs picked up later: laundry, prints, repairs') },
  resep: { nama: t('Resep dan paket', 'Recipes and bundles'), ket: t('Bahan berkurang sendiri saat menunya terjual', 'Ingredient stock drops as menu items sell') },
  seri: { nama: t('Nomor seri dan garansi', 'Serial numbers and warranty'), ket: t('IMEI tiap unit dan masa garansinya', "Each unit's IMEI and warranty period") },
  kedaluwarsa: { nama: t('Kedaluwarsa', 'Expiry'), ket: t('Pengingat sebelum barangnya kedaluwarsa', 'Get reminded before items expire') },
  komisi: { nama: t('Komisi petugas', 'Staff commission'), ket: t('Bagian tukang cukur, terapis, atau mekanik', 'Share per job for barbers, therapists, and mechanics') },
  suratjalan: { nama: t('Surat jalan dan faktur', 'Delivery notes and invoices'), ket: t('Cetak faktur dan surat jalan halaman penuh', 'Print full-page invoices and delivery notes') },
  pemasok: { nama: t('Pemasok dan utang', 'Suppliers and debts'), ket: t('Beli tempo dan catatan pembayarannya', 'Buy on credit and track payments') },
  promo: { nama: t('Promo terjadwal', 'Scheduled promos'), ket: t('Potongan otomatis sesuai hari dan jam', 'Automatic discounts by day and time') },
  poin: { nama: t('Poin member', 'Member points'), ket: t('Belanja dapat poin, poin bisa buat bayar', 'Earn points, then pay with them') },
} as const

export type IdModul = keyof typeof MODUL

/** Uang di luar penjualan. `biaya`: mengurangi laba. */
export const KATEGORI_KAS = {
  gaji: { nama: t('Gaji', 'Wages'), biaya: true, masuk: false },
  sewa: { nama: t('Sewa tempat', 'Rent'), biaya: true, masuk: false },
  listrik: { nama: t('Listrik, air, internet', 'Power, water, internet'), biaya: true, masuk: false },
  kirim: { nama: t('Bensin dan ongkir', 'Fuel and delivery'), biaya: true, masuk: false },
  keperluan: { nama: t('Keperluan toko', 'Shop supplies'), biaya: true, masuk: false },
  perbaikan: { nama: t('Perbaikan', 'Repairs'), biaya: true, masuk: false },
  lain: { nama: t('Lain-lain', 'Other'), biaya: true, masuk: false },
  belanja: { nama: t('Belanja barang dagangan', 'Stock purchases'), biaya: false, masuk: false },
  prive: { nama: t('Diambil pemilik', 'Owner draw'), biaya: false, masuk: false },
  setor: { nama: t('Setor ke bank', 'Bank deposit'), biaya: false, masuk: false },
  modal: { nama: t('Tambahan modal', 'Added capital'), biaya: false, masuk: true },
  receh: { nama: t('Uang kembalian', 'Change float'), biaya: false, masuk: true },
  pendapatan: { nama: t('Pendapatan lain', 'Other income'), biaya: true, masuk: true },
} as const
export type IdKas = keyof typeof KATEGORI_KAS

const TAHAP = [t('Diterima', 'Received'), t('Dikerjakan', 'In progress'), t('Siap diambil', 'Ready for pickup'), t('Sudah diambil', 'Picked up')]

/** Setelan yang dipakai selama belum diisi. Kolom baru di versi berikutnya cukup ditambah di sini. */
export const SETELAN: Setelan = {
  usaha: '',
  jenis: 'lain',
  nama: '',
  alamat: '',
  telepon: '',
  warna: 'nila',
  modul: [],
  kategori: [],
  pajak: { cara: 'tanpa', persen: 1100, nama: t('PPN', 'Tax') },
  layanan: 0,
  bulat: { kelipatan: 0, arah: 'dekat' },
  batasPotongan: 1000,
  struk: { kepala: '', kaki: t('Terima kasih', 'Thank you') },
  metode: ['tunai', 'qris', 'transfer'],
  hariMulai: 0,
  qris: '',
  rekening: '',
  cabang: [],
  meja: [],
  tahap: TAHAP.map((nama, i) => ({ id: `t${i + 1}`, nama })),
  promo: [],
  poin: { per: 0, nilai: 1 },
  timbangan: { awalan: '20', isi: 'berat' },
  komisi: { jenis: 'persen', nilai: 0 },
}
