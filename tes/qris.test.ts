import assert from 'node:assert/strict'
import { test } from 'node:test'
import { periksaQris, qrisBernominal } from '../src/inti/qris.ts'

test('QRIS: CRC baku, nama, dan nominal', () => {
  const statis = qrisStatis()
  assert.equal(periksaQris(statis), 'TOKO BERKAH')
  assert.equal(periksaQris(statis.replace('BERKAH', 'BERKAT')), null)
  assert.equal(periksaQris('https://contoh.id'), null)
  assert.equal(periksaQris(''), null)
  const isi = qrisBernominal(statis, 37500)
  assert.match(isi, /^000201010212/)
  assert.match(isi, /5303360540537500(5502..)?5802ID/)
  assert.equal(periksaQris(isi), 'TOKO BERKAH')
  // Mengisi ulang nominal menggantikan yang lama.
  assert.equal(qrisBernominal(isi, 1000).match(/54041000/g)?.length, 1)
  assert.equal(qrisBernominal('bukan qris', 5000), 'bukan qris')
})

/** CRC dihitung dengan tabel, terpisah dari cara di qris.ts. */
function qrisStatis() {
  const b = (t: string, isi: string) => t + String(isi.length).padStart(2, '0') + isi
  const badan =
    b('00', '01') + b('01', '11') + b('26', b('00', 'ID.CO.CONTOH.WWW') + b('01', '936009153000000000')) +
    b('52', '5411') + b('53', '360') + b('58', 'ID') + b('59', 'TOKO BERKAH') + b('60', 'SLEMAN') + b('61', '55281') + '6304'
  const tabel = Array.from({ length: 256 }, (_, i) => {
    let c = i << 8
    for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff
    return c
  })
  const hitung = (t: string) => [...t].reduce((c, h) => ((c << 8) ^ tabel[((c >> 8) ^ h.charCodeAt(0)) & 255]) & 0xffff, 0xffff)
  // Nilai uji baku CRC-16/CCITT-FALSE.
  assert.equal(hitung('123456789').toString(16), '29b1')
  return badan + hitung(badan).toString(16).toUpperCase().padStart(4, '0')
}
