import { data } from '../../aplikasi/data.svelte.ts'
import { hitung } from '../../inti/hitung.ts'
import { idBaru, tulisTanggal } from '../../inti/jam.ts'
import type { Barang, Promo, Seribu } from '../../inti/jenis.ts'
import { jumlah, rp } from '../../inti/uang.ts'

/** Senin dulu, seperti di kalender. */
export const HARI: [number, string][] = [[1, 'Senin'], [2, 'Selasa'], [3, 'Rabu'], [4, 'Kamis'], [5, 'Jumat'], [6, 'Sabtu'], [0, 'Minggu']]
export const tulisJam = (menit: number) => `${String(Math.floor(menit / 60)).padStart(2, '0')}.${String(menit % 60).padStart(2, '0')}`
const persen = (p: number) => `${jumlah(p * 10)}%`
const sebut = (isi: string[]) => (isi.length > 1 ? `${isi.slice(0, -1).join(', ')} dan ${isi.at(-1)}` : (isi[0] ?? ''))

function tulisHari(hari: number[]): string {
  const i = HARI.flatMap(([id], i) => (hari.includes(id) ? [i] : []))
  if (!i.length || i.length === 7) return ''
  const nama = i.map((n) => HARI[n][1])
  return i.length > 2 && i.at(-1)! - i[0] === i.length - 1 ? `${nama[0]} sampai ${nama.at(-1)}` : sebut(nama)
}

/** "Kopi susu Rp15.000, Senin sampai Jumat jam 14.00 sampai 17.00" */
export function kalimatPromo(p: Promo): string {
  const kena = [
    ...(p.barang ?? []).map((id) => data.barangnya(id)?.nama ?? 'barang yang sudah tidak ada'),
    ...(p.kategori ?? []).map((id) => `semua ${data.kategorinya(id).toLowerCase() || 'isi kategori yang sudah tidak ada'}`),
  ]
  const apa = !kena.length ? 'semua barang' : kena.length > 3 ? `${kena.slice(0, 2).join(', ')}, dan ${kena.length - 2} lainnya` : sebut(kena)
  const inti = {
    persen: () => `${apa} potong ${persen(p.nilai)}`,
    rupiah: () => `${apa} potong ${rp(p.nilai)}`,
    harga: () => `${apa} ${rp(p.nilai)}`,
    gratis: () => `${apa} beli ${p.beli ?? 1} gratis ${p.nilai}`,
    struk: () => `potong ${persen(p.nilai)}${p.minimal ? ` kalau belanja mulai ${rp(p.minimal)}` : ' untuk seluruh belanja'}`,
  }[p.jenis]()
  const waktu = [
    p.mulai && p.sampai ? `${tulisTanggal(p.mulai)} sampai ${tulisTanggal(p.sampai)}` : p.mulai ? `mulai ${tulisTanggal(p.mulai)}` : p.sampai ? `sampai ${tulisTanggal(p.sampai)}` : '',
    [tulisHari(p.hari ?? []), p.jam && `jam ${tulisJam(p.jam[0])} sampai ${tulisJam(p.jam[1])}`].filter(Boolean).join(' '),
  ]
  const kalimat = [inti, p.jenis !== 'struk' && p.minimal ? `paling sedikit ${jumlah(p.minimal)}` : '', ...waktu, p.member ? 'khusus member' : ''].filter(Boolean).join(', ')
  return kalimat[0].toUpperCase() + kalimat.slice(1)
}

// ---------- isian ----------

/** Isian satu promo. Persen dan jumlah per seribu seperti di `Isian`; yang tidak dipakai jenisnya tidak ikut tersimpan. */
export interface IsianPromo {
  id?: string
  nama: string
  jenis: Promo['jenis']
  persen?: number
  rupiah?: number
  harga?: number
  beli?: Seribu
  gratis?: Seribu
  minimal?: Seribu
  belanja?: number
  barang: string[]
  kategori: string[]
  member: boolean
  mulai: string
  sampai: string
  hari: number[]
  /** null: sepanjang hari. */
  jam: [number, number] | null
}

export function keIsian(p?: Promo): IsianPromo {
  const jenis = p?.jenis ?? 'harga'
  const nilai = p?.nilai
  return {
    id: p?.id, nama: p?.nama ?? '', jenis,
    persen: jenis === 'persen' || jenis === 'struk' ? nilai && nilai * 10 : undefined,
    rupiah: jenis === 'rupiah' ? nilai : undefined,
    harga: jenis === 'harga' ? nilai : undefined,
    beli: jenis === 'gratis' ? (p?.beli ?? 1) * 1000 : undefined,
    gratis: jenis === 'gratis' ? nilai && nilai * 1000 : undefined,
    minimal: jenis === 'struk' ? undefined : p?.minimal,
    belanja: jenis === 'struk' ? p?.minimal : undefined,
    barang: [...(p?.barang ?? [])], kategori: [...(p?.kategori ?? [])],
    member: !!p?.member, mulai: p?.mulai ?? '', sampai: p?.sampai ?? '', hari: [...(p?.hari ?? [])], jam: p?.jam ? [...p.jam] : null,
  }
}

const bulat = (n?: Seribu) => Math.round((n ?? 0) / 1000)

export function dariIsian(i: IsianPromo): Promo {
  const nilai = { persen: Math.round((i.persen ?? 0) / 10), struk: Math.round((i.persen ?? 0) / 10), rupiah: i.rupiah ?? 0, harga: i.harga ?? 0, gratis: bulat(i.gratis) }[i.jenis]
  const minimal = i.jenis === 'struk' ? i.belanja : i.jenis === 'gratis' ? undefined : i.minimal
  const barangnya = i.jenis !== 'struk'
  return {
    id: i.id ?? idBaru(), nama: i.nama.trim(), jenis: i.jenis, nilai,
    ...(i.jenis === 'gratis' && { beli: bulat(i.beli) }),
    ...(minimal && { minimal }),
    ...(barangnya && i.barang.length && { barang: [...i.barang] }),
    ...(barangnya && i.kategori.length && { kategori: [...i.kategori] }),
    ...(i.member && { member: true }),
    ...(i.mulai && { mulai: i.mulai }),
    ...(i.sampai && { sampai: i.sampai }),
    ...(i.hari.length && i.hari.length < 7 && { hari: [...i.hari] }),
    ...(i.jam && { jam: [i.jam[0], i.jam[1]] as [number, number] }),
  }
}

/** Apa yang masih kurang, atau '' kalau sudah bisa disimpan. */
export function kurangnya(p: Promo): string {
  if (!p.nama) return 'Beri nama promonya. Namanya tertulis di struk.'
  if (p.jenis === 'gratis' && (!p.nilai || !p.beli)) return 'Isi beli berapa dan gratis berapa.'
  if (!p.nilai) return p.jenis === 'harga' ? 'Isi harga khususnya.' : 'Isi besar potongannya.'
  if ((p.jenis === 'persen' || p.jenis === 'struk') && p.nilai > 10_000) return 'Potongan paling besar 100%.'
  if (p.mulai && p.sampai && p.sampai < p.mulai) return 'Tanggal selesainya lebih dulu dari tanggal mulainya.'
  if (p.jam && p.jam[0] === p.jam[1]) return 'Jam mulai dan selesainya sama.'
  return ''
}

// ---------- contoh ----------

export interface ContohPromo {
  /** "Kopi susu, 2 gelas" */
  apa: string
  semula: number
  jadi: number
  /** Modalnya, kalau hasilnya di bawah itu. */
  modal?: number
}

/** Hasil hitungan kasir yang sebenarnya untuk satu pembelian yang memenuhi syaratnya. */
export function contohPromo(p: Promo): ContohPromo | null {
  const kena = (b: Barang) => (!p.barang?.length && !p.kategori?.length) || !!p.barang?.includes(b.id) || !!p.kategori?.includes(b.kategori)
  const b: Barang | undefined =
    p.jenis === 'struk'
      ? { id: '', nama: 'Belanja', harga: Math.max(p.minimal ?? 0, 100_000), satuan: '', kategori: '', warna: 'batu', lacak: false }
      : data.dijual.find((b) => b.harga && kena(b))
  if (!b) return null
  const banyak = p.jenis === 'gratis' ? ((p.beli ?? 1) + p.nilai) * 1000 : p.jenis === 'struk' ? 1000 : Math.max(1000, p.minimal ?? 0)
  const h = hitung([{ kunci: '', barang: b, varian: b.varian?.[0], jumlah: banyak, pilihan: [], tambah: 0 }], {
    pajak: { cara: 'tanpa', persen: 0, nama: '' }, layanan: 0, bulat: { kelipatan: 0, arah: 'dekat' }, member: false, tunai: false,
    modal: (sku) => data.stok.get(sku)?.modal ?? 0, promo: [p],
  })
  const [baris] = h.baris
  return {
    apa: p.jenis === 'struk' ? 'Belanja' : `${baris.nama}, ${jumlah(banyak)} ${b.satuan}`,
    semula: h.kotor, jadi: h.total,
    ...(baris.modal > h.total && { modal: baris.modal }),
  }
}
