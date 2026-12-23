import { data } from '../../aplikasi/data.svelte.ts'
import type { Barang, SatuanLain, Seribu, Varian } from '../../inti/jenis.ts'
import { kunciStok } from '../../inti/hitung.ts'

/** Yang stoknya dihitung sendiri: satu barang, atau satu varian dari barangnya. */
export interface Sku {
  sku: string
  barang: Barang
  varian?: Varian
  nama: string
}

export const semuaSku = (b: Barang): Sku[] =>
  b.varian?.length
    ? b.varian.map((varian) => ({ sku: kunciStok(b.id, varian.id), barang: b, varian, nama: `${b.nama} ${varian.nama}` }))
    : [{ sku: b.id, barang: b, nama: b.nama }]

export function skunya(sku: string): Sku | undefined {
  const [id, idVarian] = sku.split(':')
  const barang = data.barangnya(id)
  if (!barang) return
  const varian = barang.varian?.find((v) => v.id === idVarian)
  return { sku, barang, varian, nama: varian ? `${barang.nama} ${varian.nama}` : barang.nama }
}

/** Nama dengan isi kemasannya, yang tidak boleh terpotong di tengah: "Minyak goreng 1 L". */
export const namaLengkap = (s: Sku) => [s.nama, s.barang.isi?.replaceAll(' ', '\u00a0')].filter(Boolean).join(' ')

export const stokSku = (sku: string): Seribu => data.stok.get(sku)?.jumlah ?? 0
/** Rupiah per satu satuan dasar, belum dibulatkan. */
export const modalSku = (sku: string): number => (data.stok.get(sku)?.modal ?? 0) / 1000
/** Harga jual satu satuan dasar. */
export const hargaSku = (s: Sku): number => s.varian?.harga ?? s.barang.harga

/** Hasil cari dipecah per varian; kata yang cocok dengan nama varian mempersempitnya. */
export function cariSku(teks: string, dari: Barang[], maks = Infinity): Sku[] {
  const kata = teks.toLowerCase().split(/\s+/).filter(Boolean)
  const hasil: Sku[] = []
  for (const b of data.indeks.cari(dari, teks)) {
    const semua = semuaSku(b)
    const pas = semua.filter((s) => kata.every((k) => s.nama.toLowerCase().includes(k)))
    hasil.push(...(pas.length ? pas : semua))
    if (hasil.length >= maks) return hasil.slice(0, maks)
  }
  return hasil
}

/** Barang di balik satu barcode. Barang bervarian yang barcode-nya umum mengembalikan semua variannya. */
export function dariKode(kode: string): { pilihan: Sku[]; satuan?: SatuanLain } | undefined {
  const kena = data.indeks.kodenya(kode)
  if (!kena) return
  const semua = semuaSku(kena.barang)
  return { pilihan: kena.varian ? semua.filter((s) => s.varian?.id === kena.varian!.id) : semua, satuan: kena.satuan }
}
