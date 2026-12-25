import { t } from './bahasa.ts'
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

const jamak = (n: number, satu: string) => `${n} ${satu}${n === 1 ? '' : 's'}`

const lama = (ms: number) => {
  const menit = Math.round(ms / 60_000)
  if (menit < 60) return t(`${menit} menit`, jamak(menit, 'minute'))
  if (menit < 48 * 60) return t(`${Math.round(menit / 60)} jam`, jamak(Math.round(menit / 60), 'hour'))
  return t(`${Math.round(menit / 1440)} hari`, jamak(Math.round(menit / 1440), 'day'))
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
      teks: t(
        `Struk ${r.isi.nomorJual} senilai ${rp(r.isi.total)} dibatalkan ${asal ? `${lama(r.waktu - asal.waktu)} sesudah dibayar` : 'di hari lain'}. ${b.nama(r.pengguna)} mengeluarkan uang tunainya.`,
        `Receipt ${r.isi.nomorJual} (${rp(r.isi.total)}) was voided ${asal ? `${lama(r.waktu - asal.waktu)} after payment` : 'on another day'}. ${b.nama(r.pengguna)} took the cash out.`,
      ),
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
      teks: t(
        `${b.nama(id)} membatalkan atau meretur ${x.batal} kali dari ${x.jual} struk. Kasir lain ${lain.batal} kali dari ${lain.jual} struk.`,
        `${b.nama(id)} had ${x.batal} voids or returns in ${jamak(x.jual, 'receipt')}. Other cashiers: ${lain.batal} in ${lain.jual}.`,
      ),
    })
  }

  const semuaJam = Object.values(b.biasa?.jam ?? {}).reduce((t, [n]) => t + n, 0)
  for (const d of b.jual) {
    const j = d.isi, umum = { waktu: d.waktu, pengguna: d.pengguna, jual: d.id }
    // Potongan dari promo sudah diatur pemilik; yang diperiksa hanya yang diketik kasir.
    const potongan = j.baris.reduce((t, x) => t + (x.promo ? 0 : x.potongan) + (j.promo ? 0 : x.bagi), 0)
    const persen = j.kotor ? (potongan * 10_000) / j.kotor : 0
    if (persen > b.batasPotongan && potongan >= 5_000)
      hasil.push({ ...umum, jenis: 'potongan', berat: persen >= 5000 ? 3 : 1, teks: t(
        `Struk ${j.nomor}: potongan ${rp(potongan)} (${Math.round(persen / 100)}%) oleh ${b.nama(d.pengguna)}${d.disetujui ? `, disetujui ${b.nama(d.disetujui)}` : ''}.`,
        `Receipt ${j.nomor}: ${rp(potongan)} off (${Math.round(persen / 100)}%) by ${b.nama(d.pengguna)}${d.disetujui ? `, approved by ${b.nama(d.disetujui)}` : ''}.`,
      ) })
    for (const x of j.baris)
      if (x.semula && x.harga < x.semula * 0.9)
        hasil.push({ ...umum, jenis: 'harga', berat: x.harga < x.semula / 2 ? 3 : 2, teks: t(
          `${x.nama} dijual ${rp(x.harga)} di struk ${j.nomor}, harga biasanya ${rp(x.semula)}.`,
          `${x.nama} sold at ${rp(x.harga)} on receipt ${j.nomor}. Usual price is ${rp(x.semula)}.`,
        ) })
    const rugi = j.baris.reduce((t, x) => t + x.modal - (x.total - x.pajak), 0)
    if (rugi >= 1_000)
      hasil.push({ ...umum, jenis: 'rugi', berat: rugi >= 50_000 ? 2 : 1, teks: t(`Struk ${j.nomor} terjual di bawah modal, rugi ${rp(rugi)}.`, `Receipt ${j.nomor} sold below cost, losing ${rp(rugi)}.`) })
    const jam = jamKe(d.waktu, d.zona)
    if (semuaJam >= 200 && (b.biasa!.jam[jam]?.[0] ?? 0) / semuaJam < 0.002)
      hasil.push({ ...umum, jenis: 'jam', berat: 2, teks: t(
        `${b.nama(d.pengguna)} bikin struk ${j.nomor} sekitar jam ${jam}.00, di luar jam jualan biasa.`,
        `${b.nama(d.pengguna)} made receipt ${j.nomor} around ${jam}:00, outside normal shop hours.`,
      ) })
    const cetak = b.cetak.get(d.id) ?? 0
    if (cetak >= 3) hasil.push({ ...umum, jenis: 'cetak', berat: 1, teks: t(`Struk ${j.nomor} dicetak ulang ${cetak} kali.`, `Receipt ${j.nomor} was reprinted ${cetak} times.`) })
  }

  for (const d of b.tutup) {
    const beda = d.isi.hitung - d.isi.sistem
    if (Math.abs(beda) < 10_000) continue
    hasil.push({
      jenis: 'laci', berat: beda <= -50_000 ? 3 : 2, waktu: d.waktu, pengguna: d.pengguna,
      teks: t(
        `Uang laci ${beda < 0 ? 'kurang' : 'lebih'} ${rp(Math.abs(beda))} saat ${b.nama(d.pengguna)} tutup shift.`,
        `Drawer was ${rp(Math.abs(beda))} ${beda < 0 ? 'short' : 'over'} when ${b.nama(d.pengguna)} closed the shift.`,
      ),
    })
  }
  for (const d of b.kas)
    if (d.isi.nilai <= -200_000 && (d.isi.metode ?? 'tunai') === 'tunai')
      hasil.push({ jenis: 'kas', berat: 1, waktu: d.waktu, pengguna: d.pengguna, teks: t(
        `Kas keluar ${rp(-d.isi.nilai)} oleh ${b.nama(d.pengguna)}: ${d.isi.alasan || 'tanpa keterangan'}.`,
        `${rp(-d.isi.nilai)} cash out by ${b.nama(d.pengguna)}: ${d.isi.alasan || 'no note'}.`,
      ) })

  return hasil.sort((x, y) => y.berat - x.berat || y.waktu - x.waktu)
}
