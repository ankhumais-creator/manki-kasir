import type { Barang, Bayar, Cabang, Dokumen, IsiDokumen, KolomPesanan, Metode, Pemasok, Pesanan, Seribu, Seri, Ubahan } from '../inti/jenis.ts'
import { t } from '../inti/bahasa.ts'
import { saranBelanja, type Saran } from '../inti/belanja.ts'
import { dasar, hitung, kunciStok, modalRataRata, type Hitungan } from '../inti/hitung.ts'
import { acak, geserTanggal, idBaru, selisihHari } from '../inti/jam.ts'
import { cariJanggal, type Janggal } from '../inti/janggal.ts'
import { ambilBatch, sisaBatch } from '../inti/kedaluwarsa.ts'
import { kertasHtml, type Kertas } from '../inti/kertas.ts'
import { gabung } from '../inti/laporan.ts'
import { barisPesanan, batalDapur, belumDibayar, itemnya, type BarisPesanan } from '../inti/pesanan.ts'
import { notaWhatsapp, siapWhatsapp, susunPesanan, susunTiket, type NotaPesanan } from '../inti/nota.ts'
import { jumlah as tulisJumlah, rp } from '../inti/uang.ts'
import * as db from '../data/db.ts'
import { cetak, cetakHtml } from '../perangkat/cetak.ts'
import { aturSetelan, bukaWa, printer, selisih, setelanCabang } from './aksi.ts'
import { data, type Kejadian, type Opsi } from './data.svelte.ts'
import { aturan, judulPesanan, kasir, kodeSeri, namaItem, rakit, type IsiTiket } from './kasir.svelte.ts'

/** Yang hanya dipakai toko dengan modulnya: pesanan, dapur, resep, nomor seri, pemasok, cabang. Diunduh saat dibutuhkan. */

const perluShift = () => {
  if (data.punya('shift') && !data.shift) throw new Error(t('Buka shift dulu, biar uangnya tercatat di laci.', 'Open a shift first so the money is tracked in the drawer.'))
}

// ---------- pesanan ----------

/** Yang belum dibayar kalau `semua` false. */
export const hitungPesanan = (p: Pesanan, semua = false): Hitungan =>
  hitung(
    (semua ? barisPesanan(p) : belumDibayar(p)).filter((b) => data.barangnya(b.id)).map(rakit),
    aturan(data.pelanggannya(p.pelanggan), p.potongan, false),
  )
/** Yang masih harus dibayar sesudah uang mukanya. */
export const sisaTagihan = (p: Pesanan) => Math.max(0, hitungPesanan(p).total - p.dp)

export const pesananMeja = (meja: string): Pesanan[] => [...data.pesanan.values()].filter((p) => p.meja === meja).sort((a, b) => a.dibuat - b.dibuat)
/** Titipan yang belum diambil, yang paling cepat dijanjikan dulu. */
export const semuaTitipan = (): Pesanan[] =>
  [...data.pesanan.values()].filter((p) => p.tahap).sort((a, b) => (a.janji ?? Infinity) - (b.janji ?? Infinity) || a.dibuat - b.dibuat)

/** Tahap terakhir berarti sudah diambil, jadi hanya bisa sesudah lunas. */
export async function aturTahap(p: Pesanan, tahap: string) {
  const ujung = data.setelan.tahap.at(-1)?.id === tahap
  if (ujung && belumDibayar(p).length) throw new Error(t('Pesanan ini belum lunas. Terima pembayarannya dulu.', "This order isn't paid in full. Take the payment first."))
  await data.catat('pesanan', { id: p.id, ubah: { tahap, ...(ujung && { selesai: data.kini() }) } })
}

export async function terimaDp(p: Pesanan, dp: Bayar) {
  perluShift()
  if (dp.nilai <= 0) throw new Error(t('Isi uang mukanya.', 'Enter the deposit.'))
  await data.catat('dp', { pesanan: p.id, ...dp, shift: data.shift?.id })
}

/** false kalau tidak disetujui atasan. Uang mukanya dikembalikan lewat `metode`. */
export async function batalkanPesanan(p: Pesanan, alasan: string, metode: Metode = 'tunai'): Promise<boolean> {
  const isi = barisPesanan(p)
  if (isi.some((b) => b.lunas)) throw new Error(t('Sebagian pesanan ini sudah dibayar. Batalkan struknya dulu dari Riwayat.', 'Part of this order is already paid. Void that receipt in History first.'))
  const dimasak = isi.filter((b) => b.dapur && !b.dapur.batal)
  const izin = p.dp > 0 || dimasak.length ? await kasir.minta('retur', t(`Membatalkan ${judulPesanan(p)}`, `Cancel ${judulPesanan(p)}`)) : {}
  if (!izin) return false
  if (p.dp > 0 && metode === 'tunai') perluShift()
  const daftar: Kejadian[] = [['pesanan', { id: p.id, ubah: { batal: alasan, selesai: data.kini() } }]]
  if (p.dp > 0) daftar.push(['dp', { pesanan: p.id, nilai: -p.dp, metode, shift: data.shift?.id }])
  await data.catatSemua(daftar, { disetujui: izin.oleh })
  await cetakTiket(p, dimasak.flatMap((b) => tiketBaris(b, true)))
  return true
}

export const pindahMeja = (p: Pesanan, meja: string) => data.catat('pesanan', { id: p.id, ubah: { meja } })

/** Dua meja jadi satu tagihan: isi dan uang muka `dari` pindah ke `ke`. */
export async function gabungPesanan(dari: Pesanan, ke: Pesanan) {
  const pindah: Ubahan<KolomPesanan> = {}, lepas: Ubahan<KolomPesanan> = {}
  const isi = belumDibayar(dari)
  for (const b of isi) {
    const kunci = acak(6)
    pindah[`b:${kunci}`] = { ...itemnya(b), urut: b.urut }
    if (b.dapur) pindah[`d:${kunci}`] = b.dapur
    lepas[`b:${b.kunci}`] = null
    lepas[`d:${b.kunci}`] = null
  }
  const tujuan = judulPesanan(ke)
  if (isi.length === barisPesanan(dari).length) lepas.batal = t(`Digabung ke ${tujuan}`, `Merged into ${tujuan}`)
  await data.catatSemua([
    ['pesanan', { id: ke.id, ubah: pindah }],
    ['pesanan', { id: dari.id, ubah: { ...lepas, selesai: data.kini() } }],
    ...(dari.dp > 0
      ? ([
          ['dp', { pesanan: dari.id, nilai: -dari.dp, metode: 'tunai', shift: data.shift?.id }],
          ['dp', { pesanan: ke.id, nilai: dari.dp, metode: 'tunai', shift: data.shift?.id }],
        ] satisfies Kejadian[])
      : []),
  ])
}

export const pesananLama = (maks = 50) => db.pesananSelesai(data.lokal.cabang, maks)
/** Pesanan menurut nomor notanya, yang sudah selesai pun ikut. */
export const cariPesanan = (nomor: string) => db.pesananBernomor(nomor.trim().toUpperCase())
/** Struk, uang muka, dan pengembalian pesanan ini. */
export const riwayatPesanan = async (id: string) => (await db.terkait(id)).map(db.asli).sort((a, b) => a.waktu - b.waktu)

const nota = (p: Pesanan): NotaPesanan => ({
  setelan: setelanCabang(p.cabang),
  ...(!p.tahap && { judul: judulPesanan(p) }),
  nomor: p.nomor,
  waktu: p.dibuat,
  kasir: data.namaPengguna(p.oleh),
  nama: data.pelanggannya(p.pelanggan)?.nama ?? p.nama,
  telepon: teleponPesanan(p),
  janji: p.janji,
  catatan: p.catatan,
  hitungan: hitungPesanan(p, !!p.tahap),
  dp: p.dp,
  lunas: !belumDibayar(p).length,
})
export const teleponPesanan = (p: Pesanan) => p.telepon ?? data.pelanggannya(p.pelanggan)?.telepon
/** Nota titipan, atau tagihan sementara untuk pesanan meja (yang belum dibayar saja). */
export const isiNota = (p: Pesanan) => susunPesanan(nota(p))
export const cetakNota = (p: Pesanan) => cetak(printer(), isiNota(p))
export const kirimNota = (p: Pesanan) => bukaWa(teleponPesanan(p), notaWhatsapp(nota(p)))
/** "Pesananmu sudah siap diambil", dengan sisa tagihannya. */
export const kabariSiap = (p: Pesanan) => bukaWa(teleponPesanan(p), siapWhatsapp(nota(p), sisaTagihan(p)))

// ---------- dapur ----------

export interface TiketDapur {
  pesanan: Pesanan
  judul: string
  /** Sejak yang paling lama menunggu dikirim. */
  sejak: number
  baris: (BarisPesanan & { nama: string })[]
  batal: ReturnType<typeof batalDapur>
}
/** Yang masih harus dibuat, menurut lamanya menunggu. `stasiun` kosong: semua tempat. */
export function antreDapur(stasiun?: string): TiketDapur[] {
  const hasil: TiketDapur[] = []
  for (const p of data.pesanan.values()) {
    const baris = barisPesanan(p)
      .filter((b) => b.dapur && !b.dapur.batal && (!stasiun || data.stasiun(data.barangnya(b.id)) === stasiun))
      .map((b) => ({ ...b, nama: namaItem({ ...b, pilihan: [] }) }))
    const batal = batalDapur(p).filter((b) => !b.siap)
    const tunggu = [...baris.flatMap((b) => (b.dapur!.siap ? [] : [b.dapur!.kirim])), ...batal.map((b) => b.kirim)]
    if (tunggu.length) hasil.push({ pesanan: p, judul: judulPesanan(p), sejak: Math.min(...tunggu), baris, batal })
  }
  return hasil.sort((a, b) => a.sejak - b.sejak)
}
/** Tempat pembuatan yang ada di toko ini. */
export const semuaStasiun = () => [...new Set(data.setelan.kategori.flatMap((k) => k.stasiun || []))]

/** Baris yang batal juga ditandai lewat sini, artinya dapur sudah melihatnya. */
export async function tandaiSiap(p: Pesanan, kunci: string[], siap = true) {
  const kini = data.kini()
  const ubah: Ubahan<KolomPesanan> = {}
  for (const k of kunci) {
    const d = p[`d:${k}`]
    if (!d) continue
    const { siap: _, ...lain } = d
    ubah[`d:${k}`] = siap ? { ...lain, siap: kini } : lain
  }
  // Sudah dibayar dan semuanya siap: tidak ada lagi yang ditunggu.
  const beres = barisPesanan(p).every((b) => b.lunas && (!b.dapur || b.dapur.siap || (siap && kunci.includes(b.kunci))))
  if (!p.tahap && siap && beres) ubah.selesai = kini
  if (!siap) ubah.selesai = null
  await data.catat('pesanan', { id: p.id, ubah })
}

/** Pesanan lunas dari kemarin yang tidak pernah ditandai siap ditutup, supaya tidak menumpuk di layar dapur dan meja. */
export async function bereskanPesanan() {
  const basi = [...data.pesanan.values()].filter((p) => !p.tahap && p.dibuat < data.kini() - 18 * 3_600_000 && barisPesanan(p).length && !belumDibayar(p).length)
  if (basi.length) await data.catatSemua(basi.map((p) => ['pesanan', { id: p.id, ubah: { selesai: data.kini() } }]))
}

const tiketBaris = (b: BarisPesanan, batal = false): IsiTiket[] => {
  const stasiun = data.stasiun(data.barangnya(b.id))
  return stasiun ? [{ stasiun, nama: namaItem({ ...b, pilihan: [] }), jumlah: b.jumlah, pilihan: b.pilihan, catatan: b.catatan, ...(batal && { batal }) }] : []
}
/** Tiket dicetak di printer tiap tempat; tempat tanpa printer cukup melihat layar dapur. */
export async function cetakTiket(p: Pesanan, isi: IsiTiket[]) {
  for (const stasiun of new Set(isi.map((b) => b.stasiun))) {
    const tujuan = data.lokal.printerStasiun?.[stasiun]
    if (tujuan)
      await cetak(tujuan, susunTiket({
        stasiun, judul: judulPesanan(p), waktu: data.kini(), oleh: data.saya?.nama ?? '', baris: isi.filter((b) => b.stasiun === stasiun),
      }))
  }
}

// ---------- resep dan kedaluwarsa ----------

export const resepnya = (b: Barang, varian?: string) => b.varian?.find((v) => v.id === varian)?.resep ?? b.resep

/** Membuat barang dari resepnya: bahannya berkurang, dan modal bahannya jadi modal barang jadinya. */
export async function produksi(id: string, varian: string | undefined, jumlah: Seribu, exp?: string, opsi: Opsi = {}) {
  const b = data.barangnya(id)!, resep = resepnya(b, varian), sku = kunciStok(id, varian)
  if (!resep?.length) throw new Error(t(`${b.nama} belum punya resep.`, `${b.nama} has no recipe yet.`))
  if (jumlah <= 0) throw new Error(t('Isi jumlah yang dibuat.', 'Enter how many you made.'))
  const bahan = resep.map((r) => ({ sku: r.sku, jumlah: dasar(jumlah, r.jumlah) }))
  const biaya = bahan.reduce((t, x) => t + ((data.stok.get(x.sku)?.modal ?? 0) * x.jumlah) / 1_000_000, 0)
  const ada = data.stok.get(sku)
  await data.catat('stok', {
    alasan: 'produksi',
    baris: [
      { sku, ubah: jumlah, modal: modalRataRata(ada?.jumlah ?? 0, ada?.modal ?? 0, jumlah, biaya), ...(exp && { exp }) },
      ...bahan.map((x) => ({ sku: x.sku, ubah: -x.jumlah })),
    ],
  }, opsi)
}

export interface AkanKedaluwarsa {
  barang: Barang
  sku: string
  nama: string
  tgl: string
  sisa: Seribu
  /** Minus kalau sudah lewat. */
  hari: number
}
export async function daftarKedaluwarsa(dalam = 60): Promise<AkanKedaluwarsa[]> {
  const awal = data.lokal.cabang + '|', batas = geserTanggal(data.tgl, dalam)
  const hasil: AkanKedaluwarsa[] = []
  for (const [kunci, batch] of await db.semuaIsi('batch', awal)) {
    const sku = kunci.slice(awal.length), [id, varian] = sku.split(':')
    const barang = data.barangnya(id)
    if (!barang) continue
    for (const b of sisaBatch(data.stok.get(sku)?.jumlah ?? 0, batch))
      if (b.tgl <= batas) hasil.push({ ...b, barang, sku, nama: namaItem({ id, varian, jumlah: 0, pilihan: [], tambah: 0 }), hari: selisihHari(data.tgl, b.tgl) })
  }
  return hasil.sort((a, b) => (a.tgl < b.tgl ? -1 : 1))
}

// ---------- belanja ----------

export const saranSekarang = (hari = 7): Saran[] => saranBelanja(data.barang, (sku) => data.stok.get(sku), data.lakuSku, hari)
export const teksBelanja = (saran: Saran[]) =>
  [t(`Pesanan ${data.setelan.nama}:`, `Order from ${data.setelan.nama}:`), ...saran.map((s) => `- ${s.nama}: ${s.kemasan ? `${tulisJumlah((s.jumlah * 1000) / s.kemasan.isi)} ${s.kemasan.nama}` : `${tulisJumlah(s.jumlah)} ${s.barang.satuan}`}`)].join('\n')

// ---------- nomor seri ----------

/** Unit yang bisa dijual dari cabang ini, yang paling lama dulu. */
export const unitAda = async (sku: string): Promise<Seri[]> =>
  (await db.unitSeri(sku, 'ada')).filter((s) => s.cabang === data.lokal.cabang).sort((a, b) => (a.cap < b.cap ? -1 : 1))
export const cekSeri = (kode: string): Promise<Seri | undefined> => db.ambil('seri', kodeSeri(kode))

// ---------- pemasok ----------

export async function simpanPemasok(id: string | null, isi: Omit<Pemasok, 'id'>): Promise<string> {
  if (!isi.nama.trim()) throw new Error(t('Isi nama pemasoknya.', "Enter the supplier's name."))
  const idPemasok = id ?? idBaru()
  const ubah = selisih<Pemasok>(data.pemasoknya(idPemasok) ?? {}, { ...isi, nama: isi.nama.trim() })
  if (Object.keys(ubah).length) await data.catat('pemasok', { id: idPemasok, ubah })
  return idPemasok
}

export async function bayarUtang(pemasok: string, nilai: number, metode: Metode, catatan?: string, opsi: Opsi = {}) {
  const utang = data.saldo.get(pemasok)?.utang ?? 0
  if (nilai <= 0 || nilai > utang) throw new Error(t('Isi nominalnya, maksimal sebesar utangnya.', 'Enter an amount up to what you owe.'))
  if (metode === 'tunai') perluShift()
  await data.catat('utang', { pemasok, nilai, metode, catatan, shift: data.shift?.id }, opsi)
}

export interface Tagihan {
  dok: Dokumen<'terima'>
  sisa: number
  tempo?: string
}
/** Pembelian dan pembayaran satu pemasok, terbaru dulu. Pembayaran melunasi pembelian yang paling lama dulu. */
export async function riwayatPemasok(id: string): Promise<{ beli: Dokumen<'terima'>[]; bayar: Dokumen<'utang'>[]; tagihan: Tagihan[] }> {
  const semua = (await db.terkait(id)).map(db.asli).sort((a, b) => a.waktu - b.waktu)
  const beli = semua.filter((d) => d.jenis === 'terima'), bayar = semua.filter((d) => d.jenis === 'utang')
  let dibayar = bayar.reduce((t, d) => t + d.isi.nilai, 0)
  const tagihan = beli.flatMap((dok): Tagihan[] => {
    const utang = dok.isi.utang ?? 0, lunas = Math.min(dibayar, utang)
    dibayar -= lunas
    return utang > lunas ? [{ dok, sisa: utang - lunas, tempo: dok.isi.tempo }] : []
  })
  return { beli: beli.reverse(), bayar: bayar.reverse(), tagihan }
}
/** Semua utang ke pemasok yang belum lunas, yang paling cepat jatuh tempo dulu. */
export async function jatuhTempo(): Promise<(Tagihan & { pemasok: Pemasok })[]> {
  const semua = await Promise.all(
    data.pemasok.filter((p) => (data.saldo.get(p.id)?.utang ?? 0) > 0).map(async (pemasok) => (await riwayatPemasok(pemasok.id)).tagihan.map((t) => ({ ...t, pemasok }))),
  )
  return semua.flat().sort((a, b) => ((a.tempo ?? '9') < (b.tempo ?? '9') ? -1 : 1))
}

// ---------- cabang ----------

/** Cabang baru, atau perubahan yang sudah ada. Toko yang sekarang jadi cabang pertama. */
export async function simpanCabang(c: Omit<Cabang, 'id'> & { id?: string }): Promise<string> {
  const nama = c.nama.trim(), id = c.id ?? idBaru()
  if (!nama) throw new Error(t('Isi nama cabangnya.', 'Enter the branch name.'))
  const { setelan } = data
  const lama: Cabang[] = setelan.cabang.length ? setelan.cabang : [{ id: 'utama', nama: t('Pusat', 'Main'), alamat: setelan.alamat, telepon: setelan.telepon }]
  const baru = { ...c, id, nama }
  await aturSetelan({ cabang: lama.some((x) => x.id === id) ? lama.map((x) => (x.id === id ? baru : x)) : [...lama, baru] })
  return id
}

/** Perangkat ini berjualan untuk cabang lain. */
export async function pakaiCabang(id: string) {
  if (id === data.lokal.cabang) return
  if (data.shift) throw new Error(t('Tutup shift dulu sebelum pindah cabang.', 'Close the shift before switching branches.'))
  if (kasir.keranjang.length || kasir.ditahan.length) throw new Error(t('Selesaikan keranjang dan transaksi yang ditahan dulu.', 'Finish the cart and held sales first.'))
  kasir.kosongkan()
  await data.aturLokal({ cabang: id, shift: undefined, laris: undefined })
  await data.muatIsi(false)
}

/** Mengirim barang dari cabang ini. Stok di kedua cabang berubah sekaligus. */
export async function kirimCabang(ke: string, baris: { sku: string; jumlah: Seribu; seri?: string[] }[], catatan?: string, opsi: Opsi = {}) {
  const isi: IsiDokumen['pindah']['baris'] = []
  for (const { sku, jumlah, seri } of baris.filter((b) => b.jumlah > 0)) {
    const sini = data.stok.get(sku), sana = await db.ambil('stok', `${ke}|${sku}`)
    const modal = modalRataRata(sana?.jumlah ?? 0, sana?.modal ?? 0, jumlah, ((sini?.modal ?? 0) * jumlah) / 1_000_000)
    const batch = await db.ambil('batch', `${data.lokal.cabang}|${sku}`)
    ambilBatch(jumlah, sisaBatch(sini?.jumlah ?? 0, batch)).forEach((b, i) =>
      isi.push({ sku, jumlah: b.jumlah, modal, ...(b.tgl && { exp: b.tgl }), ...(!i && seri?.length && { seri }) }),
    )
  }
  if (!isi.length) throw new Error(t('Belum ada barang yang dikirim.', 'Add the items to send first.'))
  return data.catat('pindah', { ke, catatan, baris: isi }, opsi)
}
/** Stok satu barang di semua cabang. */
export const stokCabang = async (sku: string): Promise<{ cabang: Cabang; jumlah: Seribu }[]> =>
  Promise.all(data.setelan.cabang.map(async (cabang) => ({ cabang, jumlah: (await db.ambil('stok', `${cabang.id}|${sku}`))?.jumlah ?? 0 })))

// ---------- laporan pemeriksaan ----------

export async function tandaJanggal(awal: string, akhir: string): Promise<Janggal[]> {
  const sini = <T extends { cabang: string }>(isi: T[]) => isi.filter((d) => d.cabang === data.lokal.cabang)
  const [jual, retur, tutup, kas, cetak, biasa] = await Promise.all([
    db.padaTanggal('jual', awal, akhir), db.padaTanggal('retur', awal, akhir), db.padaTanggal('shift.tutup', awal, akhir),
    db.padaTanggal('kas', awal, akhir), db.padaTanggal('cetak', awal, akhir), db.harian(data.lokal.cabang, geserTanggal(akhir, -30), akhir),
  ])
  const ulang = new Map<string, number>()
  for (const d of cetak) ulang.set(d.isi.jual, (ulang.get(d.isi.jual) ?? 0) + 1)
  return cariJanggal({
    jual: sini(jual), retur: sini(retur), tutup: sini(tutup), kas: sini(kas), cetak: ulang, biasa: gabung([...biasa.values()]),
    nama: data.namaPengguna, batasPotongan: data.setelan.batasPotongan,
  })
}

// ---------- faktur dan surat jalan ----------

const kertas = (d: Dokumen<'jual'>): Kertas => {
  const p = data.pelanggannya(d.isi.pelanggan)
  return {
    setelan: setelanCabang(d.cabang), nomor: d.isi.nomor, tgl: d.tgl, catatan: d.isi.catatan,
    ...(p && { kepada: p }),
    baris: d.isi.baris.map((b) => ({ nama: [b.nama, ...(b.pilihan ?? [])].join(', '), jumlah: b.jumlah, satuan: b.satuan, ket: b.seri && `${t('No. seri', 'Serial no.')} ${b.seri.join(', ')}` })),
  }
}
export const cetakFaktur = (d: Dokumen<'jual'>, ukuran?: 'a5' | 'a4') =>
  cetakHtml(kertasHtml({ ...kertas(d), jual: d.isi, sisaUtang: d.isi.pelanggan ? data.saldo.get(d.isi.pelanggan)?.utang : undefined }, ukuran))
export const cetakSuratJalan = (d: Dokumen<'jual'>, ukuran?: 'a5' | 'a4') => cetakHtml(kertasHtml(kertas(d), ukuran))
export const cetakKiriman = (d: Dokumen<'pindah'>, ukuran?: 'a5' | 'a4') => {
  const ke = data.setelan.cabang.find((c) => c.id === d.isi.ke)
  return cetakHtml(kertasHtml({
    setelan: setelanCabang(d.cabang), nomor: `K-${d.id.slice(0, 9).toUpperCase()}`, tgl: d.tgl, catatan: d.isi.catatan, ...(ke && { kepada: ke }),
    baris: d.isi.baris.map((b) => {
      const [id, varian] = b.sku.split(':')
      return {
        nama: namaItem({ id, varian, jumlah: 0, pilihan: [], tambah: 0 }), jumlah: b.jumlah, satuan: data.barangnya(id)?.satuan ?? '',
        ket: [b.exp && `${t('Kedaluwarsa', 'Expiry')} ${b.exp}`, b.seri && `${t('No. seri', 'Serial no.')} ${b.seri.join(', ')}`].filter(Boolean).join('. '),
      }
    }),
  }, ukuran))
}

/** Uang muka dan sisanya untuk ditulis di daftar. */
export const ketBayar = (p: Pesanan) => {
  const sisa = sisaTagihan(p)
  if (!belumDibayar(p).length) return t('Lunas', 'Paid')
  return p.dp ? t(`Uang muka ${rp(p.dp)}, sisa ${rp(sisa)}`, `Deposit ${rp(p.dp)}, balance ${rp(sisa)}`) : t(`Belum dibayar ${rp(sisa)}`, `Unpaid ${rp(sisa)}`)
}
