import { daftarCabang, laporan } from '../../aplikasi/aksi.ts'
import { data } from '../../aplikasi/data.svelte.ts'
import type { Batang } from '../../komponen/Batang.svelte'
import * as db from '../../data/db.ts'
import { t } from '../../inti/bahasa.ts'
import { daftarTanggal, geserTanggal, namaBulan, namaHari, selisihHari, tulisTanggal } from '../../inti/jam.ts'
import type { Harian, SembarangDokumen, Seribu, Warna } from '../../inti/jenis.ts'
import { banyakJual, gabung, omzet } from '../../inti/laporan.ts'
import { Buku, harianKosong, terapkan } from '../../inti/proyeksi.ts'
import { angka, rp } from '../../inti/uang.ts'

// ---------- rentang ----------

export type IdRentang = 'hariini' | 'kemarin' | '7hari' | 'bulanini' | 'bulanlalu' | 'sendiri'
export interface Rentang {
  id: IdRentang
  awal: string
  akhir: string
}

const awalBulan = (tgl: string) => tgl.slice(0, 8) + '01'
const bulanLalu = (tgl: string) => awalBulan(geserTanggal(awalBulan(tgl), -1))

export function susunRentang(id: IdRentang, kini: string, sendiri: { awal: string; akhir: string }): Rentang {
  const mulai = awalBulan(kini)
  switch (id) {
    case 'hariini': return { id, awal: kini, akhir: kini }
    case 'kemarin': return { id, awal: geserTanggal(kini, -1), akhir: geserTanggal(kini, -1) }
    case '7hari': return { id, awal: geserTanggal(kini, -6), akhir: kini }
    case 'bulanini': return { id, awal: mulai, akhir: kini }
    case 'bulanlalu': return { id, awal: bulanLalu(kini), akhir: geserTanggal(mulai, -1) }
    case 'sendiri': return { id, ...sendiri }
  }
}

/** "22 Desember", ditambah tahunnya kalau bukan tahun ini. */
const tanpaTahun = (tgl: string, kini: string) => tulisTanggal(tgl, true).replace(` ${kini.slice(0, 4)}`, '')
export const hariTanggal = (tgl: string, kini: string) => `${namaHari(tgl)}, ${tanpaTahun(tgl, kini)}`

/** "Selasa, 22 Desember", "November 2026", "1 sampai 22 Desember", "25 November sampai 5 Desember". */
export function tulisRentang({ awal, akhir }: { awal: string; akhir: string }, kini: string): string {
  if (awal === akhir) return hariTanggal(awal, kini)
  const sebulan = awal.slice(0, 7) === akhir.slice(0, 7)
  if (sebulan && awal === awalBulan(awal) && awalBulan(geserTanggal(akhir, 1)) !== awal) return namaBulan(awal)
  return `${sebulan ? Number(awal.slice(8)) : tanpaTahun(awal, kini)}${t(' sampai ', ' to ')}${tanpaTahun(akhir, kini)}`
}

// ---------- isi ----------

export interface Isi {
  rentang: Rentang
  /** Hanya hari yang ada catatannya. */
  hari: Map<string, Harian>
  total: Harian
  /** Satu hari: hari yang sama di 4 minggu sebelumnya, hanya yang ada penjualannya. */
  minggu: Harian[]
  /** Beberapa hari: rentang sebelumnya yang sepadan. Hari ini tidak ikut karena belum selesai. */
  dulu: { nama: string; kini: number; dulu: number } | null
  /** Tanggal catatan pertama toko ini. */
  pertama?: string
  /** Hanya kalau semua cabang sedang dilihat. */
  cabang?: { id: string; nama: string; total: Harian }[]
}

const perHari = (hari: Harian[], banyak: number) => hari.reduce((t, h) => t + h.total, 0) / banyak

async function sepadan(r: Rentang, kini: string, hari: Map<string, Harian>, pertama: string | undefined, cabang: string): Promise<Isi['dulu']> {
  const akhir = r.akhir >= kini ? geserTanggal(kini, -1) : r.akhir
  const panjang = selisihHari(r.awal, akhir) + 1
  if (panjang < 1 || !pertama) return null
  const lalu = bulanLalu(r.awal)
  const [awal, sampai, nama] =
    r.id === '7hari' ? [geserTanggal(r.awal, -7), geserTanggal(akhir, -7), t('minggu sebelumnya', 'the week before')]
    : r.id === 'bulanlalu' ? [lalu, geserTanggal(r.awal, -1), t(`bulan ${namaBulan(lalu).split(' ')[0]}`, namaBulan(lalu).split(' ')[0])]
    : r.id === 'bulanini' ? [lalu, [geserTanggal(lalu, panjang - 1), geserTanggal(r.awal, -1)].sort()[0], t('tanggal yang sama bulan lalu', 'the same dates last month')]
    : [geserTanggal(r.awal, -panjang), geserTanggal(r.awal, -1), t(panjang === 1 ? 'hari sebelumnya' : `${panjang} hari sebelumnya`, panjang === 1 ? 'the day before' : `the previous ${panjang} days`)]
  if (awal < pertama) return null
  const dulu = perHari([...(await laporan(awal, sampai, cabang)).hari.values()], selisihHari(awal, sampai) + 1)
  return dulu > 0 ? { nama, dulu, kini: perHari([...hari].flatMap(([t, h]) => (t <= akhir ? [h] : [])), panjang) } : null
}

/** `kasir`: hanya transaksi orang ini, tanpa pembanding. */
/** `cabang` kosong: semua cabang dijumlahkan. */
export async function muatIsi(r: Rentang, kini: string, kasir?: string, cabang = data.lokal.cabang): Promise<Isi> {
  if (kasir) {
    const total = await milikKasir(kasir, r.awal)
    return { rentang: r, hari: new Map([[r.awal, total]]), total, minggu: [], dulu: null }
  }
  const [{ hari, total }, ...awal] = await Promise.all([laporan(r.awal, r.akhir, cabang), ...(cabang ? [cabang] : daftarCabang().map((c) => c.id)).map((c) => db.hariPertama(c))])
  const pertama = awal.flatMap((t) => t ?? []).sort()[0]
  const isi: Isi = { rentang: r, hari, total, minggu: [], dulu: null, pertama }
  if (!cabang) isi.cabang = await Promise.all(daftarCabang().map(async ({ id, nama }) => ({ id, nama, total: (await laporan(r.awal, r.akhir, id)).total })))
  if (r.awal === r.akhir) {
    const lalu = (await laporan(geserTanggal(r.awal, -28), geserTanggal(r.awal, -7), cabang)).hari
    isi.minggu = [7, 14, 21, 28].flatMap((n) => lalu.get(geserTanggal(r.awal, -n)) ?? []).filter((h) => h.jual)
  } else isi.dulu = await sepadan(r, kini, hari, pertama, cabang)
  return isi
}

async function milikKasir(kasir: string, tgl: string): Promise<Harian> {
  const dok = (await Promise.all((['jual', 'retur', 'kasbon', 'kas'] as const).map((j) => db.padaTanggal(j, tgl)))).flat()
  const buku = new Buku()
  for (const d of dok as SembarangDokumen[]) if (d.pengguna === kasir && d.cabang === data.lokal.cabang) terapkan(d, buku)
  return buku.ambil('harian', `${data.lokal.cabang}|${tgl}`) ?? harianKosong()
}

// ---------- barang ----------

export interface BarisLaku {
  sku: string
  nama: string
  warna: Warna
  foto?: string
  satuan: string
  /** Id kategori; kosong kalau tidak ada. */
  kategori: string
  /** Dalam satuan dasar. */
  jumlah: Seribu
  /** Tanpa pajak, sesudah retur. */
  omzet: number
  modal: number
}

/** Barang terjual, omzet terbesar dulu. */
export const barisLaku = (h: Harian): BarisLaku[] =>
  Object.entries(h.barang)
    .filter(([, [jumlah, omzet]]) => jumlah || omzet)
    .map(([sku, [jumlah, omzet, modal]]) => {
      const [id, idVarian] = sku.split(':')
      const b = data.barangnya(id)
      const varian = b?.varian?.find((v) => v.id === idVarian)?.nama
      return {
        sku, jumlah, omzet, modal,
        nama: [b?.nama ?? t('Barang nggak dikenal', 'Unknown item'), varian].filter(Boolean).join(' '),
        warna: b?.warna ?? 'kapas',
        foto: b?.foto,
        satuan: b?.satuan ?? '',
        kategori: b?.kategori ?? '',
      }
    })
    .sort((a, b) => b.omzet - a.omzet)

export function perKategori(laku: BarisLaku[]): { id: string; nama: string; omzet: number }[] {
  const hasil = new Map<string, number>()
  for (const l of laku) hasil.set(l.kategori, (hasil.get(l.kategori) ?? 0) + l.omzet)
  return [...hasil]
    .map(([id, omzet]) => ({ id, omzet, nama: data.kategorinya(id) || t('Tanpa kategori', 'No category') }))
    .sort((a, b) => b.omzet - a.omzet)
}

// ---------- grafik ----------

/** Satu batang per hari, kecuali rentangnya terlalu panjang. */
export function satuanWaktu({ awal, akhir }: Rentang): 'hari' | 'minggu' | 'bulan' {
  const n = selisihHari(awal, akhir) + 1
  return n <= 31 ? 'hari' : n <= 120 ? 'minggu' : 'bulan'
}
export function perWaktu({ rentang, hari }: Isi, kini: string): (Batang & { awal: string; akhir: string; jual: number })[] {
  const semua = daftarTanggal(rentang.awal, rentang.akhir)
  const cara = satuanWaktu(rentang)
  const kunci = (t: string) => (cara === 'hari' ? t : cara === 'bulan' ? t.slice(0, 7) : geserTanggal(t, -((new Date(t).getUTCDay() + 6) % 7)))
  const kelompok = new Map<string, string[]>()
  for (const t of semua) {
    const k = kunci(t)
    if (!kelompok.get(k)?.push(t)) kelompok.set(k, [t])
  }
  return [...kelompok].map(([k, isi]) => {
    const total = gabung(isi.flatMap((t) => hari.get(t) ?? []))
    const [a, z] = [isi[0], isi.at(-1)!]
    const sumbu =
      cara === 'hari' ? (semua.length <= 7 ? namaHari(a).slice(0, 3) : String(Number(a.slice(8))))
      : cara === 'minggu' ? tulisTanggal(a).split(' ').slice(0, 2).join(' ')
      : namaBulan(a).slice(0, 3)
    return {
      kunci: k, sumbu, nilai: omzet(total), ket: [tulisRentang({ awal: a, akhir: z }, kini), t(`${angka(banyakJual(total))} transaksi`, `${angka(banyakJual(total))} ${banyakJual(total) === 1 ? 'transaction' : 'transactions'}`)],
      awal: a, akhir: z, jual: banyakJual(total),
    }
  })
}

/** Jam 1 pagi datang sesudah jam 23 kalau hari usahanya baru mulai jam 4. */
const urutJam = (jam: number) => (jam - data.setelan.hariMulai + 24) % 24
const rataJam = (hari: Harian[], jam: number) => hari.reduce((t, h) => t + (h.jam[jam]?.[1] ?? 0), 0) / (hari.length || 1)

/** Satu hari: dibandingkan dengan hari yang sama biasanya. Beberapa hari: rata-rata per hari buka. */
export function perJam({ rentang, hari, total, minggu }: Isi, jamKini: number | null): Batang[] {
  const buka = [...hari.values()].filter((h) => h.jual)
  const ada = [total, ...minggu].flatMap((h) => Object.keys(h.jam).map((j) => urutJam(Number(j))))
  if (!ada.length) return []
  const [dari, sampai] = [Math.min(...ada), Math.max(...ada)]
  return Array.from({ length: sampai - dari + 1 }, (_, i) => {
    const jam = (dari + i + data.setelan.hariMulai) % 24
    const nilai = jamKini !== null && dari + i > urutJam(jamKini) ? null : rataJam(buka, jam)
    return {
      kunci: String(jam), sumbu: String(jam), nilai,
      ...(minggu.length && { biasa: rataJam(minggu, jam) }),
      ket: [
        t(`jam ${jam} sampai ${jam + 1}`, `${jam}:00 to ${jam + 1}:00`) + (rentang.awal === rentang.akhir ? '' : t(', rata-rata per hari', ', daily average')),
      ],
    }
  })
}

// ---------- kabar ----------

/** "Selasa lalu" kalau baru ada satu minggu pembanding, supaya tidak mengaku tahu yang biasanya. */
export const namaBiasa = ({ rentang, minggu }: Isi) => {
  const hari = namaHari(rentang.awal)
  return minggu.length > 1 ? t(`${hari} biasanya`, `a typical ${hari}`) : t(`${hari} lalu`, `last ${hari}`)
}

function banding(kini: number, dulu: number, nama: string): string {
  const p = Math.round((kini / dulu - 1) * 100)
  if (Math.abs(p) < 3) return t(`hampir sama dengan ${nama}`, `about the same as ${nama}`)
  if (p >= 100) {
    const kali = (kini / dulu).toFixed(1).replace('.', ',').replace(',0', '')
    return t(`${kali} kali ${nama}`, `${kali} times ${nama}`)
  }
  return t(`${Math.abs(p)}% di ${p > 0 ? 'atas' : 'bawah'} ${nama}`, `${Math.abs(p)}% ${p > 0 ? 'above' : 'below'} ${nama}`)
}
export const besar = (teks: string) => teks[0].toUpperCase() + teks.slice(1)

/** Apa yang terjadi, dalam satu dua kalimat. Pembanding hanya disebut kalau datanya memang ada. */
export function susunKabar(isi: Isi, kini: { tgl: string; jam: number }): string {
  const { rentang, total, minggu, dulu, hari, pertama } = isi
  const hariIni = rentang.akhir === kini.tgl
  const kalimat: string[] = []
  if (rentang.awal === rentang.akhir) {
    const sampai = (h: Harian) =>
      Object.entries(h.jam).reduce((t, [j, [, n]]) => (!hariIni || urutJam(Number(j)) < urutJam(kini.jam) ? t + n : t), 0)
    const biasa = minggu.length ? minggu.reduce((t, h) => t + sampai(h), 0) / minggu.length : 0
    const waktu = hariIni ? t(`sampai jam\u00a0${kini.jam}`, `by ${kini.jam}:00`) : ''
    if (!total.jual) {
      kalimat.push(hariIni ? t('Belum ada penjualan hari ini.', 'No sales yet today.') : t('Nggak ada penjualan hari itu.', 'No sales that day.'))
      if (biasa && hariIni)
        kalimat.push(t(`${namaBiasa(isi)} sudah ${rp(biasa)} ${waktu}.`, `${besar(namaBiasa(isi))} ${minggu.length > 1 ? 'has' : 'had'} ${rp(biasa)} ${waktu}.`))
    } else {
      if (biasa) {
        const awalan = waktu && waktu + ', '
        const hasil = banding(sampai(total), biasa, namaBiasa(isi))
        kalimat.push(besar(t(`${awalan}penjualan ${hasil}.`, `${awalan}sales ${hariIni ? 'are' : 'were'} ${hasil}.`)))
      }
      // Dengan sedikit transaksi, jam paling sibuk belum berarti apa-apa.
      if (total.jual >= 10) {
        const sibuk = Object.entries(total.jam).sort((a, b) => b[1][1] - a[1][1])[0][0]
        kalimat.push(t(`Paling sibuk jam\u00a0${sibuk}.`, `Busiest at ${sibuk}:00.`))
      }
    }
  } else if (!total.jual) {
    kalimat.push(t('Nggak ada penjualan di rentang ini.', 'No sales in this range.'))
  } else {
    if (dulu) {
      const hasil = banding(dulu.kini, dulu.dulu, dulu.nama)
      kalimat.push(besar(t(
        `${hariIni ? 'sampai kemarin, ' : ''}penjualan per hari ${hasil}.`,
        `${hariIni ? 'through yesterday, ' : ''}daily sales ${hariIni ? 'are' : 'were'} ${hasil}.`,
      )))
    }
    const [tgl, h] = [...hari].reduce((a, b) => (omzet(b[1]) > omzet(a[1]) ? b : a))
    kalimat.push(t(`Paling ramai ${hariTanggal(tgl, kini.tgl)}, ${rp(omzet(h))}.`, `Best day was ${hariTanggal(tgl, kini.tgl)}, ${rp(omzet(h))}.`))
  }
  if (pertama && rentang.awal < pertama) kalimat.push(t(`Toko ini mulai pakai Manki ${tulisTanggal(pertama, true)}.`, `This shop started using Manki on ${tulisTanggal(pertama, true)}.`))
  return kalimat.join(' ')
}
