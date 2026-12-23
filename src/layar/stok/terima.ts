import { data, type BarisDraf } from '../../aplikasi/data.svelte.ts'
import type { Barang, IsiDokumen, Seribu, Ubahan } from '../../inti/jenis.ts'
import { dasar } from '../../inti/hitung.ts'
import { kali } from '../../inti/uang.ts'
import { bernomor } from './seri.ts'
import { hargaSku, modalSku, skunya } from './sku.ts'

/**
 * Satu baris barang datang, sudah dihitung. Harga per satuan atau totalnya cukup diisi salah satu;
 * kalau dua-duanya kosong dipakai modal yang sekarang.
 */
export function urai(b: BarisDraf) {
  const s = skunya(b.sku)
  if (!s) return
  /** Dicatat per unit: jumlahnya mengikuti banyaknya nomor seri. */
  const seri = bernomor(s.barang)
  const lain = seri ? undefined : s.barang.satuanLain?.find((x) => x.id === b.satuan)
  const isi: Seribu = lain?.isi ?? 1000
  const n: Seribu = seri ? (b.seri?.length ?? 0) * 1000 : (b.jumlah ?? 0)
  const masuk = dasar(n, isi)
  /** Per satu satuan dasar. */
  const modal = modalSku(b.sku)
  const hargaLama = Math.round((modal * isi) / 1000)
  const biaya = b.total ?? (b.harga !== undefined ? kali(b.harga, n) : Math.round((modal * masuk) / 1000))
  const harga = b.harga ?? (b.total === undefined ? hargaLama : n ? Math.round((b.total * 1000) / n) : 0)
  const beli = (harga * 1000) / isi
  const beda = modal && harga ? beli / modal - 1 : 0
  return {
    s, n, masuk, hargaLama, biaya, harga, beli, seri,
    /** Tanggal kedaluwarsanya harus diisi. */
    exp: !!s.barang.kedaluwarsa && data.punya('kedaluwarsa'),
    satuan: lain?.nama ?? s.barang.satuan,
    /** Bagian kenaikan harga beli dari modal lama: 0,1 = naik 10%. Selisih pembulatan tidak dihitung. */
    naik: beda > 0.005 ? beda : 0,
  }
}
export type Uraian = NonNullable<ReturnType<typeof urai>>

/** Harga jual dengan untung yang sebanding, dibulatkan ke atas seperti harga di rak. */
export function usulJual(jual: number, naik: number): number {
  const baru = jual * (1 + naik)
  const langkah = baru < 10_000 ? 100 : baru < 100_000 ? 500 : 1000
  return Math.ceil(baru / langkah) * langkah
}

/** Harga jual baru yang diisi di baris-barisnya, digabung per barang. */
export function hargaBaru(baris: BarisDraf[]): IsiDokumen['barang']['barang'] {
  const hasil = new Map<string, Ubahan<Barang>>()
  for (const b of baris) {
    const s = skunya(b.sku)
    if (!s || !b.jual) continue
    const { barang, varian } = s, jual = b.jual
    const ubah = hasil.get(barang.id) ?? {}
    if (jual[''] && jual[''] !== hargaSku(s)) {
      if (varian?.harga) ubah.varian = (ubah.varian ?? barang.varian!).map((v) => (v.id === varian.id ? { ...v, harga: jual[''] } : v))
      else ubah.harga = jual['']
    }
    if (barang.satuanLain?.some((x) => jual[x.id] && jual[x.id] !== x.harga))
      ubah.satuanLain = (ubah.satuanLain ?? barang.satuanLain).map((x) => ({ ...x, harga: jual[x.id] || x.harga }))
    if (Object.keys(ubah).length) hasil.set(barang.id, ubah)
  }
  return [...hasil].map(([id, ubah]) => ({ id, ubah }))
}
