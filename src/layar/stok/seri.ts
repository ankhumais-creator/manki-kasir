import { data } from '../../aplikasi/data.svelte.ts'
import type { Barang } from '../../inti/jenis.ts'

/** Barang yang dicatat per unit dengan nomor serinya. */
export const bernomor = (b: Barang) => !!b.seri && data.punya('seri')

type Penerima = (kode: string) => string
/** Isian nomor seri yang terakhir dibuka: hasil scan yang bukan barcode barang masuk ke sana. */
let tujuan: Penerima | null = null
export const arahkanSeri = (t: Penerima) => (tujuan = t)
export const lepasSeri = (t: Penerima) => {
  if (tujuan === t) tujuan = null
}
/** Penjelasan hasilnya, atau undefined kalau tidak ada isian nomor seri yang terbuka. */
export const keSeri = (kode: string): string | undefined => tujuan?.(kode)
