/** Baris struk menjadi perintah printer termal (ESC/POS) atau halaman untuk dialog cetak. */
import { renderSVG } from 'uqr'
import { bahasa, t } from './bahasa.ts'
import { keTeks, kolomCetak, type BarisCetak } from './struk.ts'

/** Printer termal hanya dipercaya untuk ASCII; huruf kendali juga dibuang supaya nama barang tidak jadi perintah. */
const keAscii = (teks: string) =>
  teks
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[−–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[‘’‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[^\S\n]/g, ' ')
    .replace(/[^\n -~]/gu, '?')

export function keEscpos(baris: BarisCetak[], o: { kolom: number; potong: boolean; laci: boolean }): Uint8Array<ArrayBuffer> {
  const hasil: number[] = []
  const kirim = (...b: number[]) => hasil.push(...b)
  const tulis = (teks: string) => {
    for (let i = 0; i < teks.length; i++) kirim(teks.charCodeAt(i))
    kirim(0x0a)
  }
  const qr = (...b: number[]) => kirim(0x1d, 0x28, 0x6b, ...b)

  kirim(0x1b, 0x40)
  if (o.laci) kirim(0x1b, 0x70, 0, 25, 250)
  for (const b of baris) {
    if ('qr' in b) {
      const data = new TextEncoder().encode(b.qr)
      const n = data.length + 3
      kirim(0x1b, 0x61, 1)
      qr(4, 0, 49, 65, 50, 0)
      qr(3, 0, 49, 67, 6)
      qr(3, 0, 49, 69, 49)
      qr(n & 255, n >> 8, 49, 80, 48)
      for (const x of data) kirim(x)
      qr(3, 0, 49, 81, 48)
      kirim(0x1b, 0x61, 0)
      continue
    }
    const bersih = 'teks' in b
      ? { ...b, teks: keAscii(b.teks), ...(b.kanan !== undefined && { kanan: keAscii(b.kanan) }) }
      : b
    const tebal = 'teks' in b && b.tebal
    const besar = 'teks' in b && b.besar
    if (tebal) kirim(0x1b, 0x45, 1)
    if (besar) kirim(0x1d, 0x21, 0x01)
    for (const t of keTeks([bersih], o.kolom)) tulis(t)
    if (besar) kirim(0x1d, 0x21, 0)
    if (tebal) kirim(0x1b, 0x45, 0)
  }
  kirim(0x0a, 0x0a, 0x0a, 0x0a)
  if (o.potong) kirim(0x1d, 0x56, 66, 0)
  return new Uint8Array(hasil)
}

const amankan = (teks: string) => teks.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function keHtml(baris: BarisCetak[], lebar: 58 | 80): string {
  const isi = baris.map((b) => {
    if ('qr' in b) return `<div class="qr">${renderSVG(b.qr, { ecc: 'M' })}</div>`
    const kelas = 'teks' in b ? [b.tebal && 'tebal', b.besar && 'besar'].filter(Boolean).join(' ') : ''
    return keTeks([b], kolomCetak(lebar))
      .map((t) => `<pre${kelas && ` class="${kelas}"`}>${amankan(t) || ' '}</pre>`)
      .join('\n')
  })
  return `<!DOCTYPE html>
<html lang="${bahasa}"><head><meta charset="utf-8"><title>${t('Struk', 'Receipt')}</title><style>
@page { size: ${lebar}mm auto; margin: 0 }
body { margin: 0 auto; padding: 2mm 0 6mm; width: ${lebar === 80 ? 72 : 48}mm; background: #fff; color: #000 }
pre { margin: 0; font: 2.45mm/1.25 'Courier New', Consolas, monospace; white-space: pre }
.tebal { font-weight: bold }
.besar { transform: scaleY(2); transform-origin: top; height: 2.5em }
.qr svg { display: block; width: 32mm; height: 32mm; margin: 2mm auto }
</style></head><body>
${isi.join('\n')}
</body></html>`
}
