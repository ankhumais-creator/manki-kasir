// Bahasa ditentukan sekali saat modul dimuat; menggantinya berarti memuat ulang halaman.
export type Bahasa = 'id' | 'en'
export type PilihanBahasa = 'auto' | Bahasa

const KUNCI = 'manki.bahasa'
const ZONA_ID = ['Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Ujung_Pandang', 'Asia/Jayapura']

// Tanpa pustaka DOM: berkas ini ikut diperiksa bersama server.
const g = globalThis as unknown as {
  BAHASA?: Bahasa
  window?: unknown
  localStorage: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
  navigator: { language: string; languages?: readonly string[] }
}

/** Indonesia kalau salah satu bahasanya Indonesia atau zona waktunya di Indonesia. */
export const bahasaDari = (kode: readonly string[], zona: string): Bahasa =>
  ZONA_ID.includes(zona) || kode.some((k) => /^(id|in)\b/i.test(k)) ? 'id' : 'en'

export function pilihanBahasa(): PilihanBahasa {
  try {
    const p = g.localStorage.getItem(KUNCI)
    if (p === 'id' || p === 'en') return p
  } catch {
    // Penyimpanan ditutup peramban.
  }
  return 'auto'
}

export function simpanBahasa(p: PilihanBahasa) {
  try {
    if (p === 'auto') g.localStorage.removeItem(KUNCI)
    else g.localStorage.setItem(KUNCI, p)
  } catch {
    // Penyimpanan ditutup peramban: pilihannya tidak diingat.
  }
}

function tentukan(): Bahasa {
  if (g.BAHASA) return g.BAHASA
  // Tes dan server.
  if (!g.window) return 'id'
  const p = pilihanBahasa()
  if (p !== 'auto') return p
  return bahasaDari(g.navigator.languages ?? [g.navigator.language], Intl.DateTimeFormat().resolvedOptions().timeZone)
}

export const bahasa = tentukan()

export const t = (id: string, en: string): string => (bahasa === 'en' ? en : id)
