import type { Dokumen, IsiDokumen, JenisDokumen, SembarangDokumen } from './jenis.ts'
import { capBaru, idBaru, tanggal, zonaSini } from './jam.ts'

export const VERSI = 1

export interface Asal {
  capTerakhir: string
  kini: number
  hariMulai: number
  perangkat: string
  pengguna: string
  cabang: string
  disetujui?: string
}

export function buat<J extends JenisDokumen>(jenis: J, isi: IsiDokumen[J], a: Asal): Dokumen<J> {
  return {
    id: idBaru(a.kini),
    jenis,
    versi: VERSI,
    isi,
    cap: capBaru(a.capTerakhir, a.kini, a.perangkat),
    waktu: a.kini,
    zona: zonaSini(a.kini),
    tgl: tanggal(a.kini, a.hariMulai),
    perangkat: a.perangkat,
    pengguna: a.pengguna,
    ...(a.disetujui && { disetujui: a.disetujui }),
    cabang: a.cabang,
  }
}

const teks = (x: unknown, pola: RegExp) => typeof x === 'string' && pola.test(x)

/** Pemeriksaan bentuk untuk dokumen dari luar perangkat ini: berkas cadangan dan server. */
export function sah(x: unknown): x is SembarangDokumen {
  const d = x as Dokumen
  return (
    !!d && typeof d === 'object' &&
    teks(d.id, /^[0-9a-z]{16,40}$/) && teks(d.jenis, /^[a-z.]{2,24}$/) && Number.isInteger(d.versi) &&
    !!d.isi && typeof d.isi === 'object' && teks(d.cap, /^[0-9a-z]{16}$/) && Number.isFinite(d.waktu) && Number.isFinite(d.zona) &&
    teks(d.tgl, /^\d{4}-\d\d-\d\d$/) && teks(d.perangkat, /^[0-9a-z]{4}$/) &&
    typeof d.pengguna === 'string' && teks(d.cabang, /^[0-9a-z]{1,24}$/)
  )
}

/** Kunci stok yang disentuh dokumen ini, untuk riwayat stok per barang. */
export function skuDokumen(d: SembarangDokumen): string[] {
  if (!['jual', 'retur', 'stok', 'terima', 'pindah'].includes(d.jenis)) return []
  const { baris } = d.isi as { baris: { sku: string; bahan?: { sku: string }[] }[] }
  return [...new Set(baris.flatMap((b) => [b.sku, ...(b.bahan ?? []).map((x) => x.sku)]))]
}

/** Pesanan atau pemasok yang disebut dokumen ini, untuk riwayatnya. */
export const kaitDokumen = (d: SembarangDokumen): string | undefined =>
  d.jenis === 'jual' || d.jenis === 'retur' || d.jenis === 'dp' ? d.isi.pesanan
  : d.jenis === 'terima' ? d.isi.idPemasok
  : d.jenis === 'utang' ? d.isi.pemasok
  : undefined
