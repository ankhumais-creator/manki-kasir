/** Membangun aplikasi dan memeriksa ukuran unduhan sampai bisa berjualan. Jalankan: npm run build */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'

const BATAS = 175 * 1024
const akar = process.argv[2] ?? 'dist'
const peta = JSON.parse(readFileSync(join(akar, '.vite/manifest.json'), 'utf8'))
const berkas = new Set(['index.html', 'tema.js'])
const ikut = (kunci) => {
  const m = peta[kunci]
  for (const f of [m.file, ...(m.css ?? []), ...(m.assets ?? [])]) berkas.add(f)
  for (const k of m.imports ?? []) if (!berkas.has(peta[k].file)) ikut(k)
}
// Yang diunduh sebelum layar jual bisa dipakai.
for (const k of ['index.html', 'src/layar/Jualan.svelte', 'src/layar/Lembaran.svelte']) ikut(k)

// Cloudflare memampatkan berkas dengan brotli tingkat 4; huruf sudah mampat dari sananya.
const mampat = (f) => {
  const isi = readFileSync(join(akar, f))
  return /\.woff2$/.test(f) ? isi.length : brotliCompressSync(isi, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length
}
const isi = [...berkas].map((f) => [f, mampat(f)]).sort((a, b) => b[1] - a[1])
const jumlah = isi.reduce((t, [, n]) => t + n, 0)
const kb = (n) => `${(n / 1024).toFixed(1)} KB`
for (const [f, n] of isi.slice(0, process.argv.includes('--rinci') ? 40 : 5)) console.log(kb(n).padStart(9), f)
console.log(`Unduhan pertama ${kb(jumlah)} dari batas ${kb(BATAS)}`)
if (jumlah > BATAS) {
  console.error('Terlalu besar: pindahkan yang tidak dibutuhkan untuk mulai berjualan ke import().')
  process.exit(1)
}
