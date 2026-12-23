import {
  NAMA_TABEL, type AlasanStok, type Harian, type KinerjaKasir, type NamaTabel, type PerMetode, type SembarangDokumen, type Seri, type Shift, type Tabel,
} from './jenis.ts'
import { dasar } from './hitung.ts'
import { jamKe } from './jam.ts'

/** Naikkan kalau arti tabel berubah: tabel dibangun ulang dari dokumen saat aplikasi dibuka. */
export const VERSI_TABEL = 1

export interface Lembaran {
  ambil<T extends NamaTabel>(tabel: T, kunci: string): Tabel[T] | undefined
  taruh<T extends NamaTabel>(tabel: T, kunci: string, nilai: Tabel[T]): void
}
export type Kunci = [NamaTabel, string]

/** Semua tabel di memori, untuk membangun ulang dari dokumen. */
export class Buku implements Lembaran {
  tabel = Object.fromEntries(NAMA_TABEL.map((t) => [t, new Map<string, unknown>()])) as Record<NamaTabel, Map<string, unknown>>
  ambil<T extends NamaTabel>(tabel: T, kunci: string) {
    return this.tabel[tabel].get(kunci) as Tabel[T] | undefined
  }
  taruh<T extends NamaTabel>(tabel: T, kunci: string, nilai: Tabel[T]) {
    this.tabel[tabel].set(kunci, nilai)
  }
}

export const harianKosong = (): Harian => ({
  jual: 0, kotor: 0, potongan: 0, layanan: 0, pajak: 0, bulat: 0, total: 0, modal: 0,
  retur: 0, batal: 0, nilaiRetur: 0, pajakRetur: 0, modalRetur: 0,
  bayar: {}, jam: {}, kasir: {}, barang: {}, kasbonDibayar: {}, kasMasuk: 0, kasKeluar: 0, belanja: 0,
  dp: {}, utangDibayar: {}, kas: {}, susut: 0, petugas: {},
})
export const shiftKosong = (id: string): Shift => ({
  id, cabang: '', perangkat: '', pengguna: '', tgl: '', buka: 0, kasAwal: 0,
  jual: 0, total: 0, potongan: 0, retur: 0, batal: 0, nilaiRetur: 0,
  bayar: {}, kasbonDibayar: {}, kasMasuk: 0, kasKeluar: 0, dp: {}, utangDibayar: {},
})
const kinerjaKosong = (): KinerjaKasir => ({ jual: 0, total: 0, potongan: 0, retur: 0, nilaiRetur: 0, batal: 0, nilaiBatal: 0 })
const saldoKosong = () => ({ utang: 0, belanja: 0, kali: 0, terakhir: '', poin: 0 })
const stokKosong = () => ({ jumlah: 0, modal: 0, capModal: '' })
const statusKosong = () => ({ retur: {}, nilai: 0, kali: 0, batal: false, cetak: 0 })

/** Perubahan stok yang berarti barangnya hilang nilainya. */
const SUSUT: AlasanStok[] = ['rusak', 'hilang', 'kedaluwarsa', 'dipakai', 'opname', 'koreksi']

/** Baris tabel yang harus dimuat sebelum dokumen ini diterapkan. */
export function butuh(d: SembarangDokumen): Kunci[] {
  const kunci: Kunci[] = []
  const stok = (baris: { sku: string }[], cabang = d.cabang) => baris.forEach((b) => kunci.push(['stok', `${cabang}|${b.sku}`]))
  const harian = () => kunci.push(['harian', `${d.cabang}|${d.tgl}`])
  const shift = (id?: string) => id && kunci.push(['shift', id])
  const saldo = (id?: string) => id && kunci.push(['saldo', id])
  const seri = (baris: { seri?: string[] }[]) => baris.forEach((b) => b.seri?.forEach((s) => kunci.push(['seri', s])))
  const batch = (baris: { sku: string; exp?: string }[], cabang = d.cabang) =>
    baris.forEach((b) => b.exp && kunci.push(['batch', `${cabang}|${b.sku}`]))
  const pesanan = (id?: string) => id && kunci.push(['pesanan', id], ['cap', `pesanan|${id}`])
  switch (d.jenis) {
    case 'setelan':
      kunci.push(['cap', 'setelan'])
      break
    case 'pengguna':
    case 'pelanggan':
    case 'pemasok':
    case 'pesanan':
      kunci.push([d.jenis, d.isi.id], ['cap', `${d.jenis}|${d.isi.id}`])
      break
    case 'barang':
      for (const b of d.isi.barang) kunci.push(['barang', b.id], ['cap', `barang|${b.id}`])
      break
    case 'stok':
      stok(d.isi.baris), harian(), seri(d.isi.baris), batch(d.isi.baris)
      break
    case 'terima':
      stok(d.isi.baris), harian(), seri(d.isi.baris), batch(d.isi.baris), saldo(d.isi.idPemasok)
      break
    case 'pindah':
      stok(d.isi.baris), stok(d.isi.baris, d.isi.ke), seri(d.isi.baris), batch(d.isi.baris, d.isi.ke)
      break
    case 'jual':
      stok(d.isi.baris.filter((b) => b.lacak)), harian(), shift(d.isi.shift), saldo(d.isi.pelanggan)
      stok(d.isi.baris.flatMap((b) => b.bahan ?? [])), seri(d.isi.baris), pesanan(d.isi.pesanan)
      break
    case 'retur':
      stok(d.isi.baris.filter((b) => b.masukStok)), harian(), shift(d.isi.shift), saldo(d.isi.pelanggan)
      stok(d.isi.baris.flatMap((b) => b.bahan ?? [])), seri(d.isi.baris), pesanan(d.isi.pesanan)
      kunci.push(['jual', d.isi.jual])
      break
    case 'shift.buka':
    case 'shift.tutup':
      shift(d.isi.shift)
      break
    case 'kas':
      harian(), shift(d.isi.shift)
      break
    case 'kasbon':
      harian(), shift(d.isi.shift), saldo(d.isi.pelanggan)
      break
    case 'utang':
      harian(), shift(d.isi.shift), saldo(d.isi.pemasok)
      break
    case 'dp':
      harian(), shift(d.isi.shift), pesanan(d.isi.pesanan)
      break
    case 'cetak':
      kunci.push(['jual', d.isi.jual])
  }
  return kunci
}

const tambahMetode = (ke: PerMetode, bayar: { metode: keyof PerMetode; nilai: number }[], tanda = 1) => {
  for (const b of bayar) ke[b.metode] = (ke[b.metode] ?? 0) + tanda * b.nilai
}

/**
 * Menerapkan satu dokumen ke tabel. Hasil akhirnya sama apa pun urutan dokumennya:
 * angka hanya dijumlahkan, dan kolom data induk memakai perubahan dengan cap terbesar.
 * Dokumen yang sama tidak boleh diterapkan dua kali; penyimpanan menolaknya lewat `id`.
 */
export function terapkan(d: SembarangDokumen, l: Lembaran): void {
  const ubah = <T extends NamaTabel>(tabel: T, kunci: string, kosong: () => Tabel[T], f: (n: Tabel[T]) => void) => {
    const nilai = l.ambil(tabel, kunci) ?? kosong()
    f(nilai)
    l.taruh(tabel, kunci, nilai)
  }
  const stok = (sku: string, geser: number, modal?: number, cabang = d.cabang) =>
    ubah('stok', `${cabang}|${sku}`, stokKosong, (s) => {
      s.jumlah += geser
      if (modal !== undefined && d.cap > s.capModal) (s.modal = modal), (s.capModal = d.cap)
    })
  /** Keadaan unit bernomor seri mengikuti kejadian dengan cap terbesar. */
  const seri = (sku: string, kode: string[] | undefined, isi: Pick<Seri, 'keadaan'> & Partial<Seri>) => {
    for (const k of kode ?? [])
      if (d.cap > (l.ambil('seri', k)?.cap ?? '')) l.taruh('seri', k, { kode: k, sku, cap: d.cap, cabang: d.cabang, tgl: d.tgl, ...isi })
  }
  const batch = (sku: string, exp: string | undefined, jumlah: number, cabang = d.cabang) => {
    if (exp && jumlah > 0) ubah('batch', `${cabang}|${sku}`, () => ({}), (b) => (b[exp] = (b[exp] ?? 0) + jumlah))
  }
  const harian = (f: (h: Harian) => void) => ubah('harian', `${d.cabang}|${d.tgl}`, harianKosong, f)
  const shift = (id: string | undefined, f: (s: Shift) => void) => id && ubah('shift', id, () => shiftKosong(id), f)

  /** Tiap kolom memakai perubahan dengan cap terbesar. */
  const perKolom = (tabel: 'pengguna' | 'pelanggan' | 'barang' | 'pemasok' | 'pesanan', id: string, ubahan: object) => {
    const kunciCap = `${tabel}|${id}`
    const cap = l.ambil('cap', kunciCap) ?? {}
    const nilai: Record<string, unknown> = { ...(l.ambil(tabel, id) ?? { id }) }
    for (const [kolom, isi] of Object.entries(ubahan)) {
      if (kolom === 'id' || d.cap <= (cap[kolom] ?? '')) continue
      cap[kolom] = d.cap
      if (isi === null || isi === undefined) delete nilai[kolom]
      else nilai[kolom] = isi
    }
    l.taruh('cap', kunciCap, cap)
    l.taruh(tabel, id, nilai as never)
  }
  const pesanan = (id: string, ubahan: object, dp = 0) => {
    perKolom('pesanan', id, ubahan)
    const p = l.ambil('pesanan', id)!
    p.dp = (p.dp ?? 0) + dp
    // Tambahan dari perangkat lain bisa datang sesudah pesanannya ditutup; yang belum dibayar tidak boleh ikut hilang.
    const utang = () => Object.keys(p).some((k) => k.startsWith('b:') && !p[`l:${k.slice(2)}`])
    if (p.batal || (p.selesai && !utang())) delete p.buka
    else p.buka = 1
    l.taruh('pesanan', id, p)
  }
  const petugas = (h: Harian, b: { petugas?: string; komisi?: number; total: number; pajak: number }, tanda: 1 | -1) => {
    if (!b.petugas) return
    const p = (h.petugas[b.petugas] ??= [0, 0, 0])
    p[0] += tanda
    p[1] += tanda * (b.total - b.pajak)
    p[2] += tanda * (b.komisi ?? 0)
  }

  switch (d.jenis) {
    case 'setelan': {
      const cap = l.ambil('cap', 'setelan') ?? {}
      for (const [nama, isi] of Object.entries(d.isi.ubah)) {
        if (d.cap <= (cap[nama] ?? '')) continue
        cap[nama] = d.cap
        l.taruh('setelan', nama, isi)
      }
      l.taruh('cap', 'setelan', cap)
      break
    }
    case 'pengguna':
    case 'pelanggan':
    case 'pemasok':
      perKolom(d.jenis, d.isi.id, d.isi.ubah)
      break
    case 'pesanan':
      pesanan(d.isi.id, d.isi.ubah)
      break
    case 'barang':
      for (const b of d.isi.barang) perKolom('barang', b.id, b.ubah)
      break
    case 'foto':
      l.taruh('foto', d.isi.id, d.isi.data)
      break
    case 'stok': {
      const susut = SUSUT.includes(d.isi.alasan)
      for (const b of d.isi.baris) {
        stok(b.sku, b.ubah, b.modal)
        seri(b.sku, b.seri, { keadaan: b.ubah > 0 ? 'ada' : 'keluar' })
        batch(b.sku, b.exp, b.ubah)
      }
      harian((h) => {
        if (susut) for (const b of d.isi.baris) h.susut -= b.nilai ?? 0
      })
      break
    }
    case 'terima': {
      const t = d.isi
      for (const b of t.baris) {
        stok(b.sku, b.jumlah, b.modal)
        ubah('stok', `${d.cabang}|${b.sku}`, stokKosong, (s) => {
          if (d.cap > (s.beli?.cap ?? ''))
            s.beli = { cap: d.cap, tgl: d.tgl, harga: Math.round((b.biaya * 1000) / b.jumlah), ...((t.idPemasok ?? t.pemasok) && { pemasok: t.idPemasok ?? t.pemasok }) }
        })
        seri(b.sku, b.seri, { keadaan: 'ada' })
        batch(b.sku, b.exp, b.jumlah)
      }
      harian((h) => (h.belanja += t.total))
      if (t.idPemasok)
        ubah('saldo', t.idPemasok, saldoKosong, (s) => {
          s.utang += t.utang ?? 0
          s.belanja += t.total
          s.kali++
          if (d.tgl > s.terakhir) s.terakhir = d.tgl
        })
      break
    }
    case 'pindah':
      for (const b of d.isi.baris) {
        stok(b.sku, -b.jumlah)
        stok(b.sku, b.jumlah, b.modal, d.isi.ke)
        seri(b.sku, b.seri, { keadaan: 'ada', cabang: d.isi.ke })
        batch(b.sku, b.exp, b.jumlah, d.isi.ke)
      }
      break
    case 'jual': {
      const j = d.isi
      for (const b of j.baris) {
        if (b.lacak) stok(b.sku, -dasar(b.jumlah, b.isi))
        for (const x of b.bahan ?? []) stok(x.sku, -x.jumlah)
        seri(b.sku, b.seri, { keadaan: 'terjual', jual: d.id, nomor: j.nomor, ...(j.pelanggan && { pelanggan: j.pelanggan }), ...(b.garansi && { garansi: b.garansi }) })
      }
      harian((h) => {
        h.jual++
        h.kotor += j.kotor
        h.potongan += j.potongan
        h.layanan += j.layanan
        h.pajak += j.pajak
        h.bulat += j.bulat
        h.total += j.total
        tambahMetode(h.bayar, j.bayar)
        const jam = (h.jam[jamKe(d.waktu, d.zona)] ??= [0, 0])
        jam[0]++
        jam[1] += j.total
        const k = (h.kasir[d.pengguna] ??= kinerjaKosong())
        k.jual++
        k.total += j.total
        k.potongan += j.potongan
        for (const b of j.baris) {
          const a = (h.barang[b.sku] ??= [0, 0, 0])
          a[0] += dasar(b.jumlah, b.isi)
          a[1] += b.total - b.pajak
          a[2] += b.modal
          h.modal += b.modal
          petugas(h, b, 1)
        }
      })
      shift(j.shift, (s) => {
        s.jual++
        s.total += j.total
        s.potongan += j.potongan
        tambahMetode(s.bayar, j.bayar)
      })
      if (j.pelanggan)
        ubah('saldo', j.pelanggan, saldoKosong, (s) => {
          for (const b of j.bayar) if (b.metode === 'kasbon') s.utang += b.nilai
          s.belanja += j.total
          s.kali++
          s.poin += (j.poin?.dapat ?? 0) - (j.poin?.pakai ?? 0)
          if (d.tgl > s.terakhir) s.terakhir = d.tgl
        })
      if (j.pesanan) {
        const dp = j.bayar.reduce((t, b) => t + (b.metode === 'dp' ? b.nilai : 0), 0)
        const lunas = Object.fromEntries(j.baris.flatMap((b) => (b.dari ? [[`l:${b.dari}`, d.id]] : [])))
        pesanan(j.pesanan, { ...lunas, ...(j.tuntas && { selesai: d.waktu }) }, -dp)
      }
      break
    }
    case 'retur': {
      const r = d.isi
      for (const b of r.baris) {
        if (b.masukStok) stok(b.sku, dasar(b.jumlah, b.isi))
        for (const x of b.bahan ?? []) stok(x.sku, x.jumlah)
        seri(b.sku, b.seri, { keadaan: b.masukStok ? 'ada' : 'keluar' })
      }
      ubah('jual', r.jual, statusKosong, (s) => {
        for (const b of r.baris) s.retur[b.i] = (s.retur[b.i] ?? 0) + b.jumlah
        s.nilai += r.total
        s.kali++
        s.batal ||= r.batal
      })
      harian((h) => {
        if (r.batal) h.batal++
        else h.retur++
        h.nilaiRetur += r.total
        tambahMetode(h.bayar, r.kembali, -1)
        const k = (h.kasir[d.pengguna] ??= kinerjaKosong())
        if (r.batal) k.batal++, (k.nilaiBatal += r.total)
        else k.retur++, (k.nilaiRetur += r.total)
        for (const b of r.baris) {
          const a = (h.barang[b.sku] ??= [0, 0, 0])
          a[0] -= dasar(b.jumlah, b.isi)
          a[1] -= b.total - b.pajak
          a[2] -= b.modal
          h.pajakRetur += b.pajak
          h.modalRetur += b.modal
          petugas(h, b, -1)
        }
      })
      shift(r.shift, (s) => {
        if (r.batal) s.batal++
        else s.retur++
        s.nilaiRetur += r.total
        tambahMetode(s.bayar, r.kembali, -1)
      })
      if (r.pelanggan)
        ubah('saldo', r.pelanggan, saldoKosong, (s) => {
          for (const b of r.kembali) if (b.metode === 'kasbon') s.utang -= b.nilai
          s.belanja -= r.total
          s.poin += (r.poin?.pakai ?? 0) - (r.poin?.dapat ?? 0)
          if (r.batal) s.kali--
        })
      // Struknya batal: pesanannya kembali belum dibayar.
      if (r.pesanan && r.batal)
        pesanan(
          r.pesanan,
          { selesai: null, ...Object.fromEntries((r.lepas ?? []).map((k) => [`l:${k}`, null])) },
          r.kembali.reduce((t, b) => t + (b.metode === 'dp' ? b.nilai : 0), 0),
        )
      break
    }
    case 'shift.buka':
      shift(d.isi.shift, (s) => {
        s.cabang = d.cabang
        s.perangkat = d.perangkat
        s.pengguna = d.pengguna
        s.tgl = d.tgl
        s.buka = d.waktu
        s.kasAwal = d.isi.kasAwal
      })
      break
    case 'shift.tutup':
      shift(d.isi.shift, (s) => {
        if (d.cap > (s.tutup?.cap ?? ''))
          s.tutup = { cap: d.cap, waktu: d.waktu, pengguna: d.pengguna, hitung: d.isi.hitung, sistem: d.isi.sistem }
      })
      break
    case 'kas': {
      const { nilai, kategori = 'lain', metode = 'tunai' } = d.isi
      const catat = (x: { kasMasuk: number; kasKeluar: number }) => {
        if (nilai > 0) x.kasMasuk += nilai
        else x.kasKeluar -= nilai
      }
      harian((h) => {
        catat(h)
        h.kas[kategori] = (h.kas[kategori] ?? 0) + nilai
      })
      if (metode === 'tunai') shift(d.isi.shift, catat)
      break
    }
    case 'utang':
      harian((h) => tambahMetode(h.utangDibayar, [d.isi]))
      shift(d.isi.shift, (s) => tambahMetode(s.utangDibayar, [d.isi]))
      ubah('saldo', d.isi.pemasok, saldoKosong, (s) => (s.utang -= d.isi.nilai))
      break
    case 'dp':
      harian((h) => tambahMetode(h.dp, [d.isi]))
      shift(d.isi.shift, (s) => tambahMetode(s.dp, [d.isi]))
      pesanan(d.isi.pesanan, {}, d.isi.nilai)
      break
    case 'kasbon':
      harian((h) => tambahMetode(h.kasbonDibayar, [d.isi]))
      shift(d.isi.shift, (s) => tambahMetode(s.kasbonDibayar, [d.isi]))
      ubah('saldo', d.isi.pelanggan, saldoKosong, (s) => (s.utang -= d.isi.nilai))
      break
    case 'cetak':
      ubah('jual', d.isi.jual, statusKosong, (s) => s.cetak++)
  }
}

/** Uang yang seharusnya ada di laci. */
export const uangLaci = (s: Shift) =>
  s.kasAwal + (s.bayar.tunai ?? 0) + (s.kasbonDibayar.tunai ?? 0) + (s.dp.tunai ?? 0) - (s.utangDibayar.tunai ?? 0) + s.kasMasuk - s.kasKeluar
