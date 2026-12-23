import assert from 'node:assert/strict'
import { test } from 'node:test'
import { angka, bacaJumlah, bagi, jumlah, kali, persen, rincianKembalian, rp, rpRingkas, saranUang } from '../src/inti/uang.ts'
import { acakTetap } from './bantu.ts'

test('tulisan uang dan jumlah', () => {
  assert.equal(rp(1234567), 'Rp1.234.567')
  assert.equal(rp(-500), '−Rp500')
  assert.equal(angka(0), '0')
  assert.equal(rpRingkas(1_800_000), '1,8 jt')
  assert.equal(jumlah(1250), '1,25')
  assert.equal(jumlah(3000), '3')
  assert.equal(jumlah(1_250_000), '1.250')
  assert.equal(jumlah(-500), '−0,5')
})

test('membaca jumlah yang diketik', () => {
  assert.equal(bacaJumlah('1,25'), 1250)
  assert.equal(bacaJumlah('0,'), 0)
  assert.equal(bacaJumlah(' 1.250 '), 1_250_000)
  assert.equal(bacaJumlah('0,333'), 333)
  for (const salah of ['', 'abc', '1,2,3', '-1']) assert.equal(bacaJumlah(salah), null)
})

test('perkalian dan persen dibulatkan ke rupiah', () => {
  assert.equal(kali(14_500, 1250), 18_125)
  assert.equal(kali(9_999, 333), 3_330)
  assert.equal(persen(20_000, 1100), 2_200)
  assert.equal(persen(99_999, 250), 2_500)
})

test('membagi tanpa sisa', () => {
  assert.deepEqual(bagi(100, [1, 1, 1]), [34, 33, 33])
  assert.deepEqual(bagi(0, [5, 5]), [0, 0])
  assert.deepEqual(bagi(7, [0, 0]), [7, 0])
  const a = acakTetap(1)
  for (let i = 0; i < 2000; i++) {
    const bobot = Array.from({ length: a.bulat(1, 12) }, () => a.bulat(0, 500_000))
    const nilai = a.bulat(0, 3_000_000)
    const hasil = bagi(nilai, bobot)
    assert.equal(hasil.reduce((t, n) => t + n, 0), nilai)
    assert.ok(hasil.every((n) => Number.isInteger(n) && n >= 0))
  }
})

test('kembalian dan saran uang', () => {
  const { isi, sisa } = rincianKembalian(37_650)
  assert.equal(isi.reduce((t, p) => t + p.nilai * p.banyak, 0) + sisa, 37_650)
  assert.deepEqual(saranUang(37_500, 3), [40_000, 50_000, 100_000])
})
