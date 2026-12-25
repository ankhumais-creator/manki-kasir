import { SvelteMap } from 'svelte/reactivity'
import type {
  Barang, Dokumen, Harian, IsiDokumen, JenisDokumen, Pelanggan, Pemasok, Pengguna, Pesanan, Printer, Promo, Saldo, SembarangDokumen, Seribu,
  Setelan, Shift, Stok,
} from '../inti/jenis.ts'
import { t } from '../inti/bahasa.ts'
import { buat } from '../inti/dokumen.ts'
import { acak, geserTanggal, tanggal } from '../inti/jam.ts'
import { Indeks } from '../inti/cari.ts'
import { gabung } from '../inti/laporan.ts'
import { menipis } from '../inti/stok.ts'
import { kunciStok } from '../inti/hitung.ts'
import { SETELAN, type IdModul } from '../inti/modul.ts'
import { promoAktif } from '../inti/promo.ts'
import { harianKosong, VERSI_TABEL } from '../inti/proyeksi.ts'
import * as db from '../data/db.ts'
import type { Keadaan } from '../data/sinkron.ts'
import { pegangTab } from './tab.ts'
import type { Ditahan, KeranjangSimpan } from './kasir.svelte.ts'

/** Catatan milik perangkat ini saja. */
export interface Lokal {
  perangkat: string
  /** Awalan nomor struk: A, B, C. Berbeda di tiap perangkat supaya nomornya tidak pernah bentrok. */
  huruf: string
  cabang: string
  cap: string
  versiTabel: number
  urutJual: number
  urutRetur: number
  urutPesanan?: number
  /** Nomor antrean terakhir hari itu. */
  antrean?: { tgl: string; n: number }
  pengguna?: string
  shift?: string
  keranjang?: KeranjangSimpan
  ditahan?: Ditahan[]
  printer?: Printer
  /** Printer tiket menurut nama tempat pembuatannya: "Dapur", "Bar". */
  printerStasiun?: Record<string, Printer>
  /** Waktu cadangan terakhir yang keluar dari perangkat ini. */
  cadangan?: number
  /** Cadangan harian yang ditaruh aplikasi Android di folder Download HP ini. */
  cadanganOtomatis?: number
  /** Dari penjualan 30 hari: barang paling laku dulu, dan rata-rata terjual per hari menurut kunci stok. */
  laris?: { tgl: string; urut: string[]; perHari: Record<string, Seribu> }
  petak?: 'petak' | 'daftar'
  draf?: Draf
  /** Jam dokumen terakhir yang dibuat di sini. */
  waktu?: number
  online?: SambunganToko
  /** Nomor terakhir di server yang sudah diterima, dan nomor lokal terakhir yang sudah terkirim. */
  tarik?: number
  dorong?: number
}

export interface SambunganToko {
  token: string
  /** Berganti kalau catatan di server dibuat ulang; lihat `s` di db.ts. */
  jilid: string
  /** 'utama' masuk dengan password pemilik dan boleh mengatur perangkat lain. */
  tingkat: 'utama' | 'biasa'
  /** Nomor HP atau email pemilik, hanya di perangkat utama. */
  login?: string
  /** Isi toko belum selesai diunduh untuk pertama kali. */
  belum?: boolean
  dicabut?: boolean
}

/** Isian stok yang belum disimpan, supaya selamat dari tutup paksa. */
export interface Draf {
  terima?: {
    pemasok: string
    idPemasok?: string
    catatan: string
    baris: BarisDraf[]
    /** Kosong: sudah lunas. */
    bayar?: 'sebagian' | 'tempo'
    dibayar?: number
    /** Tanggal jatuh tempo. */
    tempo?: string
    /** Yang dibayar diambil dari laci. */
    laci?: boolean
  }
  /** `ke`: id cabang tujuan. */
  kirim?: { ke: string; catatan: string; baris: BarisDraf[] }
  /** Kosong pada `kategori`: semua barang. `sistem` adalah stok saat barangnya dihitung. */
  opname?: { kategori: string; catatan: string; isi: Record<string, { sistem: Seribu; hitung: Seribu }> }
}
export interface BarisDraf {
  sku: string
  /** Id satuan lain; kosong berarti satuan dasar. */
  satuan?: string
  jumlah?: Seribu
  /** Harga beli per satuan atau seluruh baris: yang terakhir diketik yang dipakai. */
  harga?: number
  total?: number
  /** Harga jual baru menurut id satuan lain, '' untuk satuan dasar. */
  jual?: Record<string, number | undefined>
  /** Tanggal kedaluwarsanya. */
  exp?: string
  /** Nomor seri; jumlahnya mengikuti banyaknya nomor. */
  seri?: string[]
}

export type Tahap =
  | 'memuat'
  /** Dipakai di tab lain. */
  | 'tablain'
  | 'gagal'
  /** Belum ada toko di perangkat ini. */
  | 'mulai'
  /** Menunggu PIN. */
  | 'kunci'
  | 'siap'
  /** Dikeluarkan dari toko oleh pemiliknya. */
  | 'dicabut'

/** Jenis dokumen dengan isinya, belum diberi waktu dan pengenal. */
export type Kejadian = { [J in JenisDokumen]: [J, IsiDokumen[J]] }[JenisDokumen]

export interface Opsi {
  /** Atasan yang memasukkan PIN. */
  disetujui?: string
  /** Catatan lokal yang harus tersimpan bersama dokumennya. */
  lokal?: Partial<Lokal>
}

class Data {
  tahap = $state<Tahap>('memuat')
  salah = $state('')
  /** 0..1 saat membangun ulang tabel. */
  kemajuan = $state(0)

  setelan = $state.raw<Setelan>(SETELAN)
  pengguna = $state.raw<Pengguna[]>([])
  /** Semua barang, termasuk yang nonaktif. */
  barang = $state.raw<Barang[]>([])
  pelanggan = $state.raw<Pelanggan[]>([])
  pemasok = $state.raw<Pemasok[]>([])
  /** Pesanan cabang ini yang masih harus diurus, menurut idnya. */
  pesanan = $state.raw(new SvelteMap<string, Pesanan>())
  /** Stok cabang ini menurut kunci stok (id barang, atau "id:varian"). */
  stok = $state.raw(new SvelteMap<string, Stok>())
  saldo = $state.raw(new SvelteMap<string, Saldo>())
  /** Shift yang sedang terbuka di perangkat ini. */
  shift = $state.raw<Shift | null>(null)
  /** Hari usaha sekarang dan ringkasannya. */
  tgl = $state('')
  /** Jam sekarang, maju tiap setengah menit: untuk promo berjam dan lamanya pesanan menunggu. */
  waktu = $state(Date.now())
  hari = $state.raw<Harian>(harianKosong())
  saya = $state.raw<Pengguna | null>(null)
  /** Jam perangkat jelas salah: lebih lambat dari transaksi terakhirnya, atau jauh dari jam server. */
  jamMundur = $state(false)
  /** Diisi `online.svelte.ts`, yang baru diunduh sesudah aplikasi terbuka. 'mati': toko ini hanya ada di perangkat ini. */
  sinkron = $state<{ keadaan: Keadaan | 'mati'; menunggu: number }>({ keadaan: 'mati', menunggu: 0 })
  /** Naik setiap ada dokumen baru, supaya layar riwayat dan laporan tahu harus membaca ulang. */
  denyut = $state(0)

  lokal: Lokal = null!
  indeks = new Indeks()
  private peta = new Map<string, Barang>()
  private urutLaris = $state.raw(new Map<string, number>())
  private perHari = $state.raw<Record<string, Seribu>>({})
  /** Dipanggil sesudah dokumen tersimpan; sinkron memasang dirinya di sini. */
  sesudahCatat: ((d: SembarangDokumen[]) => void) | null = null
  /** Dipanggil sesudah isi toko dimuat ulang, dan waktu tab lain mengambil alih. */
  berganti: (() => void) | null = null
  /** Dipasang keranjang: pesanan ini baru saja berubah, mungkin dari perangkat lain. */
  pesananBerubah: ((id: string) => void) | null = null

  /** Barang aktif: yang paling laku dulu, sisanya menurut abjad. */
  urut = $derived.by(() => {
    const laris = this.urutLaris
    return this.barang
      .filter((b) => !b.nonaktif)
      .map((b) => ({ b, l: laris.get(b.id) ?? Infinity, n: b.nama.toLowerCase() }))
      .sort((x, y) => (x.l !== y.l ? x.l - y.l : x.n < y.n ? -1 : x.n > y.n ? 1 : 0))
      .map((x) => x.b)
  })

  /** Id barang yang dipakai di resep barang lain. */
  private bahan = $derived.by(() => {
    const hasil = new Set<string>()
    for (const b of this.barang)
      for (const x of b.varian ? [b, ...b.varian] : [b]) for (const r of x.resep ?? []) hasil.add(r.sku.split(':')[0])
    return hasil
  })
  /** Bahan resep yang tidak punya harga jual, jadi tidak ikut tampil di layar jual. */
  hanyaBahan = (b: Barang): boolean => !b.harga && this.bahan.has(b.id) && !b.varian?.some((v) => v.harga)
  dijual = $derived.by(() => (this.bahan.size ? this.urut.filter((b) => !this.hanyaBahan(b)) : this.urut))
  /** Kategori untuk layar jual: yang isinya hanya bahan tidak ikut. */
  kategoriJual = $derived.by(() => {
    const dijual = new Set(this.dijual.map((b) => b.kategori)), semua = new Set(this.urut.map((b) => b.kategori))
    return this.setelan.kategori.filter((k) => dijual.has(k.id) || !semua.has(k.id))
  })

  punya = (modul: IdModul) => this.setelan.modul.includes(modul)
  kini = () => Date.now()

  barangnya(id: string): Barang | undefined {
    void this.barang
    return this.peta.get(id)
  }
  pelanggannya = (id?: string) => (id ? this.pelanggan.find((p) => p.id === id) : undefined)
  pemasoknya = (id?: string) => (id ? this.pemasok.find((p) => p.id === id) : undefined)
  mejanya = (id?: string) => (id ? this.setelan.meja.find((m) => m.id === id) : undefined)
  /** Promo yang berlaku saat ini. */
  promo = (member: boolean): Promo[] => (this.punya('promo') ? promoAktif(this.setelan.promo, this.waktu, member) : [])
  /** Tempat barang ini dibuat, kalau tokonya memakai dapur. */
  stasiun = (b?: Barang) => (b && this.punya('dapur') ? this.setelan.kategori.find((k) => k.id === b.kategori)?.stasiun : undefined)
  namaPengguna = (id: string) => this.pengguna.find((p) => p.id === id)?.nama ?? t('Nggak dikenal', 'Unknown')
  kategorinya = (id: string) => this.setelan.kategori.find((k) => k.id === id)?.nama ?? ''

  /** Kunci stok semua varian barang ini, atau barangnya sendiri. */
  semuaSku = (b: Barang) => (b.varian?.length ? b.varian.map((v) => kunciStok(b.id, v.id)) : [b.id])
  /** Stok barang, semua varian dijumlahkan. null kalau tidak dihitung. */
  jumlahStok = (b: Barang): Seribu | null =>
    b.lacak ? this.semuaSku(b).reduce((t, sku) => t + (this.stok.get(sku)?.jumlah ?? 0), 0) : null
  /** Rata-rata terjual per hari dari 30 hari terakhir. */
  lakuPerHari = (b: Barang): Seribu => this.semuaSku(b).reduce((t, sku) => t + (this.perHari[sku] ?? 0), 0)
  lakuSku = (sku: string): Seribu => this.perHari[sku] ?? 0
  menipis = (b: Barang): boolean => b.lacak && menipis(this.jumlahStok(b)!, b.batasStok, this.lakuPerHari(b))

  // ---------- membuka ----------

  async mulai(rebut = false) {
    try {
      this.tahap = 'memuat'
      const lepas = () => ((this.tahap = 'tablain'), this.berganti?.())
      if (!(await pegangTab(lepas, rebut))) return void (this.tahap = 'tablain')
      await db.buka()
      this.lokal = {
        perangkat: '', huruf: 'A', cabang: 'utama', cap: '', versiTabel: 0, urutJual: 1, urutRetur: 1,
        ...Object.fromEntries(await db.bacaLokal()),
      }
      if (!this.lokal.perangkat) await this.aturLokal({ perangkat: acak(4), versiTabel: VERSI_TABEL })
      if (this.lokal.versiTabel !== VERSI_TABEL) {
        const semua = await db.banyakDokumen()
        await db.bangunUlang((n) => (this.kemajuan = n / semua))
        this.lokal.versiTabel = VERSI_TABEL
      }
      await this.muatIsi()
      void navigator.storage?.persist?.()
    } catch (e) {
      console.error(e)
      this.salah = pesanSalah(e)
      this.tahap = 'gagal'
    }
  }

  /** Memuat seluruh isi toko dari penyimpanan ke memori. */
  async muatIsi(sambungUlang = true) {
    await this.bacaIsi()
    if (sambungUlang) this.berganti?.()
  }
  private async bacaIsi() {
    const { cabang, shift, laris } = this.lokal
    const isi = await db.muat(cabang)
    this.setelan = { ...SETELAN, ...isi.setelan }
    this.pengguna = isi.pengguna
    this.peta = new Map(isi.barang.map((b) => [b.id, b]))
    this.barang = isi.barang
    this.indeks = new Indeks(isi.barang)
    this.pelanggan = isi.pelanggan
    this.pemasok = isi.pemasok
    this.pesanan = new SvelteMap(isi.pesanan.map((p) => [p.id, p]))
    this.stok = new SvelteMap(isi.stok)
    this.saldo = new SvelteMap(isi.saldo)
    this.urutLaris = new Map(laris?.urut.map((id, i) => [id, i]))
    this.perHari = laris?.perHari ?? {}
    this.shift = (shift && (await db.ambil('shift', shift))) || null
    this.jamMundur = (this.lokal.waktu ?? 0) - this.kini() > 600_000
    this.tgl = ''
    await this.gantiHari()
    if (this.lokal.online?.dicabut) return void (this.tahap = 'dicabut')
    if (!this.setelan.usaha || this.lokal.online?.belum) return void (this.tahap = 'mulai')
    const satu = this.pengguna.filter((p) => !p.nonaktif && p.peran !== 'petugas')
    const orang = satu.find((p) => p.id === this.lokal.pengguna) ?? (satu.length === 1 ? satu[0] : undefined)
    this.saya = orang && !orang.pin ? orang : null
    this.tahap = this.saya ? 'siap' : 'kunci'
    setTimeout(() => this.hitungLaris(), 3000)
  }

  /** Dipanggil tiap menit: hari usaha bisa berganti saat aplikasi terbuka. */
  async gantiHari() {
    this.waktu = this.kini()
    const tgl = tanggal(this.kini(), this.setelan.hariMulai)
    if (tgl === this.tgl) return
    this.hari = (await db.ambil('harian', `${this.lokal.cabang}|${tgl}`)) ?? harianKosong()
    this.tgl = tgl
  }

  /** Urutan laris dari penjualan 30 hari, dihitung sekali sehari dan baru dipakai di pembukaan berikutnya. */
  private async hitungLaris() {
    const { cabang, laris } = this.lokal
    if (laris?.tgl === this.tgl) return
    const hari = [...(await db.harian(cabang, geserTanggal(this.tgl, -30), this.tgl)).values()]
    const h = gabung(hari)
    const buka = Math.max(1, hari.filter((x) => x.jual).length)
    const kali = new Map<string, number>()
    for (const [sku, [, nilai]] of Object.entries(h.barang)) {
      const id = sku.split(':')[0]
      kali.set(id, (kali.get(id) ?? 0) + nilai)
    }
    const urut = [...kali].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 300).map(([id]) => id)
    const perHari = Object.fromEntries(
      Object.entries(h.barang).filter(([, [n]]) => n > 0).map(([sku, [n]]) => [sku, Math.round(n / buka)]),
    )
    this.perHari = perHari
    await this.aturLokal({ laris: { tgl: this.tgl, urut, perHari } })
  }

  // ---------- menulis ----------

  async aturLokal(isi: Partial<Lokal>) {
    Object.assign(this.lokal, isi)
    await db.tulisLokal(isi)
  }

  async catat<J extends JenisDokumen>(jenis: J, isi: IsiDokumen[J], opsi: Opsi = {}): Promise<Dokumen<J>> {
    return (await this.catatSemua([[jenis, isi] as unknown as Kejadian], opsi))[0] as Dokumen<J>
  }

  /** Beberapa dokumen dalam satu transaksi: tersimpan semua atau tidak sama sekali. */
  async catatSemua(isi: Kejadian[], opsi: Opsi = {}): Promise<SembarangDokumen[]> {
    const dok = isi.map(([jenis, isi]) => {
      const d = buat(jenis, $state.snapshot(isi) as never, {
        capTerakhir: this.lokal.cap,
        kini: this.kini(),
        hariMulai: this.setelan.hariMulai,
        perangkat: this.lokal.perangkat,
        pengguna: this.saya?.id ?? '',
        cabang: this.lokal.cabang,
        disetujui: opsi.disetujui,
      }) as SembarangDokumen
      this.lokal.cap = d.cap
      return d
    })
    const lokal = { ...opsi.lokal, cap: this.lokal.cap, waktu: dok.at(-1)?.waktu }
    const { ubah } = await db.catat(dok, lokal)
    Object.assign(this.lokal, opsi.lokal, { waktu: lokal.waktu })
    this.pasang(ubah)
    this.sesudahCatat?.(dok)
    return dok
  }

  /** Dokumen dari perangkat lain. `jilid` diisi kalau datangnya dari server. */
  async terima(dok: SembarangDokumen[], lokal: Partial<Lokal> = {}, jilid?: string) {
    const terbesar = dok.reduce((c, d) => (d.cap > c ? d.cap : c), this.lokal.cap)
    if (terbesar > this.lokal.cap) this.lokal.cap = terbesar
    const { ubah, nomor } = await db.catat(dok, { ...lokal, cap: this.lokal.cap }, jilid)
    Object.assign(this.lokal, lokal)
    // Selama toko pertama kali diunduh, layarnya belum dibuka; semuanya dimuat sekaligus di akhir.
    if (this.tahap !== 'mulai') this.pasang(ubah)
    return nomor
  }

  /** Menyalin perubahan tabel ke memori sesudah tersimpan. */
  private pasang(ubah: db.Perubahan[]) {
    const setelan: Record<string, unknown> = {}
    const orang = new Map<string, unknown>(), langganan = new Map<string, unknown>(), pemasok = new Map<string, unknown>()
    const pesanan: string[] = []
    let barang = false
    const sini = this.lokal.cabang + '|'
    for (const { tabel, kunci, nilai } of ubah) {
      if (tabel === 'setelan') setelan[kunci] = nilai
      else if (tabel === 'pengguna') orang.set(kunci, nilai)
      else if (tabel === 'pelanggan') langganan.set(kunci, nilai)
      else if (tabel === 'pemasok') pemasok.set(kunci, nilai)
      else if (tabel === 'pesanan') {
        const p = nilai as Pesanan
        if (p.buka && p.cabang === this.lokal.cabang) this.pesanan.set(kunci, p)
        else this.pesanan.delete(kunci)
        pesanan.push(kunci)
      }
      else if (tabel === 'barang') {
        barang = true
        this.peta.set(kunci, nilai as Barang)
      } else if (tabel === 'stok') {
        if (kunci.startsWith(sini)) this.stok.set(kunci.slice(sini.length), nilai as Stok)
      } else if (tabel === 'saldo') this.saldo.set(kunci, nilai as Saldo)
      else if (tabel === 'harian') {
        if (kunci === sini + this.tgl) this.hari = nilai as Harian
      } else if (tabel === 'shift' && kunci === this.lokal.shift) this.shift = nilai as Shift
    }
    if (Object.keys(setelan).length) this.setelan = { ...this.setelan, ...setelan }
    if (orang.size) {
      this.pengguna = gantiIsi(this.pengguna, orang)
      const saya = this.saya && this.pengguna.find((p) => p.id === this.saya!.id)
      this.saya = saya && !saya.nonaktif ? saya : null
      // Dinonaktifkan pemilik dari perangkat lain.
      if (saya?.nonaktif) this.tahap = 'kunci'
    }
    if (langganan.size) this.pelanggan = gantiIsi(this.pelanggan, langganan)
    if (pemasok.size) this.pemasok = gantiIsi(this.pemasok, pemasok)
    if (barang) {
      this.barang = [...this.peta.values()]
      const banyak = ubah.filter((u) => u.tabel === 'barang')
      if (banyak.length > 50) this.indeks = new Indeks(this.barang)
      else for (const u of banyak) this.indeks.pasang(u.nilai as Barang)
    }
    this.denyut++
    for (const id of pesanan) this.pesananBerubah?.(id)
  }

  // ---------- foto ----------

  private fotoTermuat = new SvelteMap<string, string>()
  private fotoDiminta = new Set<string>()
  /** Foto dimuat saat pertama kali terlihat. undefined selama belum siap. */
  foto(id?: string): string | undefined {
    if (!id) return
    if (!this.fotoDiminta.has(id)) {
      this.fotoDiminta.add(id)
      void db.ambil('foto', id).then((isi) => isi && this.fotoTermuat.set(id, isi))
    }
    return this.fotoTermuat.get(id)
  }
}

function gantiIsi<T extends { id: string }>(lama: T[], baru: Map<string, unknown>): T[] {
  const peta = new Map(lama.map((x) => [x.id, x]))
  for (const [id, x] of baru) peta.set(id, x as T)
  return [...peta.values()]
}

export function pesanSalah(e: unknown): string {
  const nama = (e as Error)?.name
  if (nama === 'QuotaExceededError') return t('Penyimpanan perangkat ini penuh. Hapus file lain dulu, lalu coba lagi.', 'This device is out of storage. Delete some files, then try again.')
  if (nama === 'SecurityError' || nama === 'InvalidStateError')
    return t('Browser ini nggak ngizinin Manki simpan data. Jangan pakai mode samaran. Izinkan penyimpanan buat situs ini.', "This browser won't let Manki save data. Turn off private mode and allow storage for this site.")
  return e instanceof Error && e.message ? e.message : t('Ada yang gagal. Coba lagi.', 'Something went wrong. Try again.')
}

export const data = new Data()
