import { NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
import { data } from '../../aplikasi/data.svelte.ts'
import * as db from '../../data/db.ts'
import { t } from '../../inti/bahasa.ts'
import { tulisCsv } from '../../inti/csv.ts'
import { daftarTanggal, namaHari, pukul } from '../../inti/jam.ts'
import type { Dokumen, Harian, Metode, PerMetode, Seribu } from '../../inti/jenis.ts'
import { banyakJual, labaKotor, omzet, pajakBersih } from '../../inti/laporan.ts'
import { harianKosong } from '../../inti/proyeksi.ts'
import type { BarisLaku, Isi } from './olah.ts'

/** Isi berkas untuk Excel atau Google Sheets. Tanggalnya 2026-12-22 dan jumlahnya memakai koma, supaya terbaca sebagai tanggal dan angka. */
type Tabel = (string | number)[][]

const desimal = (n: Seribu) => String(n / 1000).replace('.', ',')
const isiMetode = (p: PerMetode) => Object.values(p).reduce((t, n) => t + n, 0)

const berkas = (nama: string, { rentang: { awal, akhir } }: Isi, isi: Tabel) =>
  new File([tulisCsv(isi)], `manki-${nama}-${awal}${akhir === awal ? '' : `-sampai-${akhir}`}.csv`, { type: 'text/csv' })

export function csvHarian(isi: Isi, laba: boolean): File {
  const metode = (Object.keys(NAMA_METODE) as Metode[]).filter((m) => data.setelan.metode.includes(m) || isi.total.bayar[m])
  const kolom: [string, (h: Harian) => number][] = [
    [t('Transaksi', 'Transactions'), banyakJual], [t('Harga barang', 'Item prices'), (h) => h.kotor], [t('Potongan', 'Discounts'), (h) => h.potongan], [t('Biaya layanan', 'Service charge'), (h) => h.layanan],
    [t('Pembulatan', 'Rounding'), (h) => h.bulat], [t('Penjualan', 'Sales'), (h) => h.total], [t('Retur dan batal', 'Returns and voids'), (h) => h.nilaiRetur],
    [t('Omzet', 'Revenue'), omzet], [t('Pajak', 'Tax'), pajakBersih],
    ...(laba ? ([[t('Modal', 'Cost'), (h) => h.modal - h.modalRetur], [t('Laba kotor', 'Gross profit'), labaKotor]] satisfies typeof kolom) : []),
    ...metode.map((m): (typeof kolom)[0] => [NAMA_METODE[m], (h) => h.bayar[m] ?? 0]),
    [t('Kasbon dibayar', 'Tab payments'), (h) => isiMetode(h.kasbonDibayar)], [t('Kas masuk', 'Cash in'), (h) => h.kasMasuk], [t('Kas keluar', 'Cash out'), (h) => h.kasKeluar],
    [t('Belanja barang', 'Stock purchases'), (h) => h.belanja],
  ]
  const { awal, akhir } = isi.rentang
  const mulai = isi.pertama && isi.pertama > awal ? isi.pertama : awal
  return berkas('per-hari', isi, [
    [t('Tanggal', 'Date'), t('Hari', 'Day'), ...kolom.map(([nama]) => nama)],
    ...daftarTanggal(mulai, akhir).map((t) => [t, namaHari(t), ...kolom.map(([, f]) => f(isi.hari.get(t) ?? harianKosong()))]),
  ])
}

export const csvBarang = (isi: Isi, laku: BarisLaku[], laba: boolean): File =>
  berkas('per-barang', isi, [
    [
      t('Barang', 'Item'), t('Kategori', 'Category'), t('Terjual', 'Sold'), t('Satuan', 'Unit'), t('Omzet tanpa pajak', 'Revenue excl. tax'),
      ...(laba ? [t('Modal', 'Cost'), t('Laba', 'Profit')] : []),
    ],
    ...laku.map((l) => [l.nama, data.kategorinya(l.kategori), desimal(l.jumlah), l.satuan, l.omzet, ...(laba ? [l.modal, l.omzet - l.modal] : [])]),
  ])

/** Retur dan pembatalan ditulis sebagai baris minus di tanggal kejadiannya, jadi jumlah kolom Total sama dengan omzet. */
export async function csvTransaksi(isi: Isi): Promise<File> {
  const { awal, akhir } = isi.rentang
  const [jual, retur] = await Promise.all([db.padaTanggal('jual', awal, akhir), db.padaTanggal('retur', awal, akhir)])
  const bayar = (b: { metode: Metode }[]) => b.map((x) => NAMA_METODE[x.metode]).join(t(' dan ', ' and '))
  const semua = [...jual, ...retur].filter((d) => d.cabang === data.lokal.cabang).sort((a, b) => a.waktu - b.waktu)
  return berkas('transaksi', isi, [
    t(
      'Tanggal|Jam|Nomor|Jenis|Struk asal|Kasir|Pelanggan|Barang|Harga barang|Potongan|Biaya layanan|Pajak|Pembulatan|Total|Cara bayar',
      'Date|Time|Number|Type|Original receipt|Cashier|Customer|Items|Item prices|Discount|Service charge|Tax|Rounding|Total|Payment method',
    ).split('|'),
    ...semua.map((d: Dokumen<'jual'> | Dokumen<'retur'>) => {
      const kepala = (jenis: string, asal: string) =>
        [d.tgl, pukul(d.waktu).replace('.', ':'), d.isi.nomor, jenis, asal, data.namaPengguna(d.pengguna), data.pelanggannya(d.isi.pelanggan)?.nama ?? '']
      if (d.jenis === 'jual') {
        const i = d.isi
        return [...kepala(t('Penjualan', 'Sale'), ''), i.baris.map((b) => `${desimal(b.jumlah)} ${b.satuan} ${b.nama}`).join(', '), i.kotor, i.potongan, i.layanan, i.pajak, i.bulat, i.total, bayar(i.bayar)]
      }
      const i = d.isi
      return [...kepala(i.batal ? t('Pembatalan', 'Void') : t('Retur', 'Return'), i.nomorJual), i.alasan, '', '', '', -i.baris.reduce((t, b) => t + b.pajak, 0), '', -i.total, bayar(i.kembali)]
    }),
  ])
}
