import { t } from './bahasa.ts'
import type { Seribu } from './jenis.ts'

/** Batas yang diisi pemilik didahulukan; tanpa itu, menipis berarti tidak cukup untuk satu setengah hari jualan. */
export const menipis = (jumlah: Seribu, batas: Seribu | undefined, perHari: Seribu) =>
  jumlah <= 0 || (batas !== undefined ? jumlah <= batas : jumlah < perHari * 1.5)

/** 'cukup 3 hari', dari rata-rata terjual per hari. Kosong kalau belum pernah laku. */
export function perkiraanHabis(jumlah: Seribu, perHari: Seribu): string {
  if (jumlah <= 0) return t('habis', 'out of stock')
  if (perHari <= 0) return ''
  const hari = jumlah / perHari
  if (hari < 1) return t('habis hari ini', 'runs out today')
  if (hari < 2) return t('cukup sampai besok', 'lasts until tomorrow')
  return hari > 60 ? t('cukup lebih dari 2 bulan', 'lasts over 2 months') : t(`cukup ${Math.floor(hari)} hari`, `lasts ${Math.floor(hari)} days`)
}
