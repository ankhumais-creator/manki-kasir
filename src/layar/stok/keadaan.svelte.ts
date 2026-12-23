import { data, pesanSalah, type Draf } from '../../aplikasi/data.svelte.ts'
import { kasir } from '../../aplikasi/kasir.svelte.ts'
import { adaLembar } from '../../komponen/Lembar.svelte'
import { bunyi } from '../../perangkat/pindai.ts'

export type Bagian = 'menipis' | 'terima' | 'buat' | 'opname' | 'sesuaikan' | 'kedaluwarsa' | 'kirim' | 'riwayat'
/** Bagian layar Stok yang terakhir dibuka, diingat selama aplikasi terbuka. */
export const stok = $state<{ bagian?: Bagian }>({})

interface Pegangan {
  mundur: () => boolean
  terima?: (kode: string) => void
}
const tumpukan: Pegangan[] = []
function terapkan() {
  kasir.mundurDalam = tumpukan.at(-1)?.mundur ?? null
  kasir.terimaKode = tumpukan.at(-1)?.terima ?? null
}

/** Memasang tombol kembali dan alat scan selama komponennya terpasang. Yang dipasang belakangan didahulukan. */
export function pasang(mundur: () => boolean, terima?: (kode: string) => void) {
  $effect(() => {
    // Lembar yang sedang terbuka diselesaikan dulu.
    const aku: Pegangan = { mundur, terima: terima && ((kode) => (adaLembar() ? bunyi(false) : terima(kode))) }
    tumpukan.push(aku)
    terapkan()
    return () => {
      const dipakai = kasir.mundurDalam === mundur
      tumpukan.splice(tumpukan.indexOf(aku), 1)
      if (dipakai) terapkan()
    }
  })
}

/**
 * Isian yang selamat dari tutup paksa: tiap perubahannya disimpan di perangkat ini, sebentar sesudah diketik.
 * Mengembalikan pembatal, dipanggil sebelum drafnya dihapus bersama dokumen yang disimpan.
 */
export function simpanDraf<J extends keyof Draf>(jenis: J, isi: () => Draf[J]): () => void {
  let jam: ReturnType<typeof setTimeout> | undefined
  let kerja: (() => void) | null = null
  let pertama = true
  const batal = () => {
    clearTimeout(jam)
    kerja = null
  }
  const segera = () => {
    const k = kerja
    batal()
    k?.()
  }
  $effect(() => {
    const kini = $state.snapshot(isi()) as Draf[J]
    if (pertama) return void (pertama = false)
    batal()
    kerja = () => void data.aturLokal({ draf: { ...data.lokal.draf, [jenis]: kini } }).catch((e) => kasir.kabari(pesanSalah(e)))
    jam = setTimeout(segera, 150)
  })
  $effect(() => {
    addEventListener('pagehide', segera)
    return () => {
      removeEventListener('pagehide', segera)
      segera()
    }
  })
  return batal
}
