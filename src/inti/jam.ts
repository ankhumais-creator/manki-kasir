/**
 * Waktu dan nomor pengenal. `cap` menentukan urutan perubahan di semua perangkat:
 * milidetik (9 huruf) + pencacah (3) + perangkat (4), semuanya basis 36, jadi cukup dibandingkan sebagai teks.
 */
import { t } from './bahasa.ts'

const b36 = (n: number, panjang: number) => n.toString(36).padStart(panjang, '0')
const HURUF = '0123456789abcdefghijklmnopqrstuvwxyz'

export function acak(panjang: number): string {
  let hasil = ''
  while (hasil.length < panjang)
    for (const b of crypto.getRandomValues(new Uint8Array(panjang * 2))) if (b < 252 && hasil.length < panjang) hasil += HURUF[b % 36]
  return hasil
}

/** Pengenal yang urut menurut waktu dan tidak mungkin bentrok antar perangkat. */
export const idBaru = (kini = Date.now()) => b36(kini, 9) + acak(12)

export const waktuCap = (cap: string) => parseInt(cap.slice(0, 9), 36)

/** Cap berikutnya. Selalu lebih besar dari `terakhir`, walau jam perangkat dimundurkan. */
export function capBaru(terakhir: string, kini: number, perangkat: string): string {
  const lama = terakhir ? waktuCap(terakhir) : 0
  if (kini > lama) return b36(kini, 9) + '000' + perangkat
  const cacah = parseInt(terakhir.slice(9, 12), 36) + 1
  return cacah < 46656 ? b36(lama, 9) + b36(cacah, 3) + perangkat : b36(lama + 1, 9) + '000' + perangkat
}

const dua = (n: number) => String(n).padStart(2, '0')

/** Tanggal hari usaha menurut jam setempat. Jam 1 pagi masih hari kemarin kalau hari dimulai jam 4. */
export function tanggal(waktu: number, hariMulai = 0): string {
  const d = new Date(waktu - hariMulai * 3_600_000)
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
}

/** Selisih zona waktu perangkat ini dalam menit: WIB = 420. */
export const zonaSini = (waktu: number) => -new Date(waktu).getTimezoneOffset()
/** Jam 0-23 di tempat kejadiannya, jadi sama di perangkat mana pun dihitung. */
export const jamKe = (waktu: number, zona: number) => new Date(waktu + zona * 60_000).getUTCHours()
/** "14.05", atau "14:05" dalam bahasa Inggris. */
export const pukul = (waktu: number) => `${dua(new Date(waktu).getHours())}${t('.', ':')}${dua(new Date(waktu).getMinutes())}`

export function geserTanggal(tgl: string, hari: number): string {
  const [t, b, h] = tgl.split('-').map(Number)
  return new Date(Date.UTC(t, b - 1, h + hari)).toISOString().slice(0, 10)
}

/** Semua tanggal dari `awal` sampai `akhir`, keduanya ikut. */
export function daftarTanggal(awal: string, akhir: string): string[] {
  const hasil: string[] = []
  for (let t = awal; t <= akhir; t = geserTanggal(t, 1)) hasil.push(t)
  return hasil
}

const BULAN = t(
  'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember',
  'January February March April May June July August September October November December',
).split(' ')
const HARI = t('Minggu Senin Selasa Rabu Kamis Jumat Sabtu', 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday').split(' ')

export const namaHari = (tgl: string) => HARI[new Date(tgl + 'T00:00:00Z').getUTCDay()]
/** "22 Des 2026", atau "22 Desember 2026" kalau panjang. */
export function tulisTanggal(tgl: string, panjang = false): string {
  const [t, b, h] = tgl.split('-').map(Number)
  return `${h} ${panjang ? BULAN[b - 1] : BULAN[b - 1].slice(0, 3)} ${t}`
}
export const namaBulan = (tgl: string) => `${BULAN[Number(tgl.slice(5, 7)) - 1]} ${tgl.slice(0, 4)}`

/** Banyaknya hari dari `awal` ke `akhir`. */
export const selisihHari = (awal: string, akhir: string) => Math.round((Date.parse(akhir) - Date.parse(awal)) / 86_400_000)
/** "hari ini", "kemarin", "5 hari lalu"; lebih dari sebulan ditulis tanggalnya. */
export function kapan(tgl: string, kini: string): string {
  const hari = selisihHari(tgl, kini)
  if (hari <= 0) return t('hari ini', 'today')
  if (hari === 1) return t('kemarin', 'yesterday')
  return hari <= 30 ? t(`${hari} hari lalu`, `${hari} days ago`) : tulisTanggal(tgl)
}
