/** Susunan struk sebagai baris netral, lalu jadi teks atau pesan WhatsApp. Bentuk untuk printer ada di cetakan.ts. */
import type { Dokumen, Metode, PerMetode, Setelan, Shift } from './jenis.ts'
import { pukul, tanggal, tulisTanggal } from './jam.ts'
import { uangLaci } from './proyeksi.ts'
import { angka, jumlah, rp } from './uang.ts'

export type BarisCetak =
  | { teks: string; kanan?: string; tengah?: boolean; tebal?: boolean; besar?: boolean }
  | { garis: true }
  | { qr: string }
  | { kosong: true }

export interface KeteranganStruk {
  setelan: Setelan
  kasir: string
  pelanggan?: string
  sisaUtang?: number
  salinan?: boolean
  batal?: boolean
  /** Poin pelanggan sesudah belanja ini. */
  sisaPoin?: number
  /** Nama petugas menurut idnya. */
  petugas?: (id: string) => string
}

export const kolomCetak = (lebar: 58 | 80) => (lebar === 80 ? 48 : 32)

const NAMA_METODE: Record<Metode, string> = {
  tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer', kartu: 'Kartu', kasbon: 'Kasbon', dp: 'Uang muka', poin: 'Poin',
}
export const garis: BarisCetak = { garis: true }

/** Minus ASCII, supaya sama di layar dan di printer. */
export const nilai = (n: number) => (n < 0 ? '-' : '') + angka(Math.abs(n))
export const duit = (n: number) => (n < 0 ? '-' : '') + rp(Math.abs(n))
export const kiriKanan = (teks: string, kanan: string): BarisCetak => ({ teks, kanan })
const banyakBaris = (teks: string): BarisCetak[] =>
  teks.trim() ? teks.trim().split(/\r?\n/).map((t) => ({ teks: t, tengah: true })) : []

/** "22 Des 2026 14.05" menurut zona tempat dokumennya dibuat. */
function waktuDokumen(d: { waktu: number; zona: number }): string {
  const iso = new Date(d.waktu + d.zona * 60_000).toISOString()
  return `${tulisTanggal(iso.slice(0, 10))} ${iso.slice(11, 16).replace(':', '.')}`
}

export function kepalaToko(s: Setelan, salinan?: boolean, batal?: boolean): BarisCetak[] {
  const tanda = (teks: string): BarisCetak => ({ teks, tengah: true, tebal: true })
  return [
    ...(batal ? [tanda('DIBATALKAN')] : []),
    ...(salinan ? [tanda('SALINAN')] : []),
    { teks: s.nama, tengah: true, tebal: true, besar: true },
    ...banyakBaris(s.alamat),
    ...banyakBaris(s.telepon),
    ...banyakBaris(s.struk.kepala),
  ]
}

export function susunStruk(d: Dokumen<'jual'>, k: KeteranganStruk): BarisCetak[] {
  const j = d.isi
  const namaPajak = k.setelan.pajak.nama
  const hasil: BarisCetak[] = [
    ...kepalaToko(k.setelan, k.salinan, k.batal),
    garis,
    kiriKanan(j.nomor, waktuDokumen(d)),
    { teks: `Kasir: ${k.kasir}` },
    ...(k.pelanggan ? [{ teks: `Pelanggan: ${k.pelanggan}` }] : []),
    ...(j.nota ? [{ teks: `Pesanan: ${j.nota}` }] : []),
    ...(j.meja ? [{ teks: `Meja: ${j.meja}` }] : []),
    ...(j.antrean ? [{ teks: `Antrean ${j.antrean}`, tengah: true, tebal: true, besar: true }] : []),
    garis,
  ]
  for (const b of j.baris) {
    hasil.push({ teks: b.nama }, kiriKanan(`${jumlah(b.jumlah)} ${b.satuan} x ${nilai(b.harga)}`, nilai(b.kotor)))
    for (const p of b.pilihan ?? []) hasil.push({ teks: `  ${p}` })
    for (const s of b.seri ?? []) hasil.push({ teks: `  No. seri ${s}` })
    if (b.garansi) hasil.push({ teks: `  Garansi sampai ${tulisTanggal(b.garansi)}` })
    if (b.petugas && k.petugas) hasil.push({ teks: `  Dikerjakan ${k.petugas(b.petugas)}` })
    if (b.catatan) hasil.push({ teks: `  ${b.catatan}` })
    if (b.potongan > 0) hasil.push(kiriKanan(`  ${b.promo ?? 'Potongan'}`, nilai(-b.potongan)))
  }
  hasil.push(garis)
  const subtotal = j.baris.reduce((t, b) => t + b.kotor - b.potongan, 0)
  const potonganStruk = j.baris.reduce((t, b) => t + b.bagi, 0)
  if (subtotal !== j.total) hasil.push(kiriKanan('Subtotal', nilai(subtotal)))
  if (potonganStruk) hasil.push(kiriKanan(j.promo ?? 'Potongan', nilai(-potonganStruk)))
  if (j.layanan) hasil.push(kiriKanan('Layanan', nilai(j.layanan)))
  if (j.pajak && !j.pajakTermasuk) hasil.push(kiriKanan(namaPajak, nilai(j.pajak)))
  if (j.bulat) hasil.push(kiriKanan('Pembulatan', nilai(j.bulat)))
  hasil.push({ teks: 'TOTAL', kanan: duit(j.total), tebal: true, besar: true })
  if (j.pajak && j.pajakTermasuk) hasil.push(kiriKanan(`Sudah termasuk ${namaPajak}`, nilai(j.pajak)))
  for (const b of j.bayar) hasil.push(kiriKanan(NAMA_METODE[b.metode], nilai(b.nilai)))
  if (j.diterima !== undefined) hasil.push(kiriKanan('Diterima', nilai(j.diterima)), kiriKanan('Kembali', nilai(kembalian(d))))
  if (k.sisaUtang !== undefined && j.bayar.some((b) => b.metode === 'kasbon'))
    hasil.push(kiriKanan('Sisa utang', nilai(k.sisaUtang)))
  if (j.poin?.dapat) hasil.push(kiriKanan('Poin didapat', nilai(j.poin.dapat)))
  if (j.poin && k.sisaPoin !== undefined) hasil.push(kiriKanan('Poin sekarang', nilai(k.sisaPoin)))
  const kaki = banyakBaris(k.setelan.struk.kaki)
  if (kaki.length) hasil.push(garis, ...kaki)
  return hasil
}

/** Uang yang disodorkan hanya untuk bagian tunai. 0 kalau tidak ada uang yang disodorkan. */
export const kembalian = (d: Dokumen<'jual'>) =>
  d.isi.diterima === undefined ? 0 : d.isi.diterima - d.isi.bayar.reduce((t, b) => t + (b.metode === 'tunai' ? b.nilai : 0), 0)

export function susunRetur(d: Dokumen<'retur'>, k: KeteranganStruk): BarisCetak[] {
  const r = d.isi
  const hasil: BarisCetak[] = [
    ...kepalaToko(k.setelan, k.salinan),
    garis,
    { teks: r.batal ? 'PEMBATALAN' : 'RETUR', tengah: true, tebal: true },
    kiriKanan(r.nomor, waktuDokumen(d)),
    { teks: `Struk asal: ${r.nomorJual}` },
    { teks: `Kasir: ${k.kasir}` },
    ...(k.pelanggan ? [{ teks: `Pelanggan: ${k.pelanggan}` }] : []),
    garis,
  ]
  for (const b of r.baris) hasil.push({ teks: b.nama }, kiriKanan(`  ${jumlah(b.jumlah)}`, nilai(b.total)))
  hasil.push(garis)
  if (r.bulat) hasil.push(kiriKanan('Pembulatan', nilai(r.bulat)))
  hasil.push({ teks: 'TOTAL', kanan: duit(r.total), tebal: true, besar: true }, { teks: `Alasan: ${r.alasan}` })
  for (const b of r.kembali)
    hasil.push(kiriKanan(b.metode === 'kasbon' ? 'Potong utang' : `Kembali ${NAMA_METODE[b.metode]}`, nilai(b.nilai)))
  if (k.sisaUtang !== undefined && r.kembali.some((b) => b.metode === 'kasbon'))
    hasil.push(kiriKanan('Sisa utang', nilai(k.sisaUtang)))
  return hasil
}

export const saat = (w: number) => `${tulisTanggal(tanggal(w))} ${pukul(w)}`

export function susunShift(s: Shift, k: { setelan: Setelan; pembuka: string; penutup: string }): BarisCetak[] {
  const perMetode = (judul: string, isi: PerMetode): BarisCetak[] => {
    const ada = (Object.keys(NAMA_METODE) as Metode[]).filter((m) => isi[m])
    return ada.length ? [{ teks: judul, tebal: true }, ...ada.map((m) => kiriKanan(`  ${NAMA_METODE[m]}`, nilai(isi[m]!)))] : []
  }
  const sistem = uangLaci(s)
  return [
    { teks: k.setelan.nama, tengah: true, tebal: true },
    { teks: 'TUTUP SHIFT', tengah: true, tebal: true },
    garis,
    kiriKanan('Buka', saat(s.buka)),
    ...(s.tutup ? [kiriKanan('Tutup', saat(s.tutup.waktu))] : []),
    kiriKanan('Dibuka oleh', k.pembuka),
    kiriKanan('Ditutup oleh', k.penutup),
    garis,
    kiriKanan('Transaksi', String(s.jual)),
    ...perMetode('Penjualan', s.bayar),
    ...perMetode('Kasbon dibayar', s.kasbonDibayar),
    ...perMetode('Uang muka', s.dp),
    ...perMetode('Bayar pemasok', s.utangDibayar),
    kiriKanan('Kas masuk', nilai(s.kasMasuk)),
    kiriKanan('Kas keluar', nilai(s.kasKeluar)),
    kiriKanan(`Retur (${s.retur + s.batal})`, nilai(s.nilaiRetur)),
    garis,
    kiriKanan('Kas awal', nilai(s.kasAwal)),
    kiriKanan('Uang laci menurut sistem', nilai(sistem)),
    ...(s.tutup
      ? [kiriKanan('Hasil hitung', nilai(s.tutup.hitung)), { teks: 'Selisih', kanan: nilai(s.tutup.hitung - sistem), tebal: true }]
      : []),
  ]
}

const potongPaksa = (teks: string, lebar: number) =>
  Array.from({ length: Math.ceil(teks.length / lebar) }, (_, i) => teks.slice(i * lebar, (i + 1) * lebar))

/** Bungkus per kata; inden di awal teks dipertahankan di baris lanjutannya. */
function bungkus(teks: string, kolom: number): string[] {
  return teks.split(/\r?\n/).flatMap((t) => {
    const inden = /^ */.exec(t)![0].slice(0, kolom - 1)
    const lebar = kolom - inden.length
    const hasil: string[] = []
    let kini = ''
    for (const kata of t.split(/\s+/).filter(Boolean)) {
      if (kini && kini.length + 1 + kata.length <= lebar) {
        kini += ' ' + kata
        continue
      }
      if (kini) hasil.push(kini)
      const potongan = potongPaksa(kata, lebar)
      kini = potongan.pop()!
      hasil.push(...potongan)
    }
    hasil.push(kini)
    return hasil.map((h) => (h ? inden + h : ''))
  })
}

export function keTeks(baris: BarisCetak[], kolom: number): string[] {
  return baris.flatMap((b) => {
    if ('garis' in b) return ['-'.repeat(kolom)]
    if ('kosong' in b) return ['']
    if ('qr' in b) return bungkus(b.qr, kolom)
    const kiri = bungkus(b.teks, kolom)
    if (b.kanan === undefined) return b.tengah ? kiri.map((t) => ' '.repeat(Math.floor((kolom - t.length) / 2)) + t) : kiri
    const kanan = potongPaksa(b.kanan, kolom)
    const ujung = kanan.shift() ?? ''
    let akhir = kiri.pop()!
    if (akhir && akhir.length + 1 + ujung.length > kolom) kiri.push(akhir), (akhir = '')
    return [...kiri, akhir + ' '.repeat(kolom - akhir.length - ujung.length) + ujung, ...kanan]
  })
}

export function keWhatsapp(d: Dokumen<'jual'>, k: KeteranganStruk): string {
  const j = d.isi
  const hasil = [
    ...(k.batal ? ['*DIBATALKAN*'] : []),
    `*${k.setelan.nama}*`,
    `${j.nomor}, ${waktuDokumen(d)}`,
    '',
    ...j.baris.map((b) => `${jumlah(b.jumlah)}x ${b.nama}  ${duit(b.kotor)}`),
    '',
    ...(j.potongan ? [`Potongan ${duit(-j.potongan)}`] : []),
    `*Total ${duit(j.total)}*`,
    ...j.bayar.map((b) =>
      `${NAMA_METODE[b.metode]} ${duit(b.metode === 'tunai' && j.diterima !== undefined ? j.diterima : b.nilai)}`),
    ...(j.diterima !== undefined ? [`Kembali ${duit(kembalian(d))}`] : []),
    ...(k.sisaUtang !== undefined && j.bayar.some((b) => b.metode === 'kasbon') ? [`Sisa utang ${duit(k.sisaUtang)}`] : []),
    ...(k.setelan.struk.kaki.trim() ? ['', k.setelan.struk.kaki.trim()] : []),
  ]
  return hasil.join('\n')
}
