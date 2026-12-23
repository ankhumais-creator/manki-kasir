import { createContext } from 'svelte'

interface PemakaiKode {
  /** Sebab barcode ini tidak boleh dipakai, atau null. */
  periksa(kode: string): string | null
  /** Isian barcode yang sedang aktif: hasil alat scan masuk ke sana. null kalau isiannya sudah tidak ada. */
  arahkan(tambah: ((kode: string) => boolean) | null): void
}
export const [ambilPemakaiKode, pasangPemakaiKode] = createContext<PemakaiKode>()
