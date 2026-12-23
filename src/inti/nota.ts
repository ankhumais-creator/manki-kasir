/** Nota titipan, tagihan meja, dan tiket dapur. */
import type { IsiJual, Setelan } from './jenis.ts'
import { pukul } from './jam.ts'
import { duit, garis, kepalaToko, kiriKanan, nilai, saat, type BarisCetak } from './struk.ts'
import { jumlah } from './uang.ts'

export interface NotaPesanan {
  setelan: Setelan
  /** Terisi untuk pesanan meja dan antrean: yang dicetak tagihan sementara, bukan nota titipan. */
  judul?: string
  nomor: string
  waktu: number
  kasir: string
  nama?: string
  telepon?: string
  janji?: number
  catatan?: string
  hitungan: Pick<IsiJual, 'baris' | 'total'>
  dp: number
  lunas: boolean
}
/** Nota untuk yang dititipkan dan dikerjakan dulu (cucian, cetakan, servis), atau tagihan meja sebelum dibayar. */
export function susunPesanan(n: NotaPesanan): BarisCetak[] {
  const { baris, total } = n.hitungan
  return [
    ...kepalaToko(n.setelan),
    garis,
    { teks: n.judul ?? n.nomor, tengah: true, tebal: true, besar: true },
    kiriKanan(n.judul ? 'Dibuat' : 'Diterima', saat(n.waktu)),
    ...(n.janji ? [kiriKanan('Selesai', saat(n.janji))] : []),
    { teks: `${n.judul ? 'Dilayani' : 'Penerima'}: ${n.kasir}` },
    ...(n.nama ? [{ teks: `Nama: ${n.nama}`, tebal: true }] : []),
    ...(n.telepon ? [{ teks: `Telepon: ${n.telepon}` }] : []),
    garis,
    ...baris.flatMap((b): BarisCetak[] => [
      { teks: b.nama },
      kiriKanan(`${jumlah(b.jumlah)} ${b.satuan} x ${nilai(b.harga)}`, nilai(b.kotor - b.potongan)),
      ...(b.pilihan ?? []).map((p) => ({ teks: `  ${p}` })),
      ...(b.catatan ? [{ teks: `  ${b.catatan}` }] : []),
    ]),
    ...(n.catatan ? [garis, { teks: n.catatan }] : []),
    garis,
    { teks: 'TOTAL', kanan: duit(total), tebal: true, besar: true },
    ...(n.lunas ? [{ teks: 'LUNAS', tengah: true, tebal: true }] : n.dp ? [kiriKanan('Uang muka', nilai(n.dp)), { teks: 'Sisa', kanan: duit(total - n.dp), tebal: true }] : []),
    { teks: n.judul ? 'Ini tagihan, belum dibayar' : 'Bawa nota ini saat mengambil', tengah: true },
  ]
}

export interface Tiket {
  /** "Dapur", "Bar" */
  stasiun: string
  /** "Meja 4", "Antrean 12" */
  judul: string
  waktu: number
  oleh: string
  baris: { nama: string; jumlah: number; pilihan?: string[]; catatan?: string; batal?: boolean }[]
}
/** Tiket dapur: besar dan tanpa harga, supaya terbaca dari jauh. */
export const susunTiket = (t: Tiket): BarisCetak[] => [
  { teks: t.judul, kanan: pukul(t.waktu), tebal: true, besar: true },
  { teks: `${t.stasiun}, ${t.oleh}` },
  garis,
  ...t.baris.flatMap((b): BarisCetak[] => [
    { teks: `${b.batal ? 'BATAL ' : ''}${jumlah(b.jumlah)} ${b.nama}`, tebal: true, besar: true },
    ...(b.pilihan ?? []).map((p) => ({ teks: `   ${p}` })),
    ...(b.catatan ? [{ teks: `   ${b.catatan}`, tebal: true }] : []),
  ]),
]

/** Nota titipan untuk dikirim ke pemiliknya. */
export function notaWhatsapp(n: NotaPesanan): string {
  const { baris, total } = n.hitungan
  return [
    `*${n.setelan.nama}*`,
    `Nota ${n.nomor}, ${saat(n.waktu)}`,
    ...(n.nama ? [`Atas nama ${n.nama}`] : []),
    '',
    ...baris.map((b) => `${jumlah(b.jumlah)} ${b.satuan} ${b.nama}  ${duit(b.kotor - b.potongan)}`),
    '',
    `*Total ${duit(total)}*`,
    ...(n.lunas ? ['Lunas'] : n.dp ? [`Uang muka ${duit(n.dp)}`, `Sisa ${duit(total - n.dp)}`] : []),
    ...(n.janji ? ['', `Perkiraan selesai ${saat(n.janji)}`] : []),
    ...(n.catatan ? [n.catatan] : []),
  ].join('\n')
}

export const siapWhatsapp = (n: NotaPesanan, sisa: number) =>
  [
    `Halo${n.nama ? ` ${n.nama}` : ''}, pesanan ${n.nomor} di ${n.setelan.nama} sudah siap diambil.`,
    ...(sisa ? [`Sisa pembayarannya ${duit(sisa)}.`] : []),
    'Terima kasih.',
  ].join(' ')
