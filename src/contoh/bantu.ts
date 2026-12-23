import type { BarangContoh } from '../aplikasi/aksi.ts'
import type { GrupPilihan, Warna } from '../inti/jenis.ts'
import { warnaOtomatis } from '../inti/warna.ts'

export type Contoh = BarangContoh & {
  /** Di berkas toko: nama berkas di ./foto. index.ts menggantinya dengan data URL. */
  foto?: string
  /** id varian -> stok awal */
  stokVarian?: Record<string, number>
}

interface Opsi {
  isi?: string
  warna?: Warna
  foto?: string
  timbang?: boolean
  lacak?: boolean
  /** Nomor urut barcode di toko itu, hanya untuk barang kemasan. */
  kode?: number
  /** [nama, isi dalam satuan dasar, harga] */
  lain?: [string, number, number][]
  /** [mulai jumlah, harga] */
  grosir?: [number, number][]
  member?: number
  /** [nama, stok, harga kalau beda] */
  varian?: [string, number, number?][]
  pilihan?: GrupPilihan[]
  /** Tiap unit punya nomor seri sendiri. */
  seri?: boolean
  /** Hari sejak dibeli. */
  garansi?: number
}

/** 899 + 9 angka urut + angka periksa EAN-13. */
function barcode(n: number) {
  const a = '899' + String(n).padStart(9, '0')
  const jumlah = [...a].reduce((t, d, i) => t + Number(d) * (i % 2 ? 3 : 1), 0)
  return a + ((10 - (jumlah % 10)) % 10)
}

/** Satu barang contoh. Jumlah ditulis biasa (2.5 kg); pengubahan ke per seribu diurus di sini. */
export function b(nama: string, kategori: string, harga: number, modal: number, stok: number, satuan: string, o: Opsi = {}): Contoh {
  const barang: Contoh['barang'] = {
    nama, kategori, harga, satuan,
    warna: o.warna ?? warnaOtomatis(nama),
    lacak: o.lacak ?? true,
  }
  if (o.isi) barang.isi = o.isi
  if (o.timbang) barang.timbang = true
  if (o.kode) barang.barcode = [barcode(o.kode)]
  if (o.lain) barang.satuanLain = o.lain.map(([nama, isi, harga], i) => ({ id: `s${i + 1}`, nama, isi: isi * 1000, harga }))
  if (o.grosir) barang.grosir = o.grosir.map(([mulai, harga]) => ({ mulai: mulai * 1000, harga }))
  if (o.member) barang.hargaMember = o.member
  if (o.pilihan) barang.pilihan = o.pilihan
  if (o.seri) barang.seri = true
  if (o.garansi) barang.garansi = o.garansi
  const c: Contoh = { barang, modal }
  if (o.foto) c.foto = o.foto
  if (o.varian) {
    barang.varian = o.varian.map(([nama, , harga], i) => ({ id: `v${i + 1}`, nama, ...(harga ? { harga } : {}) }))
    if (barang.lacak) c.stokVarian = Object.fromEntries(o.varian.map(([, stok], i) => [`v${i + 1}`, stok]))
  } else if (barang.lacak) c.stok = stok
  return c
}

/** Grup pilihan; tiap isian berupa nama saja (tanpa tambahan harga) atau [nama, tambah]. */
export function grup(id: string, nama: string, isi: (string | [string, number])[], banyak?: boolean): GrupPilihan {
  return {
    id, nama, ...(banyak ? { banyak } : {}),
    isi: isi.map((p) => (typeof p === 'string' ? { nama: p, tambah: 0 } : { nama: p[0], tambah: p[1] })),
  }
}
