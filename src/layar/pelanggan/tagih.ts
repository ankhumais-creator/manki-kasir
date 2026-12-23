import { data } from '../../aplikasi/data.svelte.ts'
import { tulisTanggal } from '../../inti/jam.ts'
import type { Pelanggan, SembarangDokumen } from '../../inti/jenis.ts'
import { rp } from '../../inti/uang.ts'

const dariKasbon = (b: { metode: string; nilai: number }[]) => b.reduce((t, x) => t + (x.metode === 'kasbon' ? x.nilai : 0), 0)

/** Belanja yang kasbonnya belum lunas, terbaru dulu. Pembayaran dianggap melunasi yang paling lama. */
export function kasbonTersisa(dok: SembarangDokumen[], utang: number): { tgl: string; nilai: number }[] {
  const dikembalikan = new Map<string, number>()
  for (const d of dok) if (d.jenis === 'retur') dikembalikan.set(d.isi.jual, (dikembalikan.get(d.isi.jual) ?? 0) + dariKasbon(d.isi.kembali))
  const hasil: { tgl: string; nilai: number }[] = []
  let sisa = utang
  for (const d of [...dok].sort((a, b) => b.waktu - a.waktu)) {
    if (d.jenis !== 'jual' || sisa <= 0) continue
    const nilai = Math.min(sisa, dariKasbon(d.isi.bayar) - (dikembalikan.get(d.id) ?? 0))
    if (nilai > 0) hasil.push({ tgl: d.tgl, nilai })
    sisa -= Math.max(0, nilai)
  }
  return hasil
}

const BARIS = 5

/** Pesan tagihan untuk WhatsApp. */
export function teksTagihan(p: Pelanggan, utang: number, dok: SembarangDokumen[]): string {
  const { nama, rekening } = data.setelan
  const rinci = kasbonTersisa(dok, utang)
  const lama = rinci.slice(BARIS).reduce((t, r) => t + r.nilai, 0)
  return [
    `Halo ${p.nama}, ini dari ${nama}.`,
    [
      `Mau mengingatkan, kasbon yang belum lunas *${rp(utang)}*${rinci.length ? ':' : '.'}`,
      ...rinci.slice(0, BARIS).map((r) => `- ${tulisTanggal(r.tgl)}: ${rp(r.nilai)}`),
      ...(lama ? [`- sebelumnya: ${rp(lama)}`] : []),
    ].join('\n'),
    `Bisa dibayar di toko${rekening ? `, atau transfer ke ${rekening}` : ''}. Terima kasih.`,
  ].join('\n\n')
}
