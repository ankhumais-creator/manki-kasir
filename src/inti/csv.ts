/** Impor barang dari berkas CSV/tempelan spreadsheet, dan ekspor CSV yang dibuka rapi di Excel. */
import { t } from './bahasa.ts'
import type { Seribu } from './jenis.ts'

/** Nomor baris asli di berkas, karena baris kosong dibuang. */
const nomorBaris = new WeakMap<string[], number>()

export function uraiTabel(teks: string): string[][] {
  const t = teks.replace(/^\uFEFF/, '')
  const judul = /^\s*(?:"(?:[^"]|"")*"|[^"\r\n])*/.exec(t)![0].replace(/"(?:[^"]|"")*"/g, '')
  const banyak = (c: string) => judul.split(c).length
  // Seri dimenangkan tab: tempelan spreadsheet boleh punya koma di judulnya.
  const pemisah = [';', ','].reduce((a, c) => (banyak(c) > banyak(a) ? c : a), '\t')
  // 

  const hasil: string[][] = []
  let baris: string[] = [], sel = '', dikutip = false, nomor = 0
  const tutupBaris = () => {
    baris.push(sel)
    nomor++
    if (baris.some((s) => s.trim())) nomorBaris.set(baris, nomor), hasil.push(baris)
    ;(baris = []), (sel = '')
  }
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (dikutip) {
      if (c !== '"') sel += c
      else if (t[i + 1] === '"') (sel += '"'), i++
      else dikutip = false
    } else if (c === '"' && !sel) dikutip = true
    else if (c === pemisah) baris.push(sel), (sel = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      tutupBaris()
    } else sel += c
  }
  if (sel || baris.length) tutupBaris()
  return hasil
}

/**
 * Satu pemisah yang muncul sekali dan diikuti bukan 3 angka dianggap desimal; selain itu ribuan.
 * `komaDesimal`: untuk jumlah barang, "1,250" tetap 1,25.
 */
function bacaAngka(teks: string, komaDesimal = false): number | null {
  if (!/^\d+([.,]\d+)*[.,]?$/.test(teks)) return null
  const t = teks.replace(/[.,]$/, '')
  const pemisah = t.match(/[.,]/g) ?? []
  const akhir = pemisah.at(-1)
  if (!akhir) return Number(t)
  const [utuh, pecahan] = [t.slice(0, t.lastIndexOf(akhir)), t.slice(t.lastIndexOf(akhir) + 1)]
  const desimal = pemisah.some((p) => p !== akhir) || (pemisah.length === 1 && (pecahan.length !== 3 || (komaDesimal && akhir === ',')))
  const ribuan = desimal ? utuh : t
  if (!/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(ribuan) || new Set(ribuan.match(/[.,]/g)).size > 1) return null
  if (desimal && ribuan.includes(akhir)) return null
  return Number(ribuan.replace(/[.,]/g, '') + (desimal ? '.' + pecahan : ''))
}

export function bacaUang(teks: string): number | null {
  const n = bacaAngka(teks.replace(/\s/g, '').replace(/^(rp\.?|idr)/i, '').replace(/,-$/, ''))
  return n === null ? null : Math.round(n)
}

/** Boleh minus: stok yang terjual sebelum barang masuknya dicatat. */
const bacaBanyak = (teks: string): Seribu | null => {
  const t = teks.replace(/\s/g, ''), minus = /^[-−]/.test(t)
  const n = bacaAngka(minus ? t.slice(1) : t, true)
  return n === null ? null : Math.round(minus ? n * -1000 : n * 1000)
}

export type KolomImpor = 'nama' | 'harga' | 'modal' | 'stok' | 'barcode' | 'satuan' | 'kategori' | 'isi' | 'batasStok'

/** Yang disebut lebih dulu didahulukan: berkas yang punya kolom Kode dan Barcode memakai Barcode-nya. */
const SINONIM: Record<KolomImpor, string[]> = {
  nama: ['nama', 'nama barang', 'nama produk', 'nama item', 'barang', 'produk', 'item', 'name', 'product', 'product name', 'item name'],
  harga: ['harga jual', 'harga', 'harga satuan', 'price', 'selling price', 'sell price', 'sale price'],
  modal: ['modal', 'harga modal', 'harga beli', 'harga pokok', 'hpp', 'cost', 'cost price', 'buy price', 'purchase price'],
  stok: ['stok', 'stock', 'stok awal', 'jumlah', 'jumlah stok', 'persediaan', 'qty', 'quantity'],
  barcode: ['barcode', 'kode barcode', 'kode batang', 'ean', 'upc', 'kode', 'kode barang', 'kode produk', 'kode item', 'sku', 'plu'],
  satuan: ['satuan', 'unit', 'uom'],
  kategori: ['kategori', 'category', 'jenis', 'golongan', 'kelompok'],
  isi: ['isi', 'kemasan', 'ukuran', 'size'],
  batasStok: ['batas stok', 'stok minimum', 'stok minimal', 'minimal stok', 'min stok', 'min stock', 'minimum stock', 'low stock', 'batasstok'],
}

export function tebakKolom(judul: string[]): Partial<Record<KolomImpor, number>> {
  const bersih = judul.map((j) => j.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim())
  const hasil: Partial<Record<KolomImpor, number>> = {}
  for (const [kolom, nama] of Object.entries(SINONIM) as [KolomImpor, string[]][]) {
    const cocok = nama.find((n) => bersih.includes(n))
    if (cocok) hasil[kolom] = bersih.indexOf(cocok)
  }
  return hasil
}

/** Nomor baris di berkas untuk tiap hasil `susunImpor`. */
export const barisBerkas = new WeakMap<BarisImpor, number>()

export interface BarisImpor {
  nama: string
  harga: number
  modal?: number
  stok?: Seribu
  barcode: string[]
  satuan?: string
  kategori?: string
  isi?: string
  batasStok?: Seribu
}

/** `baris` termasuk baris judul, seperti keluaran `uraiTabel`. */
export function susunImpor(
  baris: string[][],
  kolom: Partial<Record<KolomImpor, number>>,
): { barang: BarisImpor[]; salah: { baris: number; sebab: string }[] } {
  const barang: BarisImpor[] = []
  const salah: { baris: number; sebab: string }[] = []
  const terpakai = new Map<string, number>()
  baris.slice(1).forEach((r, i) => {
    const nomor = nomorBaris.get(r) ?? i + 2
    const sel = (k: KolomImpor) => {
      const n = kolom[k]
      // Tanda petik di depan ditambahkan `tulisCsv`.
      return n === undefined ? '' : (r[n] ?? '').trim().replace(/^'(?=[=+\-@])/, '')
    }
    const sebab: string[] = []
    const nama = sel('nama')
    if (!nama) sebab.push(t('Nama kosong', 'Name is empty'))
    else if (nama.length > 80) sebab.push(t('Nama lebih dari 80 huruf', 'Name is over 80 characters'))

    const angka = (k: KolomImpor, baca: (t: string) => number | null, label: string) => {
      const teks = sel(k)
      if (!teks) return undefined
      const n = baca(teks)
      if (n === null) sebab.push(t(`${label} "${teks}" bukan angka`, `${label} "${teks}" is not a number`))
      return n ?? undefined
    }
    const item: BarisImpor = { nama, harga: angka('harga', bacaUang, t('Harga', 'Price')) ?? 0, barcode: [] }
    const modal = angka('modal', bacaUang, t('Modal', 'Cost'))
    const stok = angka('stok', bacaBanyak, t('Stok', 'Stock'))
    const batasStok = angka('batasStok', bacaBanyak, t('Batas stok', 'Low stock'))

    const kode = sel('barcode')
    if (/\d([.,]\d+)?e\+\d+/i.test(kode)) sebab.push(t('Barcode rusak di Excel, ubah kolomnya jadi Teks', 'Excel broke the barcode. Set that column to Text'))
    else item.barcode = [...new Set(kode.split(/[;|,]/).map((k) => k.trim()).filter(Boolean))]
    for (const k of item.barcode)
      if (terpakai.has(k)) sebab.push(t(`Barcode ${k} sudah dipakai di baris ${terpakai.get(k)}`, `Barcode ${k} is already used on row ${terpakai.get(k)}`))

    if (sebab.length) return void salah.push(...sebab.map((s) => ({ baris: nomor, sebab: s })))
    for (const k of item.barcode) terpakai.set(k, nomor)
    if (modal !== undefined) item.modal = modal
    if (stok !== undefined) item.stok = stok
    if (batasStok !== undefined) item.batasStok = batasStok
    for (const k of ['satuan', 'kategori', 'isi'] as const) if (sel(k)) item[k] = sel(k)
    barisBerkas.set(item, nomor)
    barang.push(item)
  })
  return { barang, salah }
}

export function tulisCsv(baris: (string | number)[][]): string {
  const sel = (x: string | number) => {
    // Teks yang diawali tanda ini dijalankan Excel sebagai rumus.
    const t = typeof x === 'number' ? String(x) : /^[=+\-@\t\r]/.test(x) ? "'" + x : x
    return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  return '\uFEFF' + baris.map((r) => r.map(sel).join(';') + '\r\n').join('')
}
