/** Nota titipan, tagihan meja, dan tiket dapur. */
import { t } from './bahasa.ts'
import type { IsiJual, Setelan } from './jenis.ts'
import { pukul } from './jam.ts'
import { duit, garis, kepalaToko, kiriKanan, nilai, saat, type BarisCetak } from './struk.ts'
import { jumlah, denganSatuan } from './uang.ts'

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
    kiriKanan(n.judul ? t('Dibuat', 'Created') : t('Diterima', 'Received'), saat(n.waktu)),
    ...(n.janji ? [kiriKanan(t('Selesai', 'Due'), saat(n.janji))] : []),
    { teks: `${n.judul ? t('Dilayani', 'Served by') : t('Penerima', 'Received by')}: ${n.kasir}` },
    ...(n.nama ? [{ teks: t(`Nama: ${n.nama}`, `Name: ${n.nama}`), tebal: true }] : []),
    ...(n.telepon ? [{ teks: t(`Telepon: ${n.telepon}`, `Phone: ${n.telepon}`) }] : []),
    garis,
    ...baris.flatMap((b): BarisCetak[] => [
      { teks: b.nama },
      kiriKanan(`${denganSatuan(b.jumlah, b.satuan)} x ${nilai(b.harga)}`, nilai(b.kotor - b.potongan)),
      ...(b.pilihan ?? []).map((p) => ({ teks: `  ${p}` })),
      ...(b.catatan ? [{ teks: `  ${b.catatan}` }] : []),
    ]),
    ...(n.catatan ? [garis, { teks: n.catatan }] : []),
    garis,
    { teks: 'TOTAL', kanan: duit(total), tebal: true, besar: true },
    ...(n.lunas ? [{ teks: t('LUNAS', 'PAID'), tengah: true, tebal: true }] : n.dp ? [kiriKanan(t('Uang muka', 'Deposit'), nilai(n.dp)), { teks: t('Sisa', 'Balance due'), kanan: duit(total - n.dp), tebal: true }] : []),
    { teks: n.judul ? t('Ini tagihan, belum dibayar', 'This is a bill. Not paid yet') : t('Bawa nota ini saat pengambilan', 'Bring this invoice for pickup'), tengah: true },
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
export const susunTiket = (tiket: Tiket): BarisCetak[] => [
  { teks: tiket.judul, kanan: pukul(tiket.waktu), tebal: true, besar: true },
  { teks: `${tiket.stasiun}, ${tiket.oleh}` },
  garis,
  ...tiket.baris.flatMap((b): BarisCetak[] => [
    { teks: `${b.batal ? t('BATAL ', 'CANCEL ') : ''}${jumlah(b.jumlah)} ${b.nama}`, tebal: true, besar: true },
    ...(b.pilihan ?? []).map((p) => ({ teks: `   ${p}` })),
    ...(b.catatan ? [{ teks: `   ${b.catatan}`, tebal: true }] : []),
  ]),
]

/** Nota titipan untuk dikirim ke pemiliknya. */
export function notaWhatsapp(n: NotaPesanan): string {
  const { baris, total } = n.hitungan
  return [
    `*${n.setelan.nama}*`,
    t(`Nota ${n.nomor}, ${saat(n.waktu)}`, `Invoice ${n.nomor}, ${saat(n.waktu)}`),
    ...(n.nama ? [t(`Atas nama ${n.nama}`, `For ${n.nama}`)] : []),
    '',
    ...baris.map((b) => `${denganSatuan(b.jumlah, b.satuan)} ${b.nama}  ${duit(b.kotor - b.potongan)}`),
    '',
    `*Total ${duit(total)}*`,
    ...(n.lunas ? [t('Lunas', 'Paid')] : n.dp ? [t(`Uang muka ${duit(n.dp)}`, `Deposit ${duit(n.dp)}`), t(`Sisa ${duit(total - n.dp)}`, `Balance due ${duit(total - n.dp)}`)] : []),
    ...(n.janji ? ['', t(`Perkiraan selesai ${saat(n.janji)}`, `Ready around ${saat(n.janji)}`)] : []),
    ...(n.catatan ? [n.catatan] : []),
  ].join('\n')
}

export const siapWhatsapp = (n: NotaPesanan, sisa: number) =>
  [
    t(
      `Halo${n.nama ? ` ${n.nama}` : ''}, pesanan ${n.nomor} di ${n.setelan.nama} sudah siap diambil.`,
      `Hi${n.nama ? ` ${n.nama}` : ''}, your order ${n.nomor} at ${n.setelan.nama} is ready for pickup.`,
    ),
    ...(sisa ? [t(`Sisa pembayarannya ${duit(sisa)}.`, `Balance due: ${duit(sisa)}.`)] : []),
    t('Terima kasih.', 'Thank you.'),
  ].join(' ')
