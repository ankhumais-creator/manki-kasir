import { t } from '../inti/bahasa.ts'
import type { Barang, IsiDokumen, Kategori, SatuanLain, Seribu, Ubahan, Varian } from '../inti/jenis.ts'
import { barisBerkas, tulisCsv, type BarisImpor } from '../inti/csv.ts'
import { kunciStok } from '../inti/hitung.ts'
import { boleh } from '../inti/izin.ts'
import { acak, idBaru, tanggal } from '../inti/jam.ts'
import { jenisToko } from '../inti/jenis-toko.ts'
import { angka, jumlah, denganSatuan } from '../inti/uang.ts'
import { warnaOtomatis } from '../inti/warna.ts'
import { data, type Kejadian, type Opsi } from './data.svelte.ts'
import { aturSetelan } from './aksi.ts'

/** Impor dan ekspor barang. Berkas hasil ekspor bisa diimpor lagi tanpa mengubah apa pun. */

const rapi = (t = '') => t.trim().toLowerCase().replace(/\s+/g, ' ')

/** Dijual menurut timbangan atau ukuran, jadi jumlahnya boleh pecahan. */
export const satuanUkur = (satuan: string) => /^(kg|kilo|kilogram|ons|gr|gram|g|m|meter|cm|m2|l|liter|ml)$/i.test(satuan.trim())

// ---------- kategori ----------

/** Kategori dengan nama ini: yang sudah ada, atau yang baru dibuat. */
export async function kategoriBernama(nama: string, opsi?: Opsi): Promise<string> {
  const ada = data.setelan.kategori.find((k) => rapi(k.nama) === rapi(nama))
  if (ada) return ada.id
  const id = `k${acak(6)}`
  await aturSetelan({ kategori: [...data.setelan.kategori, { id, nama: nama.trim() }] }, opsi)
  return id
}

// ---------- merencanakan ----------

export interface Langkah {
  id: string
  nama: string
  baris: number
  /** Yang berubah, untuk dibaca sebelum disimpan: "harga Rp3.500 jadi Rp4.000". */
  ket: string
}
interface BarisStok {
  sku: string
  ubah: Seribu
  modal?: number
}
export interface Rencana {
  baru: Langkah[]
  ubah: Langkah[]
  /** Sudah sama persis dengan yang ada. */
  sama: number
  salah: { baris: number; sebab: string }[]
  kategori: Kategori[]
  tulis: Map<string, { ubah: Ubahan<Barang>; stok: BarisStok[]; baru: boolean }>
}

interface Sasaran {
  b: Barang
  v?: Varian
  s?: SatuanLain
}

const kunciNama = (nama: string, isi?: string) => `${rapi(nama)}|${rapi(isi)}`
const tambahKe = <T>(peta: Map<string, T[]>, kunci: string, x: T) => {
  const ada = peta.get(kunci)
  if (ada) ada.push(x)
  else peta.set(kunci, [x])
}

/**
 * Mencocokkan isi berkas dengan barang yang ada: barcode dulu, lalu nama dan isi kemasannya.
 * `adaStok`: berkasnya punya kolom stok, jadi sel yang kosong berarti stoknya memang tidak dihitung.
 */
export function rencanakan(isi: BarisImpor[], salahBerkas: Rencana['salah'], adaStok: boolean): Rencana {
  const kode = new Map<string, Sasaran>()
  const nama = new Map<string, Sasaran[]>()
  const namaSaja = new Map<string, Sasaran[]>()
  // Barang nonaktif dimasukkan belakangan, jadi yang aktif selalu didahulukan.
  for (const b of [...data.barang].sort((x, y) => Number(!!x.nonaktif) - Number(!!y.nonaktif))) {
    const pasang = (s: Sasaran, barcode: string[] = []) => barcode.forEach((k) => kode.has(k) || kode.set(k, s))
    const daftarkan = (s: Sasaran, n: string) => (tambahKe(nama, kunciNama(n, b.isi), s), tambahKe(namaSaja, rapi(n), s))
    pasang({ b }, b.barcode)
    daftarkan({ b }, b.nama)
    for (const v of b.varian ?? []) pasang({ b, v }, v.barcode), daftarkan({ b, v }, `${b.nama} ${v.nama}`)
    for (const s of b.satuanLain ?? []) pasang({ b, s }, s.barcode)
  }

  const r: Rencana = { baru: [], ubah: [], sama: 0, salah: [...salahBerkas], kategori: [], tulis: new Map() }
  const kategoriku = new Map(data.setelan.kategori.map((k) => [rapi(k.nama), k.id]))
  const idKategori = (n: string) => {
    let id = kategoriku.get(rapi(n))
    if (!id) {
      id = `k${acak(6)}`
      kategoriku.set(rapi(n), id)
      r.kategori.push({ id, nama: n.trim() })
    }
    return id
  }

  const nomor = (x: BarisImpor) => barisBerkas.get(x) ?? 0
  const tolak = (x: BarisImpor, sebab: string) => void r.salah.push({ baris: nomor(x), sebab })
  const skunya = ({ b, v }: Sasaran) => kunciStok(b.id, v?.id)
  const terpakai = new Map<string, number>()
  const kena = new Map<BarisImpor, Sasaran>()
  const ambil = (x: BarisImpor, s: Sasaran) => (terpakai.set(skunya(s), nomor(x)), kena.set(x, s))

  // Barcode dicocokkan dulu untuk semua baris, supaya nama yang kembar tidak merebut barang milik baris lain.
  const sisa = isi.filter((x) => {
    const milik = x.barcode.flatMap((k) => kode.get(k) ?? [])
    if (!milik.length) return true
    const [s] = milik
    if (new Set(milik.map((m) => m.b.id + (m.v?.id ?? '') + (m.s?.id ?? ''))).size > 1) tolak(x, t(`Barcode-nya milik ${milik[0].b.nama} dan ${milik[1].b.nama}`, `The barcodes belong to ${milik[0].b.nama} and ${milik[1].b.nama}`))
    else if (s.s) tolak(x, t(`Barcode ini milik satuan ${s.s.nama} dari ${s.b.nama}. Ubah di form barangnya`, `This barcode belongs to the ${s.s.nama} unit of ${s.b.nama}. Edit it in the item form`))
    else if (terpakai.has(skunya(s))) tolak(x, t(`Barangnya sama dengan baris ${terpakai.get(skunya(s))}`, `Same item as row ${terpakai.get(skunya(s))}`))
    else ambil(x, s)
    return false
  })

  const barunya = new Map<string, { baris: number; berkode: boolean }>()
  for (const x of sisa) {
    const bebas = (s: Sasaran) => !terpakai.has(skunya(s))
    const senama = namaSaja.get(rapi(x.nama)) ?? []
    // Isi kemasan yang berbeda berarti barang yang berbeda: garam 250 g dan garam 500 g.
    const persis = nama.get(kunciNama(x.nama, x.isi))?.filter(bebas)
    const cocok = persis?.find((s) => rapi(data.kategorinya(s.b.kategori)) === rapi(x.kategori)) ?? persis?.[0]
    const mirip = senama.filter((s) => bebas(s) && (!x.isi || !s.b.isi))
    if (cocok || mirip.length === 1) {
      ambil(x, cocok ?? mirip[0])
      continue
    }
    if (mirip.length) {
      tolak(x, t(`Ada ${mirip.length} barang bernama ${x.nama}. Lengkapi kolom Isi atau Barcode biar jelas yang mana`, `${mirip.length} items are named ${x.nama}. Fill in Size or Barcode to match the right one`))
      continue
    }
    const kembar = barunya.get(kunciNama(x.nama, x.isi))
    const lama = nama.get(kunciNama(x.nama, x.isi))?.[0]
    if (kembar && !(x.barcode.length && kembar.berkode)) tolak(x, t(`Barangnya sama dengan baris ${kembar.baris}`, `Same item as row ${kembar.baris}`))
    else if (lama && !x.barcode.length) tolak(x, t(`Barangnya sama dengan baris ${terpakai.get(skunya(lama))}`, `Same item as row ${terpakai.get(skunya(lama))}`))
    else barunya.set(kunciNama(x.nama, x.isi), { baris: nomor(x), berkode: !!x.barcode.length })
    if (r.salah.at(-1)?.baris === nomor(x)) continue

    const id = idBaru()
    const satuan = x.satuan ?? jenisToko(data.setelan.jenis).satuan[0]
    const lacak = adaStok ? x.stok !== undefined : data.punya('stok')
    const pecahan = [x.stok, x.batasStok].some((n) => n !== undefined && n % 1000)
    r.tulis.set(id, {
      baru: true,
      ubah: {
        nama: x.nama, harga: x.harga, satuan, lacak, warna: warnaOtomatis(x.nama),
        kategori: x.kategori ? idKategori(x.kategori) : '',
        ...(x.isi && { isi: x.isi }),
        ...(x.barcode.length && { barcode: x.barcode }),
        ...(x.batasStok !== undefined && { batasStok: x.batasStok }),
        ...((pecahan || (data.punya('timbang') && satuanUkur(satuan))) && { timbang: true }),
      },
      stok: x.stok || x.modal ? [{ sku: id, ubah: x.stok ?? 0, ...(x.modal && { modal: x.modal * 1000 }) }] : [],
    })
    r.baru.push({
      id, nama: x.nama, baris: nomor(x),
      ket: [x.harga ? `Rp${angka(x.harga)}` : t('tanpa harga', 'no price'), x.stok !== undefined && t(`stok ${denganSatuan(x.stok, satuan)}`, `stock ${denganSatuan(x.stok, satuan)}`), x.kategori].filter(Boolean).join(', '),
    })
  }

  for (const [x, { b, v }] of kena) {
    if (b.varian?.length && !v && x.stok !== undefined) {
      tolak(x, t(`Stok ${b.nama} dihitung per varian. Tulis satu baris tiap varian, misalnya "${b.nama} ${b.varian[0].nama}"`, `${b.nama} tracks stock by variant. Use one row per variant, like "${b.nama} ${b.varian[0].nama}"`))
      continue
    }
    const ada = r.tulis.get(b.id)
    const ubah: Ubahan<Barang> = ada?.ubah ?? {}
    const beda: string[] = []
    const kini = (ubah.varian ?? b.varian)?.find((n) => n.id === v?.id)
    const harga = v ? (kini?.harga ?? b.harga) : b.harga
    // Harga kosong di berkas tidak menghapus harga yang sudah ada.
    const hargaBaru = x.harga && x.harga !== harga ? x.harga : undefined
    const barcodeLama = (v ? kini?.barcode : b.barcode) ?? []
    const barcodeBaru = x.barcode.filter((k) => !barcodeLama.includes(k))
    if (hargaBaru) beda.push(t(`harga Rp${angka(harga)} jadi Rp${angka(hargaBaru)}`, `price Rp${angka(harga)} to Rp${angka(hargaBaru)}`))
    if (barcodeBaru.length) beda.push(t('barcode baru', 'new barcode'))
    if (v) {
      if (hargaBaru || barcodeBaru.length)
        ubah.varian = (ubah.varian ?? b.varian!).map((n) =>
          n.id !== v.id ? n : { ...n, ...(hargaBaru && { harga: hargaBaru }), ...(barcodeBaru.length && { barcode: [...barcodeLama, ...barcodeBaru] }) },
        )
    } else {
      if (hargaBaru) ubah.harga = hargaBaru
      if (barcodeBaru.length) ubah.barcode = [...barcodeLama, ...barcodeBaru]
      if (rapi(x.nama) !== rapi(b.nama)) (ubah.nama = x.nama), beda.push(t(`dulu ${b.nama}`, `was ${b.nama}`))
      if (x.satuan && rapi(x.satuan) !== rapi(b.satuan)) (ubah.satuan = x.satuan), beda.push(t(`satuan ${x.satuan}`, `unit ${x.satuan}`))
      if (x.isi && rapi(x.isi) !== rapi(b.isi)) (ubah.isi = x.isi), beda.push(t(`isi ${x.isi}`, `size ${x.isi}`))
      if (x.kategori && rapi(x.kategori) !== rapi(data.kategorinya(b.kategori))) (ubah.kategori = idKategori(x.kategori)), beda.push(t(`kategori ${x.kategori}`, `category ${x.kategori}`))
      if (x.batasStok !== undefined && x.batasStok !== b.batasStok) (ubah.batasStok = x.batasStok), beda.push(t(`batas stok ${jumlah(x.batasStok)}`, `low stock ${jumlah(x.batasStok)}`))
    }
    if (b.nonaktif) (ubah.nonaktif = null), beda.push(t('diaktifkan lagi', 'active again'))

    const sku = kunciStok(b.id, v?.id)
    const s = data.stok.get(sku)
    const geser = x.stok === undefined ? 0 : x.stok - (s?.jumlah ?? 0)
    const modal = x.modal && x.modal !== Math.round((s?.modal ?? 0) / 1000) ? x.modal : undefined
    if (x.stok !== undefined && !b.lacak) ubah.lacak = true
    if (geser || ubah.lacak) beda.push(`${t('stok', 'stock')} ${b.lacak ? `${jumlah(s?.jumlah ?? 0)} ${t('jadi', 'to')} ` : ''}${jumlah(x.stok!)}`)
    if (modal) beda.push(`${t('modal', 'cost')} Rp${angka(modal)}`)
    if (!beda.length) {
      r.sama++
      continue
    }
    const stok = [...(ada?.stok ?? []), ...(geser || modal ? [{ sku, ubah: geser, ...(modal && { modal: modal * 1000 }) }] : [])]
    r.tulis.set(b.id, { baru: false, ubah, stok })
    r.ubah.push({ id: b.id, nama: x.nama, baris: nomor(x), ket: beda.join(', ') })
  }
  r.salah.sort((a, b) => a.baris - b.baris)
  return r
}

// ---------- menyimpan ----------

const potong = <T>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n))
/** Barang per dokumen, dan dokumen barang per transaksi: cukup kecil supaya layar tetap bisa digambar di antaranya. */
const PER_DOKUMEN = 200
const PER_SIMPAN = 2

/**
 * Bertahap, dan tiap tahap tersimpan utuh. Kalau terputus di tengah, impor yang sama tinggal diulang:
 * yang sudah masuk dikenali sebagai barang yang sama.
 */
export async function jalankanImpor(r: Rencana, kemajuan: (bagian: number) => void, opsi: Opsi = {}) {
  if (r.kategori.length) await aturSetelan({ kategori: [...data.setelan.kategori, ...r.kategori] }, opsi)
  const semua = [...r.tulis]
  const dokumen = potong(semua, PER_DOKUMEN).map((isi): Kejadian[] => {
    const barang = isi.filter(([, x]) => Object.keys(x.ubah).length).map(([id, { ubah }]) => ({ id, ubah }))
    const awal = isi.flatMap(([, x]) => (x.baru ? x.stok : []))
    const lama = isi.flatMap(([, x]) => (x.baru ? [] : x.stok))
    const stok = (alasan: IsiDokumen['stok']['alasan'], baris: BarisStok[]): Kejadian[] =>
      baris.length ? [['stok', { alasan, catatan: t('Impor', 'Import'), baris }]] : []
    return [
      ...(barang.length ? [['barang', { barang }] satisfies Kejadian] : []),
      ...stok('awal', awal),
      ...stok('koreksi', lama.filter((b) => b.ubah)),
      ...stok('modal', lama.filter((b) => !b.ubah)),
    ]
  })
  const tahap = potong(dokumen, PER_SIMPAN)
  for (const [i, d] of tahap.entries()) {
    await data.catatSemua(d.flat(), opsi)
    kemajuan((i + 1) / tahap.length)
    await new Promise((lanjut) => setTimeout(lanjut))
  }
}

// ---------- ekspor ----------

/** Angka untuk Excel berbahasa Indonesia: koma untuk pecahan, tanpa titik ribuan. */
const banyaknya = (n: Seribu) => (n % 1000 ? jumlah(n).replaceAll('.', '').replace('−', '-') : n / 1000)

/** Semua barang aktif. Barang bervarian ditulis satu baris tiap varian. */
export function berkasBarang(): File {
  const lihatModal = !!data.saya && boleh(data.saya.peran, 'modal')
  const urutan = new Map(data.setelan.kategori.map((k, i) => [k.id, i]))
  const abjad = new Intl.Collator('id', { numeric: true })
  const semua = data.barang
    .filter((b) => !b.nonaktif)
    .sort((a, b) => (urutan.get(a.kategori) ?? 1e6) - (urutan.get(b.kategori) ?? 1e6) || abjad.compare(a.nama, b.nama))
  const baris = semua.flatMap((b) =>
    (b.varian?.length ? b.varian : [undefined]).map((v) => {
      const s = data.stok.get(kunciStok(b.id, v?.id))
      const barcode = (v ? v.barcode : b.barcode) ?? []
      return [
        v ? `${b.nama} ${v.nama}` : b.nama, b.isi ?? '', data.kategorinya(b.kategori), b.satuan, v?.harga ?? b.harga,
        ...(lihatModal ? [s?.modal ? Math.round(s.modal / 1000) : ''] : []),
        b.lacak ? banyaknya(s?.jumlah ?? 0) : '',
        b.batasStok === undefined ? '' : banyaknya(b.batasStok),
        // Garis di ujungnya membuat Excel membacanya sebagai teks, jadi barcode panjang tidak berubah jadi 8,99E+12.
        barcode.map((k) => k + '|').join(''),
      ]
    }),
  )
  const judul = [
    t('Nama', 'Name'), t('Isi', 'Size'), t('Kategori', 'Category'), t('Satuan', 'Unit'), t('Harga', 'Price'), ...(lihatModal ? [t('Modal', 'Cost')] : []),
    t('Stok', 'Stock'), t('Batas stok', 'Low stock'), 'Barcode',
  ]
  const nama = rapi(data.setelan.nama).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'toko'
  return new File([tulisCsv([judul, ...baris])], `barang-${nama}-${tanggal(data.kini())}.csv`, { type: 'text/csv' })
}
