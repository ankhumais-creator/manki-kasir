import type { Barang, Bayar, IsiDokumen, JenisDokumen, Metode, NamaTabel, Pesanan, SembarangDokumen, Tabel } from '../src/inti/jenis.ts'
import { bagiKembali, hitung, hitungRetur, modalRataRata, poinRetur, type Aturan, type BarisKeranjang } from '../src/inti/hitung.ts'
import { buat } from '../src/inti/dokumen.ts'
import { belumDibayar } from '../src/inti/pesanan.ts'
import { terapkan, type Lembaran } from '../src/inti/proyeksi.ts'

/** Acak yang bisa diulang: kegagalan selalu muncul lagi dengan benih yang sama. */
export function acakTetap(benih: number) {
  let s = benih >>> 0
  const angka = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    angka,
    bulat: (min: number, maks: number) => min + Math.floor(angka() * (maks - min + 1)),
    pilih: <T>(a: readonly T[]) => a[Math.floor(angka() * a.length)],
    kocok: <T>(a: T[]) => {
      const h = [...a]
      for (let i = h.length - 1; i > 0; i--) {
        const j = Math.floor(angka() * (i + 1))
        ;[h[i], h[j]] = [h[j], h[i]]
      }
      return h
    },
  }
}

export const barang = (ubah: Partial<Barang> = {}): Barang => ({
  id: 'b1', nama: 'Kopi', harga: 10_000, satuan: 'pcs', kategori: 'k1', warna: 'kopi', lacak: true, ...ubah,
})
export const baris = (b: Partial<Barang> = {}, ubah: Partial<BarisKeranjang> = {}): BarisKeranjang => {
  const brg = barang(b)
  return { kunci: brg.id, barang: brg, jumlah: 1000, pilihan: [], tambah: 0, ...ubah }
}
export const aturan = (ubah: Partial<Aturan> = {}): Aturan => ({
  pajak: { cara: 'tanpa', persen: 1100, nama: 'PPN' }, layanan: 0, bulat: { kelipatan: 0, arah: 'dekat' },
  member: false, tunai: true, modal: () => 0, ...ubah,
})

export class Buku implements Lembaran {
  tabel: Record<string, Record<string, unknown>> = {}
  sudah = new Set<string>()
  retur: Extract<SembarangDokumen, { jenis: 'retur' }>[] = []
  ambil<T extends NamaTabel>(t: T, k: string) {
    const n = this.tabel[t]?.[k]
    return (n === undefined ? undefined : structuredClone(n)) as Tabel[T] | undefined
  }
  taruh<T extends NamaTabel>(t: T, k: string, n: Tabel[T]) {
    ;(this.tabel[t] ??= {})[k] = n
  }
  /** Sama seperti penyimpanan asli: dokumen yang sudah ada diabaikan. */
  catat(d: SembarangDokumen) {
    if (this.sudah.has(d.id)) return
    this.sudah.add(d.id)
    if (d.jenis === 'retur') this.retur.push(d)
    terapkan(d, this)
  }
}

export class Perangkat {
  cap = ''
  id: string
  kini: number
  pengguna: string
  cabang: string
  constructor(id: string, kini = Date.UTC(2026, 11, 22, 3), pengguna = 'u1', cabang = 'utama') {
    this.id = id
    this.kini = kini
    this.pengguna = pengguna
    this.cabang = cabang
  }
  buat<J extends JenisDokumen>(jenis: J, isi: IsiDokumen[J], geserMs = 1000): SembarangDokumen {
    this.kini += geserMs
    const d = buat(jenis, isi, {
      capTerakhir: this.cap, kini: this.kini, hariMulai: 0, perangkat: this.id, pengguna: this.pengguna, cabang: this.cabang,
    })
    this.cap = d.cap
    return d as SembarangDokumen
  }
}

export type Penjualan = Extract<SembarangDokumen, { jenis: 'jual' }>

/** Satu kejadian toko yang masuk akal menurut buku perangkat ini: jual, retur, batal, terima, opname, ubah barang, kasbon, kas. */
export function aksiAcak(
  a: ReturnType<typeof acakTetap>, p: Perangkat, buku: Buku, semua: Barang[], terjual: Penjualan[], shift: string, n: number, jeda = a.bulat(1000, 400_000),
): SembarangDokumen | null {
  const stok = (sku: string) => buku.ambil('stok', `utama|${sku}`)
  if (a.angka() < 0.3) return aksiUsaha(a, p, buku, semua, shift, n, jeda)
  const aksi = a.angka()
  if (aksi < 0.7 || (aksi < 0.8 && !terjual.length)) {
    const keranjang = Array.from({ length: a.bulat(1, 5) }, () =>
      baris(buku.ambil('barang', a.pilih(semua).id)!, { jumlah: a.bulat(1, 4) * a.pilih([1000, 1000, 250]), petugas: a.pilih([undefined, 'u1', 'u2']) }))
    const h = hitung(keranjang, aturan({
      modal: (sku) => stok(sku)?.modal ?? 0,
      potongan: a.pilih([null, { jenis: 'rupiah', nilai: 1500 }]),
      pajak: { cara: 'tambah', persen: 1100, nama: 'PPN' },
      komisi: { jenis: 'persen', nilai: 1000 },
    }))
    const pelanggan = a.pilih([undefined, 'p1', 'p2'])
    const metode: Metode = pelanggan ? a.pilih(['tunai', 'kasbon', 'qris']) : a.pilih(['tunai', 'qris', 'transfer'])
    const poin = pelanggan ? Math.min(a.bulat(0, 50), Math.floor(h.total / 100)) : 0
    return p.buat('jual', {
      nomor: `${p.id}-${n}`, shift, ...h, pelanggan,
      bayar: [{ metode: 'poin' as const, nilai: poin * 100 }, { metode, nilai: h.total - poin * 100 }].filter((b) => b.nilai),
      ...(pelanggan && { poin: { dapat: Math.floor(h.total / 1000), pakai: poin } }),
    }, jeda)
  }
  if (aksi < 0.8) {
    const d = a.pilih(terjual)
    const status = buku.ambil('jual', d.id)
    const batal = !status && a.angka() < 0.5
    const r = hitungRetur(d.isi, status, d.isi.baris.map((b, i) => ({ i, jumlah: batal ? b.jumlah : a.pilih([0, 1000]), masukStok: b.lacak })), batal)
    if (!r.baris.length) return null
    const sudah: Bayar[] = buku.retur.filter((x) => x.isi.jual === d.id).flatMap((x) => x.isi.kembali)
    const kembali = batal ? d.isi.bayar : bagiKembali(d.isi, sudah, r.total, 'tunai')
    return p.buat('retur', {
      nomor: `${p.id}-R${n}`, jual: d.id, nomorJual: d.isi.nomor, batal, alasan: 'uji', shift, pelanggan: d.isi.pelanggan, ...r, kembali,
      pesanan: d.isi.pesanan, lepas: d.isi.baris.flatMap((b) => b.dari ?? []), poin: poinRetur(d.isi, status?.nilai ?? 0, r.total, kembali),
    }, jeda)
  }
  if (aksi < 0.86) {
    const b = a.pilih(semua), jumlah = a.bulat(1, 20) * 1000, biaya = a.bulat(10, 90) * 1000, s = stok(b.id)
    return p.buat('terima', { total: biaya, baris: [{ sku: b.id, jumlah, biaya, modal: modalRataRata(s?.jumlah ?? 0, s?.modal ?? 0, jumlah, biaya) }] }, jeda)
  }
  if (aksi < 0.9) {
    const b = a.pilih(semua.filter((x) => x.lacak)), sistem = stok(b.id)!.jumlah, hitungan = a.bulat(0, 100) * 1000
    return p.buat('stok', { alasan: 'opname', baris: [{ sku: b.id, ubah: hitungan - sistem, sistem, hitung: hitungan }] }, jeda)
  }
  if (aksi < 0.94)
    return p.buat('barang', { barang: [{ id: a.pilih(semua).id, ubah: a.pilih([{ harga: a.bulat(5, 400) * 100 }, { nama: `Nama ${n}` }, { isi: n % 2 ? '1 L' : null }]) }] }, jeda)
  if (aksi < 0.97) return p.buat('kasbon', { pelanggan: a.pilih(['p1', 'p2']), nilai: a.bulat(1, 20) * 1000, metode: 'tunai', shift }, jeda)
  return p.buat('kas', { nilai: a.bulat(-20, 20) * 1000, alasan: 'uji', shift }, jeda)
}

/** Kejadian dari modul usaha: pesanan, uang muka, pindah cabang, pemasok, barang rusak, kas berkategori. */
function aksiUsaha(a: ReturnType<typeof acakTetap>, p: Perangkat, buku: Buku, semua: Barang[], shift: string, n: number, jeda: number): SembarangDokumen {
  const stok = (sku: string) => buku.ambil('stok', `utama|${sku}`)
  const item = () => ({ id: a.pilih(semua).id, jumlah: a.bulat(1, 4) * 1000, pilihan: [], tambah: 0, urut: `${p.id}${n}` })
  const lacak = a.pilih(semua.filter((x) => x.lacak))
  const terbuka = Object.values((buku.tabel.pesanan ?? {}) as Record<string, Pesanan>).filter((x) => x.buka && x.nomor)
  const aksi = a.angka()
  if (aksi < 0.2 || (aksi < 0.6 && !terbuka.length))
    return p.buat('pesanan', { id: `ps${p.id}${n}`, ubah: { nomor: `${p.id}-${n}`, cabang: 'utama', dibuat: p.kini, oleh: 'u1', tahap: 't1', 'b:a': item(), 'b:b': item() } }, jeda)
  if (aksi < 0.6) {
    const ps = a.pilih(terbuka), isi = belumDibayar(ps)
    const lagi = a.angka()
    if (lagi < 0.35) {
      const ubah: Extract<SembarangDokumen, { jenis: 'pesanan' }>['isi']['ubah'] = isi.length > 1 && a.angka() < 0.4 ? {} : { tahap: a.pilih(['t1', 't2', 't3']) }
      if (ubah.tahap) ubah[`b:${p.id}${n}`] = item()
      else ubah[`b:${a.pilih(isi).kunci}`] = null
      return p.buat('pesanan', { id: ps.id, ubah }, jeda)
    }
    if (lagi < 0.6 || !isi.length) return p.buat('dp', { pesanan: ps.id, nilai: a.bulat(1, 10) * 1000 * a.pilih([1, 1, -1]), metode: a.pilih(['tunai', 'qris']), shift }, jeda)
    const sebagian = isi.length > 1 && a.angka() < 0.4
    const h = hitung((sebagian ? isi.slice(0, 1) : isi).map((b) => baris(buku.ambil('barang', b.id)!, { jumlah: b.jumlah })), aturan({ modal: (sku) => stok(sku)?.modal ?? 0 }))
    h.baris.forEach((b, i) => (b.dari = isi[i].kunci))
    const dp = Math.max(0, Math.min(ps.dp, h.total))
    return p.buat('jual', {
      nomor: `${p.id}-${n}`, shift, ...h, pesanan: ps.id, ...(!sebagian && { tuntas: a.angka() < 0.7 }),
      bayar: [{ metode: 'dp' as const, nilai: dp }, { metode: 'tunai' as const, nilai: h.total - dp }].filter((b) => b.nilai),
    }, jeda)
  }
  if (aksi < 0.7) return p.buat('pindah', { ke: 'c2', baris: [{ sku: lacak.id, jumlah: a.bulat(1, 9) * 1000, modal: a.bulat(1, 90) * 100_000, exp: '2027-03-01' }] }, jeda)
  if (aksi < 0.8) {
    const jumlah = a.bulat(1, 20) * 1000, total = a.bulat(10, 90) * 1000
    return p.buat('terima', {
      idPemasok: a.pilih(['ps1', 'ps2']), pemasok: 'CV Maju', total, utang: a.pilih([0, total]), tempo: '2027-01-20',
      baris: [{ sku: lacak.id, jumlah, biaya: total, modal: a.bulat(1, 90) * 100_000, exp: a.pilih(['2027-01-01', '2027-02-01']), seri: [`S${a.bulat(1, 30)}`] }],
    }, jeda)
  }
  if (aksi < 0.86) return p.buat('utang', { pemasok: a.pilih(['ps1', 'ps2']), nilai: a.bulat(1, 40) * 1000, metode: a.pilih(['tunai', 'transfer']), shift }, jeda)
  if (aksi < 0.93) {
    const jumlah = a.bulat(1, 3) * 1000
    return p.buat('stok', { alasan: a.pilih(['rusak', 'kedaluwarsa']), baris: [{ sku: lacak.id, ubah: -jumlah, nilai: -Math.round((jumlah * (stok(lacak.id)?.modal ?? 0)) / 1e6), seri: [`S${a.bulat(1, 30)}`] }] }, jeda)
  }
  return p.buat('kas', { nilai: a.bulat(-20, 5) * 1000, alasan: 'uji', kategori: a.pilih(['gaji', 'listrik', 'prive']), metode: a.pilih(['tunai', 'transfer']), shift }, jeda)
}

/** Uang tunai yang masuk laci dari satu dokumen, dihitung terpisah dari proyeksi supaya bisa mengujinya. */
export function tunaiDokumen(d: SembarangDokumen): number {
  const tunai = (b: { metode: string; nilai: number }[]) => b.reduce((t, x) => t + (x.metode === 'tunai' ? x.nilai : 0), 0)
  if (d.jenis === 'jual') return tunai(d.isi.bayar)
  if (d.jenis === 'retur') return -tunai(d.isi.kembali)
  if (d.jenis === 'kas') return (d.isi.metode ?? 'tunai') === 'tunai' ? d.isi.nilai : 0
  if (d.jenis === 'dp') return tunai([d.isi])
  if (d.jenis === 'utang') return -tunai([d.isi])
  return d.jenis === 'kasbon' && d.isi.metode === 'tunai' ? d.isi.nilai : 0
}
