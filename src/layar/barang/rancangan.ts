import type { IsianBarang } from '../../aplikasi/aksi.ts'
import { data } from '../../aplikasi/data.svelte.ts'
import { t } from '../../inti/bahasa.ts'
import type { Bahan, Barang, Seribu, Varian, Warna } from '../../inti/jenis.ts'
import { kunciStok } from '../../inti/hitung.ts'
import { acak } from '../../inti/jam.ts'
import { jenisToko } from '../../inti/jenis-toko.ts'
import { warnaOtomatis } from '../../inti/warna.ts'
import { skunya } from '../stok/sku.ts'

export interface IsianResep {
  /** Takarannya untuk berapa satuan barang jadi. Kosong: satu. */
  untuk?: Seribu
  bahan: { sku: string; jumlah?: Seribu }[]
}
/** Isi layar isian barang. Angka boleh kosong selama diketik; `susun` memeriksanya saat disimpan. */
export interface IsianVarian {
  id: string
  nama: string
  harga?: number
  modal?: number
  stok?: Seribu
  barcode: string[]
  /** Sudah tersimpan: stoknya tidak lagi diisi dari sini. */
  lama: boolean
  /** Kosong: ikut resep barangnya. */
  resep?: IsianResep
  asal?: Varian
}
export interface IsianSatuan {
  id: string
  nama: string
  isi?: Seribu
  harga?: number
  barcode: string[]
}
export interface IsianTingkat {
  id: string
  mulai?: Seribu
  harga?: number
}
export interface IsianGrup {
  id: string
  nama: string
  banyak: boolean
  isi: { id: string; nama: string; tambah?: number }[]
}
export interface Rancangan {
  nama: string
  harga?: number
  modal?: number
  kategori: string
  kategoriBaru: string
  satuan: string
  isi: string
  timbang: boolean
  lacak: boolean
  stokAwal?: Seribu
  batasStok?: Seribu
  warna: Warna
  /** Selama belum dipilih, warnanya ikut nama. */
  warnaDipilih: boolean
  barcode: string[]
  satuanLain: IsianSatuan[]
  grosir: IsianTingkat[]
  hargaMember?: number
  varian: IsianVarian[]
  pilihan: IsianGrup[]
  bebasPajak: boolean
  resep: IsianResep
  seri: boolean
  /** Dalam hari. */
  garansi?: number
  kedaluwarsa: boolean
  /** Tanggal kedaluwarsa stok awalnya. */
  expAwal?: string
  komisi?: { jenis: 'persen' | 'rupiah'; nilai?: number }
  /** Isi mula-mula, termasuk kolom yang tidak ada di isian ini. */
  asal: Partial<Barang>
}

export const BARU = '+'
export const GARANSI = [
  { id: 7, teks: t('7 hari', '7 days') }, { id: 30, teks: t('1 bulan', '1 month') }, { id: 180, teks: t('6 bulan', '6 months') }, { id: 365, teks: t('1 tahun', '1 year') },
]
export const tulisGaransi = (hari: number) => GARANSI.find((g) => g.id === hari)?.teks ?? t(`${hari} hari`, `${hari} ${hari === 1 ? 'day' : 'days'}`)
export const idKecil = () => acak(6)
const modalSku = (sku: string) => Math.round((data.stok.get(sku)?.modal ?? 0) / 1000) || undefined

export const varianBaru = (nama = ''): IsianVarian => ({ id: idKecil(), nama, barcode: [], lama: false })
export const satuanBaru = (): IsianSatuan => ({ id: idKecil(), nama: '', barcode: [] })
export const tingkatBaru = (): IsianTingkat => ({ id: idKecil() })
export const pilihanBaru = () => ({ id: idKecil(), nama: '' })
export const grupBaru = (nama = '', banyak = false): IsianGrup => ({ id: idKecil(), nama, banyak, isi: [pilihanBaru(), pilihanBaru()] })

const isianResep = (resep: Bahan[] = []): IsianResep => ({ bahan: resep.map((r) => ({ ...r })) })
/** Takaran untuk satu satuan barang jadi. */
export const perSatu = ({ untuk, bahan }: IsianResep): Bahan[] =>
  bahan.map((b) => ({ sku: b.sku, jumlah: Math.round(((b.jumlah ?? 0) * 1000) / (untuk || 1000)) }))

export function rancangan(b: Partial<Barang> = {}): Rancangan {
  const varian = (b.varian ?? []).map((v) => ({
    id: v.id, nama: v.nama, harga: v.harga, modal: b.id ? modalSku(kunciStok(b.id, v.id)) : undefined, barcode: [...(v.barcode ?? [])], lama: !!b.id, asal: v,
    resep: v.resep && isianResep(v.resep),
  }))
  const samaModal = varian.length && varian.every((v) => v.modal === varian[0].modal)
  return {
    nama: b.nama ?? '',
    harga: b.harga || undefined,
    modal: varian.length ? (samaModal ? varian[0].modal : undefined) : b.id ? modalSku(b.id) : undefined,
    kategori: b.kategori ?? data.setelan.kategori[0]?.id ?? BARU,
    kategoriBaru: '',
    satuan: b.satuan ?? jenisToko(data.setelan.jenis).satuan[0],
    isi: b.isi ?? '',
    timbang: !!b.timbang,
    lacak: b.lacak ?? data.punya('stok'),
    batasStok: b.batasStok,
    warna: b.warna ?? warnaOtomatis(b.nama ?? ''),
    warnaDipilih: !!b.warna,
    barcode: [...(b.barcode ?? [])],
    satuanLain: (b.satuanLain ?? []).map((s) => ({ ...s, barcode: [...(s.barcode ?? [])] })),
    grosir: (b.grosir ?? []).map((g) => ({ ...tingkatBaru(), ...g })),
    hargaMember: b.hargaMember,
    varian,
    pilihan: (b.pilihan ?? []).map((g) => ({
      id: g.id, nama: g.nama, banyak: !!g.banyak, isi: g.isi.map((p) => ({ id: idKecil(), nama: p.nama, tambah: p.tambah || undefined })),
    })),
    bebasPajak: !!b.bebasPajak,
    resep: isianResep(b.resep),
    seri: !!b.seri,
    garansi: b.garansi,
    kedaluwarsa: !!b.kedaluwarsa,
    komisi: b.komisi && { ...b.komisi },
    asal: b,
  }
}

/** Barang yang sama tanpa barcode, stok, dan foto, untuk membuat yang mirip. */
export function gandakan(r: Rancangan): Rancangan {
  return {
    ...r,
    warnaDipilih: false,
    barcode: [],
    stokAwal: undefined,
    expAwal: undefined,
    satuanLain: r.satuanLain.map((s) => ({ ...s, id: idKecil(), barcode: [] })),
    varian: r.varian.map((v) => ({ ...v, id: idKecil(), barcode: [], stok: undefined, lama: false })),
    pilihan: r.pilihan.map((g) => ({ ...g, id: idKecil() })),
  }
}

export type Bagian = 'pokok' | 'barcode' | 'stok' | 'satuan' | 'grosir' | 'member' | 'varian' | 'pilihan' | 'resep' | 'komisi'
/** Isian yang belum benar: di bagian mana, dan apa yang harus dilakukan. */
export class IsianSalah extends Error {
  bagian: Bagian
  constructor(bagian: Bagian, pesan: string) {
    super(pesan)
    this.bagian = bagian
  }
}

/** null kalau kosong, supaya kolom yang tidak dipakai tidak ikut tersimpan. */
const isiArray = <T>(a: T[]) => (a.length ? a : undefined)

/** Semua barcode di isian ini. */
export const semuaKode = (r: Rancangan) => [r.barcode, ...r.satuanLain.map((s) => s.barcode), ...r.varian.map((v) => v.barcode)].flat()

/**
 * Bentuk yang siap disimpan. Baris yang benar-benar kosong dilewati, yang setengah terisi ditolak dengan sebabnya.
 * `dulu`: isian ini saat dibuka. `lama`: barangnya sekarang, yang selama itu bisa berubah dari perangkat lain.
 */
export function susun(r: Rancangan, dulu: Rancangan | undefined, lama: Barang | undefined, kategori: string): Omit<IsianBarang, 'foto'> {
  const salah = (bagian: Bagian, pesan: string): never => {
    throw new IsianSalah(bagian, pesan)
  }
  const nama = r.nama.trim()
  if (!nama) salah('pokok', t('Isi nama barangnya.', 'Enter the item name.'))
  const satuan = r.satuan.trim() || salah('pokok', t('Isi satuannya, misalnya pcs.', 'Enter a unit, like pcs.'))

  const satuanLain = r.satuanLain.filter((s) => s.nama.trim() || s.isi || s.harga || s.barcode.length).map((s) => {
    const n = s.nama.trim() || salah('satuan', t('Isi nama satuannya, misalnya Dus.', 'Enter the unit name, like Box.'))
    if (!s.isi) salah('satuan', t(`Isi berapa ${satuan} dalam satu ${n}.`, `Enter how many ${satuan} are in one ${n}.`))
    if (!s.harga) salah('satuan', t(`Isi harga jual per ${n}.`, `Enter the price per ${n}.`))
    return { ...s, nama: n, isi: s.isi!, harga: s.harga!, barcode: isiArray(s.barcode) }
  })
  if (new Set([satuan, ...satuanLain.map((s) => s.nama)].map((n) => n.toLowerCase())).size <= satuanLain.length) salah('satuan', t('Nama satuannya ada yang sama.', 'Two units have the same name.'))

  const grosir = r.grosir.filter((g) => g.mulai || g.harga).map((g) => {
    if (!g.mulai) salah('grosir', t('Isi mulai berapa banyak harga ini berlaku.', 'Enter the starting quantity for this price.'))
    if (!g.harga) salah('grosir', t(`Isi harga buat pembelian mulai ${g.mulai! / 1000} ${satuan}.`, `Enter the price for ${g.mulai! / 1000} ${satuan} or more.`))
    return { mulai: g.mulai!, harga: g.harga! }
  }).sort((a, b) => a.mulai - b.mulai)
  if (new Set(grosir.map((g) => g.mulai)).size < grosir.length) salah('grosir', t('Ada dua harga buat jumlah yang sama.', 'Two prices use the same quantity.'))

  const resepJadi = (x: IsianResep | undefined) => {
    const kosong = x?.bahan.find((b) => !b.jumlah)
    if (kosong) salah('resep', t(`Isi berapa ${skunya(kosong.sku)?.nama ?? 'bahan'} yang dipakai.`, `Enter how much ${skunya(kosong.sku)?.nama ?? 'of the ingredient'} is used.`))
    return x && isiArray(perSatu(x).map((b) => ({ ...b, jumlah: Math.max(1, b.jumlah) })))
  }
  const varian = r.varian.map((v) => ({ ...(lama?.varian?.find((x) => x.id === v.id) ?? v.asal), id: v.id, nama: v.nama.trim() || salah('varian', t('Ada varian yang belum ada namanya.', 'A variant has no name.')), harga: v.harga || undefined, barcode: isiArray(v.barcode), resep: resepJadi(v.resep) }))
  if (new Set(varian.map((v) => v.nama.toLowerCase())).size < varian.length) salah('varian', t('Ada dua varian yang namanya sama.', 'Two variants have the same name.'))

  const pilihan = r.pilihan.flatMap((g) => {
    const isi = g.isi.filter((p) => p.nama.trim() || p.tambah).map((p) => ({ nama: p.nama.trim() || salah('pilihan', t('Ada pilihan yang belum ada namanya.', 'An option has no name.')), tambah: p.tambah ?? 0 }))
    if (!isi.length && !g.nama.trim()) return []
    const n = g.nama.trim() || salah('pilihan', t('Isi nama kelompok pilihannya, misalnya Ukuran.', 'Enter the option group name, like Size.'))
    if (!isi.length) salah('pilihan', t(`Isi pilihan di kelompok ${n}.`, `Add options to the ${n} group.`))
    return [{ id: g.id, nama: n, banyak: g.banyak || undefined, isi }]
  })

  // Hanya modal yang benar-benar diubah: angka di layar sudah dibulatkan, menulisnya lagi akan menggeser rata-ratanya.
  const modal: Record<string, number> = {}, stok: Record<string, Seribu> = {}
  const umum = r.modal !== dulu?.modal ? r.modal : undefined
  if (varian.length)
    for (const v of r.varian) {
      const semula = dulu?.varian.find((x) => x.id === v.id)
      const m = v.modal !== semula?.modal ? v.modal : (umum ?? (semula ? undefined : r.modal))
      if (m !== undefined) modal[v.id] = m
      if (r.lacak && !r.seri && !v.lama && v.stok) stok[v.id] = v.stok
    }
  else {
    if (umum !== undefined) modal[''] = umum
    // Barang lama yang baru mulai dihitung bisa punya sisa angka dari dulu.
    if (r.lacak && !r.seri && !lama?.lacak && r.stokAwal !== undefined) stok[''] = r.stokAwal - (lama ? (data.stok.get(lama.id)?.jumlah ?? 0) : 0)
  }

  if (r.kedaluwarsa && !r.expAwal && Object.values(stok).some((n) => n > 0)) salah('pokok', t('Isi tanggal kedaluwarsa stok awalnya.', 'Enter the expiry date for the opening stock.'))

  const barang: Omit<Barang, 'id'> = {
    ...(lama ?? r.asal),
    nama, harga: r.harga ?? 0, satuan, kategori, warna: r.warna, lacak: r.lacak,
    timbang: r.timbang || undefined,
    isi: r.isi.trim() || undefined,
    batasStok: r.lacak ? r.batasStok : undefined,
    barcode: isiArray(r.barcode),
    satuanLain: isiArray(satuanLain),
    grosir: isiArray(grosir),
    hargaMember: r.hargaMember || undefined,
    varian: isiArray(varian),
    pilihan: isiArray(pilihan),
    bebasPajak: r.bebasPajak || undefined,
    resep: resepJadi(r.resep),
    seri: r.seri || undefined,
    garansi: r.garansi || undefined,
    kedaluwarsa: r.kedaluwarsa || undefined,
    komisi: r.komisi && { jenis: r.komisi.jenis, nilai: r.komisi.nilai ?? salah('komisi', t('Isi komisinya, atau balikin ke pilihan pertama.', 'Enter the commission, or switch back to the first choice.')) },
    nonaktif: lama?.nonaktif,
  }
  if (lama && dulu) {
    const isian = r as unknown as Record<string, unknown>, awal = dulu as unknown as Record<string, unknown>
    for (const k of Object.keys(barang))
      if (k in awal && JSON.stringify(isian[k]) === JSON.stringify(awal[k])) Object.assign(barang, { [k]: lama[k as keyof Barang] })
  }
  return { barang, modal, stok, exp: r.kedaluwarsa ? r.expAwal : undefined }
}
