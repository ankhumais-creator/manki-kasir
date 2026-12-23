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
