import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Barang, SembarangDokumen } from '../src/inti/jenis.ts'
import { dasar } from '../src/inti/hitung.ts'
import { sah } from '../src/inti/dokumen.ts'
import { banyakJual, gabung, labaBersih, labaKotor, omzet } from '../src/inti/laporan.ts'
import { butuh, uangLaci } from '../src/inti/proyeksi.ts'
import { acakTetap, aksiAcak, barang, Buku, Perangkat, tunaiDokumen, type Penjualan } from './bantu.ts'

/** Beberapa hari toko tiruan: tiga perangkat, dua kasir, jual, retur, batal, kasbon, opname, ubah harga. */
function tokoTiruan(benih: number, banyak = 400) {
  const a = acakTetap(benih)
  const hp = ['aaaa', 'bbbb', 'cccc'].map((id, i) => new Perangkat(id, Date.UTC(2026, 11, 20, 2) + i * 7, `u${(i % 2) + 1}`))
  const dok: SembarangDokumen[] = []
  const buku = new Buku()
  const catat = (d: SembarangDokumen) => (dok.push(d), buku.catat(d), d)

  const semua: Barang[] = Array.from({ length: 12 }, (_, i) =>
    barang({
      id: `b${i}`, nama: `Barang ${i}`, harga: a.bulat(5, 400) * 100, lacak: i < 9,
      ...(i > 9 && { resep: [{ sku: 'b0', jumlah: 250 }, { sku: 'b1', jumlah: 2000 }] }),
    }))
  catat(hp[0].buat('barang', { barang: semua.map(({ id, ...ubah }) => ({ id, ubah })) }))
  catat(hp[0].buat('stok', { alasan: 'awal', baris: semua.map((b) => ({ sku: b.id, ubah: b.lacak ? 100_000 : 0, modal: a.bulat(1, 200) * 100_000 })) }))
  hp.forEach((p, i) => catat(p.buat('shift.buka', { shift: `s${i}`, kasAwal: 200_000 })))

  const terjual: Penjualan[] = []
  const laci = [200_000, 200_000, 200_000]
  for (let n = 0; n < banyak; n++) {
    const i = a.bulat(0, 2)
    const d = aksiAcak(a, hp[i], buku, semua, terjual, `s${i}`, n)
    if (!d) continue
    catat(d)
    if (d.jenis === 'jual') terjual.push(d)
    laci[i] += tunaiDokumen(d)
  }
  hp.forEach((p, i) => catat(p.buat('shift.tutup', { shift: `s${i}`, hitung: laci[i], sistem: laci[i] })))
  return { dok, buku, laci, terjual, a }
}

test('urutan acak dan kiriman dobel memberi tabel yang sama', () => {
  for (const benih of [1, 2, 3]) {
    const { dok, buku, a } = tokoTiruan(benih)
    for (let n = 0; n < 4; n++) {
      const lain = new Buku()
      for (const d of a.kocok([...dok, ...dok.filter(() => a.angka() < 0.3)])) lain.catat(structuredClone(d))
      assert.deepEqual(lain.tabel, buku.tabel)
    }
  }
})

test('uang laci, stok, omzet, laba, dan utang cocok dengan hitungan langsung', () => {
  const { dok, buku, laci } = tokoTiruan(11, 900)
  laci.forEach((n, i) => assert.equal(uangLaci(buku.ambil('shift', `s${i}`)!), n))

  const stok: Record<string, number> = {}, utang: Record<string, number> = {}, poin: Record<string, number> = {}, dp: Record<string, number> = {}
  let jual = 0, retur = 0, laba = 0, transaksi = 0, komisi = 0, susut = 0, bukanTunai = 0
  for (const d of dok) {
    if (d.jenis === 'stok') for (const b of d.isi.baris) stok[b.sku] = (stok[b.sku] ?? 0) + b.ubah
    if (d.jenis === 'stok' && d.isi.alasan !== 'awal') susut -= d.isi.baris.reduce((t, b) => t + (b.nilai ?? 0), 0)
    if (d.jenis === 'terima') for (const b of d.isi.baris) stok[b.sku] = (stok[b.sku] ?? 0) + b.jumlah
    if (d.jenis === 'terima' && d.isi.idPemasok) utang[d.isi.idPemasok] = (utang[d.isi.idPemasok] ?? 0) + d.isi.utang!
    if (d.jenis === 'utang') utang[d.isi.pemasok] = (utang[d.isi.pemasok] ?? 0) - d.isi.nilai
    if (d.jenis === 'pindah') for (const b of d.isi.baris) (stok[b.sku] -= b.jumlah), (stok[`c2 ${b.sku}`] = (stok[`c2 ${b.sku}`] ?? 0) + b.jumlah)
    if (d.jenis === 'dp') dp[d.isi.pesanan] = (dp[d.isi.pesanan] ?? 0) + d.isi.nilai
    if (d.jenis === 'kas' && d.isi.kategori === 'gaji') bukanTunai += d.isi.nilai
    if (d.jenis === 'jual') {
      transaksi++
      jual += d.isi.total
      laba += d.isi.baris.reduce((t, b) => t + b.total - b.pajak - b.modal, 0)
      for (const b of d.isi.baris) if (b.lacak) stok[b.sku] -= dasar(b.jumlah, b.isi)
      for (const b of d.isi.baris) for (const x of b.bahan ?? []) stok[x.sku] -= x.jumlah
      komisi += d.isi.baris.reduce((t, b) => t + (b.komisi ?? 0), 0)
      if (d.isi.poin) poin[d.isi.pelanggan!] = (poin[d.isi.pelanggan!] ?? 0) + d.isi.poin.dapat - d.isi.poin.pakai
      for (const b of d.isi.bayar) if (b.metode === 'dp') dp[d.isi.pesanan!] = (dp[d.isi.pesanan!] ?? 0) - b.nilai
      for (const b of d.isi.bayar) if (b.metode === 'kasbon') utang[d.isi.pelanggan!] = (utang[d.isi.pelanggan!] ?? 0) + b.nilai
    }
    if (d.jenis === 'retur') {
      if (d.isi.batal) transaksi--
      retur += d.isi.total
      laba -= d.isi.baris.reduce((t, b) => t + b.total - b.pajak - b.modal, 0)
      for (const b of d.isi.baris) if (b.masukStok) stok[b.sku] += dasar(b.jumlah, b.isi)
      for (const b of d.isi.baris) for (const x of b.bahan ?? []) stok[x.sku] += x.jumlah
      komisi -= d.isi.baris.reduce((t, b) => t + (b.komisi ?? 0), 0)
      if (d.isi.poin) poin[d.isi.pelanggan!] -= d.isi.poin.dapat - d.isi.poin.pakai
      for (const b of d.isi.kembali) if (b.metode === 'dp') dp[d.isi.pesanan!] += b.nilai
      for (const b of d.isi.kembali) if (b.metode === 'kasbon') utang[d.isi.pelanggan!] -= b.nilai
    }
    if (d.jenis === 'kasbon') utang[d.isi.pelanggan] = (utang[d.isi.pelanggan] ?? 0) - d.isi.nilai
  }
  for (const [sku, n] of Object.entries(stok)) assert.equal(buku.ambil('stok', sku.startsWith('c2') ? sku.replace(' ', '|') : `utama|${sku}`)!.jumlah, n, sku)
  for (const [id, n] of Object.entries(utang)) assert.equal(buku.ambil('saldo', id)!.utang, n, id)
  for (const [id, n] of Object.entries(poin)) assert.equal(buku.ambil('saldo', id)!.poin, n, id)
  assert.ok(Object.keys(dp).length > 5)
  for (const [id, n] of Object.entries(dp)) assert.equal(buku.ambil('pesanan', id)!.dp, n, id)

  const h = gabung(Object.values(buku.tabel.harian) as never)
  assert.equal(omzet(h), jual - retur)
  assert.equal(Object.values(h.petugas).reduce((t, p) => t + p[2], 0), komisi)
  assert.equal(h.susut, susut)
  assert.equal(h.kas.gaji, bukanTunai)
  assert.equal(labaBersih(h), laba - susut + h.kas.gaji + h.kas.listrik + h.kas.lain)
  assert.equal(labaKotor(h), laba)
  assert.equal(banyakJual(h), transaksi)
  assert.equal(Object.values(h.jam).reduce((t, [n]) => t + n, 0), h.jual)
  assert.equal(Object.values(h.kasir).reduce((t, k) => t + k.total, 0), h.total)
  assert.equal(Object.values(h.bayar).reduce((t, n) => t + n, 0), omzet(h))
  assert.equal(Object.values(h.barang).reduce((t, b) => t + b[1], 0), jual - retur - (h.pajak - h.pajakRetur))
})

test('perubahan barang: kolom berbeda digabung, kolom sama memakai yang terakhir', () => {
  const a = new Perangkat('aaaa'), b = new Perangkat('bbbb')
  const awal = a.buat('barang', { barang: [{ id: 'x', ubah: { nama: 'Gula', harga: 17_000, isi: '1 kg' } }] })
  const harga = a.buat('barang', { barang: [{ id: 'x', ubah: { harga: 18_000 } }] }, 9000)
  const nama = b.buat('barang', { barang: [{ id: 'x', ubah: { nama: 'Gula pasir', harga: 17_500, isi: null } }] }, 5000)
  for (const urutan of [[awal, harga, nama], [nama, harga, awal], [harga, awal, nama]]) {
    const buku = new Buku()
    urutan.forEach((d) => buku.catat(d))
    assert.deepEqual(buku.ambil('barang', 'x'), { id: 'x', nama: 'Gula pasir', harga: 18_000 })
  }
})

test('butuh() menyebut semua baris yang disentuh terapkan()', () => {
  const { dok } = tokoTiruan(5, 200)
  const buku = new Buku()
  for (const d of dok) {
    const boleh = new Set(butuh(d).map((k) => k.join('/')))
    const ambil = buku.ambil.bind(buku)
    buku.ambil = (t, k) => {
      assert.ok(boleh.has(`${t}/${k}`), `${d.jenis} membaca ${t}/${k} tanpa memintanya`)
      return ambil(t, k)
    }
    buku.catat(d)
    buku.ambil = ambil
  }
})

test('bentuk dokumen dari luar diperiksa', () => {
  const d = new Perangkat('aaaa').buat('kas', { nilai: 1, alasan: '' })
  assert.ok(sah(d) && sah(JSON.parse(JSON.stringify(d))))
  for (const salah of [null, {}, 'x', { ...d, id: '../x' }, { ...d, cap: 'zz' }, { ...d, isi: null }, { ...d, tgl: '22-12-2026' }])
    assert.equal(sah(salah), false)
})
