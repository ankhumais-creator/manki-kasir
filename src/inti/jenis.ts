/**
 * Semua bentuk data Manki. Dua aturan angka:
 * - uang selalu rupiah bulat;
 * - jumlah barang selalu bilangan bulat per seribu satuan (1,25 kg = 1250, 3 buah = 3000).
 */
export type Seribu = number

export type Warna =
  | 'kunyit' | 'saga' | 'nila' | 'pandan' | 'kopi' | 'langit' | 'jambu'
  | 'jeruk' | 'melon' | 'kapas' | 'terung' | 'batu' | 'gandum' | 'toska'

/** 'dp' memakai uang muka pesanan dan 'poin' memakai poin member; keduanya tidak dipilih langsung sebagai cara bayar. */
export type Metode = 'tunai' | 'qris' | 'transfer' | 'kartu' | 'kasbon' | 'dp' | 'poin'
/** 'petugas' tidak memakai kasir; hanya dicatat sebagai yang mengerjakan (tukang cukur, mekanik). */
export type Peran = 'pemilik' | 'admin' | 'kasir' | 'petugas'

/** Persen selalu per seratus: 11% = 1100, 2,5% = 250. */
export interface Potongan {
  jenis: 'persen' | 'rupiah'
  nilai: number
}

// ---------- data induk: tiap kolom memakai perubahan terakhir ----------

/** Bahan untuk satu satuan dasar barang jadinya, dalam satuan dasar bahannya. */
export interface Bahan {
  sku: string
  jumlah: Seribu
}

export interface Varian {
  id: string
  /** "M / Merah" */
  nama: string
  /** Kosong: ikut harga barangnya. */
  harga?: number
  barcode?: string[]
  /** Kosong: ikut resep barangnya. */
  resep?: Bahan[]
}

export interface SatuanLain {
  id: string
  /** "Dus" */
  nama: string
  /** Isi dalam satuan dasar: dus isi 40 bungkus = 40000. */
  isi: Seribu
  harga: number
  barcode?: string[]
}

export interface GrupPilihan {
  id: string
  nama: string
  /** true: boleh lebih dari satu (topping). Kosong: pilih satu (ukuran). */
  banyak?: boolean
  isi: { nama: string; tambah: number }[]
}

export interface Barang {
  id: string
  nama: string
  /** Per satuan dasar. 0 = harganya ditanya saat dijual (servis, cetak). */
  harga: number
  satuan: string
  /** Jumlahnya boleh pecahan: kg, meter. */
  timbang?: boolean
  /** Isi kemasan, misalnya "1 L". Hanya keterangan. */
  isi?: string
  kategori: string
  warna: Warna
  foto?: string
  /** false: stoknya tidak dihitung (jasa, minuman racikan). */
  lacak: boolean
  /** Di bawah angka ini stok dianggap menipis. Kosong: diperkirakan dari lakunya. */
  batasStok?: Seribu
  barcode?: string[]
  satuanLain?: SatuanLain[]
  /** Harga bertingkat, urut naik menurut `mulai`. */
  grosir?: { mulai: Seribu; harga: number }[]
  hargaMember?: number
  varian?: Varian[]
  pilihan?: GrupPilihan[]
  bebasPajak?: boolean
  /**
   * Resep atau isi paket. Kalau `lacak` false, bahannya berkurang saat barang ini terjual;
   * kalau `lacak` true, bahannya berkurang saat barang ini dibuat (produksi).
   */
  resep?: Bahan[]
  /** Tiap unit punya nomor seri atau IMEI. */
  seri?: boolean
  /** Lama garansi sejak dibeli, dalam hari. */
  garansi?: number
  /** Tanggal kedaluwarsanya ditanya saat barang masuk. */
  kedaluwarsa?: boolean
  /** Bagian petugas yang mengerjakan. Rupiah berarti per satuan. Kosong: ikut setelan toko. */
  komisi?: Potongan
  nonaktif?: boolean
}

export interface Pelanggan {
  id: string
  nama: string
  telepon?: string
  alamat?: string
  catatan?: string
  member?: boolean
  /** Kasbon di atas angka ini butuh persetujuan. */
  batasUtang?: number
  nonaktif?: boolean
}

export interface Pengguna {
  id: string
  nama: string
  peran: Peran
  pin?: { garam: string; hash: string }
  nonaktif?: boolean
}

export interface Pemasok {
  id: string
  nama: string
  telepon?: string
  alamat?: string
  catatan?: string
  nonaktif?: boolean
}

export interface Kategori {
  id: string
  nama: string
  /** Tempat pesanannya dibuat: "Dapur", "Bar". Kosong: tidak perlu dibuat. */
  stasiun?: string
}

export interface Cabang {
  /** Cabang pertama selalu 'utama'. */
  id: string
  nama: string
  alamat?: string
  telepon?: string
  nonaktif?: boolean
}

export interface Meja {
  id: string
  nama: string
  /** "Teras", "Lantai 2" */
  ruang?: string
  /** Kosong: ada di semua cabang. */
  cabang?: string
}

/** Tahap pengerjaan pesanan. Yang terakhir berarti sudah diambil. */
export interface Tahap {
  id: string
  nama: string
}

export interface Promo {
  id: string
  nama: string
  /**
   * persen/rupiah: potongan per satuan; harga: harga khusus per satuan; gratis: beli `beli` dapat `nilai` gratis;
   * struk: potongan persen untuk seluruh struk kalau belanjanya mencapai `minimal` rupiah.
   */
  jenis: 'persen' | 'rupiah' | 'harga' | 'gratis' | 'struk'
  nilai: number
  beli?: number
  /** Jumlah barang (per seribu) untuk potongan per barang, atau rupiah untuk potongan struk. */
  minimal?: number
  /** Kosong: semua barang. */
  barang?: string[]
  kategori?: string[]
  /** Hanya untuk pelanggan member. */
  member?: boolean
  /** Tanggal, ikut keduanya. */
  mulai?: string
  sampai?: string
  /** 0 = Minggu. Kosong: setiap hari. */
  hari?: number[]
  /** Menit sejak jam 00.00; boleh melewati tengah malam. */
  jam?: [number, number]
  nonaktif?: boolean
}

export interface Setelan {
  /** Pengenal usaha, dibuat sekali saat mulai: berkas cadangan usaha lain tidak akan tercampur. */
  usaha: string
  jenis: string
  nama: string
  alamat: string
  telepon: string
  warna: Warna
  modul: string[]
  kategori: Kategori[]
  pajak: { cara: 'tanpa' | 'tambah' | 'termasuk'; persen: number; nama: string }
  /** Biaya layanan, persen per seratus. */
  layanan: number
  /** Pembulatan khusus bayar tunai. kelipatan 0 = tidak dibulatkan. */
  bulat: { kelipatan: number; arah: 'dekat' | 'atas' | 'bawah' }
  /** Potongan terbesar yang boleh diberikan kasir tanpa PIN atasan, persen per seratus. */
  batasPotongan: number
  struk: { kepala: string; kaki: string }
  /** Cara bayar yang ditawarkan. Kasbon ikut modulnya. */
  metode: Metode[]
  /** Jam hari usaha dimulai. Kafe yang tutup jam 2 pagi memakai 4. */
  hariMulai: number
  /** Teks QRIS statis toko, dibaca dari gambar QR-nya. */
  qris: string
  rekening: string
  /** Kosong: tokonya hanya satu tempat. */
  cabang: Cabang[]
  meja: Meja[]
  tahap: Tahap[]
  promo: Promo[]
  /** Tiap belanja `per` rupiah dapat satu poin; satu poin bernilai `nilai` rupiah. per 0 = mati. */
  poin: { per: number; nilai: number }
  /** Barcode dari timbangan cetak label: dua angka awalnya, dan lima angka terakhirnya berisi berat atau harga. */
  timbangan: { awalan: string; isi: 'berat' | 'harga' }
  komisi: Potongan
}

/** Printer milik satu perangkat, tidak ikut tersinkron. */
export interface Printer {
  jalur: 'browser' | 'serial' | 'bluetooth' | 'usb' | 'lan'
  nama: string
  /** Alamat Bluetooth, "192.168.1.50:9100", atau pengenal lain dari jalurnya. */
  alamat?: string
  lebar: 58 | 80
  /** Struk langsung dicetak sesudah bayar. */
  otomatis: boolean
  potong: boolean
  laci: boolean
}

// ---------- dokumen: kejadian yang tidak pernah diubah ----------

/** null = kolomnya dikosongkan. */
export type Ubahan<T> = { [K in keyof T]?: T[K] | null }

export interface BarisJual {
  /** Kunci stok: id barang, ditambah ":varian" kalau ada. */
  sku: string
  /** Nama lengkap saat dijual, termasuk varian. */
  nama: string
  /** Dalam satuan yang dijual. */
  jumlah: Seribu
  satuan: string
  /** Isi satu satuan jual dalam satuan dasar; 1000 = satuan dasarnya sendiri. */
  isi: Seribu
  /** Per satuan jual, sesudah pilihan dan harga bertingkat. */
  harga: number
  kotor: number
  potongan: number
  /** Bagian baris ini dari potongan struk. */
  bagi: number
  layanan: number
  pajak: number
  /** Yang benar-benar dibayar untuk baris ini. */
  total: number
  /** Modal seluruh baris. */
  modal: number
  lacak: boolean
  pilihan?: string[]
  catatan?: string
  /** Bahan yang ikut keluar dari stok, untuk seluruh baris. */
  bahan?: BahanTerpakai[]
  seri?: string[]
  /** Garansi berlaku sampai tanggal ini. */
  garansi?: string
  petugas?: string
  komisi?: number
  /** Nama promo yang memberi potongannya. */
  promo?: string
  /** Harga seharusnya, kalau kasir mengetik harga lain. */
  semula?: number
  /** Nomor baris di pesanannya. */
  dari?: string
}

export interface BahanTerpakai {
  sku: string
  /** Satuan dasar, untuk seluruh baris. */
  jumlah: Seribu
  modal: number
}

export interface Bayar {
  metode: Metode
  nilai: number
}

export interface IsiJual {
  nomor: string
  shift?: string
  pelanggan?: string
  baris: BarisJual[]
  kotor: number
  /** Semua potongan: baris dan struk. */
  potongan: number
  layanan: number
  pajak: number
  pajakTermasuk?: boolean
  bulat: number
  total: number
  /** Jumlahnya selalu sama dengan total. */
  bayar: Bayar[]
  /** Uang tunai yang disodorkan pembeli. */
  diterima?: number
  catatan?: string
  /** Baris yang punya `dari` jadi lunas di pesanan ini. */
  pesanan?: string
  /** Pesanannya langsung dianggap selesai, tidak ada lagi yang ditunggu. */
  tuntas?: boolean
  /** Nama mejanya. */
  meja?: string
  /** Nomor antrean yang disebut saat pesanannya jadi. */
  antrean?: string
  /** Nomor nota pesanannya. */
  nota?: string
  poin?: Poin
  /** Nama promo untuk seluruh struk. */
  promo?: string
}

export interface Poin {
  dapat: number
  pakai: number
}

export interface BarisRetur {
  /** Nomor baris di struk asalnya. */
  i: number
  sku: string
  nama: string
  jumlah: Seribu
  isi: Seribu
  /** Barangnya kembali ke rak. false: rusak atau tidak dihitung stoknya. */
  masukStok: boolean
  total: number
  pajak: number
  modal: number
  /** Bahan yang kembali ke stok. */
  bahan?: BahanTerpakai[]
  seri?: string[]
  petugas?: string
  komisi?: number
}

export interface IsiRetur {
  nomor: string
  jual: string
  nomorJual: string
  /** Seluruh sisa transaksi dibatalkan. */
  batal: boolean
  alasan: string
  shift?: string
  pelanggan?: string
  baris: BarisRetur[]
  bulat: number
  total: number
  /** Uang yang dikembalikan; 'kasbon' mengurangi utang, 'dp' kembali jadi uang muka pesanannya. */
  kembali: Bayar[]
  pesanan?: string
  /** Baris pesanan yang kembali belum dibayar. */
  lepas?: string[]
  /** Poin yang ditarik lagi dan yang dikembalikan. */
  poin?: Poin
}

export type AlasanStok = 'awal' | 'opname' | 'rusak' | 'hilang' | 'dipakai' | 'koreksi' | 'modal' | 'kedaluwarsa' | 'produksi'

/** Isi keranjang yang disimpan. Hanya menunjuk barangnya, jadi harga selalu yang terbaru. */
export interface Item {
  id: string
  varian?: string
  satuan?: string
  jumlah: Seribu
  pilihan: string[]
  tambah: number
  harga?: number
  seharga?: number
  potongan?: Potongan
  catatan?: string
  petugas?: string
  seri?: string[]
}

/**
 * Pesanan yang belum selesai: meja yang sedang makan, cucian, cetakan, servis. Tiap kolom memakai perubahan terakhir,
 * termasuk tiap baris isinya ("b:kode"), jadi dua orang bisa menambah pesanan yang sama dari dua HP.
 */
export interface KolomPesanan {
  nomor: string
  cabang: string
  dibuat: number
  oleh: string
  /** Id meja. Kosong: dibawa pulang, atau pesanan biasa. */
  meja?: string
  tamu?: number
  pelanggan?: string
  /** Untuk pembeli yang tidak terdaftar sebagai pelanggan. */
  nama?: string
  telepon?: string
  /** Dijanjikan selesai. */
  janji?: number
  tahap?: string
  catatan?: string
  potongan?: Potongan
  disetujui?: string
  /** Waktu diambil, mejanya kosong lagi, atau dibatalkan. */
  selesai?: number
  /** Alasan dibatalkan. */
  batal?: string
  /** `urut` menjaga urutan tampilnya. */
  [baris: `b:${string}`]: Item & { urut: string }
  /** Keadaan dapur untuk baris yang sama. */
  [dapur: `d:${string}`]: Dapur
  /** Struk yang melunasi baris itu. */
  [lunas: `l:${string}`]: string
}
export interface Dapur {
  kirim: number
  siap?: number
  /** Dibatalkan sesudah dikirim ke dapur. */
  batal?: number
  /** Isi baris yang batal, karena barisnya sendiri sudah tidak ada. */
  ket?: string
  /** Jumlah yang dulu dikirim, kalau sudah dikurangi. */
  semula?: Seribu
}
export type Pesanan = KolomPesanan & {
  id: string
  /** Uang muka yang belum dipakai membayar. */
  dp: number
  /** Ada selama masih harus diurus: belum selesai, atau ada tambahan yang belum dibayar. Dipakai sebagai indeks. */
  buka?: 1
}

export interface IsiDokumen {
  setelan: { ubah: Partial<Setelan> }
  pengguna: { id: string; ubah: Ubahan<Pengguna> }
  barang: { barang: { id: string; ubah: Ubahan<Barang> }[] }
  pelanggan: { id: string; ubah: Ubahan<Pelanggan> }
  foto: { id: string; data: string }
  stok: {
    alasan: AlasanStok
    catatan?: string
    /** `modal`: rupiah per seribu satuan dasar. `sistem` dan `hitung` hanya untuk opname. */
    baris: {
      sku: string; ubah: Seribu; modal?: number; sistem?: Seribu; hitung?: Seribu
      /** Nilai modal barang yang berkurang (minus) atau bertambah, untuk laporan barang rusak dan hilang. */
      nilai?: number
      exp?: string
      seri?: string[]
    }[]
  }
  terima: {
    /** Nama pemasok, supaya tetap terbaca walau pemasoknya dihapus. */
    pemasok?: string
    idPemasok?: string
    catatan?: string
    total: number
    /** Bagian yang belum dibayar, dan tanggal jatuh temponya. */
    utang?: number
    tempo?: string
    /** `modal`: modal rata-rata sesudah barang ini masuk. */
    baris: { sku: string; jumlah: Seribu; biaya: number; modal: number; exp?: string; seri?: string[] }[]
  }
  /** Barang pindah dari cabang dokumen ini ke cabang lain. `modal`: rata-rata di tujuan sesudahnya. */
  pindah: { ke: string; catatan?: string; baris: { sku: string; jumlah: Seribu; modal: number; exp?: string; seri?: string[] }[] }
  jual: IsiJual
  retur: IsiRetur
  'shift.buka': { shift: string; kasAwal: number }
  'shift.tutup': { shift: string; hitung: number; sistem: number }
  /** Uang di luar penjualan: positif masuk, negatif keluar. Selain tunai tidak lewat laci. `kategori` dari KATEGORI_KAS. */
  kas: { shift?: string; nilai: number; alasan: string; kategori?: string; metode?: Metode }
  kasbon: { pelanggan: string; nilai: number; metode: Metode; shift?: string; catatan?: string }
  pemasok: { id: string; ubah: Ubahan<Pemasok> }
  /** Membayar utang ke pemasok. */
  utang: { pemasok: string; nilai: number; metode: Metode; shift?: string; catatan?: string }
  pesanan: { id: string; ubah: Ubahan<KolomPesanan> }
  /** Uang muka pesanan; minus kalau dikembalikan. */
  dp: { pesanan: string; nilai: number; metode: Metode; shift?: string }
  /** Cetak ulang struk, dicatat supaya bisa ditelusuri. */
  cetak: { jual: string }
}

export type JenisDokumen = keyof IsiDokumen

export interface Dokumen<J extends JenisDokumen = JenisDokumen> {
  id: string
  jenis: J
  versi: number
  isi: IsiDokumen[J]
  /** Urutan logis: tetap naik walau jam perangkat mundur. */
  cap: string
  /** Jam perangkat (ms UTC), selisih zona waktunya (menit, WIB = 420), dan tanggal hari usahanya. */
  waktu: number
  zona: number
  tgl: string
  perangkat: string
  pengguna: string
  /** Atasan yang memasukkan PIN. */
  disetujui?: string
  cabang: string
}

/** Dokumen jenis apa pun, dengan `jenis` dan `isi` yang saling mengikat. */
export type SembarangDokumen = { [J in JenisDokumen]: Dokumen<J> }[JenisDokumen]

// ---------- tabel: hasil hitungan dari dokumen, bisa dibangun ulang ----------

export interface Stok {
  jumlah: Seribu
  /** Modal rata-rata, rupiah per seribu satuan dasar. */
  modal: number
  capModal: string
  /** Pembelian terakhir: harga per satuan dasar dan pemasoknya. */
  beli?: { cap: string; tgl: string; harga: number; pemasok?: string }
}

/** Milik pelanggan (utangnya kepada toko) atau pemasok (utang toko kepadanya). */
export interface Saldo {
  utang: number
  belanja: number
  kali: number
  terakhir: string
  poin: number
}

/** Satu unit bernomor seri. Keadaannya mengikuti kejadian terakhir. */
export interface Seri {
  kode: string
  sku: string
  cap: string
  keadaan: 'ada' | 'terjual' | 'keluar'
  cabang: string
  tgl: string
  /** Struk penjualannya. */
  jual?: string
  nomor?: string
  pelanggan?: string
  garansi?: string
}

export type PerMetode = Partial<Record<Metode, number>>

export interface KinerjaKasir {
  jual: number
  total: number
  potongan: number
  retur: number
  nilaiRetur: number
  batal: number
  nilaiBatal: number
}

/** Ringkasan satu hari usaha di satu cabang. Penjualan dan retur dicatat terpisah. */
export interface Harian {
  jual: number
  kotor: number
  potongan: number
  layanan: number
  pajak: number
  bulat: number
  total: number
  modal: number
  retur: number
  batal: number
  nilaiRetur: number
  pajakRetur: number
  modalRetur: number
  /** Uang per cara bayar, sudah dikurangi retur. */
  bayar: PerMetode
  /** jam -> [banyak transaksi, total] */
  jam: Record<string, [number, number]>
  kasir: Record<string, KinerjaKasir>
  /** sku -> [jumlah satuan dasar, omzet tanpa pajak, modal], sudah dikurangi retur */
  barang: Record<string, [number, number, number]>
  kasbonDibayar: PerMetode
  kasMasuk: number
  kasKeluar: number
  belanja: number
  /** Uang muka yang masuk, dikurangi yang dikembalikan. */
  dp: PerMetode
  utangDibayar: PerMetode
  /** Kas menurut kategori: positif masuk, negatif keluar. */
  kas: Record<string, number>
  /** Modal barang yang rusak, hilang, kedaluwarsa, dipakai sendiri, dan selisih opname. */
  susut: number
  /** petugas -> [banyak baris, nilai pekerjaan, komisi], sudah dikurangi retur */
  petugas: Record<string, [number, number, number]>
}

export interface Shift {
  id: string
  cabang: string
  perangkat: string
  pengguna: string
  tgl: string
  buka: number
  kasAwal: number
  tutup?: { cap: string; waktu: number; pengguna: string; hitung: number; sistem: number }
  jual: number
  total: number
  potongan: number
  retur: number
  batal: number
  nilaiRetur: number
  bayar: PerMetode
  kasbonDibayar: PerMetode
  kasMasuk: number
  kasKeluar: number
  dp: PerMetode
  utangDibayar: PerMetode
}

/** Hanya ada untuk struk yang pernah diretur atau dicetak ulang. */
export interface StatusJual {
  /** nomor baris -> jumlah yang sudah diretur */
  retur: Record<string, Seribu>
  nilai: number
  kali: number
  batal: boolean
  cetak: number
}

export interface Tabel {
  setelan: unknown
  pengguna: Pengguna
  barang: Barang
  pelanggan: Pelanggan
  saldo: Saldo
  /** "tabel|id" -> cap per kolom */
  cap: Record<string, string>
  /** "cabang|sku" */
  stok: Stok
  /** "cabang|tanggal" */
  harian: Harian
  shift: Shift
  jual: StatusJual
  foto: string
  pemasok: Pemasok
  pesanan: Pesanan
  /** Kuncinya nomor seri. */
  seri: Seri
  /** "cabang|sku" -> tanggal kedaluwarsa -> jumlah yang pernah masuk */
  batch: Record<string, Seribu>
}
export type NamaTabel = keyof Tabel

export const NAMA_TABEL: NamaTabel[] = [
  'setelan', 'pengguna', 'barang', 'pelanggan', 'saldo', 'cap', 'stok', 'harian', 'shift', 'jual', 'foto',
  'pemasok', 'pesanan', 'seri', 'batch',
]
