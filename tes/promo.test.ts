import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Promo } from '../src/inti/jenis.ts'
import { hitung, type BarisKeranjang } from '../src/inti/hitung.ts'
import { promoAktif } from '../src/inti/promo.ts'
import { aturan, baris } from './bantu.ts'

const promo = (ubah: Partial<Promo>): Promo => ({ id: 'p', nama: 'Promo', jenis: 'persen', nilai: 0, ...ubah })
const potongan = (keranjang: BarisKeranjang[], p: Promo[], lain = {}) => {
  const h = hitung(keranjang, aturan({ promo: p, ...lain }))
  assert.equal(h.kotor - h.potongan, h.total)
  return [...h.baris.map((b) => b.potongan), h.potonganStruk]
}

test('potongan promo', () => {
  assert.deepEqual(potongan([baris({}, { jumlah: 3000 })], [promo({ nilai: 2000 })]), [6_000, 0])
  // Harga khusus 8.500, topping 2.000 tetap dibayar: 24.000 - 2 x 10.500.
  assert.deepEqual(potongan([baris({}, { jumlah: 2000, tambah: 2000, pilihan: ['Boba'] })], [promo({ jenis: 'harga', nilai: 8_500 })]), [3_000, 0])
  // Potongan rupiah berlaku per isi: satu dus isi 40.
  const dus = { id: 'dus', nama: 'Dus', isi: 40_000, harga: 132_000 }
  assert.deepEqual(potongan([baris({}, { satuan: dus })], [promo({ jenis: 'rupiah', nilai: 100 })]), [4_000, 0])
  // Yang terbesar yang dipakai, tidak ditumpuk.
  assert.deepEqual(potongan([baris()], [promo({ nilai: 1000 }), promo({ jenis: 'rupiah', nilai: 1_500 })]), [1_500, 0])
  // Potongan atau harga dari kasir mengalahkan promo.
  assert.deepEqual(potongan([baris({}, { potongan: { jenis: 'rupiah', nilai: 500 } }), baris({}, { kunci: 'b', harga: 9_000 })], [promo({ nilai: 2000 })]), [500, 0, 0])
})

test('beli 2 gratis 1', () => {
  const p = [promo({ jenis: 'gratis', beli: 2, nilai: 1 })]
  assert.deepEqual(potongan([baris({}, { jumlah: 7000 })], p), [20_000, 0])
  assert.deepEqual(potongan([baris({}, { jumlah: 2000 })], p), [0, 0])
  // Campur varian: yang termurah yang gratis.
  const xl = { id: 'xl', nama: 'XL', harga: 12_000 }, s = { id: 's', nama: 'S' }
  assert.deepEqual(potongan([baris({}, { varian: xl, jumlah: 1000 }), baris({}, { varian: s, jumlah: 2000 })], p), [0, 10_000, 0])
})

test('promo untuk barang, kategori, jumlah minimal, dan seluruh struk', () => {
  const dua = [baris({ id: 'a', kategori: 'k1' }), baris({ id: 'b', kategori: 'k2' }, { jumlah: 3000 })]
  assert.deepEqual(potongan(dua, [promo({ nilai: 1000, barang: ['a'] })]), [1_000, 0, 0])
  assert.deepEqual(potongan(dua, [promo({ nilai: 1000, kategori: ['k2'] })]), [0, 3_000, 0])
  assert.deepEqual(potongan(dua, [promo({ nilai: 1000, minimal: 3000 })]), [0, 3_000, 0])
  const struk = [promo({ jenis: 'struk', nilai: 1000, minimal: 40_000 })]
  assert.deepEqual(potongan(dua, struk), [0, 0, 4_000])
  assert.deepEqual(potongan([dua[1]], struk), [0, 0])
  assert.deepEqual(potongan(dua, struk, { potongan: { jenis: 'rupiah', nilai: 500 } }), [0, 0, 500])
})

test('jadwal promo', () => {
  // 25 Desember 2026 hari Jumat.
  const saat = (tgl: number, jam: number, menit = 0) => new Date(2026, 11, tgl, jam, menit).getTime()
  const berlaku = (p: Partial<Promo>, waktu: number, member = false) => promoAktif([promo(p)], waktu, member).length === 1
  const malamJumat: Partial<Promo> = { hari: [5], jam: [22 * 60, 2 * 60] }
  assert.equal(berlaku(malamJumat, saat(25, 23)), true)
  assert.equal(berlaku(malamJumat, saat(26, 1)), true)
  assert.equal(berlaku(malamJumat, saat(26, 2)), false)
  assert.equal(berlaku(malamJumat, saat(26, 23)), false)
  assert.equal(berlaku(malamJumat, saat(25, 1)), false)
  assert.equal(berlaku({ jam: [15 * 60, 17 * 60] }, saat(23, 15)), true)
  assert.equal(berlaku({ jam: [15 * 60, 17 * 60] }, saat(23, 17)), false)
  assert.equal(berlaku({ mulai: '2026-12-20', sampai: '2026-12-25' }, saat(25, 23, 59)), true)
  assert.equal(berlaku({ mulai: '2026-12-20', sampai: '2026-12-25' }, saat(26, 0)), false)
  assert.equal(berlaku({ member: true }, saat(23, 9)), false)
  assert.equal(berlaku({ member: true }, saat(23, 9), true), true)
  assert.equal(berlaku({ nonaktif: true }, saat(23, 9)), false)
})
