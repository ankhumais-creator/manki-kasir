/** Label harga untuk dicetak: Code 128 dan susunan halamannya. */
import { bahasa, t } from './bahasa.ts'
import { rp } from './uang.ts'

// Lebar batang dan spasi bergantian untuk nilai 0..106; 106 = stop.
const POLA = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 ' +
  '223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 ' +
  '112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 ' +
  '311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 ' +
  '122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'
).split(' ')

const bisaDikode = (teks: string) => /^[ -~]+$/.test(teks)

function nilaiKode(teks: string): number[] {
  const pasangan = (angka: string) => angka.match(/\d\d/g)!.map(Number)
  if (/^(\d\d)+$/.test(teks)) return [105, ...pasangan(teks)]
  const b = (t: string) => [...t].map((c) => c.charCodeAt(0) - 32)
  // Angka ganjil yang panjang (EAN-13): satu angka di set B, sisanya set C supaya batangnya pendek.
  if (/^\d{5,}$/.test(teks)) return [104, ...b(teks[0]), 99, ...pasangan(teks.slice(1))]
  return [104, ...b(teks)]
}

export function code128(teks: string): string {
  if (!bisaDikode(teks)) throw new Error(t('Barcode cuma boleh pakai huruf, angka, dan tanda baca biasa.', 'Barcodes can only use letters, numbers, and basic punctuation.'))
  const nilai = nilaiKode(teks)
  const cek = nilai.reduce((t, n, i) => t + n * Math.max(1, i), 0) % 103
  let x = 0
  let batang = ''
  for (const n of [...nilai, cek, 106])
    [...POLA[n]].forEach((lebar, i) => {
      if (i % 2 === 0) batang += `<rect x="${x}" width="${lebar}" height="40"/>`
      x += Number(lebar)
    })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 40" preserveAspectRatio="none">${batang}</svg>`
}

export interface Label {
  nama: string
  harga: number
  satuan: string
  barcode?: string
}

const amankan = (teks: string) => teks.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function satuLabel(l: Label): string {
  const kode = l.barcode
    ? `${bisaDikode(l.barcode) ? code128(l.barcode) : ''}<div class="kode">${amankan(l.barcode)}</div>`
    : ''
  return `<div class="label"><div class="nama">${amankan(l.nama)}</div>` +
    `<div class="harga">${rp(l.harga)}<small>/${amankan(l.satuan)}</small></div>${kode}</div>`
}

export function labelHtml(label: Label[], ukuran: 'a4' | '58' | '80'): string {
  const a4 = ukuran === 'a4'
  const isi = label.map(satuLabel)
  const badan = a4
    ? Array.from({ length: Math.ceil(isi.length / 24) }, (_, i) =>
        `<div class="halaman">\n${isi.slice(i * 24, i * 24 + 24).join('\n')}\n</div>`).join('\n')
    : isi.join('\n')
  const susunan = a4
    ? `@page { size: A4; margin: 8mm }
.halaman { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 35mm; break-after: page }
.label { border: 0.2mm dashed #999 }`
    : `@page { size: ${ukuran}mm auto; margin: 0 }
.label { width: ${ukuran === '80' ? 72 : 48}mm; margin: 0 auto; padding-block: 3mm; break-after: page }`
  return `<!DOCTYPE html>
<html lang="${bahasa}"><head><meta charset="utf-8"><title>${t('Label harga', 'Price labels')}</title><style>
${susunan}
body { margin: 0; background: #fff; color: #000; font-family: Arial, sans-serif; text-align: center }
.label { box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center }
.nama { font-size: 3.4mm; line-height: 1.2; max-height: 2.4em; overflow: hidden; overflow-wrap: anywhere; padding: 0 2mm }
.harga { font-size: 7mm; font-weight: bold }
.harga small { font-size: 3mm; font-weight: normal }
svg { width: 84%; height: 9mm; print-color-adjust: exact }
.kode { font-size: 2.8mm; letter-spacing: 0.3mm }
</style></head><body>
${badan}
</body></html>`
}
