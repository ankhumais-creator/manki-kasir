import type { Dokumen, Harian } from './jenis.ts'
import { jamKe } from './jam.ts'
import { rp } from './uang.ts'

export interface Janggal {
  jenis: 'batal' | 'seringbatal' | 'potongan' | 'harga' | 'rugi' | 'laci' | 'kas' | 'cetak' | 'jam'
  /** 3 perlu segera ditanyakan, 1 sekadar tahu. */
  berat: 1 | 2 | 3
  teks: string
  waktu: number
  pengguna?: string
  jual?: string
}

export interface BahanPeriksa {
  jual: Dokumen<'jual'>[]
  retur: Dokumen<'retur'>[]
  tutup: Dokumen<'shift.tutup'>[]
  kas: Dokumen<'kas'>[]
  /** Banyaknya cetak ulang menurut id struk. */
  cetak: Map<string, number>
  /** Ringkasan sekitar sebulan terakhir, untuk mengenali jam jualan yang biasa. */
  biasa?: Harian
  nama: (pengguna: string) => string
  /** Potongan yang boleh diberikan kasir sendiri, persen per seratus. */
  batasPotongan: number
}

const lama = (ms: number) => {
  const menit = Math.round(ms / 60_000)
  return menit < 60 ? `${menit} menit` : menit < 48 * 60 ? `${Math.round(menit / 60)} jam` : `${Math.round(menit / 1440)} hari`
}

/**
 * Kejadian yang pantas dilihat pemilik, yang paling berat dulu. Ini petunjuk untuk bertanya, bukan tuduhan:
 * tiap kalimat menyebut kejadiannya apa adanya.
 */
export function cariJanggal(b: BahanPeriksa): Janggal[] {
  const hasil: Janggal[] = []
  const struk = new Map(b.jual.map((d) => [d.id, d]))

  for (const r of b.retur) {
    const asal = struk.get(r.isi.jual)
    const tunai = r.isi.kembali.reduce((t, x) => t + (x.metode === 'tunai' ? x.nilai : 0), 0)
    if (!r.isi.batal || !tunai || (asal && r.waktu - asal.waktu < 15 * 60_000)) continue
    hasil.push({
      jenis: 'batal', berat: tunai >= 100_000 ? 3 : 2, waktu: r.waktu, pengguna: r.pengguna, jual: r.isi.jual,
      teks: `Struk ${r.isi.nomorJual} senilai ${rp(r.isi.total)} dibatalkan ${asal ? `${lama(r.waktu - asal.waktu)} sesudah dibayar` : 'pada hari lain'}, uang tunainya dikeluarkan ${b.nama(r.pengguna)}.`,
    })
  }

  // Kasir yang jauh lebih sering membatalkan daripada rekan-rekannya.
  const orang = new Map<string, { jual: number; batal: number }>()
  const milik = (id: string) => orang.get(id) ?? orang.set(id, { jual: 0, batal: 0 }).get(id)!
  for (const d of b.jual) milik(d.pengguna).jual++
  for (const d of b.retur) milik(d.pengguna).batal++
  for (const [id, x] of orang) {
    const lain = [...orang].filter(([i]) => i !== id).reduce((t, [, y]) => ({ jual: t.jual + y.jual, batal: t.batal + y.batal }), { jual: 0, batal: 0 })
    if (x.batal < 5 || lain.jual < 20) continue
    if (x.batal / Math.max(1, x.jual) <= 3 * Math.max(0.01, lain.batal / lain.jual)) continue
    hasil.push({
      jenis: 'seringbatal', berat: 3, waktu: Math.max(...b.retur.filter((d) => d.pengguna === id).map((d) => d.waktu)), pengguna: id,
      teks: `${b.nama(id)} membatalkan atau meretur ${x.batal} kali dari ${x.jual} struk. Kasir lain ${lain.batal} kali dari ${lain.jual} struk.`,
    })
  }

  const semuaJam = Object.values(b.biasa?.jam ?? {}).reduce((t, [n]) => t + n, 0)
  for (const d of b.jual) {
    const j = d.isi, umum = { waktu: d.waktu, pengguna: d.pengguna, jual: d.id }
    // Potongan dari promo sudah diatur pemilik; yang diperiksa hanya yang diketik kasir.
    const potongan = j.baris.reduce((t, x) => t + (x.promo ? 0 : x.potongan) + (j.promo ? 0 : x.bagi), 0)
    const persen = j.kotor ? (potongan * 10_000) / j.kotor : 0
    if (persen > b.batasPotongan && potongan >= 5_000)
      hasil.push({ ...umum, jenis: 'potongan', berat: persen >= 5000 ? 3 : 1, teks: `Struk ${j.nomor} dipotong ${rp(potongan)} (${Math.round(persen / 100)}%) oleh ${b.nama(d.pengguna)}${d.disetujui ? `, disetujui ${b.nama(d.disetujui)}` : ''}.` })
    for (const x of j.baris)
      if (x.semula && x.harga < x.semula * 0.9)
        hasil.push({ ...umum, jenis: 'harga', berat: x.harga < x.semula / 2 ? 3 : 2, teks: `${x.nama} dijual ${rp(x.harga)} di struk ${j.nomor}, harga biasanya ${rp(x.semula)}.` })
    const rugi = j.baris.reduce((t, x) => t + x.modal - (x.total - x.pajak), 0)
    if (rugi >= 1_000)
      hasil.push({ ...umum, jenis: 'rugi', berat: rugi >= 50_000 ? 2 : 1, teks: `Struk ${j.nomor} terjual di bawah modal, rugi ${rp(rugi)}.` })
    const jam = jamKe(d.waktu, d.zona)
    if (semuaJam >= 200 && (b.biasa!.jam[jam]?.[0] ?? 0) / semuaJam < 0.002)
      hasil.push({ ...umum, jenis: 'jam', berat: 2, teks: `Struk ${j.nomor} dibuat ${b.nama(d.pengguna)} sekitar jam ${jam}.00, di luar jam jualan yang biasa.` })
    const cetak = b.cetak.get(d.id) ?? 0
    if (cetak >= 3) hasil.push({ ...umum, jenis: 'cetak', berat: 1, teks: `Struk ${j.nomor} dicetak ulang ${cetak} kali.` })
  }

  for (const d of b.tutup) {
    const beda = d.isi.hitung - d.isi.sistem
    if (Math.abs(beda) < 10_000) continue
    hasil.push({
      jenis: 'laci', berat: beda <= -50_000 ? 3 : 2, waktu: d.waktu, pengguna: d.pengguna,
      teks: `Uang laci ${beda < 0 ? 'kurang' : 'lebih'} ${rp(Math.abs(beda))} saat ${b.nama(d.pengguna)} menutup shift.`,
    })
  }
  for (const d of b.kas)
    if (d.isi.nilai <= -200_000 && (d.isi.metode ?? 'tunai') === 'tunai')
      hasil.push({ jenis: 'kas', berat: 1, waktu: d.waktu, pengguna: d.pengguna, teks: `Kas keluar ${rp(-d.isi.nilai)} oleh ${b.nama(d.pengguna)}: ${d.isi.alasan || 'tanpa keterangan'}.` })

  return hasil.sort((x, y) => y.berat - x.berat || y.waktu - x.waktu)
}
