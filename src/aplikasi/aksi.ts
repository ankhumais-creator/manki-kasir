import type {
  AlasanStok, Barang, Cabang, Dokumen, IsiDokumen, Metode, Pelanggan, Pengguna, Peran, Printer, Seribu, Setelan, Shift, Ubahan,
} from '../inti/jenis.ts'
import { bagiKembali, hitungRetur, kunciStok, modalRataRata, poinRetur } from '../inti/hitung.ts'
import { t } from '../inti/bahasa.ts'
import { acak, geserTanggal, idBaru } from '../inti/jam.ts'
import { hashPin } from '../inti/izin.ts'
import { gabung } from '../inti/laporan.ts'
import type { IdKas } from '../inti/modul.ts'
import { uangLaci, VERSI_TABEL } from '../inti/proyeksi.ts'
import { keWhatsapp, susunRetur, susunShift, susunStruk, type BarisCetak, type KeteranganStruk } from '../inti/struk.ts'
import * as db from '../data/db.ts'
import type { Cadangan } from '../data/cadangan.ts'
import { asli, diAndroid, keAndroid } from '../perangkat/asli.ts'
import { data, pesanSalah, type Kejadian, type Opsi } from './data.svelte.ts'
import { cocokPin, kasir } from './kasir.svelte.ts'

/** Yang tidak dibutuhkan untuk mulai berjualan diunduh saat pertama kali dipakai. */
const cetak = async (p: Printer, baris: BarisCetak[], laci = false) => (await import('../perangkat/cetak.ts')).cetak(p, baris, laci)

/** Semua yang mengubah data di luar keranjang. Kegagalan dilempar sebagai Error berpesan untuk pengguna. */

/** Hanya kolom yang berubah. Kolom yang dikosongkan menjadi null. */
export function selisih<T extends object>(lama: Partial<T>, baru: Partial<T>): Ubahan<T> {
  const hasil: Record<string, unknown> = {}
  const a = lama as Record<string, unknown>, b = baru as Record<string, unknown>
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (k !== 'id' && JSON.stringify(a[k]) !== JSON.stringify(b[k])) hasil[k] = b[k] ?? null
  return hasil as Ubahan<T>
}

// ---------- mulai ----------

export interface BarangContoh {
  barang: Omit<Barang, 'id' | 'kategori'> & { kategori: string }
  /** Per satuan dasar. */
  modal?: number
  stok?: number
  /** Stok menurut id varian, untuk barang bervarian. */
  stokVarian?: Record<string, number>
  /** Nama barang contoh lain yang jadi bahannya, dan banyaknya per satu satuan. */
  resep?: [nama: string, jumlah: number][]
  /** Stok awalnya kedaluwarsa sekian hari lagi. */
  expHari?: number
  /** Data URL. */
  foto?: string
}

export async function mulaiToko(isian: {
  jenis: string; nama: string; alamat?: string; telepon?: string; pemilik?: string; contoh?: BarangContoh[]
}) {
  const { setelanAwal } = await import('../inti/jenis-toko.ts')
  const setelan = { ...setelanAwal(isian.jenis, isian.nama.trim(), idBaru()), alamat: isian.alamat?.trim() ?? '', telepon: isian.telepon?.trim() ?? '' }
  const idKategori = (nama: string) => {
    let k = setelan.kategori.find((k) => k.nama === nama)
    if (!k) setelan.kategori.push((k = { id: `k${setelan.kategori.length + 1}`, nama }))
    return k.id
  }
  const isi = (isian.contoh ?? []).map((c) => {
    const foto = c.foto && idBaru()
    return { ...c, id: idBaru(), idFoto: foto, barang: { ...c.barang, kategori: idKategori(c.barang.kategori), ...(foto && { foto }) } }
  })
  const idNama = new Map(isi.map((c) => [c.barang.nama, c.id]))
  const resep = (c: BarangContoh) => c.resep && { resep: c.resep.map(([nama, n]) => ({ sku: idNama.get(nama)!, jumlah: Math.round(n * 1000) })) }
  // Tiap unit contoh diberi nomor seri tiruan, supaya langsung bisa dijual dan dicari.
  let seri = 351_000_000_000_001
  const pemilik = idBaru()
  await data.catatSemua([
    ['setelan', { ubah: setelan }],
    ['pengguna', { id: pemilik, ubah: { nama: isian.pemilik?.trim() || t('Pemilik', 'Owner'), peran: 'pemilik' } }],
    ...(isi.length
      ? ([
          ['barang', { barang: isi.map((c) => ({ id: c.id, ubah: { ...c.barang, ...resep(c) } })) }],
          ['stok', {
            alasan: 'awal',
            baris: isi.flatMap((c) =>
              (c.barang.varian?.length ? c.barang.varian.map((v) => [v.id, c.stokVarian?.[v.id]] as const) : [[undefined, c.stok] as const]).map(
                ([varian, stok]) => ({
                  sku: kunciStok(c.id, varian),
                  ubah: c.barang.lacak ? Math.round((stok ?? 0) * 1000) : 0,
                  modal: Math.round((c.modal ?? 0) * 1000),
                  ...(c.expHari !== undefined && stok && { exp: geserTanggal(data.tgl, c.expHari) }),
                  ...(c.barang.seri && stok && { seri: Array.from({ length: stok }, () => String(seri++)) }),
                }),
              ),
            ),
          }],
          ...isi.flatMap((c): Kejadian[] => (c.foto && c.idFoto ? [['foto', { id: c.idFoto, data: c.foto }]] : [])),
        ] satisfies Kejadian[])
      : []),
  ])
  await masuk(pemilik)
}

export const aturSetelan = async (ubah: Partial<Setelan>, opsi: Opsi = {}) => {
  const beda = selisih<Setelan>(Object.fromEntries(Object.keys(ubah).map((k) => [k, data.setelan[k as keyof Setelan]])), ubah)
  if (Object.keys(beda).length) await data.catat('setelan', { ubah: beda as Partial<Setelan> }, opsi)
}

// ---------- pengguna ----------

/** Masuk sebagai pengguna ini. false kalau PIN salah. */
export async function masuk(id: string, pin = ''): Promise<boolean> {
  const p = data.pengguna.find((p) => p.id === id && !p.nonaktif && p.peran !== 'petugas')
  if (!p || (p.pin && !(await cocokPin(id, pin)))) return false
  data.saya = p
  data.tahap = 'siap'
  await data.aturLokal({ pengguna: id })
  return true
}
export function kunciLayar() {
  if (!data.saya?.pin) return kasir.kabari(t('Buat PIN dulu di Pengaturan, Pengguna.', 'Set a PIN first in Settings, Users.'))
  data.saya = null
  data.tahap = 'kunci'
}

export async function simpanPengguna(id: string | null, isi: { nama: string; peran: Peran; pinBaru?: string; nonaktif?: boolean }) {
  const lama = data.pengguna.find((p) => p.id === id)
  const nama = isi.nama.trim()
  if (!nama) throw new Error(t('Isi nama penggunanya.', "Enter the user's name."))
  if (isi.pinBaru && !/^\d{4,6}$/.test(isi.pinBaru)) throw new Error(t('PIN harus 4 sampai 6 angka.', 'The PIN must be 4 to 6 digits.'))
  // Petugas tidak pernah masuk, jadi tidak perlu PIN dan tidak membuat orang lain perlu PIN.
  const petugas = isi.peran === 'petugas'
  const lain = data.pengguna.filter((p) => p.id !== id && !p.nonaktif && p.peran !== 'petugas')
  if (!isi.nonaktif && !petugas && lain.length && !lama?.pin && !isi.pinBaru) throw new Error(t('Isi PIN-nya, biar tiap orang tercatat atas namanya sendiri.', 'Enter a PIN so each person is logged under their own name.'))
  if (!isi.nonaktif && !petugas && lain.some((p) => !p.pin)) throw new Error(t(`Bikin PIN buat ${lain.find((p) => !p.pin)!.nama} dulu.`, `Set a PIN for ${lain.find((p) => !p.pin)!.nama} first.`))
  if ((isi.nonaktif || isi.peran !== 'pemilik') && !lain.some((p) => p.peran === 'pemilik')) throw new Error(t('Harus ada satu pemilik yang aktif.', 'Keep at least one active owner.'))
  const garam = acak(16)
  const baru: Partial<Pengguna> = {
    nama, peran: isi.peran,
    pin: petugas ? undefined : isi.pinBaru ? { garam, hash: await hashPin(isi.pinBaru, garam) } : lama?.pin,
    nonaktif: isi.nonaktif || undefined,
  }
  await data.catat('pengguna', { id: id ?? idBaru(), ubah: selisih<Pengguna>(lama ?? {}, baru) })
}

// ---------- barang dan stok ----------

export interface IsianBarang {
  barang: Omit<Barang, 'id'>
  /** Modal per satuan dasar menurut id varian ('' untuk barang tanpa varian). Kosong: tidak diubah. */
  modal?: Record<string, number>
  /** Stok awal, hanya untuk barang atau varian baru, dan tanggal kedaluwarsanya. */
  stok?: Record<string, Seribu>
  exp?: string
  /** Data URL foto baru. null menghapus fotonya. */
  foto?: string | null
}

export async function simpanBarang(id: string | null, { barang, modal = {}, stok = {}, exp, foto }: IsianBarang, opsi: Opsi = {}): Promise<string> {
  const lama = id ? data.barangnya(id) : undefined
  const idBarang = id ?? idBaru()
  if (!barang.nama.trim()) throw new Error(t('Isi nama barangnya.', 'Enter the item name.'))
  for (const kode of [barang, ...(barang.varian ?? []), ...(barang.satuanLain ?? [])].flatMap((x) => x.barcode ?? [])) {
    const milik = data.indeks.kodenya(kode)?.barang
    if (milik && milik.id !== idBarang) throw new Error(t(`Barcode ${kode} sudah dipakai ${milik.nama}.`, `Barcode ${kode} is already used by ${milik.nama}.`))
  }
  const isi: IsiDokumen['stok']['baris'] = [...new Set([...Object.keys(modal), ...Object.keys(stok)])].map((v) => ({
    sku: kunciStok(idBarang, v || undefined),
    ubah: stok[v] ?? 0,
    ...(modal[v] !== undefined && { modal: Math.round(modal[v] * 1000) }),
    ...(exp && stok[v] > 0 && { exp }),
  }))
  const idFoto = foto ? idBaru() : undefined
  const ubah = selisih<Barang>(lama ?? {}, {
    ...barang,
    nama: barang.nama.trim(),
    foto: foto === undefined ? lama?.foto : idFoto,
  })
  const beda = isi.filter((b) => b.ubah || (b.modal !== undefined && b.modal !== data.stok.get(b.sku)?.modal))
  const daftar: Kejadian[] = []
  if (foto && idFoto) daftar.push(['foto', { id: idFoto, data: foto }])
  if (Object.keys(ubah).length) daftar.push(['barang', { barang: [{ id: idBarang, ubah }] }])
  if (beda.length) daftar.push(['stok', { alasan: beda.some((b) => b.ubah) ? 'awal' : 'modal', baris: beda }])
  if (daftar.length) await data.catatSemua(daftar, opsi)
  return idBarang
}

export const aturAktif = (id: string, aktif: boolean, opsi: Opsi = {}) =>
  data.catat('barang', { barang: [{ id, ubah: { nonaktif: aktif ? null : true } }] }, opsi)

export interface BarisTerima {
  sku: string
  /** Dalam satuan dasar. */
  jumlah: Seribu
  /** Harga beli seluruh baris. */
  biaya: number
  /** Tanggal kedaluwarsanya. */
  exp?: string
  seri?: string[]
}
export interface KetTerima {
  pemasok?: string
  idPemasok?: string
  catatan?: string
  /** Bagian yang belum dibayar, dan jatuh temponya. */
  utang?: number
  tempo?: string
  /** Dibayar tunai dari laci sebesar ini: ikut dicatat sebagai kas keluar untuk belanja. */
  laci?: number
}

/** `harga`: harga jual baru, tersimpan bersama barang masuknya. */
export async function terimaBarang(
  baris: BarisTerima[], { laci, ...ket }: KetTerima = {}, harga: IsiDokumen['barang']['barang'] = [], opsi: Opsi = {},
) {
  const isi = baris.filter((b) => b.jumlah > 0)
  if (!isi.length) throw new Error(t('Belum ada barang yang diterima.', 'Add the items you received first.'))
  const nomor = isi.flatMap((b) => b.seri ?? [])
  const dobel = nomor.find((s, i) => nomor.indexOf(s) !== i)
  if (dobel) throw new Error(t(`Nomor seri ${dobel} tertulis dua kali.`, `Serial number ${dobel} is entered twice.`))
  for (const s of nomor) if ((await db.ambil('seri', s))?.keadaan === 'ada') throw new Error(t(`Nomor seri ${s} masih tercatat ada di stok.`, `Serial number ${s} is still in stock.`))
  const kini = new Map<string, { jumlah: Seribu; modal: number }>()
  const terima: IsiDokumen['terima'] = {
    ...ket,
    total: isi.reduce((t, b) => t + b.biaya, 0),
    baris: isi.map((b) => {
      const s = kini.get(b.sku) ?? data.stok.get(b.sku) ?? { jumlah: 0, modal: 0 }
      const modal = modalRataRata(s.jumlah, s.modal, b.jumlah, b.biaya)
      kini.set(b.sku, { jumlah: s.jumlah + b.jumlah, modal })
      return { ...b, modal }
    }),
  }
  await data.catatSemua([
    ['terima', terima],
    ...(harga.length ? [['barang', { barang: harga }] satisfies Kejadian] : []),
    ...(laci ? [['kas', { nilai: -laci, alasan: ket.pemasok ? t(`Belanja dari ${ket.pemasok}`, `Bought from ${ket.pemasok}`) : t('Belanja barang', 'Stock purchase'), kategori: 'belanja', shift: data.shift?.id }] satisfies Kejadian] : []),
  ], opsi)
}

/** Nilai modal dari perubahan stok, supaya barang rusak dan hilang terhitung di laba bersih. */
const bernilai = <T extends { sku: string; ubah: Seribu }>(b: T) => ({ ...b, nilai: Math.round(((data.stok.get(b.sku)?.modal ?? 0) * b.ubah) / 1_000_000) })

export const sesuaikanStok = (
  alasan: AlasanStok, baris: { sku: string; ubah: Seribu; exp?: string; seri?: string[] }[], catatan?: string, opsi: Opsi = {},
) => data.catat('stok', { alasan, catatan, baris: baris.filter((b) => b.ubah).map(bernilai) }, opsi)

/** `sistem` adalah stok saat barangnya dihitung, jadi penjualan sesudahnya tidak ikut dianggap selisih. */
export const simpanOpname = (baris: { sku: string; sistem: Seribu; hitung: Seribu }[], catatan?: string, opsi: Opsi = {}) =>
  data.catat('stok', { alasan: 'opname', catatan, baris: baris.map((b) => bernilai({ ...b, ubah: b.hitung - b.sistem })) }, opsi)

// ---------- pelanggan ----------

export async function simpanPelanggan(id: string | null, isi: Omit<Pelanggan, 'id'>): Promise<string> {
  if (!isi.nama.trim()) throw new Error(t('Isi nama pelanggannya.', "Enter the customer's name."))
  const idPelanggan = id ?? idBaru()
  const ubah = selisih<Pelanggan>(data.pelanggannya(idPelanggan) ?? {}, { ...isi, nama: isi.nama.trim() })
  if (Object.keys(ubah).length) await data.catat('pelanggan', { id: idPelanggan, ubah })
  return idPelanggan
}

export async function bayarKasbon(pelanggan: string, nilai: number, metode: Metode) {
  const utang = data.saldo.get(pelanggan)?.utang ?? 0
  if (nilai <= 0 || nilai > utang) throw new Error(t('Isi nominalnya, maksimal sebesar utangnya.', 'Enter an amount up to what they owe.'))
  return data.catat('kasbon', { pelanggan, nilai, metode, shift: data.shift?.id })
}

/** 0812... menjadi 62812... untuk tautan WhatsApp. */
export const nomorWa = (telepon = '') => telepon.replace(/\D/g, '').replace(/^0/, '62')
export function bukaWa(telepon: string | undefined, teks: string) {
  const alamat = `https://wa.me/${nomorWa(telepon)}?text=${encodeURIComponent(teks)}`
  if (diAndroid) asli('buka', { alamat }).catch((e) => kasir.kabari(pesanSalah(e)))
  else window.open(alamat, '_blank', 'noopener')
}

// ---------- shift dan kas ----------

export const bukaShift = async (kasAwal: number) => {
  const shift = idBaru()
  await data.catat('shift.buka', { shift, kasAwal }, { lokal: { shift } })
}

/** Selain tunai tidak lewat laci, misalnya listrik yang dibayar dari rekening. */
export const catatKas = (nilai: number, alasan: string, kategori?: IdKas, metode?: Metode) =>
  data.catat('kas', { nilai, alasan, kategori, metode, shift: data.shift?.id })

/** `hitung`: uang di laci menurut hitungan tangan. Mengembalikan shift yang sudah tertutup. */
export async function tutupShift(hitung: number): Promise<Shift> {
  const s = data.shift
  if (!s) throw new Error(t('Nggak ada shift yang lagi buka.', 'No shift is open.'))
  await data.catat('shift.tutup', { shift: s.id, hitung, sistem: uangLaci(s) }, { lokal: { shift: undefined } })
  data.shift = null
  return (await db.ambil('shift', s.id))!
}

// ---------- sesudah jual ----------

export interface RiwayatHari {
  jual: Dokumen<'jual'>[]
  retur: Dokumen<'retur'>[]
  /** Hanya struk yang pernah diretur, dibatalkan, atau dicetak ulang. */
  status: Awaited<ReturnType<typeof db.statusJual>>
}
export async function riwayatHari(tgl: string): Promise<RiwayatHari> {
  const [jual, retur] = await Promise.all([db.padaTanggal('jual', tgl), db.padaTanggal('retur', tgl)])
  return { jual, retur, status: await db.statusJual(jual.map((d) => d.id)) }
}

export interface AmbilRetur {
  /** Nomor baris di struk. */
  i: number
  jumlah: Seribu
  masukStok: boolean
  /** Unit yang dikembalikan, untuk barang bernomor seri. */
  seri?: string[]
}

/** Retur sebagian, atau pembatalan seluruh sisa struk kalau `batal`. null kalau tidak disetujui atasan. */
export async function retur(
  jual: Dokumen<'jual'>,
  { ambil = [], alasan, metode = 'tunai', batal = false }: { ambil?: AmbilRetur[]; alasan: string; metode?: Metode; batal?: boolean },
): Promise<Dokumen<'retur'> | null> {
  const izin = await kasir.minta('retur', batal ? t(`Membatalkan struk ${jual.isi.nomor}`, `Void receipt ${jual.isi.nomor}`) : t(`Retur struk ${jual.isi.nomor}`, `Return items from receipt ${jual.isi.nomor}`))
  if (!izin) return null
  const status = (await db.statusJual([jual.id])).get(jual.id)
  if (status?.batal) throw new Error(t('Struk ini sudah dibatalkan.', 'This receipt is already voided.'))
  const lalu = (await db.tentangJual(jual.id)).flatMap((d) => (d.jenis === 'retur' ? [d.isi] : []))
  const seriLalu = new Set(lalu.flatMap((r) => r.baris.flatMap((b) => b.seri ?? [])))
  const diambil = batal
    ? jual.isi.baris.map((b, i) => ({
        i, jumlah: b.jumlah - (status?.retur[i] ?? 0), masukStok: b.lacak || !!b.bahan, seri: b.seri?.filter((s) => !seriLalu.has(s)),
      }))
    : ambil.map((a) => ({ ...a, masukStok: a.masukStok && (jual.isi.baris[a.i].lacak || !!jual.isi.baris[a.i].bahan) }))
  const h = hitungRetur(jual.isi, status, diambil, batal)
  if (!h.baris.length) throw new Error(batal ? t('Semua barang di struk ini sudah diretur.', 'Everything on this receipt has already been returned.') : t('Pilih barang yang diretur.', 'Choose the items to return.'))

  // Batal utuh mengembalikan uang lewat jalan yang sama dengan saat dibayar.
  const kembali = batal && !status?.kali ? jual.isi.bayar : bagiKembali(jual.isi, lalu.flatMap((r) => r.kembali), h.total, metode)
  const poin = poinRetur(jual.isi, status?.nilai ?? 0, h.total, kembali)
  return data.catat(
    'retur',
    {
      nomor: `R${data.lokal.huruf}-${String(data.lokal.urutRetur).padStart(6, '0')}`,
      jual: jual.id, nomorJual: jual.isi.nomor, batal, alasan,
      shift: data.shift?.id, pelanggan: jual.isi.pelanggan,
      ...h, kembali,
      ...(poin && { poin }),
      ...(jual.isi.pesanan && { pesanan: jual.isi.pesanan, ...(batal && { lepas: jual.isi.baris.flatMap((b) => b.dari ?? []) }) }),
    },
    { disetujui: izin.oleh, lokal: { urutRetur: data.lokal.urutRetur + 1 } },
  )
}

// ---------- cetak dan kirim ----------

export const PRINTER: Printer = { jalur: 'browser', nama: t('Dialog cetak', 'Print dialog'), lebar: 58, otomatis: false, potong: false, laci: false }
export const printer = () => data.lokal.printer ?? PRINTER

/** Setelan dengan alamat dan telepon cabangnya, untuk kepala struk. */
export function setelanCabang(id = data.lokal.cabang): Setelan {
  const c = data.setelan.cabang.find((c) => c.id === id)
  return c ? { ...data.setelan, alamat: c.alamat || data.setelan.alamat, telepon: c.telepon || data.setelan.telepon } : data.setelan
}

const keterangan = (d: Dokumen<'jual'> | Dokumen<'retur'>, tambah: Partial<KeteranganStruk> = {}): KeteranganStruk => ({
  setelan: setelanCabang(d.cabang),
  kasir: data.namaPengguna(d.pengguna),
  pelanggan: data.pelanggannya(d.isi.pelanggan)?.nama,
  sisaUtang: d.isi.pelanggan ? data.saldo.get(d.isi.pelanggan)?.utang : undefined,
  sisaPoin: data.punya('poin') && d.isi.pelanggan ? data.saldo.get(d.isi.pelanggan)?.poin : undefined,
  petugas: data.namaPengguna,
  ...tambah,
})

export const isiStruk = (d: Dokumen<'jual'>, tambah: Partial<KeteranganStruk> = {}): BarisCetak[] => susunStruk(d, keterangan(d, tambah))

/** Cetak ulang diberi tanda SALINAN dan dicatat. */
export async function cetakStruk(d: Dokumen<'jual'>, o: { salinan?: boolean; batal?: boolean } = {}) {
  await cetak(printer(), isiStruk(d, o), !o.salinan && printer().laci && d.isi.bayar.some((b) => b.metode === 'tunai'))
  if (o.salinan) await data.catat('cetak', { jual: d.id })
}
export const cetakRetur = (d: Dokumen<'retur'>) => cetak(printer(), susunRetur(d, keterangan(d)))
export const isiShift = (s: Shift): BarisCetak[] =>
  susunShift(s, {
    setelan: setelanCabang(s.cabang), pembuka: data.namaPengguna(s.pengguna), penutup: s.tutup ? data.namaPengguna(s.tutup.pengguna) : '',
  })
export const cetakShift = (s: Shift) => cetak(printer(), isiShift(s))

export const kirimStruk = (d: Dokumen<'jual'>) => bukaWa(data.pelanggannya(d.isi.pelanggan)?.telepon, keWhatsapp(d, keterangan(d)))

// ---------- laporan ----------

/** `cabang` '' berarti semua cabang dijumlahkan. */
export async function laporan(awal: string, akhir: string, cabang = data.lokal.cabang) {
  if (cabang) {
    const hari = await db.harian(cabang, awal, akhir)
    return { hari, total: gabung([...hari.values()]) }
  }
  const semua = await Promise.all(daftarCabang().map((c) => db.harian(c.id, awal, akhir)))
  const tgl = [...new Set(semua.flatMap((h) => [...h.keys()]))].sort()
  const hari = new Map(tgl.map((t) => [t, gabung(semua.flatMap((h) => h.get(t) ?? []))]))
  return { hari, total: gabung([...hari.values()]) }
}
/** Semua cabang, atau tokonya sendiri kalau hanya satu tempat. */
export const daftarCabang = (): Cabang[] => (data.setelan.cabang.length ? data.setelan.cabang : [{ id: 'utama', nama: data.setelan.nama }])

// ---------- cadangan ----------

export async function simpanBerkas(berkas: File) {
  if (diAndroid) {
    // Tersimpan dulu di HP, jadi membatalkan jendela berbagi tidak menghilangkan berkasnya.
    const { tempat } = await keAndroid(berkas, 'unduhan')
    kasir.kabari(t(`Tersimpan di ${tempat}`, `Saved to ${tempat}`))
    return void (await keAndroid(berkas, 'bagikan'))
  }
  if (navigator.canShare?.({ files: [berkas] }) && matchMedia('(pointer: coarse)').matches)
    try {
      return await navigator.share({ files: [berkas] })
    } catch (e) {
      // Ditolak browser (jenis berkasnya, atau terlalu lama sejak disentuh): unduh saja. Dibatalkan pengguna: diteruskan.
      if ((e as Error).name !== 'NotAllowedError') throw e
    }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(berkas)
  a.download = berkas.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}

export async function cadangkan(kemajuan?: (bagian: number) => void) {
  const { buatCadangan } = await import('../data/cadangan.ts')
  await simpanBerkas(await buatCadangan({ usaha: data.setelan.usaha, toko: data.setelan.nama }, kemajuan))
  await data.aturLokal({ cadangan: Date.now() })
}

/** Usaha yang sama digabung; usaha lain hanya boleh menggantikan seluruh isi perangkat (`ganti`). */
export async function pulihkanToko(c: Cadangan, ganti: boolean, kemajuan?: (bagian: number) => void): Promise<number> {
  if (data.setelan.usaha && data.setelan.usaha !== c.usaha && !ganti) throw new Error(t(`Cadangan ini milik toko lain: ${c.toko}.`, `This backup belongs to another shop: ${c.toko}.`))
  const baruDipasang = ganti || !data.setelan.usaha
  if (ganti) {
    await (await import('./online.svelte.ts')).online.matikan()
    await db.kosongkan()
  }
  const banyak = await (await import('../data/cadangan.ts')).pulihkan(c, kemajuan)
  if (baruDipasang) {
    // Perangkat baru memakai awalan nomor struk yang belum pernah dipakai toko ini.
    const dipakai = new Set(c.dokumen.flatMap((d) => (d.jenis === 'jual' ? [d.isi.nomor.split('-')[0]] : [])))
    const huruf = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((h) => !dipakai.has(h)) ?? acak(3).toUpperCase()
    data.lokal = {
      perangkat: acak(4), huruf, cabang: 'utama', versiTabel: VERSI_TABEL, urutJual: 1, urutRetur: 1,
      cap: c.dokumen.reduce((t, d) => (d.cap > t ? d.cap : t), ''),
      cadangan: c.dibuat,
    }
    await data.aturLokal(data.lokal)
  }
  kasir.kosongkan()
  await data.muatIsi()
  return banyak
}

/** Menghitung ulang semua tabel dari dokumennya dan membandingkan. Mengembalikan banyaknya yang berbeda. */
export async function periksaData(kemajuan?: (bagian: number) => void): Promise<number> {
  const semua = await db.banyakDokumen()
  const buku = await db.hitungUlang((n) => kemajuan?.(n / semua))
  const beda = await db.bandingkan(buku)
  if (beda) {
    await db.bangunUlang()
    await data.muatIsi()
  }
  return beda
}
