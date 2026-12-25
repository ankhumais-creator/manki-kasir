/** Susunan struk sebagai baris netral, lalu jadi teks atau pesan WhatsApp. Bentuk untuk printer ada di cetakan.ts. */
import { t } from './bahasa.ts'
import type { Dokumen, Metode, PerMetode, Setelan, Shift } from './jenis.ts'
import { pukul, tanggal, tulisTanggal } from './jam.ts'
import { uangLaci } from './proyeksi.ts'
import { angka, jumlah, rp, denganSatuan } from './uang.ts'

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
  tunai: t('Tunai', 'Cash'), qris: 'QRIS', transfer: 'Transfer', kartu: t('Kartu', 'Card'), kasbon: t('Kasbon', 'Tab'), dp: t('Uang muka', 'Deposit'), poin: t('Poin', 'Points'),
}
export const garis: BarisCetak = { garis: true }

/** Minus ASCII, supaya sama di layar dan di printer. */
export const nilai = (n: number) => (n < 0 ? '-' : '') + angka(Math.abs(n))
export const duit = (n: number) => (n < 0 ? '-' : '') + rp(Math.abs(n))
export const kiriKanan = (teks: string, kanan: string): BarisCetak => ({ teks, kanan })
const banyakBaris = (teks: string): BarisCetak[] =>
  teks.trim() ? teks.trim().split(/\r?\n/).map((t) => ({ teks: t, tengah: true })) : []

/** "22 Des 2026 14.05" ("22 Dec 2026 14:05") menurut zona tempat dokumennya dibuat. */
function waktuDokumen(d: { waktu: number; zona: number }): string {
  const iso = new Date(d.waktu + d.zona * 60_000).toISOString()
  return `${tulisTanggal(iso.slice(0, 10))} ${iso.slice(11, 16).replace(':', t('.', ':'))}`
}

export function kepalaToko(s: Setelan, salinan?: boolean, batal?: boolean): BarisCetak[] {
  const tanda = (teks: string): BarisCetak => ({ teks, tengah: true, tebal: true })
  return [
    ...(batal ? [tanda(t('DIBATALKAN', 'VOIDED'))] : []),
    ...(salinan ? [tanda(t('SALINAN', 'COPY'))] : []),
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
    { teks: t(`Kasir: ${k.kasir}`, `Cashier: ${k.kasir}`) },
    ...(k.pelanggan ? [{ teks: t(`Pelanggan: ${k.pelanggan}`, `Customer: ${k.pelanggan}`) }] : []),
    ...(j.nota ? [{ teks: t(`Pesanan: ${j.nota}`, `Order: ${j.nota}`) }] : []),
    ...(j.meja ? [{ teks: t(`Meja: ${j.meja}`, `Table: ${j.meja}`) }] : []),
    ...(j.antrean ? [{ teks: t(`Antrean ${j.antrean}`, `Queue ${j.antrean}`), tengah: true, tebal: true, besar: true }] : []),
    garis,
  ]
  for (const b of j.baris) {
    hasil.push({ teks: b.nama }, kiriKanan(`${denganSatuan(b.jumlah, b.satuan)} x ${nilai(b.harga)}`, nilai(b.kotor)))
    for (const p of b.pilihan ?? []) hasil.push({ teks: `  ${p}` })
    for (const s of b.seri ?? []) hasil.push({ teks: t(`  No. seri ${s}`, `  Serial no. ${s}`) })
    if (b.garansi) hasil.push({ teks: t(`  Garansi sampai ${tulisTanggal(b.garansi)}`, `  Warranty until ${tulisTanggal(b.garansi)}`) })
    if (b.petugas && k.petugas) hasil.push({ teks: t(`  Dikerjakan ${k.petugas(b.petugas)}`, `  Done by ${k.petugas(b.petugas)}`) })
    if (b.catatan) hasil.push({ teks: `  ${b.catatan}` })
    if (b.potongan > 0) hasil.push(kiriKanan(`  ${b.promo ?? t('Potongan', 'Discount')}`, nilai(-b.potongan)))
  }
  hasil.push(garis)
  const subtotal = j.baris.reduce((t, b) => t + b.kotor - b.potongan, 0)
  const potonganStruk = j.baris.reduce((t, b) => t + b.bagi, 0)
  if (subtotal !== j.total) hasil.push(kiriKanan('Subtotal', nilai(subtotal)))
  if (potonganStruk) hasil.push(kiriKanan(j.promo ?? t('Potongan', 'Discount'), nilai(-potonganStruk)))
  if (j.layanan) hasil.push(kiriKanan(t('Biaya layanan', 'Service charge'), nilai(j.layanan)))
  if (j.pajak && !j.pajakTermasuk) hasil.push(kiriKanan(namaPajak, nilai(j.pajak)))
  if (j.bulat) hasil.push(kiriKanan(t('Pembulatan', 'Rounding'), nilai(j.bulat)))
  hasil.push({ teks: 'TOTAL', kanan: duit(j.total), tebal: true, besar: true })
  if (j.pajak && j.pajakTermasuk) hasil.push(kiriKanan(t(`Sudah termasuk ${namaPajak}`, `Includes ${namaPajak}`), nilai(j.pajak)))
  for (const b of j.bayar) hasil.push(kiriKanan(NAMA_METODE[b.metode], nilai(b.nilai)))
  if (j.diterima !== undefined) hasil.push(kiriKanan(t('Diterima', 'Received'), nilai(j.diterima)), kiriKanan(t('Kembali', 'Change'), nilai(kembalian(d))))
  if (k.sisaUtang !== undefined && j.bayar.some((b) => b.metode === 'kasbon'))
    hasil.push(kiriKanan(t('Sisa utang', 'Tab balance'), nilai(k.sisaUtang)))
  if (j.poin?.dapat) hasil.push(kiriKanan(t('Poin didapat', 'Points earned'), nilai(j.poin.dapat)))
  if (j.poin && k.sisaPoin !== undefined) hasil.push(kiriKanan(t('Poin sekarang', 'Points balance'), nilai(k.sisaPoin)))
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
    { teks: r.batal ? t('PEMBATALAN', 'VOID') : t('RETUR', 'RETURN'), tengah: true, tebal: true },
    kiriKanan(r.nomor, waktuDokumen(d)),
    { teks: t(`Struk asal: ${r.nomorJual}`, `Original receipt: ${r.nomorJual}`) },
    { teks: t(`Kasir: ${k.kasir}`, `Cashier: ${k.kasir}`) },
    ...(k.pelanggan ? [{ teks: t(`Pelanggan: ${k.pelanggan}`, `Customer: ${k.pelanggan}`) }] : []),
    garis,
  ]
  for (const b of r.baris) hasil.push({ teks: b.nama }, kiriKanan(`  ${jumlah(b.jumlah)}`, nilai(b.total)))
  hasil.push(garis)
  if (r.bulat) hasil.push(kiriKanan(t('Pembulatan', 'Rounding'), nilai(r.bulat)))
  hasil.push({ teks: 'TOTAL', kanan: duit(r.total), tebal: true, besar: true }, { teks: t(`Alasan: ${r.alasan}`, `Reason: ${r.alasan}`) })
  for (const b of r.kembali)
    hasil.push(kiriKanan(b.metode === 'kasbon' ? t('Potong utang', 'Tab credit') : t(`Kembali ${NAMA_METODE[b.metode]}`, `${NAMA_METODE[b.metode]} refund`), nilai(b.nilai)))
  if (k.sisaUtang !== undefined && r.kembali.some((b) => b.metode === 'kasbon'))
    hasil.push(kiriKanan(t('Sisa utang', 'Tab balance'), nilai(k.sisaUtang)))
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
    { teks: t('TUTUP SHIFT', 'SHIFT CLOSED'), tengah: true, tebal: true },
    garis,
    kiriKanan(t('Buka', 'Opened'), saat(s.buka)),
    ...(s.tutup ? [kiriKanan(t('Tutup', 'Closed'), saat(s.tutup.waktu))] : []),
    kiriKanan(t('Dibuka oleh', 'Opened by'), k.pembuka),
    kiriKanan(t('Ditutup oleh', 'Closed by'), k.penutup),
    garis,
    kiriKanan(t('Transaksi', 'Transactions'), String(s.jual)),
    ...perMetode(t('Penjualan', 'Sales'), s.bayar),
    ...perMetode(t('Kasbon dibayar', 'Tab payments'), s.kasbonDibayar),
    ...perMetode(t('Uang muka', 'Deposits'), s.dp),
    ...perMetode(t('Bayar pemasok', 'Supplier payments'), s.utangDibayar),
    kiriKanan(t('Kas masuk', 'Cash in'), nilai(s.kasMasuk)),
    kiriKanan(t('Kas keluar', 'Cash out'), nilai(s.kasKeluar)),
    kiriKanan(t(`Retur (${s.retur + s.batal})`, `Returns (${s.retur + s.batal})`), nilai(s.nilaiRetur)),
    garis,
    kiriKanan(t('Kas awal', 'Starting cash'), nilai(s.kasAwal)),
    kiriKanan(t('Hitungan sistem', 'Expected in drawer'), nilai(sistem)),
    ...(s.tutup
      ? [kiriKanan(t('Hasil hitung', 'Counted'), nilai(s.tutup.hitung)), { teks: t('Selisih', 'Difference'), kanan: nilai(s.tutup.hitung - sistem), tebal: true }]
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
    ...(k.batal ? [t('*DIBATALKAN*', '*VOIDED*')] : []),
    `*${k.setelan.nama}*`,
    `${j.nomor}, ${waktuDokumen(d)}`,
    '',
    ...j.baris.map((b) => `${jumlah(b.jumlah)}x ${b.nama}  ${duit(b.kotor)}`),
    '',
    ...(j.potongan ? [t(`Potongan ${duit(-j.potongan)}`, `Discount ${duit(-j.potongan)}`)] : []),
    `*Total ${duit(j.total)}*`,
    ...j.bayar.map((b) =>
      `${NAMA_METODE[b.metode]} ${duit(b.metode === 'tunai' && j.diterima !== undefined ? j.diterima : b.nilai)}`),
    ...(j.diterima !== undefined ? [t(`Kembali ${duit(kembalian(d))}`, `Change ${duit(kembalian(d))}`)] : []),
    ...(k.sisaUtang !== undefined && j.bayar.some((b) => b.metode === 'kasbon') ? [t(`Sisa utang ${duit(k.sisaUtang)}`, `Tab balance ${duit(k.sisaUtang)}`)] : []),
    ...(k.setelan.struk.kaki.trim() ? ['', k.setelan.struk.kaki.trim()] : []),
  ]
  return hasil.join('\n')
}
