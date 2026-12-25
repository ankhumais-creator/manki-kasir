import { bahasa, t } from './bahasa.ts'
import type { Potongan, Seribu, Warna } from './jenis.ts'

/** Uang selalu bilangan bulat rupiah. */
const pemisah = (n: number) => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.')

export const angka = (n: number) => (n < 0 ? '−' : '') + pemisah(Math.round(n))
export const rp = (n: number) => (n < 0 ? '−' : '') + 'Rp' + pemisah(Math.round(n))

/** 1,8 jt / 350 rb (Inggris: 1,8M / 350K): hanya untuk sumbu grafik dan label sempit. */
export function rpRingkas(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace('.', ',').replace(',0', '')}${t(' jt', 'M')}`
  if (n >= 1000) return `${Math.round(n / 1000)}${t(' rb', 'K')}`
  return String(n)
}

/** 1250 -> "1,25" */
export const jumlah = (n: Seribu) => {
  const [bulat, pecahan] = String(Math.abs(n) / 1000).split('.')
  return (n < 0 ? '−' : '') + pemisah(Number(bulat)) + (pecahan ? ',' + pecahan : '')
}

const BISA_JAMAK = /^(bottle|pack|packet|sachet|cup|glass|box|carton|crate|bag|sack|can|jar|tube|roll|sheet|ream|bar|piece|slice|serving|plate|bowl|portion|tray|bunch|strip|length|pair|set|service|unit|item)$/i
/** "2 dus". Dalam bahasa Inggris satuan yang dikenal dijamakkan ("2 boxes"), satuan lain ditulis apa adanya. */
export const denganSatuan = (n: Seribu, satuan: string) =>
  `${jumlah(n)} ${bahasa === 'en' && Math.abs(n) !== 1000 && BISA_JAMAK.test(satuan) ? satuan + (/(x|s|ch)$/i.test(satuan) ? 'es' : 's') : satuan}`

/** "1,25" -> 1250. Titik dianggap pemisah ribuan. null kalau bukan angka. */
export function bacaJumlah(teks: string): Seribu | null {
  const t = teks.trim().replace(/\./g, '').replace(',', '.')
  return /^\d+(\.\d*)?$/.test(t) ? Math.round(Number(t) * 1000) : null
}

/** Harga satu satuan dikali jumlah per seribu, dibulatkan ke rupiah. */
export const kali = (harga: number, n: Seribu) => Math.round((harga * n) / 1000)
/** Persen per seratus: persen(20000, 1100) = 2200. */
export const persen = (dari: number, p: number) => Math.round((dari * p) / 10_000)

export const nilaiPotongan = (dari: number, p?: Potongan | null) =>
  !p ? 0 : Math.max(0, Math.min(dari, p.jenis === 'persen' ? persen(dari, p.nilai) : p.nilai))

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']
function kataAngka(n: number): string {
  if (n < 12) return SATUAN[n]
  if (n < 20) return `${SATUAN[n - 10]} belas`
  for (const [batas, nama] of [[100, 'puluh'], [1000, 'ratus'], [1_000_000, 'ribu'], [1_000_000_000, 'juta'], [1e12, 'miliar'], [1e15, 'triliun']] as const) {
    if (n >= batas) continue
    const per = batas === 100 ? 10 : batas === 1000 ? 100 : batas / 1000
    const depan = Math.floor(n / per)
    const awal = depan === 1 && (nama === 'ratus' || nama === 'ribu') ? `se${nama}` : `${kataAngka(depan)} ${nama}`
    return `${awal} ${kataAngka(n % per)}`.trim()
  }
  return angka(n)
}
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
function words(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
  for (const [batas, per, nama] of [[1000, 100, 'hundred'], [1e6, 1000, 'thousand'], [1e9, 1e6, 'million'], [1e12, 1e9, 'billion'], [1e15, 1e12, 'trillion']] as const)
    if (n < batas) return `${words(Math.floor(n / per))} ${nama} ${words(n % per)}`.trim()
  return angka(n)
}

/** 1.250.000 -> "satu juta dua ratus lima puluh ribu rupiah" / "one million two hundred fifty thousand rupiah" */
export function terbilang(n: number): string {
  const bulat = Math.round(Math.abs(n))
  return `${n ? t(kataAngka(bulat), words(bulat)) : t('nol', 'zero')} rupiah`
}

/** Membagi nilai menurut bobot tanpa sisa: jumlah hasilnya selalu sama dengan nilainya. */
export function bagi(nilai: number, bobot: number[]): number[] {
  const semua = bobot.reduce((t, b) => t + b, 0)
  if (!nilai || !semua) return bobot.map((_, i) => (i ? 0 : nilai))
  const tepat = bobot.map((b) => (nilai * b) / semua)
  const hasil = tepat.map(Math.floor)
  let sisa = nilai - hasil.reduce((t, n) => t + n, 0)
  const urut = tepat.map((t, i) => [t - hasil[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  for (const [, i] of urut) if (sisa-- > 0) hasil[i]++
  return hasil
}

/** Lembar dan keping, dengan warna mengikuti warna uang aslinya supaya langsung dikenali. */
export const PECAHAN: { nilai: number; warna: Warna; koin?: boolean }[] = [
  { nilai: 100_000, warna: 'saga' },
  { nilai: 50_000, warna: 'nila' },
  { nilai: 20_000, warna: 'pandan' },
  { nilai: 10_000, warna: 'terung' },
  { nilai: 5_000, warna: 'jeruk' },
  { nilai: 2_000, warna: 'batu' },
  { nilai: 1_000, warna: 'gandum' },
  { nilai: 500, warna: 'kapas', koin: true },
  { nilai: 200, warna: 'kapas', koin: true },
  { nilai: 100, warna: 'kapas', koin: true },
  { nilai: 50, warna: 'kapas', koin: true },
]

export function rincianKembalian(n: number) {
  let sisa = n
  const isi: { nilai: number; warna: Warna; koin?: boolean; banyak: number }[] = []
  for (const p of PECAHAN) {
    const banyak = Math.floor(sisa / p.nilai)
    if (banyak) isi.push({ ...p, banyak })
    sisa -= banyak * p.nilai
  }
  return { isi, sisa }
}

/** Uang yang masuk akal disodorkan pembeli, di atas total. */
export function saranUang(total: number, maks: number): number[] {
  const hasil: number[] = []
  for (const kelipatan of [5_000, 10_000, 50_000, 100_000, 20_000]) {
    const n = Math.ceil(total / kelipatan) * kelipatan
    if (n > total && !hasil.includes(n) && hasil.length < maks) hasil.push(n)
  }
  return hasil.sort((a, b) => a - b)
}

export const warnaUang = (n: number): Warna => PECAHAN.find((p) => n >= p.nilai)?.warna ?? 'kapas'
