import { t } from '../inti/bahasa.ts'
import { NAMA_TABEL, type Dokumen, type JenisDokumen, type NamaTabel, type SembarangDokumen, type Tabel } from '../inti/jenis.ts'
import { kaitDokumen, skuDokumen } from '../inti/dokumen.ts'
import { Buku, butuh, terapkan, VERSI_TABEL } from '../inti/proyeksi.ts'

/**
 * Penyimpanan di perangkat. `dok` berisi semua kejadian dan tidak pernah diubah; tabel lain adalah
 * hasil hitungannya dan ditulis dalam transaksi yang sama, jadi keduanya tidak mungkin berselisih.
 */
const NAMA = 'manki'
const SKEMA = 1

/** `n` nomor urut di perangkat ini; `s` jilid catatan server kalau dokumennya datang dari sana. */
export type Tersimpan = SembarangDokumen & { n: number; sku?: string[]; kait?: string; s?: string }
/** Dokumennya saja, tanpa catatan penyimpanan. */
export const asli = ({ n: _, sku: __, s: ___, kait: ____, ...d }: Tersimpan) => d as SembarangDokumen
export interface Perubahan {
  tabel: NamaTabel
  kunci: string
  nilai: unknown
}

let db: IDBDatabase

const janji = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ya, tidak) => {
    r.onsuccess = () => ya(r.result)
    r.onerror = () => tidak(r.error)
  })
const tuntas = (tx: IDBTransaction) =>
  new Promise<void>((ya, tidak) => {
    tx.oncomplete = () => ya()
    tx.onabort = () => tidak(tx.error ?? new Error(t('Proses simpan dibatalkan', 'Saving was canceled')))
  })
/** Semua kunci yang diawali teks ini. */
const awalan = (teks: string) => IDBKeyRange.bound(teks, teks + '￿')

export async function buka(nama = NAMA): Promise<void> {
  const minta = indexedDB.open(nama, SKEMA)
  minta.onupgradeneeded = () => {
    const d = minta.result
    const dok = d.createObjectStore('dok', { keyPath: 'n', autoIncrement: true })
    dok.createIndex('id', 'id', { unique: true })
    dok.createIndex('hari', ['jenis', 'tgl'])
    dok.createIndex('nomor', 'isi.nomor')
    dok.createIndex('pelanggan', 'isi.pelanggan')
    dok.createIndex('jual', 'isi.jual')
    dok.createIndex('sku', 'sku', { multiEntry: true })
    dok.createIndex('kait', 'kait')
    for (const t of NAMA_TABEL) d.createObjectStore(t)
    const pesanan = minta.transaction!.objectStore('pesanan')
    for (const kolom of ['buka', 'nomor', 'selesai']) pesanan.createIndex(kolom, kolom)
    minta.transaction!.objectStore('seri').createIndex('unit', ['sku', 'keadaan'])
    d.createObjectStore('lokal')
  }
  db = await janji(minta)
  // Versi aplikasi yang lebih baru di tab lain perlu membuka ulang database ini.
  db.onversionchange = () => db.close()
}

const baca = (...toko: string[]) => db.transaction(toko, 'readonly')

export interface Isi {
  setelan: Record<string, unknown>
  pengguna: Tabel['pengguna'][]
  barang: Tabel['barang'][]
  pelanggan: Tabel['pelanggan'][]
  pemasok: Tabel['pemasok'][]
  saldo: Map<string, Tabel['saldo']>
  stok: Map<string, Tabel['stok']>
  /** Yang masih terbuka di cabang ini. */
  pesanan: Tabel['pesanan'][]
}

async function berkunci<T>(s: IDBObjectStore, rentang?: IDBKeyRange, potong = 0): Promise<Map<string, T>> {
  const [kunci, nilai] = await Promise.all([janji(s.getAllKeys(rentang)), janji(s.getAll(rentang))])
  return new Map(kunci.map((k, i) => [(k as string).slice(potong), nilai[i] as T]))
}

/** Isi yang selalu ada di memori: data induk dan stok cabang ini. Transaksi dibaca seperlunya. */
export async function muat(cabang: string): Promise<Isi> {
  const tx = baca('setelan', 'pengguna', 'barang', 'pelanggan', 'pemasok', 'pesanan', 'saldo', 'stok')
  const semua = (t: string) => janji(tx.objectStore(t).getAll())
  const [setelan, pengguna, barang, pelanggan, pemasok, terbuka, saldo, stok] = await Promise.all([
    berkunci<unknown>(tx.objectStore('setelan')),
    semua('pengguna'), semua('barang'), semua('pelanggan'), semua('pemasok'),
    janji<Tabel['pesanan'][]>(tx.objectStore('pesanan').index('buka').getAll()),
    berkunci<Tabel['saldo']>(tx.objectStore('saldo')),
    berkunci<Tabel['stok']>(tx.objectStore('stok'), awalan(cabang + '|'), cabang.length + 1),
  ])
  const pesanan = terbuka.filter((p) => p.cabang === cabang)
  return { setelan: Object.fromEntries(setelan), pengguna, barang, pelanggan, pemasok, pesanan, saldo, stok }
}

export const ambil = <T extends NamaTabel>(tabel: T, kunci: string): Promise<Tabel[T] | undefined> =>
  janji(baca(tabel).objectStore(tabel).get(kunci))
/** Status retur dan cetak ulang beberapa struk sekaligus. */
export async function statusJual(id: string[]): Promise<Map<string, Tabel['jual']>> {
  const s = baca('jual').objectStore('jual')
  const isi = await Promise.all(id.map((i) => janji<Tabel['jual'] | undefined>(s.get(i))))
  return new Map(id.flatMap((i, x) => (isi[x] ? [[i, isi[x]]] : [])))
}
export const semuaIsi = <T extends NamaTabel>(tabel: T, awal?: string): Promise<Map<string, Tabel[T]>> =>
  berkunci(baca(tabel).objectStore(tabel), awal === undefined ? undefined : awalan(awal))

/** Ringkasan harian satu cabang, tanggal awal dan akhir ikut. Kuncinya tanggal. */
export const harian = (cabang: string, awal: string, akhir: string): Promise<Map<string, Tabel['harian']>> =>
  berkunci(baca('harian').objectStore('harian'), IDBKeyRange.bound(`${cabang}|${awal}`, `${cabang}|${akhir}`), cabang.length + 1)
/** Tanggal ringkasan paling awal: sebelum itu tokonya belum memakai Manki. */
export const hariPertama = async (cabang: string) =>
  ((await janji(baca('harian').objectStore('harian').getKey(awalan(cabang + '|')))) as string | undefined)?.slice(cabang.length + 1)

// ---------- lokal: hanya milik perangkat ini, tidak ikut tersinkron ----------

export const bacaLokal = () => berkunci<unknown>(baca('lokal').objectStore('lokal'))
export async function tulisLokal(isi: Record<string, unknown>) {
  const tx = db.transaction('lokal', 'readwrite')
  isiLokal(tx, isi)
  await tuntas(tx)
}
function isiLokal(tx: IDBTransaction, isi: Record<string, unknown>) {
  const s = tx.objectStore('lokal')
  for (const [k, v] of Object.entries(isi)) v === undefined ? s.delete(k) : s.put(v, k)
}

// ---------- menulis dokumen ----------

/**
 * Menyimpan dokumen, tabelnya, dan catatan lokal dalam satu transaksi: semuanya tersimpan atau tidak sama sekali.
 * Dokumen yang sudah ada dilewati, jadi kiriman dobel tidak pernah dihitung dua kali.
 * `nomor`: nomor lokal terakhir sebelum dan sesudahnya, kalau dokumennya dari server (`jilid`) dan ada yang baru.
 */
export async function catat(
  dokumen: SembarangDokumen[],
  lokal: Record<string, unknown> = {},
  jilid?: string,
): Promise<{ baru: SembarangDokumen[]; ubah: Perubahan[]; nomor: { sebelum: number; akhir: number } | null }> {
  const toko = new Set<string>(['dok', 'lokal'])
  for (const d of dokumen) {
    if (d.jenis === 'setelan' || d.jenis === 'foto') toko.add(d.jenis)
    for (const [t] of butuh(d)) toko.add(t)
  }
  const tx = db.transaction([...toko], 'readwrite', { durability: 'strict' })
  const akhir = tuntas(tx)
  try {
    const dok = tx.objectStore('dok')
    const terakhir = jilid && janji(dok.openKeyCursor(null, 'prev'))
    const ada = await Promise.all(dokumen.map((d) => janji(dok.index('id').getKey(d.id))))
    const baru = [...new Map(dokumen.filter((_, i) => ada[i] === undefined).map((d) => [d.id, d])).values()]

    const isi = new Map<string, unknown>()
    const kunci = new Map(baru.flatMap(butuh).map((k) => [k.join('/'), k]))
    await Promise.all([...kunci].map(async ([jalur, [t, k]]) => isi.set(jalur, await janji(tx.objectStore(t).get(k)))))

    const ubah = new Map<string, Perubahan>()
    const lembaran = {
      ambil: (t: NamaTabel, k: string) => isi.get(`${t}/${k}`) as never,
      taruh: (tabel: NamaTabel, k: string, nilai: unknown) => {
        isi.set(`${tabel}/${k}`, nilai)
        ubah.set(`${tabel}/${k}`, { tabel, kunci: k, nilai })
      },
    }
    const sebelum = terakhir ? (((await terakhir)?.key as number | undefined) ?? 0) : 0
    let tambah: IDBRequest<IDBValidKey> | undefined
    for (const d of baru) {
      terapkan(d, lembaran)
      const sku = skuDokumen(d), kait = kaitDokumen(d)
      tambah = dok.add({ ...asli(d as Tersimpan), ...(sku.length && { sku }), ...(kait && { kait }), ...(jilid && { s: jilid }) })
    }
    for (const { tabel, kunci, nilai } of ubah.values()) tx.objectStore(tabel).put(nilai, kunci)
    isiLokal(tx, lokal)
    await akhir
    return { baru, ubah: [...ubah.values()], nomor: jilid && tambah ? { sebelum, akhir: tambah.result as number } : null }
  } catch (salah) {
    try {
      tx.abort()
    } catch {
      // Sudah batal sendiri.
    }
    await akhir.catch((asli) => {
      throw asli ?? salah
    })
    throw salah
  }
}

// ---------- membaca dokumen ----------

const kumpulan = () => baca('dok').objectStore('dok')

export const dokumen = (id: string): Promise<Tersimpan | undefined> => janji(kumpulan().index('id').get(id))
export const banyakDokumen = () => janji(kumpulan().count())
export const banyakJual = () => janji(kumpulan().index('hari').count(IDBKeyRange.bound(['jual', ''], ['jual', '~'])))
/** Dokumen sesudah nomor `n`, untuk cadangan dan sinkron. */
export const sesudah = (n: number, banyak: number): Promise<Tersimpan[]> =>
  janji(kumpulan().getAll(IDBKeyRange.lowerBound(n, true), banyak))
export const banyakSesudah = (n: number) => janji(kumpulan().count(IDBKeyRange.lowerBound(n, true)))

/** Dokumen sesudah nomor `n` yang belum pernah lewat server, sebagai teks JSON sampai kira-kira `maks` huruf. */
export async function antrean(n: number, jilid: string, maks: number): Promise<{ isi: string[]; n: number }> {
  const isi: string[] = []
  for (let besar = 0; besar < maks; ) {
    const halaman = await sesudah(n, 200)
    if (!halaman.length) break
    for (const d of halaman) {
      if (besar >= maks) break
      n = d.n
      if (d.s !== jilid) besar += isi[isi.push(JSON.stringify(asli(d))) - 1].length
    }
  }
  return { isi, n }
}

/** Semua dokumen jenis ini di rentang tanggal, urut waktu. */
export async function padaTanggal<J extends JenisDokumen>(jenis: J, awal: string, akhir = awal): Promise<Dokumen<J>[]> {
  const isi = await janji(kumpulan().index('hari').getAll(IDBKeyRange.bound([jenis, awal], [jenis, akhir])))
  return isi.sort((a, b) => a.waktu - b.waktu)
}
export const bernomor = (nomor: string): Promise<Tersimpan[]> => janji(kumpulan().index('nomor').getAll(nomor))
export const milikPelanggan = (id: string): Promise<Tersimpan[]> => janji(kumpulan().index('pelanggan').getAll(id))
/** Retur dan cetak ulang dari satu struk. */
export const tentangJual = (id: string): Promise<Tersimpan[]> => janji(kumpulan().index('jual').getAll(id))

/** Pembayaran, uang muka, dan pembelian satu pesanan atau pemasok. */
export const terkait = (id: string): Promise<Tersimpan[]> => janji(kumpulan().index('kait').getAll(id))

/** Dari yang terakhir, sampai `maks` yang memenuhi `cocok`. */
const mundur = <T>(sumber: IDBIndex, kunci: IDBValidKey | null, maks: number, cocok = (_: T) => true) =>
  new Promise<T[]>((ya, tidak) => {
    const hasil: T[] = []
    const r = sumber.openCursor(kunci, 'prev')
    r.onerror = () => tidak(r.error)
    r.onsuccess = () => {
      const c = r.result
      if (!c || hasil.length >= maks) return ya(hasil)
      if (cocok(c.value)) hasil.push(c.value)
      c.continue()
    }
  })
/** Pergerakan stok satu barang, terbaru dulu. */
export const gerakStok = (sku: string, maks: number) => mundur<Tersimpan>(kumpulan().index('sku'), sku, maks)

const milik = (tabel: NamaTabel) => baca(tabel).objectStore(tabel)
/** Pesanan yang sudah diambil atau dibatalkan, terbaru dulu. */
export const pesananSelesai = (cabang: string, maks: number) =>
  mundur<Tabel['pesanan']>(milik('pesanan').index('selesai'), null, maks, (p) => p.cabang === cabang)
export const pesananBernomor = (nomor: string): Promise<Tabel['pesanan'][]> => janji(milik('pesanan').index('nomor').getAll(nomor))
/** Unit bernomor seri dari satu barang. */
export const unitSeri = (sku: string, keadaan: Tabel['seri']['keadaan']): Promise<Tabel['seri'][]> =>
  janji(milik('seri').index('unit').getAll([sku, keadaan]))

// ---------- membangun ulang ----------

/** Menghitung semua tabel dari nol di memori. Dibaca bertahap supaya kasir tetap bisa menyimpan. */
export async function hitungUlang(kemajuan?: (n: number) => void): Promise<Buku> {
  const buku = new Buku()
  for (let n = 0, sudah = 0; ; ) {
    const isi = await sesudah(n, 1000)
    if (!isi.length) return buku
    for (const d of isi) terapkan(d, buku)
    n = isi.at(-1)!.n
    kemajuan?.((sudah += isi.length))
  }
}

/** Tulisan yang sama untuk isi yang sama, apa pun urutan kolomnya. */
const baku = (x: unknown): string =>
  JSON.stringify(x, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  )

/** Banyaknya baris tabel tersimpan yang berbeda dari hasil hitung ulang. */
export async function bandingkan(buku: Buku): Promise<number> {
  let beda = 0
  for (const t of NAMA_TABEL) {
    const ada = await semuaIsi(t)
    for (const k of new Set([...ada.keys(), ...buku.tabel[t].keys()])) if (baku(ada.get(k)) !== baku(buku.tabel[t].get(k))) beda++
  }
  return beda
}

export async function bangunUlang(kemajuan?: (n: number) => void) {
  const buku = await hitungUlang(kemajuan)
  const tx = db.transaction([...NAMA_TABEL, 'lokal'], 'readwrite', { durability: 'strict' })
  for (const t of NAMA_TABEL) {
    const s = tx.objectStore(t)
    s.clear()
    for (const [k, v] of buku.tabel[t]) s.put(v, k)
  }
  isiLokal(tx, { versiTabel: VERSI_TABEL })
  await tuntas(tx)
}

/** Mengosongkan semuanya, termasuk catatan lokal. Hanya untuk mengganti isi dari berkas cadangan. */
export async function kosongkan() {
  const semua = [...db.objectStoreNames]
  const tx = db.transaction(semua, 'readwrite', { durability: 'strict' })
  for (const t of semua) tx.objectStore(t).clear()
  await tuntas(tx)
}
