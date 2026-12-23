import type { Seribu } from './jenis.ts'

export interface SisaBatch {
  tgl: string
  sisa: Seribu
}

/**
 * Berapa yang masih ada dari tiap tanggal kedaluwarsa. Tidak ada yang mencatat kemasan mana yang terjual, jadi
 * dianggap yang tanggalnya paling dekat selalu keluar lebih dulu: sisa stok diisikan ke tanggal yang paling jauh dulu.
 */
export function sisaBatch(stok: Seribu, batch: Record<string, Seribu> = {}): SisaBatch[] {
  let sisa = Math.max(0, stok)
  return Object.entries(batch)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([tgl, masuk]) => {
      const ambil = Math.min(sisa, masuk)
      sisa -= ambil
      return { tgl, sisa: ambil }
    })
    .filter((b) => b.sisa > 0)
    .reverse()
}

/** Membagi barang yang keluar ke tanggal yang paling dekat dulu. Sisanya, kalau ada, tidak diketahui tanggalnya. */
export function ambilBatch(jumlah: Seribu, sisa: SisaBatch[]): { jumlah: Seribu; tgl?: string }[] {
  const hasil: { jumlah: Seribu; tgl?: string }[] = []
  for (const b of sisa) {
    const ambil = Math.min(jumlah, b.sisa)
    if (ambil > 0) hasil.push({ jumlah: ambil, tgl: b.tgl })
    jumlah -= ambil
  }
  if (jumlah > 0) hasil.push({ jumlah })
  return hasil
}
