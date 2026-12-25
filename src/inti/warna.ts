import { t } from './bahasa.ts'
import type { Warna } from './jenis.ts'

export const WARNA: Warna[] = [
  'kunyit', 'jeruk', 'saga', 'jambu', 'terung', 'nila', 'langit',
  'toska', 'pandan', 'melon', 'gandum', 'kopi', 'batu', 'kapas',
]

/** Warna kemasan bawaan dari namanya: tetap sama di semua perangkat, dan nama yang mirip tetap beda warna. */
export function warnaOtomatis(nama: string): Warna {
  let h = 2166136261
  for (const huruf of nama.trim().toLowerCase()) h = Math.imul(h ^ huruf.codePointAt(0)!, 16777619)
  return WARNA[(h >>> 0) % WARNA.length]
}

const INGGRIS: Record<Warna, string> = {
  kunyit: 'Yellow', jeruk: 'Orange', saga: 'Red', jambu: 'Pink', terung: 'Purple', nila: 'Indigo', langit: 'Sky blue',
  toska: 'Teal', pandan: 'Green', melon: 'Light green', gandum: 'Tan', kopi: 'Brown', batu: 'Gray', kapas: 'White',
}
/** Nama pilihan warna untuk dibacakan. */
export const labelWarna = (w: Warna) => t(`Warna ${w}`, `${INGGRIS[w]} color`)
