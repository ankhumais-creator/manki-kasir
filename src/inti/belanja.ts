import type { Barang, SatuanLain, Seribu, Stok } from './jenis.ts'
import { kunciStok } from './hitung.ts'

export interface Saran {
  barang: Barang
  sku: string
  nama: string
  sisa: Seribu
  perHari: Seribu
  /** Yang disarankan dibeli, dalam satuan dasar. */
  jumlah: Seribu
  /** Kemasan belinya kalau ada: dus, karung. */
  kemasan?: SatuanLain
  /** Perkiraan biaya dari harga beli terakhir. */
  biaya: number
  pemasok?: string
}

/**
 * Yang perlu dibeli supaya cukup untuk `hari` ke depan, yang paling cepat habis dulu. Dibulatkan ke atas ke kemasan
 * terkecilnya kalau belinya memang per kemasan. Barang yang tidak laku dan tidak diberi batas tidak disarankan.
 */
export function saranBelanja(semua: Barang[], stok: (sku: string) => Stok | undefined, lakuPerHari: (sku: string) => Seribu, hari = 7): Saran[] {
  const hasil: Saran[] = []
  for (const b of semua) {
    if (!b.lacak || b.nonaktif) continue
    for (const v of b.varian?.length ? b.varian : [undefined]) {
      const sku = kunciStok(b.id, v?.id)
      const s = stok(sku), sisa = s?.jumlah ?? 0, perHari = lakuPerHari(sku)
      const target = Math.max(perHari * hari, v ? 0 : (b.batasStok ?? 0))
      const kurang = target - Math.max(0, sisa)
      if (kurang <= 0) continue
      const kemasan = [...(b.satuanLain ?? [])].sort((x, y) => x.isi - y.isi)[0]
      const per = kemasan && kurang >= kemasan.isi / 2 ? kemasan.isi : b.timbang ? 1 : 1000
      const jumlah = Math.ceil(kurang / per) * per
      hasil.push({
        barang: b, sku, nama: v ? `${b.nama} ${v.nama}` : b.nama, sisa, perHari, jumlah,
        ...(per === kemasan?.isi && { kemasan }),
        biaya: Math.round(((s?.beli?.harga ?? (s?.modal ?? 0) / 1000) * jumlah) / 1000),
        ...(s?.beli?.pemasok && { pemasok: s.beli.pemasok }),
      })
    }
  }
  const lama = (x: Saran) => (x.perHari ? Math.max(0, x.sisa) / x.perHari : Infinity)
  return hasil.sort((a, b) => lama(a) - lama(b) || b.biaya - a.biaya)
}
