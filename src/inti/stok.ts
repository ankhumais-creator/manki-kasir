import type { Seribu } from './jenis.ts'

/** Batas yang diisi pemilik didahulukan; tanpa itu, menipis berarti tidak cukup untuk satu setengah hari jualan. */
export const menipis = (jumlah: Seribu, batas: Seribu | undefined, perHari: Seribu) =>
  jumlah <= 0 || (batas !== undefined ? jumlah <= batas : jumlah < perHari * 1.5)

/** 'cukup 3 hari', dari rata-rata terjual per hari. Kosong kalau belum pernah laku. */
export function perkiraanHabis(jumlah: Seribu, perHari: Seribu): string {
  if (jumlah <= 0) return 'habis'
  if (perHari <= 0) return ''
  const hari = jumlah / perHari
  if (hari < 1) return 'habis hari ini'
  if (hari < 2) return 'cukup sampai besok'
  return hari > 60 ? 'cukup lebih dari 2 bulan' : `cukup ${Math.floor(hari)} hari`
}
