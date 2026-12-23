/** Alat scan ikut mengetik di papan angka yang sedang terbuka, jadi isinya harus bisa dikembalikan. */
const hidup = new Set<Ketikan>()
export function ingatKetikan(): () => void {
  const isi = [...hidup].map((k) => [k, k.teks] as const)
  return () => isi.forEach(([k, teks]) => k.isi(teks))
}

/** Angka yang diketik di papan angka sebuah lembar. Ketikan pertama mengganti isi yang sudah ada. */
export class Ketikan {
  /** Tanpa titik ribuan. Koma hanya kalau `desimal` lebih dari nol. */
  teks = $state('')
  nilai = $derived(Number(this.teks.replace(',', '.')) || 0)
  private baru = true
  private desimal: number
  private maks: () => number

  /** Dibuat saat komponennya disiapkan. Ketikan yang melewati `maks` berhenti di sana. */
  constructor(awal = '', desimal = 0, maks: () => number = () => (desimal ? 99_999 : 999_999_999)) {
    this.teks = awal
    this.desimal = desimal
    this.maks = maks
    $effect(() => {
      hidup.add(this)
      return () => hidup.delete(this)
    })
  }

  /** Mengisi langsung, misalnya dari tombol angka yang sering dipakai. */
  isi(teks: string) {
    this.teks = teks
    this.baru = true
  }

  /** '0'..'9', '000', ',', atau 'hapus'. */
  ketik = (t: string) => {
    const lama = this.baru && t !== 'hapus' ? '' : this.teks
    this.baru = false
    if (t === 'hapus') this.teks = lama.slice(0, -1)
    else if (t === ',') this.teks = this.desimal && !lama.includes(',') ? (lama || '0') + ',' : lama
    else {
      const calon = (lama + t).replace(/^0+(?=\d)/, '')
      if ((calon.split(',')[1] ?? '').length > this.desimal) return
      this.teks = Number(calon.replace(',', '.')) > this.maks() ? String(this.maks()) : calon
    }
  }
}

/** PIN: angka nol di depan ikut dihitung, paling banyak enam. */
export class KetikanPin extends Ketikan {
  override ketik = (t: string) => {
    if (t === 'hapus') this.teks = this.teks.slice(0, -1)
    else if (/^\d$/.test(t)) this.teks = (this.teks + t).slice(0, 6)
  }
}

/**
 * Papan ketik untuk layar berpapan angka, misalnya lewat `tekan` di Lembar. Enter menyimpan,
 * kecuali fokusnya di tombol judul atau kaki lembar, yang memang ditekan dengan Enter.
 */
export const papanKetik = (ketik: (tombol: string) => void, simpan: () => void) => (e: KeyboardEvent) => {
  const el = e.target as Element
  if (e.ctrlKey || e.metaKey || e.altKey || el.matches('input, textarea, select')) return
  if (/^\d$/.test(e.key)) ketik(e.key)
  else if (e.key === ',' || e.key === '.') ketik(',')
  else if (e.key === 'Backspace') ketik('hapus')
  else if (e.key === 'Enter' && !el.closest('header, footer')) simpan()
  else return
  e.preventDefault()
}
