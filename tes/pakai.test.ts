import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bolehHitung, perluDikirim } from '../src/aplikasi/hitung.ts'

test('hitungan pemakaian: apa yang perlu dikirim', () => {
  assert.deepEqual(perluDikirim({}, '2026-12-23'), ['pasang', 'aktif', 'bulan'])
  const p = { mulai: '2026-12-28', aktif: '2027-01-03', bulan: '2027-01' }
  assert.deepEqual(perluDikirim(p, '2027-01-03'), [])
  assert.deepEqual(perluDikirim(p, '2027-01-04'), ['aktif', 'tetap'])
  assert.deepEqual(perluDikirim({ ...p, tetap: true }, '2027-01-04'), ['aktif'])
})

test('hitungan pemakaian hanya dari toko di aplikasi resmi', () => {
  assert.ok(bolehHitung('siap', 'https://manki.kodokapp.com'))
  assert.ok(bolehHitung('kunci', 'https://manki.kodokapp.com'))
  assert.ok(!bolehHitung('awal', 'https://manki.kodokapp.com'))
  assert.ok(!bolehHitung('siap', 'http://localhost:5173'))
})
