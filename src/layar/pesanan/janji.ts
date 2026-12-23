import { pukul, selisihHari, tanggal, tulisTanggal } from '../../inti/jam.ts'

const DEKAT = ['hari ini', 'besok', 'lusa']
/** "besok 17.00", atau "terlambat 2 hari" kalau sudah lewat. */
export function tulisJanji(janji: number, kini: number): { teks: string; lewat: boolean } {
  const jauh = selisihHari(tanggal(kini), tanggal(janji))
  if (janji < kini) return { lewat: true, teks: jauh ? `terlambat ${-jauh} hari` : `lewat dari jam ${pukul(janji)}` }
  return { lewat: false, teks: `${DEKAT[jauh] ?? tulisTanggal(tanggal(janji))} ${pukul(janji)}` }
}

/** "8 mnt", "1 jam 20 mnt". */
export function lamanya(sejak: number, kini: number): string {
  const menit = Math.max(0, Math.floor((kini - sejak) / 60_000))
  if (menit < 60) return `${menit} mnt`
  return menit < 24 * 60 ? `${Math.floor(menit / 60)} jam${menit % 60 ? ` ${menit % 60} mnt` : ''}` : `${Math.floor(menit / 1440)} hari`
}
