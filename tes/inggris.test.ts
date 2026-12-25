import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Contoh } from '../src/contoh/bantu.ts'

// Dipasang sebelum modul mana pun dimuat: bahasa ditentukan sekali saat diimpor.
Object.assign(globalThis, { BAHASA: 'en' })
const { bahasaDari } = await import('../src/inti/bahasa.ts')
const { denganSatuan, terbilang } = await import('../src/inti/uang.ts')
const { JENIS_TOKO } = await import('../src/inti/jenis-toko.ts')

test('bahasa dari peramban dan zona waktu', () => {
  assert.equal(bahasaDari(['id-ID'], 'Europe/London'), 'id')
  assert.equal(bahasaDari(['en-US', 'in'], 'Europe/London'), 'id')
  assert.equal(bahasaDari(['en-US'], 'Asia/Makassar'), 'id')
  assert.equal(bahasaDari(['en-US'], 'Asia/Singapore'), 'en')
})

test('terbilang Inggris', () => {
  assert.equal(terbilang(0), 'zero rupiah')
  assert.equal(terbilang(1_250_000), 'one million two hundred fifty thousand rupiah')
  assert.equal(terbilang(21_015), 'twenty-one thousand fifteen rupiah')
})

test('toko contoh cocok dengan jenis tokonya dalam bahasa Inggris', async () => {
  for (const jenis of JENIS_TOKO) {
    const isi: Contoh[] = (await import(`../src/contoh/toko/${jenis.id}.ts`)).default
    const nama = isi.map((c) => c.barang.nama.toLowerCase())
    assert.equal(new Set(nama).size, nama.length, `${jenis.id}: nama dobel`)
    for (const { barang: x } of isi) {
      assert.ok(x.nama.length <= 60, x.nama)
      assert.ok(jenis.kategori.includes(x.kategori), `${x.nama}: kategori ${x.kategori}`)
      assert.ok(jenis.satuan.includes(x.satuan), `${x.nama}: satuan ${x.satuan}`)
    }
  }
})

test('satuan jamak', () => {
  assert.equal(denganSatuan(33_000, 'bottle'), '33 bottles')
  assert.equal(denganSatuan(1000, 'box'), '1 box')
  assert.equal(denganSatuan(2000, 'Box'), '2 Boxes')
  assert.equal(denganSatuan(1500, 'kg'), '1,5 kg')
})
