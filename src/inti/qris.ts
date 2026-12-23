/** QRIS statis toko diubah menjadi QRIS bernominal, supaya pembeli tidak mengetik angkanya. */

/** CRC-16/CCITT-FALSE, dipakai di ekor setiap QRIS. */
function crc(teks: string): string {
  let c = 0xffff
  for (const h of teks) {
    c ^= h.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) c = ((c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff) >>> 0
  }
  return c.toString(16).toUpperCase().padStart(4, '0')
}

type Bidang = [tanda: string, isi: string]

function urai(teks: string): Bidang[] | null {
  const hasil: Bidang[] = []
  for (let i = 0; i < teks.length; ) {
    const panjang = Number(teks.slice(i + 2, i + 4))
    if (!Number.isInteger(panjang) || i + 4 + panjang > teks.length) return null
    hasil.push([teks.slice(i, i + 2), teks.slice(i + 4, i + 4 + panjang)])
    i += 4 + panjang
  }
  return hasil
}
const susun = (b: Bidang[]) => b.map(([t, isi]) => t + String(isi.length).padStart(2, '0') + isi).join('')

/** Nama toko di QRIS ini, atau null kalau teksnya bukan QRIS yang utuh. */
export function periksaQris(teks: string): string | null {
  const bidang = urai(teks)
  if (!bidang || bidang[0]?.[0] !== '00' || bidang.at(-1)?.[0] !== '63') return null
  if (crc(teks.slice(0, -4)) !== teks.slice(-4).toUpperCase()) return null
  return bidang.find(([t]) => t === '59')?.[1] ?? null
}

/** QRIS dengan nominal terisi. Teks yang tidak dikenali dikembalikan apa adanya. */
export function qrisBernominal(teks: string, nominal: number): string {
  if (periksaQris(teks) === null) return teks
  const bidang = urai(teks)!.filter(([t]) => t !== '54' && t !== '63').map(([t, isi]): Bidang => (t === '01' ? [t, '12'] : [t, isi]))
  // Nominal (54) harus tepat sebelum kode negara (58).
  const i = bidang.findIndex(([t]) => t > '54')
  bidang.splice(i < 0 ? bidang.length : i, 0, ['54', String(nominal)])
  const badan = susun(bidang) + '6304'
  return badan + crc(badan)
}
