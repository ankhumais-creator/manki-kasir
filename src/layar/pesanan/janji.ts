import { t } from '../../inti/bahasa.ts'
import { pukul, selisihHari, tanggal, tulisTanggal } from '../../inti/jam.ts'

// Inggris: lusa ditulis tanggalnya saja.
const DEKAT = t('hari ini|besok|lusa', 'today|tomorrow').split('|')
/** "besok 17.00", atau "terlambat 2 hari" kalau sudah lewat. */
export function tulisJanji(janji: number, kini: number): { teks: string; lewat: boolean } {
  const jauh = selisihHari(tanggal(kini), tanggal(janji))
  if (janji < kini)
    return {
      lewat: true,
      teks: jauh
        ? t(`terlambat ${-jauh} hari`, `${-jauh} ${jauh === -1 ? 'day' : 'days'} late`)
        : t(`lewat jam ${pukul(janji)}`, `overdue since ${pukul(janji)}`),
    }
  return { lewat: false, teks: `${DEKAT[jauh] ?? tulisTanggal(tanggal(janji))} ${pukul(janji)}` }
}

/** "8 mnt", "1 jam 20 mnt". */
export function lamanya(sejak: number, kini: number): string {
  const menit = Math.max(0, Math.floor((kini - sejak) / 60_000))
  if (menit < 60) return t(`${menit} mnt`, `${menit} min`)
  if (menit < 24 * 60) {
    const jam = Math.floor(menit / 60), sisa = menit % 60
    return t(`${jam} jam${sisa ? ` ${sisa} mnt` : ''}`, `${jam} hr${sisa ? ` ${sisa} min` : ''}`)
  }
  const hari = Math.floor(menit / 1440)
  return t(`${hari} hari`, `${hari} ${hari === 1 ? 'day' : 'days'}`)
}
