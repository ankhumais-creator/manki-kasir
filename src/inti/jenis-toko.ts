import type { Setelan, Warna } from './jenis.ts'
import { SETELAN, type IdModul } from './modul.ts'

/** Isian awal tiap jenis toko. Hanya dibutuhkan saat toko dibuat dan saat menawarkan satuan. */
export interface JenisToko {
  id: string
  nama: string
  ket: string
  warna: Warna
  modul: IdModul[]
  kategori: string[]
  satuan: string[]
  /** Kategori yang dikirim ke dapur atau bar. */
  stasiun?: Record<string, string>
  tahap?: string[]
}

const DASAR: IdModul[] = ['stok', 'shift', 'potongan', 'tahan', 'pelanggan']

export const JENIS_TOKO: JenisToko[] = [
  {
    id: 'kelontong', nama: 'Kelontong', ket: 'Warung, minimarket, toko sembako', warna: 'nila',
    modul: [...DASAR, 'kasbon', 'satuan', 'timbang'],
    kategori: ['Sembako', 'Minuman', 'Makanan ringan', 'Bumbu', 'Rumah tangga', 'Rokok'],
    satuan: ['pcs', 'bungkus', 'botol', 'kg', 'sak', 'dus'],
  },
  {
    id: 'grosir', nama: 'Grosir', ket: 'Agen, distributor kecil', warna: 'terung',
    modul: [...DASAR, 'kasbon', 'member', 'satuan', 'grosir', 'timbang', 'suratjalan', 'pemasok'],
    kategori: ['Sembako', 'Minuman', 'Makanan ringan', 'Rumah tangga'],
    satuan: ['pcs', 'renceng', 'pak', 'dus', 'karung', 'kg'],
  },
  {
    id: 'bangunan', nama: 'Bahan bangunan', ket: 'Material, besi, cat, listrik', warna: 'batu',
    modul: [...DASAR, 'kasbon', 'satuan', 'grosir', 'timbang', 'varian', 'suratjalan', 'pemasok'],
    kategori: ['Semen dan pasir', 'Besi dan kayu', 'Cat', 'Pipa dan keran', 'Listrik', 'Paku dan baut'],
    satuan: ['sak', 'batang', 'lembar', 'meter', 'kg', 'pcs', 'dus'],
  },
  {
    id: 'segar', nama: 'Buah, sayur, daging', ket: 'Lapak pasar, toko buah, daging, ikan', warna: 'pandan',
    modul: [...DASAR, 'kasbon', 'timbang'],
    kategori: ['Buah', 'Sayur', 'Daging', 'Ikan', 'Bumbu'],
    satuan: ['kg', 'ikat', 'buah', 'pak'],
  },
  {
    id: 'kafe', nama: 'Kafe', ket: 'Kopi, jus, kedai minuman', warna: 'kopi',
    modul: ['stok', 'shift', 'potongan', 'tahan', 'pelanggan', 'pilihan', 'meja', 'dapur', 'resep'],
    kategori: ['Kopi', 'Bukan kopi', 'Makanan', 'Camilan', 'Bahan'],
    satuan: ['gelas', 'porsi', 'pcs', 'gram', 'ml'],
    stasiun: { Kopi: 'Bar', 'Bukan kopi': 'Bar', Makanan: 'Dapur' },
  },
  {
    id: 'resto', nama: 'Rumah makan', ket: 'Warung makan, resto, katering', warna: 'saga',
    modul: ['shift', 'potongan', 'tahan', 'pelanggan', 'pilihan', 'meja', 'dapur'],
    kategori: ['Makanan', 'Lauk', 'Minuman', 'Tambahan'],
    satuan: ['porsi', 'gelas', 'pcs'],
    stasiun: { Makanan: 'Dapur', Lauk: 'Dapur', Minuman: 'Bar', Tambahan: 'Dapur' },
  },
  {
    id: 'roti', nama: 'Roti dan kue', ket: 'Toko roti, kue basah, oleh-oleh', warna: 'gandum',
    modul: [...DASAR, 'timbang', 'pesanan', 'resep', 'kedaluwarsa'],
    kategori: ['Roti', 'Kue basah', 'Kue kering', 'Tart', 'Minuman', 'Bahan'],
    satuan: ['pcs', 'loyang', 'toples', 'kg', 'dus'],
    tahap: ['Dipesan', 'Dibuat', 'Siap diambil', 'Sudah diambil'],
  },
  {
    id: 'pakaian', nama: 'Pakaian dan sepatu', ket: 'Butik, distro, toko sepatu, hijab', warna: 'jambu',
    modul: [...DASAR, 'member', 'varian', 'grosir'],
    kategori: ['Atasan', 'Bawahan', 'Hijab', 'Sepatu', 'Aksesori'],
    satuan: ['pcs', 'pasang', 'set'],
  },
  {
    id: 'elektronik', nama: 'HP dan elektronik', ket: 'Konter, aksesori, servis', warna: 'langit',
    modul: [...DASAR, 'kasbon', 'varian', 'seri', 'pesanan'],
    kategori: ['HP', 'Aksesori', 'Pulsa dan data', 'Servis'],
    satuan: ['unit', 'pcs'],
    tahap: ['Diterima', 'Dicek', 'Menunggu suku cadang', 'Selesai diperbaiki', 'Sudah diambil'],
  },
  {
    id: 'obat', nama: 'Obat bebas dan kosmetik', ket: 'Toko obat, skincare, susu', warna: 'toska',
    modul: [...DASAR, 'member', 'satuan', 'kedaluwarsa'],
    kategori: ['Obat bebas', 'Vitamin', 'Kosmetik', 'Perawatan', 'Bayi'],
    satuan: ['strip', 'botol', 'tube', 'pcs', 'box'],
  },
  {
    id: 'petshop', nama: 'Petshop', ket: 'Pakan, perlengkapan, grooming', warna: 'melon',
    modul: [...DASAR, 'kasbon', 'member', 'satuan', 'timbang', 'kedaluwarsa'],
    kategori: ['Pakan kucing', 'Pakan anjing', 'Pasir', 'Perlengkapan', 'Grooming'],
    satuan: ['bungkus', 'kg', 'pcs', 'karung'],
  },
  {
    id: 'atk', nama: 'Buku dan alat tulis', ket: 'ATK, buku, mainan', warna: 'kunyit',
    modul: [...DASAR, 'satuan', 'grosir'],
    kategori: ['Alat tulis', 'Buku', 'Kertas', 'Mainan', 'Kado'],
    satuan: ['pcs', 'pak', 'lusin', 'rim'],
  },
  {
    id: 'laundry', nama: 'Laundry', ket: 'Kiloan, satuan, sepatu', warna: 'langit',
    modul: ['shift', 'potongan', 'tahan', 'pelanggan', 'kasbon', 'member', 'timbang', 'pesanan'],
    kategori: ['Kiloan', 'Satuan', 'Sepatu dan tas', 'Tambahan'],
    satuan: ['kg', 'pcs', 'pasang', 'meter'],
    tahap: ['Diterima', 'Dicuci', 'Disetrika', 'Siap diambil', 'Sudah diambil'],
  },
  {
    id: 'percetakan', nama: 'Percetakan', ket: 'Fotokopi, banner, undangan', warna: 'jeruk',
    modul: ['stok', 'shift', 'potongan', 'tahan', 'pelanggan', 'kasbon', 'grosir', 'timbang', 'pesanan'],
    kategori: ['Fotokopi', 'Cetak', 'Banner', 'Jilid', 'Alat tulis'],
    satuan: ['lembar', 'meter', 'pcs', 'box'],
    tahap: ['Diterima', 'Didesain', 'Dicetak', 'Siap diambil', 'Sudah diambil'],
  },
  {
    id: 'bengkel', nama: 'Bengkel', ket: 'Motor, mobil, cuci kendaraan', warna: 'saga',
    modul: [...DASAR, 'kasbon', 'pesanan', 'komisi'],
    kategori: ['Jasa', 'Oli', 'Suku cadang', 'Ban', 'Aki'],
    satuan: ['kali', 'pcs', 'botol', 'set'],
    tahap: ['Antre', 'Dikerjakan', 'Selesai', 'Sudah diambil'],
  },
  {
    id: 'salon', nama: 'Salon dan barbershop', ket: 'Potong rambut, perawatan, pijat', warna: 'terung',
    modul: [...DASAR, 'member', 'pilihan', 'komisi'],
    kategori: ['Rambut', 'Wajah', 'Badan', 'Kuku', 'Produk'],
    satuan: ['kali', 'pcs', 'botol'],
  },
  {
    id: 'lain', nama: 'Toko lain', ket: 'Mulai dari yang paling dasar', warna: 'nila',
    modul: DASAR,
    kategori: ['Barang'],
    satuan: ['pcs'],
  },
]

export const jenisToko = (id: string) => JENIS_TOKO.find((j) => j.id === id) ?? JENIS_TOKO.at(-1)!

export function setelanAwal(jenis: string, nama: string, usaha: string): Setelan {
  const j = jenisToko(jenis)
  return {
    ...SETELAN,
    usaha,
    jenis: j.id,
    nama,
    warna: j.warna,
    modul: [...j.modul],
    kategori: j.kategori.map((nama, i) => ({ id: `k${i + 1}`, nama, ...(j.stasiun?.[nama] && { stasiun: j.stasiun[nama] }) })),
    ...(j.tahap && { tahap: j.tahap.map((nama, i) => ({ id: `t${i + 1}`, nama })) }),
    ...(j.modul.includes('meja') && { meja: Array.from({ length: 8 }, (_, i) => ({ id: `m${i + 1}`, nama: String(i + 1) })) }),
    ...(j.modul.includes('komisi') && { komisi: { jenis: 'persen' as const, nilai: 3000 } }),
    // Timbangan menghasilkan harga ganjil yang tidak ada uang kecilnya.
    bulat: { kelipatan: j.modul.includes('timbang') ? 100 : 0, arah: 'dekat' },
  }
}
