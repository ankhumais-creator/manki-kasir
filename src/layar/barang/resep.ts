import { data } from '../../aplikasi/data.svelte.ts'
import type { Bahan, Barang } from '../../inti/jenis.ts'
import { modalSku, stokSku } from '../stok/sku.ts'

/** Modal bahan untuk satu satuan dasar barang jadinya, belum dibulatkan. */
export const modalBahan = (resep: Bahan[]) => resep.reduce((t, r) => t + (modalSku(r.sku) * r.jumlah) / 1000, 0)

const semuaBahan = (b: Barang): Bahan[] => (b.varian ? [b, ...b.varian] : [b]).flatMap((x) => x.resep ?? [])
const idnya = (sku: string) => sku.split(':')[0]

/** Banyaknya satuan yang cukup dibuat dari bahan yang ada. Bahan yang stoknya tidak dihitung dianggap selalu ada. */
export const cukupUntuk = (resep: Bahan[]) =>
  Math.min(...resep.map((r) => (data.barangnya(idnya(r.sku))?.lacak && r.jumlah ? Math.floor(Math.max(0, stokSku(r.sku)) / r.jumlah) : Infinity)))

/** Barang yang resepnya memakai `b`, dan takarannya. */
export const dipakaiDi = (b: Barang): { barang: Barang; jumlah: number }[] =>
  data.barang.flatMap((barang) => {
    const pakai = barang.nonaktif ? undefined : semuaBahan(barang).find((r) => idnya(r.sku) === b.id)
    return pakai ? [{ barang, jumlah: pakai.jumlah }] : []
  })

/** Untuk membuat `b` dibutuhkan barang `id`, langsung maupun lewat bahannya. */
export function memerlukan(b: Barang, id: string, lewat = new Set<string>()): boolean {
  if (b.id === id) return true
  if (lewat.has(b.id)) return false
  lewat.add(b.id)
  return semuaBahan(b).some((r) => {
    const bahan = data.barangnya(idnya(r.sku))
    return !!bahan && memerlukan(bahan, id, lewat)
  })
}
