import type { Dapur, Item, KolomPesanan, Pesanan, Tahap, Ubahan } from './jenis.ts'

/** Pesanan yang belum selesai: isi meja, cucian, cetakan. Barisnya disimpan sebagai kolom "b:kode"; lihat KolomPesanan. */

export type ItemBerkunci = Item & { kunci: string }
export type BarisPesanan = ItemBerkunci & { urut: string; dapur?: Dapur; lunas?: string }

/** Isi pesanan menurut urutan masuknya. */
export function barisPesanan(p: Pesanan): BarisPesanan[] {
  const hasil: BarisPesanan[] = []
  for (const [kolom, isi] of Object.entries(p)) {
    if (!kolom.startsWith('b:')) continue
    const kunci = kolom.slice(2)
    const dapur = p[`d:${kunci}`], lunas = p[`l:${kunci}`]
    hasil.push({ ...(isi as Item & { urut: string }), kunci, ...(dapur && { dapur }), ...(lunas && { lunas }) })
  }
  return hasil.sort((a, b) => (a.urut < b.urut ? -1 : 1))
}

/** Yang masih harus dibayar. Hanya ini yang dimuat ke keranjang; baris yang sudah dibayar tidak bisa diubah lagi. */
export const belumDibayar = (p: Pesanan) => barisPesanan(p).filter((b) => !b.lunas)

const KOLOM_ITEM: (keyof Item)[] = [
  'id', 'varian', 'satuan', 'jumlah', 'pilihan', 'tambah', 'harga', 'seharga', 'potongan', 'catatan', 'petugas', 'seri',
]
/** Hanya kolom Item yang terisi, supaya kunci, urutan, dan keadaan dapurnya tidak ikut tersimpan. */
export const itemnya = (x: Item): Item =>
  Object.fromEntries(KOLOM_ITEM.flatMap((k) => (x[k] === undefined || x[k] === null ? [] : [[k, x[k]]]))) as unknown as Item
export const itemSama = (a: Item, b: Item) => JSON.stringify(itemnya(a)) === JSON.stringify(itemnya(b))

/**
 * Perubahan isi pesanan dari keranjang ini dibanding isi yang dulu dimuat ke keranjangnya. Yang tidak disentuh tidak ikut
 * ditulis, jadi tambahan orang lain ke pesanan yang sama tidak tertimpa.
 */
export function bedaBaris(dasar: Pesanan | null, kini: ItemBerkunci[], urut: (i: number) => string): Ubahan<KolomPesanan> {
  const hasil: Ubahan<KolomPesanan> = {}
  const lama = new Map(dasar ? belumDibayar(dasar).map((b) => [b.kunci, b]) : [])
  kini.forEach((k, i) => {
    const l = lama.get(k.kunci)
    lama.delete(k.kunci)
    if (!l || !itemSama(l, k)) hasil[`b:${k.kunci}`] = { ...itemnya(k), urut: l?.urut ?? urut(i) }
  })
  for (const kunci of lama.keys()) hasil[`b:${kunci}`] = null
  return hasil
}

/** Menyatukan perubahan dari perangkat lain ke keranjang yang sedang terbuka. Yang diubah di sini dipertahankan. */
export function gabungBaris(dasar: Pesanan, kini: ItemBerkunci[], baru: Pesanan): ItemBerkunci[] {
  const lama = new Map(belumDibayar(dasar).map((b) => [b.kunci, b]))
  const sana = new Map(belumDibayar(baru).map((b) => [b.kunci, b]))
  const ambil = (b: BarisPesanan): ItemBerkunci => ({ ...itemnya(b), kunci: b.kunci })
  const hasil = kini.flatMap((k) => {
    if (baru[`l:${k.kunci}`]) return []
    const l = lama.get(k.kunci), b = sana.get(k.kunci)
    if (!l || !itemSama(l, k)) return [k]
    return b ? [ambil(b)] : []
  })
  for (const [kunci, b] of sana) if (!lama.has(kunci) && !hasil.some((k) => k.kunci === kunci)) hasil.push(ambil(b))
  return hasil
}

/** Baris yang sudah dikirim ke dapur lalu dibatalkan. */
export const batalDapur = (p: Pesanan) =>
  Object.entries(p).flatMap(([kolom, isi]) => (kolom.startsWith('d:') && (isi as Dapur).batal ? [{ kunci: kolom.slice(2), ...(isi as Dapur) }] : []))

export type KeadaanDapur = 'belum' | 'dimasak' | 'siap'
/** Ringkasan dapur satu pesanan. null kalau tidak ada yang perlu dibuat. */
export function keadaanDapur(p: Pesanan): KeadaanDapur | null {
  const d = barisPesanan(p).flatMap((b) => (b.dapur && !b.dapur.batal ? [b.dapur] : []))
  if (!d.length) return null
  return d.every((x) => x.siap) ? 'siap' : d.some((x) => x.siap) ? 'dimasak' : 'belum'
}

export const tahapnya = (p: Pesanan, tahap: Tahap[]) => tahap.find((t) => t.id === p.tahap) ?? tahap[0]
/** Tahap sesudah ini, atau undefined kalau sudah di ujung. */
export const tahapBerikut = (p: Pesanan, tahap: Tahap[]) => tahap[tahap.indexOf(tahapnya(p, tahap)) + 1]
/** Sudah di tahap sebelum terakhir: tinggal diambil pemiliknya. */
export const siapDiambil = (p: Pesanan, tahap: Tahap[]) => tahap.length > 1 && tahap.indexOf(tahapnya(p, tahap)) === tahap.length - 2
