import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'

const semua = (folder: string): string[] =>
  readdirSync(folder).flatMap((n) => (statSync(join(folder, n)).isDirectory() ? semua(join(folder, n)) : [join(folder, n)]))

/** Berkas besar yang baru disimpan saat pertama kali dipakai: pembaca barcode cadangan dan foto contoh. */
const NANTI = /\.(wasm|webp)$/

/** Menulis sw.js berisi daftar semua berkas hasil build. Namanya simpanan ikut isi, jadi tiap versi utuh sendiri. */
export const pekerjaLuring = (): Plugin => ({
  name: 'pekerja-luring',
  apply: 'build',
  writeBundle: {
    order: 'post',
    handler(o) {
      const akar = o.dir!
      const berkas = semua(akar)
        .map((p) => ({ jalur: relative(akar, p).replaceAll('\\', '/'), isi: readFileSync(p) }))
        .filter((b) => b.jalur !== 'sw.js' && !NANTI.test(b.jalur) && !/^[_.]/.test(b.jalur))
        .sort((a, b) => (a.jalur < b.jalur ? -1 : 1))
      const sidik = createHash('sha256')
      for (const b of berkas) sidik.update(b.jalur).update(b.isi)
      const templat = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
      writeFileSync(
        join(akar, 'sw.js'),
        templat.replace('__VERSI__', sidik.digest('hex').slice(0, 12)).replace('__BERKAS__', JSON.stringify(berkas.map((b) => b.jalur))),
      )
    },
  },
})
