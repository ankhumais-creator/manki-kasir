import assert from 'node:assert/strict'
import { test } from 'node:test'
import { capBaru, daftarTanggal, geserTanggal, idBaru, jamKe, namaHari, tanggal, tulisTanggal, waktuCap } from '../src/inti/jam.ts'

test('cap selalu naik, juga saat jam perangkat mundur', () => {
  let cap = ''
  const jam = [1000, 1000, 1000, 500, 400, 1001, 90, 2000]
  for (const kini of jam) {
    const baru = capBaru(cap, kini + 1.7e12, 'ab12')
    assert.ok(baru > cap)
    assert.equal(baru.length, 16)
    cap = baru
  }
  assert.equal(waktuCap(cap), 2000 + 1.7e12)
  // Pencacah penuh pindah ke milidetik berikutnya.
  const penuh = cap.slice(0, 9) + 'zzz' + 'ab12'
  assert.ok(capBaru(penuh, 0, 'ab12') > penuh)
})

test('pengenal unik dan urut waktu', () => {
  assert.equal(new Set(Array.from({ length: 5000 }, () => idBaru(1.7e12))).size, 5000)
  assert.ok(idBaru(1.7e12) < idBaru(1.7e12 + 1))
  assert.match(idBaru(), /^[0-9a-z]{21}$/)
})

test('hari usaha', () => {
  const jam1 = new Date(2026, 11, 23, 1, 30).getTime()
  assert.equal(tanggal(jam1), '2026-12-23')
  assert.equal(tanggal(jam1, 4), '2026-12-22')
  assert.equal(jamKe(Date.UTC(2026, 0, 1, 23), 420), 6)
  assert.equal(geserTanggal('2026-12-31', 1), '2027-01-01')
  assert.equal(geserTanggal('2028-03-01', -1), '2028-02-29')
  assert.equal(daftarTanggal('2026-12-30', '2027-01-02').length, 4)
  assert.equal(namaHari('2026-12-22'), 'Selasa')
  assert.equal(tulisTanggal('2026-05-07'), '7 Mei 2026')
})
