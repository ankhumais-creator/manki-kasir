/** Toko besar untuk mengukur kecepatan: 10.000 barang dan 100.000 transaksi setahun. Dipanggil dari alat/uji-cepat.mjs. */
import * as db from '../src/data/db.ts'
import { buat } from '../src/inti/dokumen.ts'
import { hitung } from '../src/inti/hitung.ts'
import { idBaru } from '../src/inti/jam.ts'
import type { Barang, SembarangDokumen } from '../src/inti/jenis.ts'
import { setelanAwal } from '../src/inti/jenis-toko.ts'
import { VERSI_TABEL } from '../src/inti/proyeksi.ts'

export async function isi(banyakBarang: number, banyakJual: number, kabar: (n: number) => void) {
  await db.buka()
  let benih = 7
  const acak = (n: number) => ((benih = (benih * 48271) % 2147483647), benih % n)
  const HARI = 86_400_000, akhir = Date.now() - HARI, awal = akhir - 365 * HARI
  let cap = ''
  const dok = (waktu: number, jenis: string, isi: object) => {
    const d = buat(jenis as never, isi as never, { capTerakhir: cap, kini: waktu, hariMulai: 0, perangkat: 'aaaa', pengguna: 'u1', cabang: 'utama' })
    cap = d.cap
    return d as unknown as SembarangDokumen
  }
  const KATA = ['Beras', 'Gula', 'Kopi', 'Teh', 'Sabun', 'Mi', 'Susu', 'Roti', 'Keripik', 'Minyak', 'Kecap', 'Sampo'], RASA = ['asli', 'pedas', 'manis', 'jahe', 'melati', 'lemon', 'keju']
  const setelan = { ...setelanAwal('kelontong', 'Toko Besar', idBaru(awal)), kategori: KATA.map((nama, i) => ({ id: `k${i}`, nama })) }
  const barang: Barang[] = Array.from({ length: banyakBarang }, (_, i) => ({
    id: idBaru(awal), nama: `${KATA[i % 12]} ${RASA[i % 7]} ${i}`, harga: 1000 + acak(400) * 100, satuan: 'pcs', kategori: `k${i % 12}`, warna: 'nila', lacak: true, barcode: [String(8990000000000 + i)],
  }))
  await db.catat([
    dok(awal, 'setelan', { ubah: setelan }),
    dok(awal, 'pengguna', { id: 'u1', ubah: { nama: 'Bu Sri', peran: 'pemilik' } }),
    dok(awal, 'barang', { barang: barang.map(({ id, ...ubah }) => ({ id, ubah })) }),
    dok(awal, 'stok', { alasan: 'awal', baris: barang.map((b) => ({ sku: b.id, ubah: 500_000, modal: b.harga * 800 })) }),
    dok(awal, 'shift.buka', { shift: 's1', kasAwal: 100_000 }),
  ])
  const aturan = { pajak: setelan.pajak, layanan: 0, bulat: setelan.bulat, member: false, tunai: true, modal: () => 5_000_000 }
  for (let n = 0; n < banyakJual; ) {
    const kumpulan: SembarangDokumen[] = []
    for (; kumpulan.length < 1000 && n < banyakJual; n++) {
      // Sebagian besar penjualan berasal dari sedikit barang, seperti toko sungguhan.
      const isi = Array.from({ length: 1 + acak(4) }, (_, i) => ({ kunci: String(i), barang: barang[acak(acak(10) ? 300 : banyakBarang)], jumlah: (1 + acak(3)) * 1000, pilihan: [], tambah: 0 }))
      const { subtotal: _, potonganStruk: __, ...h } = hitung(isi, aturan)
      kumpulan.push(dok(awal + Math.floor(((akhir - awal) * n) / banyakJual), 'jual', { nomor: `A-${String(n + 1).padStart(6, '0')}`, shift: 's1', ...h, bayar: [{ metode: acak(3) ? 'tunai' : 'qris', nilai: h.total }] }))
    }
    await db.catat(kumpulan)
    kabar(n)
  }
  await db.tulisLokal({ perangkat: 'aaaa', huruf: 'A', cabang: 'utama', cap, versiTabel: VERSI_TABEL, urutJual: banyakJual + 1, urutRetur: 1, shift: 's1', pengguna: 'u1' })
  return barang.slice(-1)[0].barcode![0]
}
