import { t } from './bahasa.ts'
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
    id: 'kelontong', nama: t('Kelontong', 'Grocery'), ket: t('Warung, minimarket, toko sembako', 'Corner shop, mini mart, grocery'), warna: 'nila',
    modul: [...DASAR, 'kasbon', 'satuan', 'timbang'],
    kategori: [t('Sembako', 'Staples'), t('Minuman', 'Drinks'), t('Makanan ringan', 'Snacks'), t('Bumbu', 'Spices'), t('Rumah tangga', 'Household'), t('Rokok', 'Cigarettes')],
    satuan: ['pcs', t('bungkus', 'pack'), t('botol', 'bottle'), 'kg', t('sak', 'sack'), t('dus', 'box')],
  },
  {
    id: 'grosir', nama: t('Grosir', 'Wholesale'), ket: t('Agen, distributor kecil', 'Wholesalers, small distributors'), warna: 'terung',
    modul: [...DASAR, 'kasbon', 'member', 'satuan', 'grosir', 'timbang', 'suratjalan', 'pemasok'],
    kategori: [t('Sembako', 'Staples'), t('Minuman', 'Drinks'), t('Makanan ringan', 'Snacks'), t('Rumah tangga', 'Household')],
    satuan: ['pcs', t('renceng', 'strip'), t('pak', 'pack'), t('dus', 'box'), t('karung', 'sack'), 'kg'],
  },
  {
    id: 'bangunan', nama: t('Bahan bangunan', 'Building supplies'), ket: t('Material, besi, cat, listrik', 'Cement, steel, paint, electrical'), warna: 'batu',
    modul: [...DASAR, 'kasbon', 'satuan', 'grosir', 'timbang', 'varian', 'suratjalan', 'pemasok'],
    kategori: [t('Semen dan pasir', 'Cement and sand'), t('Besi dan kayu', 'Steel and wood'), t('Cat', 'Paint'), t('Pipa dan keran', 'Pipes and faucets'), t('Listrik', 'Electrical'), t('Paku dan baut', 'Nails and bolts')],
    satuan: [t('sak', 'sack'), t('batang', 'length'), t('lembar', 'sheet'), 'meter', 'kg', 'pcs', t('dus', 'box')],
  },
  {
    id: 'segar', nama: t('Buah, sayur, daging', 'Produce, meat, fish'), ket: t('Lapak pasar, toko buah, daging, ikan', 'Market stall, fruit, meat, fish'), warna: 'pandan',
    modul: [...DASAR, 'kasbon', 'timbang'],
    kategori: [t('Buah', 'Fruit'), t('Sayur', 'Vegetables'), t('Daging', 'Meat'), t('Ikan', 'Fish'), t('Bumbu', 'Spices')],
    satuan: ['kg', t('ikat', 'bunch'), t('buah', 'piece'), t('pak', 'pack')],
  },
  {
    id: 'kafe', nama: t('Kafe', 'Cafe'), ket: t('Kopi, jus, kedai minuman', 'Coffee, juice, drink stalls'), warna: 'kopi',
    modul: ['stok', 'shift', 'potongan', 'tahan', 'pelanggan', 'pilihan', 'meja', 'dapur', 'resep'],
    kategori: [t('Kopi', 'Coffee'), t('Non-kopi', 'Non-coffee'), t('Makanan', 'Food'), t('Camilan', 'Snacks'), t('Bahan', 'Ingredients')],
    satuan: [t('gelas', 'cup'), t('porsi', 'serving'), 'pcs', 'gram', 'ml'],
    stasiun: { [t('Kopi', 'Coffee')]: 'Bar', [t('Non-kopi', 'Non-coffee')]: 'Bar', [t('Makanan', 'Food')]: t('Dapur', 'Kitchen') },
  },
  {
    id: 'resto', nama: t('Rumah makan', 'Restaurant'), ket: t('Warung makan, resto, katering', 'Eatery, restaurant, catering'), warna: 'saga',
    modul: ['shift', 'potongan', 'tahan', 'pelanggan', 'pilihan', 'meja', 'dapur'],
    kategori: [t('Makanan', 'Food'), t('Lauk', 'Sides'), t('Minuman', 'Drinks'), t('Tambahan', 'Extras')],
    satuan: [t('porsi', 'serving'), t('gelas', 'cup'), 'pcs'],
    stasiun: { [t('Makanan', 'Food')]: t('Dapur', 'Kitchen'), [t('Lauk', 'Sides')]: t('Dapur', 'Kitchen'), [t('Minuman', 'Drinks')]: 'Bar', [t('Tambahan', 'Extras')]: t('Dapur', 'Kitchen') },
  },
  {
    id: 'roti', nama: t('Roti dan kue', 'Bakery'), ket: t('Toko roti, kue basah, oleh-oleh', 'Bread, cakes, gift snacks'), warna: 'gandum',
    modul: [...DASAR, 'timbang', 'pesanan', 'resep', 'kedaluwarsa'],
    kategori: [t('Roti', 'Bread'), t('Kue basah', 'Fresh cakes'), t('Kue kering', 'Cookies'), t('Tart', 'Cakes'), t('Minuman', 'Drinks'), t('Bahan', 'Ingredients')],
    satuan: ['pcs', t('loyang', 'tray'), t('toples', 'jar'), 'kg', t('dus', 'box')],
    tahap: [t('Dipesan', 'Ordered'), t('Dibuat', 'In progress'), t('Siap diambil', 'Ready for pickup'), t('Sudah diambil', 'Picked up')],
  },
  {
    id: 'pakaian', nama: t('Pakaian dan sepatu', 'Clothing and shoes'), ket: t('Butik, distro, toko sepatu, hijab', 'Boutique, apparel, shoes, hijab'), warna: 'jambu',
    modul: [...DASAR, 'member', 'varian', 'grosir'],
    kategori: [t('Atasan', 'Tops'), t('Bawahan', 'Bottoms'), 'Hijab', t('Sepatu', 'Shoes'), t('Aksesori', 'Accessories')],
    satuan: ['pcs', t('pasang', 'pair'), 'set'],
  },
  {
    id: 'elektronik', nama: t('HP dan elektronik', 'Phones and electronics'), ket: t('Konter, aksesori, servis', 'Phone shop, accessories, repairs'), warna: 'langit',
    modul: [...DASAR, 'kasbon', 'varian', 'seri', 'pesanan'],
    kategori: [t('HP', 'Phones'), t('Aksesori', 'Accessories'), t('Pulsa dan data', 'Airtime and data'), t('Servis', 'Repairs')],
    satuan: ['unit', 'pcs'],
    tahap: [t('Diterima', 'Received'), t('Dicek', 'Checking'), t('Menunggu suku cadang', 'Waiting for parts'), t('Selesai diperbaiki', 'Repaired'), t('Sudah diambil', 'Picked up')],
  },
  {
    id: 'obat', nama: t('Obat bebas dan kosmetik', 'Drugstore and cosmetics'), ket: t('Toko obat, skincare, susu', 'Medicine, skincare, baby formula'), warna: 'toska',
    modul: [...DASAR, 'member', 'satuan', 'kedaluwarsa'],
    kategori: [t('Obat bebas', 'Medicine'), t('Vitamin', 'Vitamins'), t('Kosmetik', 'Cosmetics'), t('Perawatan', 'Personal care'), t('Bayi', 'Baby')],
    satuan: ['strip', t('botol', 'bottle'), 'tube', 'pcs', 'box'],
  },
  {
    id: 'petshop', nama: t('Petshop', 'Pet shop'), ket: t('Pakan, perlengkapan, grooming', 'Food, supplies, grooming'), warna: 'melon',
    modul: [...DASAR, 'kasbon', 'member', 'satuan', 'timbang', 'kedaluwarsa'],
    kategori: [t('Pakan kucing', 'Cat food'), t('Pakan anjing', 'Dog food'), t('Pasir', 'Cat litter'), t('Perlengkapan', 'Supplies'), 'Grooming'],
    satuan: [t('bungkus', 'pack'), 'kg', 'pcs', t('karung', 'sack')],
  },
  {
    id: 'atk', nama: t('Buku dan alat tulis', 'Books and stationery'), ket: t('ATK, buku, mainan', 'Stationery, books, toys'), warna: 'kunyit',
    modul: [...DASAR, 'satuan', 'grosir'],
    kategori: [t('Alat tulis', 'Stationery'), t('Buku', 'Books'), t('Kertas', 'Paper'), t('Mainan', 'Toys'), t('Kado', 'Gifts')],
    satuan: ['pcs', t('pak', 'pack'), t('lusin', 'dozen'), t('rim', 'ream')],
  },
  {
    id: 'laundry', nama: 'Laundry', ket: t('Kiloan, satuan, sepatu', 'By weight, by piece, shoes'), warna: 'langit',
    modul: ['shift', 'potongan', 'tahan', 'pelanggan', 'kasbon', 'member', 'timbang', 'pesanan'],
    kategori: [t('Kiloan', 'By weight'), t('Satuan', 'By piece'), t('Sepatu dan tas', 'Shoes and bags'), t('Tambahan', 'Extras')],
    satuan: ['kg', 'pcs', t('pasang', 'pair'), 'meter'],
    tahap: [t('Diterima', 'Received'), t('Dicuci', 'Washing'), t('Disetrika', 'Ironing'), t('Siap diambil', 'Ready for pickup'), t('Sudah diambil', 'Picked up')],
  },
  {
    id: 'percetakan', nama: t('Percetakan', 'Print shop'), ket: t('Fotokopi, banner, undangan', 'Copies, banners, invitations'), warna: 'jeruk',
    modul: ['stok', 'shift', 'potongan', 'tahan', 'pelanggan', 'kasbon', 'grosir', 'timbang', 'pesanan'],
    kategori: [t('Fotokopi', 'Copies'), t('Cetak', 'Printing'), t('Banner', 'Banners'), t('Jilid', 'Binding'), t('Alat tulis', 'Stationery')],
    satuan: [t('lembar', 'sheet'), 'meter', 'pcs', 'box'],
    tahap: [t('Diterima', 'Received'), t('Didesain', 'Designing'), t('Dicetak', 'Printing'), t('Siap diambil', 'Ready for pickup'), t('Sudah diambil', 'Picked up')],
  },
  {
    id: 'bengkel', nama: t('Bengkel', 'Repair shop'), ket: t('Motor, mobil, cuci kendaraan', 'Motorcycles, cars, vehicle wash'), warna: 'saga',
    modul: [...DASAR, 'kasbon', 'pesanan', 'komisi'],
    kategori: [t('Jasa', 'Services'), t('Oli', 'Oil'), t('Suku cadang', 'Parts'), t('Ban', 'Tires'), t('Aki', 'Batteries')],
    satuan: [t('kali', 'service'), 'pcs', t('botol', 'bottle'), 'set'],
    tahap: [t('Antre', 'Queued'), t('Dikerjakan', 'In progress'), t('Selesai', 'Done'), t('Sudah diambil', 'Picked up')],
  },
  {
    id: 'salon', nama: t('Salon dan barbershop', 'Salon and barbershop'), ket: t('Potong rambut, perawatan, pijat', 'Haircuts, treatments, massage'), warna: 'terung',
    modul: [...DASAR, 'member', 'pilihan', 'komisi'],
    kategori: [t('Rambut', 'Hair'), t('Wajah', 'Face'), t('Badan', 'Body'), t('Kuku', 'Nails'), t('Produk', 'Products')],
    satuan: [t('kali', 'service'), 'pcs', t('botol', 'bottle')],
  },
  {
    id: 'lain', nama: t('Toko lain', 'Other shop'), ket: t('Mulai dari yang paling dasar', 'Start with the basics'), warna: 'nila',
    modul: DASAR,
    kategori: [t('Barang', 'Items')],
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
