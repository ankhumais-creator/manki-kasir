import { kasir } from '../../aplikasi/kasir.svelte.ts'

export type IdBagian =
  | 'toko' | 'online' | 'cabang'
  | 'jualan' | 'harga' | 'bayar' | 'promo' | 'poin' | 'meja' | 'dapur' | 'tahap' | 'komisi' | 'timbangan'
  | 'struk' | 'pengguna' | 'data' | 'tampilan' | 'tentang'

class Terbuka {
  /** Bagian Pengaturan yang terbuka. `isi`: isian yang tadi ditinggal sebelum disimpan. */
  kini = $state.raw<{ bagian: IdBagian; isi?: unknown } | null>(null)
}
export const terbuka = new Terbuka()

/** Membuka satu bagian Pengaturan dari layar mana pun. */
export function bukaPengaturan(bagian: IdBagian, isi?: unknown) {
  terbuka.kini = { bagian, isi }
  if (kasir.layar !== 'pengaturan') kasir.pindah('pengaturan')
}
