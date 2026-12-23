import type { Setelan } from './jenis.ts'

/**
 * Semua yang membedakan satu usaha dari usaha lain. Tidak ada kode khusus per jenis toko:
 * jenis toko hanya menentukan modul dan kategori awal, dan semuanya bisa diubah kapan saja.
 */
export const MODUL = {
  stok: { nama: 'Stok', ket: 'Hitung stok, terima barang, dan opname' },
  shift: { nama: 'Shift dan laci', ket: 'Kas awal, kas keluar masuk, dan hitung laci saat tutup' },
  potongan: { nama: 'Potongan harga', ket: 'Per barang atau satu struk' },
  tahan: { nama: 'Tahan transaksi', ket: 'Simpan keranjang dulu, layani pembeli berikutnya' },
  pelanggan: { nama: 'Pelanggan', ket: 'Catat siapa yang membeli' },
  kasbon: { nama: 'Kasbon', ket: 'Bayar belakangan, cicilan, dan tagihan' },
  member: { nama: 'Harga member', ket: 'Harga khusus untuk pelanggan tetap' },
  satuan: { nama: 'Banyak satuan', ket: 'Jual per bungkus, renceng, atau dus' },
  grosir: { nama: 'Harga bertingkat', ket: 'Beli banyak lebih murah' },
  timbang: { nama: 'Timbang dan ukur', ket: 'Jual per kg, meter, atau liter' },
  varian: { nama: 'Varian', ket: 'Ukuran dan warna dengan stok sendiri' },
  pilihan: { nama: 'Pilihan dan topping', ket: 'Ukuran gelas, level pedas, tambahan' },
  meja: { nama: 'Meja', ket: 'Pesanan per meja, bayar belakangan, bagi tagihan' },
  dapur: { nama: 'Dapur', ket: 'Layar dan tiket dapur, nomor antrean' },
  pesanan: { nama: 'Pesanan dan uang muka', ket: 'Titipan yang dikerjakan dulu: cucian, cetakan, servis' },
  resep: { nama: 'Resep dan paket', ket: 'Bahan berkurang sendiri saat menunya terjual' },
  seri: { nama: 'Nomor seri dan garansi', ket: 'IMEI tiap unit dan masa garansinya' },
  kedaluwarsa: { nama: 'Kedaluwarsa', ket: 'Diingatkan sebelum barangnya lewat tanggal' },
  komisi: { nama: 'Komisi petugas', ket: 'Bagian tukang cukur, terapis, atau mekanik' },
  suratjalan: { nama: 'Surat jalan dan faktur', ket: 'Cetak faktur dan surat jalan ukuran kertas' },
  pemasok: { nama: 'Pemasok dan utang', ket: 'Beli tempo dan catatan pembayarannya' },
  promo: { nama: 'Promo terjadwal', ket: 'Potongan otomatis menurut hari dan jam' },
  poin: { nama: 'Poin member', ket: 'Belanja dapat poin, poin bisa untuk membayar' },
} as const

export type IdModul = keyof typeof MODUL

/** Uang di luar penjualan. `biaya`: mengurangi laba. */
export const KATEGORI_KAS = {
  gaji: { nama: 'Gaji', biaya: true, masuk: false },
  sewa: { nama: 'Sewa tempat', biaya: true, masuk: false },
  listrik: { nama: 'Listrik, air, internet', biaya: true, masuk: false },
  kirim: { nama: 'Bensin dan kirim', biaya: true, masuk: false },
  keperluan: { nama: 'Keperluan toko', biaya: true, masuk: false },
  perbaikan: { nama: 'Perbaikan', biaya: true, masuk: false },
  lain: { nama: 'Lain-lain', biaya: true, masuk: false },
  belanja: { nama: 'Belanja barang dagangan', biaya: false, masuk: false },
  prive: { nama: 'Diambil pemilik', biaya: false, masuk: false },
  setor: { nama: 'Setor ke bank', biaya: false, masuk: false },
  modal: { nama: 'Tambahan modal', biaya: false, masuk: true },
  receh: { nama: 'Uang kembalian', biaya: false, masuk: true },
  pendapatan: { nama: 'Pendapatan lain', biaya: true, masuk: true },
} as const
export type IdKas = keyof typeof KATEGORI_KAS

const TAHAP = ['Diterima', 'Dikerjakan', 'Siap diambil', 'Sudah diambil']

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
  pajak: { cara: 'tanpa', persen: 1100, nama: 'PPN' },
  layanan: 0,
  bulat: { kelipatan: 0, arah: 'dekat' },
  batasPotongan: 1000,
  struk: { kepala: '', kaki: 'Terima kasih' },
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
