/**
 * Hitungan pemakaian tanpa identitas: pasang dan tetap sekali seumur pemasangan, aktif per hari,
 * bulan per bulan. Penandanya hanya disimpan di perangkat. Isi toko tidak pernah ikut.
 */
export interface Pakai {
  mulai?: string
  aktif?: string
  bulan?: string
  tetap?: boolean
}

export type JenisPakai = 'pasang' | 'aktif' | 'bulan' | 'tetap'

const KUNCI = 'manki-hitung'

/** Hanya toko yang sudah dibuat, dan hanya dari aplikasi resmi: bukan localhost atau server orang lain. */
export const bolehHitung = (tahap: string, asal: string) => (tahap === 'siap' || tahap === 'kunci') && asal === 'https://manki.kodokapp.com'

export function hariLokal(d = new Date()) {
  const dua = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
}

export function perluDikirim(p: Pakai, hariIni: string): JenisPakai[] {
  const hasil: JenisPakai[] = []
  if (!p.mulai) hasil.push('pasang')
  if (p.aktif !== hariIni) hasil.push('aktif')
  if (p.bulan !== hariIni.slice(0, 7)) hasil.push('bulan')
  if (p.mulai && !p.tetap && Date.parse(hariIni) - Date.parse(p.mulai) >= 7 * 86_400_000) hasil.push('tetap')
  return hasil
}

function baca(): Pakai {
  try {
    return (JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Pakai | null) ?? {}
  } catch {
    return {}
  }
}

let sedangKirim = false

export async function catatPakai(isi: { brand: 'apk' | 'web'; android: string; appVersion: string }) {
  if (sedangKirim) return
  sedangKirim = true
  try {
    const hariIni = hariLokal()
    const tanda: Record<JenisPakai, Pakai> = {
      pasang: { mulai: hariIni },
      aktif: { aktif: hariIni },
      bulan: { bulan: hariIni.slice(0, 7) },
      tetap: { tetap: true },
    }
    for (const jenis of perluDikirim(baca(), hariIni)) {
      const jawab = await fetch('https://api.kodokapp.com/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ event: `${jenis}_manki`, ...isi }),
      })
      if (jawab.ok) localStorage.setItem(KUNCI, JSON.stringify({ ...baca(), ...tanda[jenis] }))
    }
  } finally {
    sedangKirim = false
  }
}
