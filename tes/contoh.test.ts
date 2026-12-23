import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import type { Contoh } from '../src/contoh/bantu.ts'
import { JENIS_TOKO } from '../src/inti/jenis-toko.ts'
import type { IdModul } from '../src/inti/modul.ts'

const beda = (daftar: string[], apa: string) => assert.equal(new Set(daftar).size, daftar.length, `${apa} dobel: ${daftar}`)

for (const jenis of JENIS_TOKO) {
  test(`barang contoh ${jenis.id}`, async () => {
    const isi: Contoh[] = (await import(`../src/contoh/toko/${jenis.id}.ts`)).default
    const [min, maks] = jenis.id === 'lain' ? [8, 8] : [12, 20]
    assert.ok(isi.length >= min && isi.length <= maks, `${isi.length} barang`)
    beda(isi.map((c) => c.barang.nama.toLowerCase()), 'nama')
    beda(isi.flatMap((c) => c.barang.barcode ?? []), 'barcode')

    for (const { barang: x, modal = 0, stok, stokVarian, foto } of isi) {
      const n = x.nama
      assert.ok(n.length <= 60, n)
      assert.ok(jenis.kategori.includes(x.kategori), `${n}: kategori ${x.kategori}`)
      assert.ok(jenis.satuan.includes(x.satuan), `${n}: satuan ${x.satuan}`)
      for (const k of x.barcode ?? []) assert.match(k, /^899\d{10}$/, n)

      // harga 0 = ditanya saat dijual
      if (x.harga) {
        assert.ok(x.harga >= modal, `${n}: rugi`)
        for (const v of x.varian ?? []) assert.ok((v.harga ?? x.harga) >= modal, `${n}: varian rugi`)
        for (const s of x.satuanLain ?? []) assert.ok(s.harga >= (modal * s.isi) / 1000, `${n}: ${s.nama} rugi`)
        for (const g of x.grosir ?? []) assert.ok(g.harga >= modal && g.harga < x.harga, `${n}: harga bertingkat`)
        if (x.hargaMember) assert.ok(x.hargaMember >= modal && x.hargaMember < x.harga, `${n}: harga member`)
      } else assert.equal(modal, 0, n)
      const mulai = (x.grosir ?? []).map((g) => g.mulai)
      assert.deepEqual(mulai, [...mulai].sort((a, b) => a - b), n)

      beda((x.varian ?? []).map((v) => v.id), `${n}: id varian`)
      beda((x.satuanLain ?? []).map((s) => s.id), `${n}: id satuan`)
      beda((x.pilihan ?? []).map((p) => p.id), `${n}: id grup`)

      if (!x.lacak) assert.ok(stok === undefined && !stokVarian, `${n}: stok tanpa lacak`)
      else if (x.varian) assert.deepEqual(Object.keys(stokVarian ?? {}), x.varian.map((v) => v.id), n)
      else assert.ok(stok! > 0, `${n}: stok kosong`)
      if (foto) assert.ok(existsSync(new URL(`../src/contoh/foto/${foto}.webp`, import.meta.url)), `${n}: foto ${foto}`)

      // hanya memakai kemampuan yang modulnya menyala
      const pakai: [unknown, IdModul][] = [
        [x.satuanLain, 'satuan'], [x.grosir, 'grosir'], [x.timbang, 'timbang'],
        [x.varian, 'varian'], [x.pilihan, 'pilihan'], [x.hargaMember, 'member'], [x.lacak, 'stok'],
      ]
      for (const [ada, modul] of pakai) if (ada) assert.ok(jenis.modul.includes(modul), `${n}: modul ${modul} mati`)
    }
  })
}
