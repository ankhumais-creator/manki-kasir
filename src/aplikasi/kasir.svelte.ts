import type {
  Barang, Bayar, Dokumen, IsiJual, Item, KolomPesanan, Metode, Pelanggan, Pesanan, Potongan, Seribu, Ubahan,
} from '../inti/jenis.ts'
import { t } from '../inti/bahasa.ts'
import { dasar, hargaSatuan, hitung, kunciStok, poinDapat, type Aturan, type BarisKeranjang } from '../inti/hitung.ts'
import type { Kena } from '../inti/cari.ts'
import { boleh, hashPin, type Izin } from '../inti/izin.ts'
import { acak, idBaru } from '../inti/jam.ts'
import { barisPesanan, bedaBaris, belumDibayar, gabungBaris, itemnya, siapDiambil, type ItemBerkunci } from '../inti/pesanan.ts'
import type { Tiket } from '../inti/nota.ts'
import { bagi, jumlah as tulisJumlah, nilaiPotongan, persen } from '../inti/uang.ts'
import * as db from '../data/db.ts'
import { data, pesanSalah, type Kejadian, type Lokal } from './data.svelte.ts'

export type Layar =
  | 'jual' | 'bayar' | 'selesai'
  | 'meja' | 'pesanan' | 'dapur'
  | 'riwayat' | 'hariini' | 'barang' | 'stok' | 'pelanggan' | 'pemasok' | 'shift' | 'pengaturan' | 'lainnya'
export type CaraBayar = Metode | 'campuran'
/** Layar di dalam Lainnya: tombol kembali membawanya ke layar asal, bukan langsung ke Jual. */
const LAYAR_DALAM: Layar[] = ['stok', 'pelanggan', 'pemasok', 'shift', 'pengaturan']

/** Lembar yang bisa terbuka di atas layar. */
export type Lembar =
  /** Berat atau panjang; `kunci` kalau mengubah baris yang sudah ada. */
  | { jenis: 'timbang'; id: string; varian?: string; kunci?: string; pilihan?: string[]; tambah?: number }
  | { jenis: 'varian'; id: string }
  | { jenis: 'pilihan'; id: string; varian?: string; satuan?: string }
  /** Barang tanpa harga tetap: harganya ditanya saat dijual. */
  | { jenis: 'harga'; id: string; varian?: string; jumlah?: Seribu; pilihan?: string[]; tambah?: number }
  /** Rincian satu baris keranjang: jumlah, satuan, harga, catatan. */
  | { jenis: 'baris'; kunci: string }
  | { jenis: 'potongan'; kunci?: string }
  | { jenis: 'pelanggan' }
  /** `namai`: langsung menulis nama untuk yang baru saja ditahan. */
  | { jenis: 'ditahan'; namai?: boolean }
  | { jenis: 'takdikenal'; kode: string }
  | { jenis: 'bukashift' }
  | { jenis: 'kas' }
  | { jenis: 'tutupshift' }
  /** Memilih unit bernomor seri; `kunci` kalau menambah ke baris yang sudah ada. */
  | { jenis: 'seri'; id: string; varian?: string; kunci?: string }
  /** Keadaan satu unit: sudah terjual, garansinya, atau ada di cabang lain. `kode` kosong: nomornya diketik dulu. */
  | { jenis: 'garansi'; kode: string }
  /** Siapa yang mengerjakan: satu baris, atau semuanya kalau `kunci` kosong. `lanjut`: dibuka dari tombol bayar. */
  | { jenis: 'petugas'; kunci?: string; lanjut?: boolean }
  /** Data titipan: nama, telepon, janji selesai, uang muka. */
  | { jenis: 'titip' }
  /** Memilih atau memindahkan meja keranjang ini. */
  | { jenis: 'meja' }
  /** Membayar sebagian isi pesanan yang sedang terbuka. */
  | { jenis: 'bagi' }
  /** Yang bisa dilakukan pada pesanan yang sedang terbuka: pindah, gabung, bagi, cetak tagihan, batalkan. */
  | { jenis: 'pesanan' }

/** Satu baris untuk tiket dapur, dengan tempat membuatnya. */
export type IsiTiket = Tiket['baris'][number] & { stasiun: string }

export type ItemKeranjang = ItemBerkunci
export type ItemBaru = Partial<Item> & { id: string }

/** Pesanan yang isinya sedang ada di keranjang. */
export interface PesananAktif {
  /** Isi yang dulu dimuat ke keranjang. Kosong: belum pernah disimpan. */
  dasar?: Pesanan
  /** Titipan yang dikerjakan bertahap (cucian, cetakan, servis), bukan pesanan meja atau antrean dapur. */
  titip?: boolean
  meja?: string
  tamu?: number
  nama?: string
  telepon?: string
  janji?: number
  catatan?: string
  /** Keranjang hanya berisi baris yang dibayar sendiri (bagi tagihan). */
  sebagian?: boolean
}
const KEPALA = ['meja', 'tamu', 'nama', 'telepon', 'janji', 'catatan'] as const
type Kepala = Pick<PesananAktif, (typeof KEPALA)[number]>
const kepalanya = (p: Kepala): Kepala => Object.fromEntries(KEPALA.flatMap((k) => (p[k] === undefined ? [] : [[k, p[k]]])))

export interface KeranjangSimpan {
  isi: ItemKeranjang[]
  potongan?: Potongan
  pelanggan?: string
  /** Atasan yang menyetujui potongan atau harga di keranjang ini. */
  disetujui?: string
  petugas?: string | null
  pesanan?: PesananAktif
}
export interface Ditahan extends KeranjangSimpan {
  waktu: number
  nama?: string
  total: number
}

export const NAMA_METODE: Record<Metode, string> = {
  tunai: t('Tunai', 'Cash'), qris: 'QRIS', transfer: 'Transfer', kartu: t('Kartu', 'Card'), kasbon: t('Kasbon', 'Tab'), dp: t('Uang muka', 'Deposit'), poin: t('Poin', 'Points'),
}

class Kasir {
  layar = $state<Layar>('jual')
  lembar = $state.raw<Lembar | null>(null)
  pesan = $state.raw<{ teks: string; aksi?: () => void; tombol: string } | null>(null)
  /** HP: lempeng dibuka penuh untuk melihat isi keranjang. */
  terbuka = $state(false)
  /** Pemindai kamera terbuka. Lembar pilihan barang muncul di atasnya, jadi memindai bisa langsung dilanjutkan. */
  kamera = $state(false)
  /** Sedang menyimpan: tombol utama tidak boleh jalan dua kali. */
  sibuk = $state(false)

  cari = $state('')
  /** Id kategori, atau '' untuk semua. */
  kategori = $state('')

  keranjang = $state<ItemKeranjang[]>([])
  potongan = $state.raw<Potongan | undefined>()
  idPelanggan = $state<string | undefined>()
  disetujui = $state<string | undefined>()
  /** Yang mengerjakan semua baris tanpa petugas sendiri. undefined: belum ditanya; null: tanpa petugas. */
  petugas = $state<string | null | undefined>()
  pesanan = $state.raw<PesananAktif | null>(null)
  /** Kunci baris yang kendalinya sedang terbuka. */
  aktif = $state<string | null>(null)
  ditahan = $state.raw<Ditahan[]>([])

  cara = $state<CaraBayar>('tunai')
  diterima = $state(0)
  caraSisa = $state<Exclude<Metode, 'tunai'>>('qris')
  /** Poin pelanggan ini dipakai membayar. */
  pakaiPoin = $state(false)
  /** Struk yang baru saja selesai. */
  terakhir = $state.raw<Dokumen<'jual'> | null>(null)
  /** Id pesanan yang struknya baru dibayar sebagian: masih ada yang harus ditagih. */
  sisaPesanan = $state<string | undefined>()
  /** Uang muka yang harus dikembalikan tunai bersama struk terakhir, karena belanjanya jadi lebih murah. */
  kembaliDp = $state(0)

  pelanggan = $derived<Pelanggan | undefined>(data.pelanggannya(this.idPelanggan))
  /** Keranjang dengan barangnya, urutannya sama dengan `keranjang` dan `hitungan.baris`. */
  isi = $derived<BarisKeranjang[]>(this.keranjang.map((k) => rakit({ ...k, petugas: k.petugas ?? this.petugas ?? undefined })))
  hitungan = $derived(hitung(this.isi, aturan(this.pelanggan, this.potongan, this.cara === 'tunai')))
  total = $derived(this.hitungan.total)
  /** Bagian yang dibayar dari uang muka pesanannya, dan sisa uang muka yang harus dikembalikan. */
  dariDp = $derived(Math.max(0, Math.min(this.pesanan?.dasar?.dp ?? 0, this.total)))
  dpKembali = $derived(this.pesanan?.sebagian ? 0 : Math.max(0, (this.pesanan?.dasar?.dp ?? 0) - this.total))
  /** null kalau toko ini tidak memakai poin atau pembelinya bukan member. */
  poin = $derived.by(() => {
    const { per, nilai } = data.setelan.poin
    if (!data.punya('poin') || !per || !nilai || !this.pelanggan?.member) return null
    const punya = data.saldo.get(this.pelanggan.id)?.poin ?? 0
    const bisa = Math.max(0, Math.min(punya, Math.floor((this.total - this.dariDp) / nilai)))
    const pakai = this.pakaiPoin ? bisa : 0
    return { punya, bisa, pakai, nilai: pakai * nilai, dapat: poinDapat(this.total, pakai * nilai, per) }
  })
  /** Yang masih harus dibayar sekarang: total dikurangi uang muka dan poin. */
  tagihan = $derived(this.total - this.dariDp - (this.poin?.nilai ?? 0))
  private susunan = $derived(this.pesanan ? this.susunPesanan() : null)
  /** Isi keranjang ini berbeda dari yang tersimpan di pesanannya. */
  berubah = $derived(this.susunan ? Object.keys(this.susunan.ubah).length > 0 : this.keranjang.length > 0)
  /** Kalau disimpan sekarang, ada yang harus dibuat (atau dibatalkan) dapur. */
  untukDapur = $derived(!!this.susunan?.tiket.length)
  /** "Meja 4", nama pemesannya, atau nomornya. Kosong kalau ini jualan biasa. */
  judul = $derived(this.pesanan ? judulPesanan({ ...this.pesanan.dasar, ...kepalanya(this.pesanan), pelanggan: this.idPelanggan }) : '')
  /** Baris pesanan tampil di atas total: isinya milik satu pesanan, atau toko ini biasa menyimpan dulu baru dibayar. */
  berpesanan = $derived(
    this.layar === 'selesai' ? !!this.sisaPesanan
    : this.layar === 'jual' && (!!this.pesanan || data.punya('meja') || (data.punya('pesanan') && this.keranjang.length > 0)),
  )
  /** Banyaknya barang untuk ditulis di tombol; barang timbang dihitung satu. */
  banyak = $derived(this.isi.reduce((t, b) => t + (b.barang.timbang && !b.satuan ? 1 : b.jumlah / 1000), 0))
  /** Jumlah satuan dasar di keranjang menurut id barang. */
  diKeranjang = $derived.by(() => {
    const isi: Record<string, Seribu> = {}
    for (const b of this.isi) isi[b.barang.id] = (isi[b.barang.id] ?? 0) + dasar(b.jumlah, b.satuan?.isi ?? 1000)
    return isi
  })

  hasilCari = $derived.by(() =>
    this.cari.trim() ? data.indeks.cari(data.dijual, this.cari)
    : this.kategori ? data.dijual.filter((b) => b.kategori === this.kategori)
    : data.dijual,
  )

  caraTersedia = $derived<Metode[]>([...data.setelan.metode, ...(data.punya('kasbon') ? (['kasbon'] as const) : [])])
  kembalian = $derived(this.cara === 'tunai' && this.diterima ? this.diterima - this.tagihan : 0)
  bisaSelesai = $derived.by(() => {
    if (this.sibuk || !this.keranjang.length) return false
    if (!this.tagihan) return true
    if (this.cara === 'tunai') return this.diterima === 0 || this.diterima >= this.tagihan
    if (this.cara === 'kasbon') return !!this.pelanggan
    if (this.cara === 'campuran')
      return this.diterima > 0 && this.diterima < this.tagihan && (this.caraSisa !== 'kasbon' || !!this.pelanggan)
    return true
  })

  // ---------- keranjang ----------

  private buka(l: Lembar) {
    this.lembar = l
    return false
  }

  /** Ketukan pada barang. true kalau langsung masuk keranjang, false kalau masih ada yang harus dipilih. */
  pilih({ barang: b, varian, satuan }: Kena): boolean {
    const id = b.id
    if (b.varian?.length && !varian) return this.buka({ jenis: 'varian', id })
    if (b.seri && data.punya('seri') && !satuan) return this.buka({ jenis: 'seri', id, varian: varian?.id })
    if (b.pilihan?.length) return this.buka({ jenis: 'pilihan', id, varian: varian?.id, satuan: satuan?.id })
    if (b.timbang && !satuan) return this.buka({ jenis: 'timbang', id, varian: varian?.id })
    if (!satuan && !(varian?.harga ?? b.harga)) return this.buka({ jenis: 'harga', id, varian: varian?.id })
    this.masukkan({ id, varian: varian?.id, satuan: satuan?.id })
    return true
  }

  /** Barcode dari alat scan atau kamera. */
  pindai(kode: string): 'masuk' | 'tanya' | 'takdikenal' {
    const kena = data.indeks.kodenya(kode)
    const label = kena || !data.punya('timbang') ? undefined : data.indeks.timbangan(kode.trim(), data.setelan.timbangan)
    if (!kena && !label && data.punya('seri')) {
      void this.pindaiSeri(kode)
      return 'tanya'
    }
    if (!kena && !label) {
      this.lembar = { jenis: 'takdikenal', kode }
      return 'takdikenal'
    }
    if (this.layar !== 'jual') this.pindah('jual')
    if (kena) return this.pilih(kena) ? 'masuk' : 'tanya'
    const { barang, varian, berat, harga } = label!
    // Timbangan menulis gram; barangnya dijual per kg, kecuali satuan dasarnya memang gram.
    const satu = hargaSatuan({ kunci: '', barang, varian, jumlah: 1000, pilihan: [], tambah: 0 }, 1000, !!this.pelanggan?.member)
    const gram = /^(g|gr|gram)$/i.test(barang.satuan) ? 1000 : 1
    this.masukkan({
      id: barang.id, varian: varian?.id,
      ...(berat ? { jumlah: berat * gram } : { seharga: harga, jumlah: Math.max(1, Math.round((harga! * 1000) / (satu || harga!))) }),
    })
    return 'masuk'
  }
  private async pindaiSeri(kode: string) {
    const s = await db.ambil('seri', kodeSeri(kode))
    if (!s) this.lembar = { jenis: 'takdikenal', kode }
    else if (s.keadaan !== 'ada' || s.cabang !== data.lokal.cabang) this.lembar = { jenis: 'garansi', kode: s.kode }
    else {
      if (this.layar !== 'jual') this.pindah('jual')
      const [id, varian] = s.sku.split(':')
      this.masukkan({ id, varian, seri: [s.kode] })
    }
  }

  masukkan(baru: ItemBaru) {
    if (this.terkunci()) return
    if (this.layar === 'selesai') this.layar = 'jual'
    const { pilihan = [], tambah = 0, ...lain } = baru
    // Unit yang sama discan dua kali tetap satu.
    const seri = baru.seri?.filter((s) => !this.keranjang.some((k) => k.seri?.includes(s)))
    if (seri && !seri.length) return
    const jumlah = seri ? seri.length * 1000 : (baru.jumlah ?? 1000)
    const ada = this.keranjang.find(
      (k) => k.id === baru.id && k.varian === baru.varian && k.satuan === baru.satuan && k.harga === baru.harga && k.petugas === baru.petugas &&
        ![k.catatan, k.potongan, baru.catatan, baru.potongan].some(Boolean) && k.pilihan.join('|') === pilihan.join('|') && !this.terkirim(k.kunci),
    )
    if (ada && baru.seharga === undefined && ada.seharga === undefined) {
      ada.jumlah += jumlah
      if (seri) ada.seri = [...(ada.seri ?? []), ...seri]
      this.aktif = ada.kunci
      return
    }
    const kunci = acak(6)
    this.keranjang.push({ ...lain, kunci, jumlah, pilihan, tambah, ...(seri && { seri }) })
    this.aktif = kunci
  }

  /** Sudah dikirim ke dapur: tambahannya jadi baris baru, dan pengurangannya butuh persetujuan. */
  terkirim = (kunci: string) => {
    const d = this.pesanan?.dasar?.[`d:${kunci}`]
    return !!d && !d.batal
  }
  private terkunci() {
    if (!this.pesanan?.sebagian) return false
    this.kabari(t('Ini tagihan sebagian. Kembali dulu buat ubah pesanannya.', 'This is a split bill. Go back to change the order.'))
    return true
  }
  private batalDapur = () => this.mintaUntukKeranjang('retur', t('Mengurangi pesanan yang sudah dikirim ke dapur', 'Reduce items already sent to the kitchen'))

  barisnya = (kunci: string) => this.keranjang.find((k) => k.kunci === kunci)

  /** Mengubah satu baris. Harga dan potongan lewat `aturHarga` dan `potong`, karena bisa butuh persetujuan. */
  async ubahBaris(
    kunci: string,
    ubah: Partial<Pick<ItemKeranjang, 'jumlah' | 'satuan' | 'varian' | 'catatan' | 'seharga' | 'pilihan' | 'tambah' | 'petugas' | 'seri'>>,
  ) {
    const k = this.barisnya(kunci)
    if (!k || this.terkunci()) return
    if (this.terkirim(kunci)) {
      const { jumlah = k.jumlah, ...lain } = ubah
      if (jumlah > k.jumlah) {
        this.masukkan({ ...itemnya($state.snapshot(k)), jumlah: jumlah - k.jumlah })
        ubah = lain
      } else if (Object.keys(ubah).some((x) => x !== 'catatan' && x !== 'petugas') && !(await this.batalDapur())) return
    }
    if (ubah.jumlah !== undefined && ubah.jumlah <= 0) return this.hapus(kunci, true)
    if (!('seharga' in ubah) && 'jumlah' in ubah) k.seharga = undefined
    Object.assign(k, ubah)
    if (k.seri && k.seri.length * 1000 > k.jumlah) k.seri = k.seri.slice(0, Math.floor(k.jumlah / 1000))
  }

  geser(kunci: string, arah: 1 | -1) {
    const k = this.barisnya(kunci)
    if (!k) return
    const b = data.barangnya(k.id)
    if (arah > 0 && b?.seri && data.punya('seri') && !k.satuan) return void (this.lembar = { jenis: 'seri', id: k.id, varian: k.varian, kunci })
    const langkah = b?.timbang && !k.satuan ? 250 : 1000
    void this.ubahBaris(kunci, { jumlah: k.jumlah + arah * langkah })
  }

  async hapus(kunci: string, disetujui = false) {
    if (this.terkunci() || (!disetujui && this.terkirim(kunci) && !(await this.batalDapur()))) return
    const i = this.keranjang.findIndex((k) => k.kunci === kunci)
    if (i < 0) return
    const [salinan] = $state.snapshot(this.keranjang.splice(i, 1))
    if (!this.keranjang.length) this.terbuka = false
    this.kabari(t(`${data.barangnya(salinan.id)?.nama} dihapus`, `${data.barangnya(salinan.id)?.nama} removed`), () => this.keranjang.splice(i, 0, salinan))
  }

  /** Potongan satu baris, atau seluruh struk kalau `kunci` kosong. false kalau tidak disetujui. */
  async potong(kunci: string | undefined, potongan: Potongan | undefined): Promise<boolean> {
    const i = this.keranjang.findIndex((k) => k.kunci === kunci)
    const dari = kunci ? this.hitungan.baris[i].kotor : this.hitungan.subtotal
    if (potongan && nilaiPotongan(dari, potongan) > persen(dari, data.setelan.batasPotongan))
      if (!(await this.mintaUntukKeranjang('potongan', t('Potongan ini lebih besar dari batas kasir', 'This discount is over the cashier limit')))) return false
    if (kunci) this.keranjang[i].potongan = potongan
    else this.potongan = potongan
    return true
  }

  async aturHarga(kunci: string, harga: number | undefined): Promise<boolean> {
    const k = this.barisnya(kunci)
    if (!k) return false
    // Barang tanpa harga tetap memang harganya diketik kasir.
    const tetap = !!data.barangnya(k.id)?.harga
    if (harga !== undefined && tetap && !(await this.mintaUntukKeranjang('harga', t('Mengubah harga jual', 'Change the selling price')))) return false
    k.harga = harga
    k.seharga = undefined
    return true
  }

  private async mintaUntukKeranjang(izin: Izin, untuk: string) {
    const ok = await this.minta(izin, untuk)
    if (ok?.oleh) this.disetujui = ok.oleh
    return !!ok
  }

  kosongkan() {
    this.keranjang = []
    this.potongan = undefined
    this.idPelanggan = undefined
    this.disetujui = undefined
    this.petugas = undefined
    this.pesanan = null
    this.pakaiPoin = false
    this.aktif = null
    this.diterima = 0
    this.cara = 'tunai'
    this.terbuka = false
  }

  private simpanan = (): KeranjangSimpan => ({
    isi: $state.snapshot(this.keranjang),
    potongan: this.potongan,
    pelanggan: this.idPelanggan,
    disetujui: this.disetujui,
    petugas: this.petugas,
    ...(this.pesanan && { pesanan: this.pesanan }),
  })
  private pakai(s: KeranjangSimpan) {
    if (s.pesanan?.sebagian && s.pesanan.dasar) return this.muatPesanan(data.pesanan.get(s.pesanan.dasar.id) ?? s.pesanan.dasar)
    this.keranjang = s.isi.filter((k) => data.barangnya(k.id))
    this.potongan = s.potongan
    this.idPelanggan = s.pelanggan
    this.disetujui = s.disetujui
    this.petugas = s.petugas
    this.pesanan = s.pesanan ?? null
    // Selama tersimpan di sini, pesanannya bisa sudah berubah atau dibayar di perangkat lain.
    if (s.pesanan?.dasar) this.ikuti(s.pesanan.dasar.id)
  }

  async tahan() {
    if (!this.keranjang.length) return
    const { judul } = this
    // Pesanan yang sudah tersimpan cukup dilepas; menahannya hanya membuat salinan.
    const lepas = this.pesanan?.dasar && !this.berubah
    if (!lepas) await this.aturDitahan([...this.ditahan, { ...this.simpanan(), waktu: data.kini(), nama: judul || undefined, total: this.total }])
    this.kosongkan()
    this.layar = 'jual'
    if (lepas) this.kabari(t(`${judul} tetap tersimpan`, `${judul} is still saved`))
    else this.kabari(t('Transaksi ditahan', 'Sale held'), () => (this.lembar = { jenis: 'ditahan', namai: true }), t('Beri nama', 'Name it'))
  }
  namaiDitahan = (i: number, nama: string) =>
    this.aturDitahan(this.ditahan.map((t, x) => (x === i ? { ...t, nama: nama.trim() || undefined } : t)))
  async lanjutkan(i: number) {
    const t = this.ditahan[i]
    const sisa = this.ditahan.filter((_, x) => x !== i)
    if (this.keranjang.length) sisa.push({ ...this.simpanan(), waktu: data.kini(), total: this.total })
    this.kosongkan()
    this.pakai(t)
    await this.aturDitahan(sisa)
    this.lembar = null
    this.layar = 'jual'
  }
  async hapusDitahan(i: number) {
    const lama = this.ditahan
    await this.aturDitahan(lama.filter((_, x) => x !== i))
    this.kabari(t('Transaksi ditahan dihapus', 'Held sale deleted'), () => this.aturDitahan(lama))
  }
  private aturDitahan(isi: Ditahan[]) {
    this.ditahan = isi
    return data.aturLokal({ ditahan: isi })
  }

  private jedaSimpan = 0
  private dijaga = false
  /** Keranjang ikut tersimpan, jadi belanjaan yang sedang dihitung tidak hilang saat listrik padam. */
  jaga() {
    this.ditahan = data.lokal.ditahan ?? []
    data.pesananBerubah = (id) => this.ikuti(id)
    if (data.lokal.keranjang && !this.keranjang.length) this.pakai(data.lokal.keranjang)
    if (this.dijaga) return
    this.dijaga = true
    $effect.root(() => {
      $effect(() => {
        const isi = this.simpanan()
        clearTimeout(this.jedaSimpan)
        this.jedaSimpan = window.setTimeout(() => void data.aturLokal({ keranjang: isi.isi.length || isi.pesanan ? isi : undefined }), 150)
      })
    })
  }

  // ---------- pesanan ----------

  /** Dokumen yang menyimpan isi keranjang ke pesanannya, dan baris yang baru dikirim ke dapur. */
  private susunPesanan() {
    const p = this.pesanan ?? {}, { dasar } = p
    const kini = data.kini(), { huruf } = data.lokal
    const id = dasar?.id ?? idBaru(kini)
    const ubah: Ubahan<KolomPesanan> = {}, lokal: Partial<Lokal> = {}, tiket: IsiTiket[] = []
    if (p.sebagian) return { id, ubah, lokal, tiket }

    const isi = $state.snapshot(this.keranjang).map((k) => ({ ...k, petugas: k.petugas ?? this.petugas ?? undefined }))
    Object.assign(ubah, bedaBaris(dasar ?? null, isi, (i) => id.slice(0, 9) + kini.toString(36) + String(i).padStart(3, '0')))
    const kepala = { ...Object.fromEntries(KEPALA.map((k) => [k, p[k]])), pelanggan: this.idPelanggan, potongan: this.potongan, disetujui: this.disetujui }
    for (const [k, v] of Object.entries(kepala) as [keyof typeof kepala, never][])
      if (JSON.stringify(v) !== JSON.stringify(dasar?.[k])) ubah[k] = v ?? null

    const titip = p.titip || dasar?.tahap
    if (!dasar) {
      Object.assign(ubah, { cabang: data.lokal.cabang, dibuat: kini, oleh: data.saya?.id ?? '' })
      if (titip) {
        const n = data.lokal.urutPesanan ?? 1
        Object.assign(ubah, { nomor: `P${huruf}-${String(n).padStart(4, '0')}`, tahap: data.setelan.tahap[0].id })
        lokal.urutPesanan = n + 1
      } else {
        const n = data.lokal.antrean?.tgl === data.tgl ? data.lokal.antrean.n + 1 : 1
        ubah.nomor = `${huruf}${n}`
        lokal.antrean = { tgl: data.tgl, n }
      }
    }
    const catat = (k: Item, jumlah: Seribu, batal = false) => {
      const stasiun = data.stasiun(data.barangnya(k.id))
      if (stasiun) tiket.push({ stasiun, nama: namaItem({ ...k, pilihan: [] }), jumlah, pilihan: k.pilihan, catatan: k.catatan, ...(batal && { batal }) })
      return !!stasiun
    }
    if (!titip) for (const k of isi) if (!dasar?.[`d:${k.kunci}`] && catat(k, k.jumlah)) ubah[`d:${k.kunci}`] = { kirim: kini }
    for (const b of dasar ? belumDibayar(dasar) : []) {
      if (!b.dapur || b.dapur.batal) continue
      const sisa = isi.find((k) => k.kunci === b.kunci)?.jumlah ?? 0
      if (sisa >= b.jumlah) continue
      catat(b, b.jumlah - sisa, true)
      ubah[`d:${b.kunci}`] = sisa
        ? { ...b.dapur, semula: b.dapur.semula ?? b.jumlah }
        : { ...b.dapur, batal: kini, ket: `${tulisJumlah(b.jumlah)} ${namaItem(b)}` }
    }
    return { id, ubah, lokal, tiket }
  }
  /** Dipasang pencetak tiket dapur. */
  keDapur: ((p: Pesanan, isi: IsiTiket[]) => void) | null = null

  /** Mengisi nama, meja, janji, dan catatan pesanan ini. Baru tersimpan bersama `simpanPesanan` atau saat dibayar. */
  aturPesanan(ubah: Partial<Omit<PesananAktif, 'dasar' | 'sebagian'>>) {
    const p: PesananAktif = { ...this.pesanan, ...ubah }
    // Batal memilih meja mengembalikannya jadi jualan biasa.
    this.pesanan = p.dasar || p.titip || Object.keys(kepalanya(p)).length ? p : null
  }

  /** Dari layar Meja: keranjang yang sudah terisi ditaruh di meja itu, atau pesanan baru dimulai di sana. */
  async mulaiMeja(id: string) {
    if (!this.keranjang.length || this.pesanan?.dasar) {
      await this.sisihkan()
      this.kosongkan()
    }
    this.aturPesanan({ meja: id })
    this.lembar = null
    this.layar = 'jual'
  }

  /** Isi keranjang yang belum tersimpan ditambahkan ke pesanan yang sudah ada, misalnya karena mejanya sudah terisi. */
  tambahKe(id: string) {
    const isi = $state.snapshot(this.keranjang), p = data.pesanan.get(id)
    if (!p || this.pesanan?.dasar) return
    this.muatPesanan(p)
    this.keranjang.push(...isi)
    this.lembar = null
    this.layar = 'jual'
  }

  /** Menyimpan tanpa menutup pesanannya: sebelum tagihannya dicetak, dipindah, atau digabung. */
  async simpanDiTempat(): Promise<Pesanan | null> {
    const lama = this.pesanan?.dasar
    if (!lama || this.sibuk) return null
    if (!this.berubah) return data.pesanan.get(lama.id) ?? null
    this.sibuk = true
    try {
      await this.tulisPesanan(this.susunPesanan())
      const p = data.pesanan.get(lama.id)!
      this.muatPesanan(p)
      return p
    } catch (e) {
      this.kabari(pesanSalah(e))
      return null
    } finally {
      this.sibuk = false
    }
  }

  /** Memuat pesanan ke keranjang untuk ditambah atau dibayar. */
  async bukaPesanan(id: string) {
    const p = data.pesanan.get(id)
    if (!p) return
    if (belumDibayar(p).some((b) => !data.barangnya(b.id))) return this.kabari(t('Sebagian barang di pesanan ini belum selesai diunduh. Tunggu sinkronisasinya selesai.', "Some items in this order haven't downloaded yet. Wait for sync to finish."))
    if (this.pesanan?.dasar?.id !== id) {
      await this.sisihkan()
      this.muatPesanan(p)
    }
    this.lembar = null
    this.layar = 'jual'
  }
  private muatPesanan(p: Pesanan) {
    this.kosongkan()
    this.keranjang = belumDibayar(p).map((b) => ({ ...itemnya(b), kunci: b.kunci }))
    this.idPelanggan = p.pelanggan
    this.potongan = p.potongan
    this.disetujui = p.disetujui
    this.pesanan = { dasar: p, titip: !!p.tahap, ...kepalanya(p) }
  }
  /** Keranjang yang belum tersimpan di mana pun ditahan dulu, supaya tidak hilang saat pesanan lain dibuka. */
  private async sisihkan() {
    if (!this.keranjang.length || !this.berubah) return
    await this.aturDitahan([...this.ditahan, { ...this.simpanan(), waktu: data.kini(), nama: this.judul || undefined, total: this.total }])
    this.kabari(t('Keranjang sebelumnya ditahan', 'Previous cart held'))
  }

  /** Menyimpan keranjang sebagai pesanan dan mengirim yang baru ke dapur. `dp`: uang muka yang diterima sekarang. */
  async simpanPesanan(dp?: Bayar): Promise<Pesanan | null> {
    if (this.sibuk || (!this.keranjang.length && !this.pesanan?.dasar)) return null
    if (dp?.nilai && data.punya('shift') && !data.shift) {
      this.lembar = { jenis: 'bukashift' }
      return null
    }
    this.sibuk = true
    try {
      const s = this.susunPesanan()
      await this.tulisPesanan(s, dp?.nilai ? [['dp', { pesanan: s.id, ...dp, shift: data.shift?.id }]] : [])
      const p = data.pesanan.get(s.id)!
      this.kosongkan()
      this.lembar = null
      this.layar = p.tahap ? 'pesanan' : data.punya('meja') ? 'meja' : 'jual'
      this.kabari(t(`${judulPesanan(p)} disimpan${s.tiket.length ? ' dan dikirim ke dapur' : ''}`, `${judulPesanan(p)} saved${s.tiket.length ? ' and sent to the kitchen' : ''}`))
      return p
    } catch (e) {
      this.kabari(pesanSalah(e))
      return null
    } finally {
      this.sibuk = false
    }
  }
  private async tulisPesanan(s: ReturnType<Kasir['susunPesanan']>, lain: Kejadian[] = []) {
    // Simpanan keranjang yang tertunda tidak boleh menyusul sesudah pesanannya jadi.
    clearTimeout(this.jedaSimpan)
    const daftar: Kejadian[] = [...(Object.keys(s.ubah).length ? ([['pesanan', { id: s.id, ubah: s.ubah }]] satisfies Kejadian[]) : []), ...lain]
    if (daftar.length) await data.catatSemua(daftar, { disetujui: this.disetujui, lokal: { ...s.lokal, keranjang: undefined } })
    if (s.tiket.length) this.keDapur?.(data.pesanan.get(s.id)!, s.tiket)
  }

  /** Membayar sebagian isi pesanan: `pilih` berisi jumlah yang dibayar menurut kunci barisnya. */
  async bagiTagihan(pilih: Record<string, Seribu>) {
    if (this.sibuk || !this.pesanan) return
    this.sibuk = true
    try {
      const s = this.susunPesanan()
      await this.tulisPesanan(s)
      const p = data.pesanan.get(s.id)!
      const ubah: Ubahan<KolomPesanan> = {}, dibayar = new Set<string>()
      for (const b of belumDibayar(p)) {
        const n = pilih[b.kunci] ?? 0
        if (!n) continue
        if (n >= b.jumlah || b.seharga !== undefined) {
          dibayar.add(b.kunci)
          continue
        }
        // Dua dari lima porsi: bagian yang dibayar jadi baris sendiri.
        const baru = acak(6), item = itemnya(b)
        const [sini, sana] = b.potongan?.jenis === 'rupiah' ? bagi(b.potongan.nilai, [n, b.jumlah - n]) : []
        const bagian = (jumlah: Seribu, seri: string[] | undefined, nilai?: number) => ({
          ...item, jumlah, ...(seri && { seri }), ...(nilai !== undefined && { potongan: { jenis: 'rupiah' as const, nilai } }),
        })
        ubah[`b:${baru}`] = { ...bagian(n, b.seri?.slice(0, n / 1000), sini), urut: b.urut + 'a' }
        ubah[`b:${b.kunci}`] = { ...bagian(b.jumlah - n, b.seri?.slice(n / 1000), sana), urut: b.urut }
        if (b.dapur) ubah[`d:${baru}`] = b.dapur
        dibayar.add(baru)
      }
      if (Object.keys(ubah).length) await data.catat('pesanan', { id: s.id, ubah })
      this.muatPesanan(data.pesanan.get(s.id)!)
      if (this.keranjang.some((k) => !dibayar.has(k.kunci))) {
        this.keranjang = this.keranjang.filter((k) => dibayar.has(k.kunci))
        // Potongan rupiah untuk seluruh pesanan dipakai sekali, oleh yang membayar terakhir.
        if (this.potongan?.jenis === 'rupiah') this.potongan = undefined
        this.pesanan = { ...this.pesanan, sebagian: true }
      }
    } catch (e) {
      return this.kabari(pesanSalah(e))
    } finally {
      this.sibuk = false
    }
    this.bukaBayar()
  }

  /** Pesanan yang sedang terbuka di keranjang ini berubah, mungkin dari perangkat lain. */
  private ikuti(id: string) {
    const p = this.pesanan
    if (!p?.dasar || p.dasar.id !== id || this.sibuk) return
    const baru = data.pesanan.get(id)
    const milik = new Set(baru ? belumDibayar(baru).map((b) => b.kunci) : [])
    if (!baru || (!milik.size && belumDibayar(p.dasar).length)) {
      const judul = judulPesanan(p.dasar)
      const tambahan = $state.snapshot(this.keranjang).filter((k) => !p.dasar![`b:${k.kunci}`])
      this.kosongkan()
      if (this.layar === 'bayar') this.layar = 'jual'
      // Yang belum sempat disimpan tetap ada, sebagai pesanan baru di meja yang sama.
      if (tambahan.length) (this.keranjang = tambahan), (this.pesanan = { titip: p.titip, ...kepalanya(p) })
      return this.kabari(t(
          `${judul} sudah dibayar atau ditutup di perangkat lain.${tambahan.length ? ' Tambahanmu masih di keranjang.' : ''}`,
          `${judul} was paid or closed on another device.${tambahan.length ? ' What you added is still in the cart.' : ''}`,
        ))
    }
    if (p.sebagian) {
      if (this.keranjang.every((k) => milik.has(k.kunci))) this.pesanan = { ...p, dasar: baru }
      else {
        this.muatPesanan(baru)
        this.layar = 'jual'
        this.kabari(t('Pesanannya berubah di perangkat lain. Cek lagi tagihannya.', 'The order changed on another device. Check the bill again.'))
      }
      return
    }
    const { dasar } = p
    const tetap = <T,>(sini: T, dulu: T, kini: T) => (JSON.stringify(sini) === JSON.stringify(dulu) ? kini : sini)
    this.keranjang = gabungBaris(dasar, $state.snapshot(this.keranjang), baru).filter((k) => data.barangnya(k.id))
    this.idPelanggan = tetap(this.idPelanggan, dasar.pelanggan, baru.pelanggan)
    this.potongan = tetap(this.potongan, dasar.potongan, baru.potongan)
    this.pesanan = {
      dasar: baru, titip: !!baru.tahap,
      ...kepalanya(Object.fromEntries(KEPALA.map((k) => [k, tetap<unknown>(p[k], dasar[k], baru[k])]))),
    }
  }

  // ---------- bayar ----------

  bukaBayar() {
    if (!this.keranjang.length) return
    if (data.punya('shift') && !data.shift) return void (this.lembar = { jenis: 'bukashift' })
    if (data.punya('komisi') && this.petugas === undefined && this.isi.some((b) => !b.petugas && (b.barang.komisi || !b.barang.lacak)) && daftarPetugas().length)
      return void (this.lembar = { jenis: 'petugas', lanjut: true })
    this.diterima = 0
    this.cara = this.caraTersedia[0] ?? 'tunai'
    this.terbuka = false
    this.lembar = null
    this.layar = 'bayar'
  }

  ketikUang(tombol: string) {
    if (tombol === 'hapus') this.diterima = Math.floor(this.diterima / 10)
    else {
      const n = Number(`${this.diterima}${tombol}`)
      if (n < 1_000_000_000) this.diterima = n
    }
  }

  async selesaikan() {
    if (this.layar !== 'bayar' || !this.bisaSelesai) return
    this.sibuk = true
    try {
      const { cara, tagihan, pelanggan, poin, dariDp, dpKembali, pesanan: p } = this
      const { subtotal: _, potonganStruk: __, ...h } = this.hitungan
      const sekarang: Bayar[] =
        cara === 'campuran' && tagihan
          ? [{ metode: 'tunai', nilai: this.diterima }, { metode: this.caraSisa, nilai: tagihan - this.diterima }]
          : [{ metode: cara === 'campuran' ? 'tunai' : cara, nilai: tagihan }]
      const awal = [{ metode: 'dp' as const, nilai: dariDp }, { metode: 'poin' as const, nilai: poin?.nilai ?? 0 }].filter((b) => b.nilai)
      const bayar: Bayar[] = [...awal, ...(tagihan || !awal.length ? sekarang : [])]

      const utangBaru = bayar.find((b) => b.metode === 'kasbon')?.nilai ?? 0
      if (utangBaru && pelanggan?.batasUtang && (data.saldo.get(pelanggan.id)?.utang ?? 0) + utangBaru > pelanggan.batasUtang)
        if (!(await this.mintaUntukKeranjang('kasbon.lebih', t(`Kasbon ${pelanggan.nama} melewati batasnya`, `${pelanggan.nama}'s tab is over the limit`)))) return

      // Yang harus dibuat dapur dan titipan tetap jadi pesanan walau dibayar di muka.
      const keDapur = this.keranjang.some((k) => data.stasiun(data.barangnya(k.id)))
      const s = p?.dasar || p?.titip || keDapur ? this.susunPesanan() : null
      const nomor = s && (s.ubah.nomor ?? p?.dasar?.nomor)
      const titip = p?.titip || p?.dasar?.tahap
      const sisa = !!p?.sebagian
      // Tempat yang memakai printer bekerja dari tiketnya, jadi tidak ada yang menandai siap di layar dapur.
      const dilayar = (stasiun?: string) => !!stasiun && !data.lokal.printerStasiun?.[stasiun]
      const menunggu =
        s?.tiket.some((t) => !t.batal && dilayar(t.stasiun)) ||
        (p?.dasar && barisPesanan(p.dasar).some((b) => b.dapur && !b.dapur.siap && !b.dapur.batal && dilayar(data.stasiun(data.barangnya(b.id))) && !s?.ubah[`d:${b.kunci}`]?.batal))
      const tuntas = !sisa && (titip ? !!p?.dasar && siapDiambil(p.dasar, data.setelan.tahap) : !menunggu)
      const meja = data.mejanya(p?.meja)?.nama

      const isi: IsiJual = {
        nomor: `${data.lokal.huruf}-${String(data.lokal.urutJual).padStart(6, '0')}`,
        shift: data.shift?.id,
        pelanggan: pelanggan?.id,
        ...h,
        ...(data.setelan.pajak.cara === 'termasuk' && { pajakTermasuk: true }),
        bayar,
        ...(cara === 'tunai' && tagihan && { diterima: this.diterima || tagihan }),
        ...(s && { pesanan: s.id, baris: h.baris.map((b, i) => ({ ...b, dari: this.keranjang[i].kunci })), ...(tuntas && { tuntas }) }),
        ...(nomor && (titip ? { nota: nomor } : !meja && { antrean: nomor })),
        ...(meja && { meja }),
        ...(poin && (poin.dapat || poin.pakai) && { poin: { dapat: poin.dapat, pakai: poin.pakai } }),
      }
      // Simpanan keranjang yang tertunda tidak boleh menyusul sesudah struknya jadi.
      clearTimeout(this.jedaSimpan)
      const daftar: Kejadian[] = [
        ...(s && Object.keys(s.ubah).length ? ([['pesanan', { id: s.id, ubah: s.ubah }]] satisfies Kejadian[]) : []),
        ['jual', isi],
        ...(s && dpKembali ? ([['dp', { pesanan: s.id, nilai: -dpKembali, metode: 'tunai', shift: data.shift?.id }]] satisfies Kejadian[]) : []),
      ]
      const dok = await data.catatSemua(daftar, {
        disetujui: this.disetujui,
        lokal: { ...s?.lokal, urutJual: data.lokal.urutJual + 1, keranjang: undefined },
      })
      this.terakhir = dok.find((d) => d.jenis === 'jual')!
      this.sisaPesanan = sisa ? s?.id : undefined
      this.kembaliDp = dpKembali
      this.kosongkan()
      this.layar = 'selesai'
      this.sesudahJual?.(this.terakhir)
      const tersimpan = s && (data.pesanan.get(s.id) ?? p?.dasar)
      if (tersimpan && s.tiket.length) this.keDapur?.(tersimpan, s.tiket)
    } catch (e) {
      this.kabari(pesanSalah(e))
    } finally {
      this.sibuk = false
    }
  }
  /** Dipasang oleh pencetak: struk otomatis dan laci. */
  sesudahJual: ((d: Dokumen<'jual'>) => void) | null = null

  transaksiBaru() {
    this.kosongkan()
    this.cari = ''
    this.sisaPesanan = undefined
    this.layar = this.terakhir?.isi.meja && data.punya('meja') ? 'meja' : 'jual'
  }

  private asal: Layar = 'jual'
  /** Dipasang layar yang isiannya belum disimpan: true kalau perpindahan ditahan. `lanjut` dipanggil kalau akhirnya boleh pergi. */
  tahanPindah: ((lanjut: () => void) => boolean) | null = null
  pindah(layar: Layar) {
    if (this.tahanPindah?.(() => this.pindah(layar))) return
    // Yang dibuka dari Lainnya kembali ke Lainnya, termasuk kata yang tidak muat di Kepala.
    if (!LAYAR_DALAM.includes(layar) && this.layar !== 'lainnya') this.asal = 'jual'
    else if (!LAYAR_DALAM.includes(this.layar)) this.asal = this.layar
    // Total di layar jual selalu dihitung sebagai bayar tunai (pembulatan).
    if (this.layar === 'bayar') (this.cara = 'tunai'), (this.diterima = 0)
    this.terbuka = false
    this.kamera = false
    this.lembar = null
    // Batal membayar sebagian: seluruh isi pesanannya kembali ke keranjang.
    if (this.pesanan?.sebagian && layar !== 'bayar') this.muatPesanan(this.pesanan.dasar!)
    this.layar = layar
  }

  /** Yang harus dibuka layar Barang: barang yang ada, atau isian baru. Layar itu mengosongkannya sesudah dipakai. */
  tujuanBarang = $state.raw<{ id: string } | { nama?: string; barcode?: string } | null>(null)
  bukaBarang(tujuan: { id: string } | { nama?: string; barcode?: string }) {
    this.tujuanBarang = tujuan
    this.pindah('barang')
  }
  /** Id struk yang harus dibuka layar Riwayat. Layar itu mengosongkannya sesudah dipakai. */
  tujuanStruk = $state.raw('')
  bukaStruk(id: string) {
    this.tujuanStruk = id
    this.pindah('riwayat')
  }

  /** Tombol utama: letaknya sama di semua langkah, jadi alurnya cukup diketuk di satu tempat. */
  utama() {
    if (this.layar === 'jual') this.bukaBayar()
    else if (this.layar === 'selesai') this.sisaPesanan ? void this.bukaPesanan(this.sisaPesanan) : this.transaksiBaru()
    else if (this.layar !== 'bayar') return
    // Bagian tunainya sudah menutup total: lanjutkan sebagai pembayaran tunai biasa.
    else if (this.tagihan && this.cara === 'campuran' && this.diterima >= this.tagihan) this.cara = 'tunai'
    else if (this.tagihan && !this.pelanggan && (this.cara === 'kasbon' || (this.cara === 'campuran' && this.diterima && this.caraSisa === 'kasbon')))
      this.lembar = { jenis: 'pelanggan' }
    else void this.selesaikan()
  }

  /** Tombol di sebelah tombol utama: disimpan dulu, dibayar belakangan. */
  tunda() {
    if (this.layar === 'selesai') this.transaksiBaru()
    else if (this.pesanan?.dasar || (this.pesanan && !this.pesanan.titip)) this.berubah && void this.simpanPesanan()
    else if (this.pesanan?.titip || !data.punya('meja')) data.punya('pesanan') && (this.lembar = { jenis: 'titip' })
    else this.lembar = { jenis: 'meja' }
  }

  // ---------- persetujuan ----------

  persetujuan = $state.raw<{ izin: Izin; untuk: string; jawab: (hasil: { oleh?: string } | null) => void } | null>(null)

  /** null kalau ditolak. `oleh` diisi kalau atasan yang memasukkan PIN. */
  minta(izin: Izin, untuk: string): Promise<{ oleh?: string } | null> {
    if (data.saya && boleh(data.saya.peran, izin)) return Promise.resolve({})
    return new Promise((ya) => {
      this.persetujuan?.jawab(null)
      this.persetujuan = {
        izin, untuk,
        jawab: (hasil) => {
          this.persetujuan = null
          ya(hasil)
        },
      }
    })
  }
  /** Atasan yang boleh menyetujui. */
  penyetuju = (izin: Izin) => data.pengguna.filter((p) => !p.nonaktif && p.pin && boleh(p.peran, izin))
  async setujui(id: string, pin: string): Promise<boolean> {
    if (!(await cocokPin(id, pin))) return false
    this.persetujuan?.jawab({ oleh: id })
    return true
  }

  // ---------- pesan ----------

  private jeda = 0
  /** Kabar singkat, boleh dengan satu tombol. */
  kabari(teks: string, aksi?: () => void, tombol = t('Kembalikan', 'Undo')) {
    clearTimeout(this.jeda)
    this.pesan = { teks, aksi, tombol }
    this.jeda = window.setTimeout(() => (this.pesan = null), aksi ? 5000 : 2600)
  }

  /** Dipasang layar yang ingin menerima barcode sendiri (terima barang, opname, isian barang). */
  terimaKode: ((kode: string) => void) | null = null
  /** Dipasang layar yang punya halaman dalam: true kalau tombol kembali sudah ditangani. */
  mundurDalam: (() => boolean) | null = null

  /** Tombol kembali dan Esc: menutup yang paling atas. false kalau sudah di layar jual tanpa apa pun terbuka. */
  mundur(): boolean {
    if (this.persetujuan) this.persetujuan.jawab(null)
    else if (this.lembar) this.lembar = null
    else if (this.kamera) this.kamera = false
    else if (this.terbuka) this.terbuka = false
    else if (this.mundurDalam?.()) return true
    else if (this.layar === 'selesai') this.transaksiBaru()
    else if (this.layar !== 'jual') this.pindah(this.asal)
    else if (this.cari) this.cari = ''
    else return false
    return true
  }
}

/** Aturan hitung toko ini, untuk keranjang maupun pesanan. */
export const aturan = (pelanggan: Pelanggan | undefined, potongan: Potongan | undefined, tunai: boolean): Aturan => ({
  pajak: data.setelan.pajak,
  layanan: data.setelan.layanan,
  bulat: data.setelan.bulat,
  member: !!pelanggan?.member,
  potongan,
  tunai,
  modal: (sku) => data.stok.get(sku)?.modal ?? 0,
  promo: data.promo(!!pelanggan?.member),
  komisi: data.punya('komisi') ? data.setelan.komisi : undefined,
  tgl: data.tgl,
})

/** Yang bisa dipilih sebagai pengerja: para petugas, atau semua orang kalau tidak ada yang berperan petugas. */
export function daftarPetugas() {
  const aktif = data.pengguna.filter((p) => !p.nonaktif)
  const petugas = aktif.filter((p) => p.peran === 'petugas')
  return petugas.length ? petugas : aktif.length > 1 ? aktif : []
}

/** "Meja 4", nama pemesannya, atau nomor antreannya. */
export function judulPesanan(p: { meja?: string; nama?: string; pelanggan?: string; nomor?: string; tahap?: string }): string {
  const meja = data.mejanya(p.meja)
  if (meja) return t(`Meja ${meja.nama}`, `Table ${meja.nama}`)
  return data.pelanggannya(p.pelanggan)?.nama ?? p.nama ?? (p.nomor ? `${p.tahap ? t('Pesanan', 'Order') : t('Antrean', 'Queue')} ${p.nomor}` : t('Pesanan baru', 'New order'))
}

/** Nomor seri ditulis dengan huruf besar tanpa spasi di ujungnya, dari mana pun datangnya. */
export const kodeSeri = (teks: string) => teks.trim().toUpperCase()

export function namaItem(k: Item): string {
  const b = data.barangnya(k.id)
  const varian = b?.varian?.find((v) => v.id === k.varian)
  return [varian ? `${b!.nama} ${varian.nama}` : (b?.nama ?? t('Barang', 'Item')), ...k.pilihan].join(', ')
}

export function rakit(k: ItemKeranjang): BarisKeranjang {
  const barang = data.barangnya(k.id) as Barang
  return {
    ...k,
    barang,
    varian: k.varian ? barang.varian?.find((v) => v.id === k.varian) : undefined,
    satuan: k.satuan ? barang.satuanLain?.find((s) => s.id === k.satuan) : undefined,
  }
}

/** Sisa stok sesudah isi keranjang dikurangi. null kalau barangnya tidak dihitung stoknya. */
export function sisaStok(b: Barang, varian?: string): Seribu | null {
  if (!b.lacak) return null
  return data.stok.get(kunciStok(b.id, varian))?.jumlah ?? 0
}

let salahBeruntun = 0
let bolehLagi = 0
/** Lima kali salah berarti menunggu setengah menit. */
export async function cocokPin(id: string, pin: string): Promise<boolean> {
  const tunggu = Math.ceil((bolehLagi - Date.now()) / 1000)
  if (tunggu > 0) throw new Error(t(`Terlalu sering salah. Coba ${tunggu} detik lagi.`, `Too many wrong tries. Try again in ${tunggu} second${tunggu === 1 ? '' : 's'}.`))
  const p = data.pengguna.find((p) => p.id === id)
  if (p?.pin && (await hashPin(pin, p.pin.garam)) === p.pin.hash) {
    salahBeruntun = 0
    return true
  }
  if (++salahBeruntun >= 5) {
    salahBeruntun = 0
    bolehLagi = Date.now() + 30_000
  }
  return false
}

export const kasir = new Kasir()
