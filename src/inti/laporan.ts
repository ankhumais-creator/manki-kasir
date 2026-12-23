import type { Harian, Metode, PerMetode } from './jenis.ts'
import { KATEGORI_KAS, type IdKas } from './modul.ts'
import { harianKosong } from './proyeksi.ts'

const METODE: Metode[] = ['tunai', 'qris', 'transfer', 'kartu', 'kasbon', 'dp', 'poin']

const gabungMetode = (ke: PerMetode, dari: PerMetode) => {
  for (const m of METODE) if (dari[m]) ke[m] = (ke[m] ?? 0) + dari[m]!
}

/** Menjumlahkan ringkasan beberapa hari (atau cabang) menjadi satu. */
export function gabung(semua: Harian[]): Harian {
  const t = harianKosong()
  for (const h of semua) {
    for (const [k, v] of Object.entries(h)) if (typeof v === 'number') (t[k as keyof Harian] as number) += v
    gabungMetode(t.bayar, h.bayar)
    gabungMetode(t.kasbonDibayar, h.kasbonDibayar)
    gabungMetode(t.dp, h.dp)
    gabungMetode(t.utangDibayar, h.utangDibayar)
    for (const [k, n] of Object.entries(h.kas)) t.kas[k] = (t.kas[k] ?? 0) + n
    for (const [id, [n, nilai, komisi]] of Object.entries(h.petugas)) {
      const p = (t.petugas[id] ??= [0, 0, 0])
      p[0] += n
      p[1] += nilai
      p[2] += komisi
    }
    for (const [jam, [n, total]] of Object.entries(h.jam)) {
      const j = (t.jam[jam] ??= [0, 0])
      j[0] += n
      j[1] += total
    }
    for (const [id, k] of Object.entries(h.kasir)) {
      const ke = (t.kasir[id] ??= { jual: 0, total: 0, potongan: 0, retur: 0, nilaiRetur: 0, batal: 0, nilaiBatal: 0 })
      for (const n of Object.keys(ke) as (keyof typeof ke)[]) ke[n] += k[n]
    }
    for (const [sku, [n, omzet, modal]] of Object.entries(h.barang)) {
      const b = (t.barang[sku] ??= [0, 0, 0])
      b[0] += n
      b[1] += omzet
      b[2] += modal
    }
  }
  return t
}

/** Penjualan sesudah retur dan pembatalan. */
export const omzet = (h: Harian) => h.total - h.nilaiRetur
export const pajakBersih = (h: Harian) => h.pajak - h.pajakRetur
/** Omzet tanpa pajak dikurangi modal barang yang terjual. */
export const labaKotor = (h: Harian) => omzet(h) - pajakBersih(h) - (h.modal - h.modalRetur)
/** Biaya di luar barang dagangan, menurut kategori kasnya. Selalu positif untuk uang keluar. */
export const biaya = (h: Harian) =>
  Object.entries(h.kas).filter(([k]) => KATEGORI_KAS[k as IdKas]?.biaya).map(([k, n]) => [k as IdKas, -n] as const).sort((a, b) => b[1] - a[1])
export const labaBersih = (h: Harian) => labaKotor(h) - h.susut - biaya(h).reduce((t, [, n]) => t + n, 0)
/** Transaksi yang jadi. */
export const banyakJual = (h: Harian) => h.jual - h.batal
