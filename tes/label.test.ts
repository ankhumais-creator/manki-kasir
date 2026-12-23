import assert from 'node:assert/strict'
import { test } from 'node:test'
import { code128, labelHtml } from '../src/inti/label.ts'

/** SVG -> lebar batang/spasi berurutan. */
function lebar(svg: string) {
  let x = 0
  let hasil = ''
  for (const [, mulai, w] of svg.matchAll(/<rect x="(\d+)" width="(\d+)"/g)) {
    if (Number(mulai) > x) hasil += Number(mulai) - x
    hasil += w
    x = Number(mulai) + Number(w)
  }
  return hasil
}

test('code 128: pola dan checksum hitungan tangan', () => {
  // Set C: start 105, 12, 34; cek = (105 + 12 + 2*34) % 103 = 82
  assert.equal(lebar(code128('1234')), '211232' + '112232' + '131123' + '121241' + '2331112')
  // Set B: start 104, A = 33; cek = (104 + 33) % 103 = 34
  assert.equal(lebar(code128('A')), '211214' + '111323' + '131123' + '2331112')
  // 5 angka: B "1" (17), pindah C (99), 23, 45; cek = (104 + 17 + 198 + 69 + 180) % 103 = 53
  assert.equal(lebar(code128('12345')), '211214' + '123221' + '113141' + '312131' + '113123' + '213131' + '2331112')
  assert.throws(() => code128('é'))
})

test('label di-escape, 24 per halaman A4', () => {
  const l = { nama: '<b>Teh</b>', harga: 5000, satuan: 'pcs', barcode: '"<x>' }
  const h = labelHtml(Array(25).fill(l), 'a4')
  assert.ok(!h.includes('<b>') && !h.includes('<x>'))
  assert.equal(h.match(/class="halaman"/g)!.length, 2)
  assert.ok(h.includes('Rp5.000'))
  assert.ok(labelHtml([l], '58').includes('size: 58mm auto'))
})
