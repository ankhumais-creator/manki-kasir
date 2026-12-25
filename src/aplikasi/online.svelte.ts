import { t } from '../inti/bahasa.ts'
import type { SembarangDokumen } from '../inti/jenis.ts'
import { VERSI_TABEL } from '../inti/proyeksi.ts'
import * as db from '../data/db.ts'
import { Sinkron, type Gudang, type Keadaan } from '../data/sinkron.ts'
import { data, type Lokal, type SambunganToko } from './data.svelte.ts'

/** Kosong berarti alamat halaman ini. APK mengisinya saat dibangun, karena halamannya ada di dalam HP. */
const SERVER: string = import.meta.env.VITE_SERVER ?? ''

export interface PerangkatToko {
  id: string
  nama: string
  huruf: string
  cabang: string
  tingkat: 'utama' | 'biasa'
  dibuat: number
  terakhir: number
  tersambung: boolean
}

interface Terpasang {
  token: string
  usaha: string
  jilid: string
  perangkat: string
  huruf: string
  cabang: string
  tingkat: 'utama' | 'biasa'
  /** Kode pemulihan baru; hanya bisa dilihat sekali. */
  pulih?: string
}

/** Hasil menyambungkan perangkat ini ke toko yang sudah online. */
export interface Gabungan {
  pulih?: string
  /** Terisi kalau perangkat ini masih berisi toko lain: isinya baru diganti sesudah `ganti` dipanggil. */
  tokoLain?: { ganti: () => Promise<void>; batal: () => Promise<void> }
}

export class GagalOnline extends Error {
  status: number
  constructor(pesan: string, status: number) {
    super(pesan)
    this.status = status
  }
}

async function minta<T>(jalan: string, isi: object = {}, token?: string): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${SERVER}/api/${jalan}`, {
      method: 'POST',
      body: JSON.stringify(isi),
      headers: token ? { authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new GagalOnline(t('Server nggak bisa dihubungi. Cek internetnya, lalu coba lagi.', "Can't reach the server. Check your internet, then try again."), 0)
  }
  const hasil = (await r.json().catch(() => null)) as (T & { pesan?: string; pesan_en?: string }) | null
  if (!r.ok || !hasil)
    throw new GagalOnline(hasil?.pesan ? t(hasil.pesan, hasil.pesan_en ?? hasil.pesan) : t('Server lagi bermasalah. Coba sebentar lagi.', 'The server is having trouble. Try again in a moment.'), r.status)
  return hasil
}

/** "0812-3456-7890" menjadi "6281234567890"; email dikecilkan. null kalau bukan keduanya. */
export function bakuLogin(teks: string): string | null {
  const t = teks.trim().toLowerCase()
  if (t.includes('@')) return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/.test(t) && t.length <= 200 ? t : null
  if (/[^\d\s()+.-]/.test(t)) return null
  const angka = t.replace(/\D/g, '').replace(/^0+/, '62').replace(/^8/, '628')
  return /^\d{10,15}$/.test(angka) ? angka : null
}

export const SANDI_TERPENDEK = 8

/** Password diolah di sini; server hanya menerima hasilnya dan tidak pernah tahu password aslinya. */
async function olahSandi(login: string, sandi: string): Promise<string> {
  const kata = new TextEncoder()
  const bahan = await crypto.subtle.importKey('raw', kata.encode(sandi.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  const hasil = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: kata.encode('manki:' + login), iterations: 600_000 }, bahan, 256,
  )
  return [...new Uint8Array(hasil)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

function periksaMasuk(login: string, sandi: string): string {
  const baku = bakuLogin(login)
  if (!baku) throw new Error(t('Isi nomor HP atau email yang benar.', 'Enter a valid phone number or email.'))
  if (sandi.length < SANDI_TERPENDEK) throw new Error(t(`Kata sandi minimal ${SANDI_TERPENDEK} karakter.`, `Use at least ${SANDI_TERPENDEK} characters for the password.`))
  return baku
}

/** "Redmi Note 8" kalau browser memberi tahu, selebihnya jenis perangkatnya. */
export function namaPerangkat(): string {
  const ua = navigator.userAgent
  const model = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(ua)?.[1]
  if (model && model.length > 2) return model
  return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? t('HP Android', 'Android phone') : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? t('PC Windows', 'Windows PC') : t('Perangkat', 'Device')
}

class Online implements Gudang {
  /** 'mati': toko ini hanya ada di perangkat ini. */
  get keadaan(): Keadaan | 'mati' {
    return data.sinkron.keadaan
  }
  set keadaan(k) {
    data.sinkron.keadaan = k
  }
  /** Catatan yang belum sampai ke server. */
  get menunggu(): number {
    return data.sinkron.menunggu
  }
  set menunggu(n) {
    data.sinkron.menunggu = n
  }
  /** 0..1 waktu mengunduh banyak catatan; null kalau tidak sedang. */
  kemajuan = $state<number | null>(null)
  /** Catatan yang tidak diterima server. Seharusnya tidak pernah ada. */
  ditolak = $state(0)
  /** Perangkat utama boleh mengatur perangkat lain. */
  utama = $state(false)
  /** Batas langganan; null = tanpa batas atau belum diketahui. */
  sampai = $state<number | null>(null)

  private sinkron: Sinkron | null = null
  private pasangSinkron = 0

  constructor() {
    data.berganti = () => void this.nyalakan()
    data.sesudahCatat = (dok) => {
      if (!this.sinkron) return
      this.menunggu += dok.length
      this.sinkron.adaBaru()
    }
    addEventListener('online', () => this.sinkron?.segera())
    addEventListener('offline', () => this.sinkron?.putus())
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.sinkron?.segera())
    // Berkas ini diunduh belakangan: tokonya bisa sudah terbuka lebih dulu.
    if (data.tahap !== 'memuat') void this.nyalakan()
  }

  // ---------- sinkron ----------

  /** Menyesuaikan sinkron dengan catatan lokal: dipanggil setiap isi toko dimuat ulang. */
  private async nyalakan() {
    const giliran = ++this.pasangSinkron
    await this.matikan(giliran)
    const o = data.lokal?.online
    if (giliran !== this.pasangSinkron || !o || o.dicabut || data.tahap === 'tablain' || data.tahap === 'gagal') return
    this.utama = o.tingkat === 'utama'
    this.keadaan = 'menyambung'
    this.menunggu = o.belum ? 0 : await db.banyakSesudah(data.lokal.dorong ?? 0)
    if (giliran !== this.pasangSinkron) return
    this.sinkron = new Sinkron({
      server: SERVER, token: o.token, tarik: data.lokal.tarik ?? 0, dorong: data.lokal.dorong ?? 0, gudang: this,
      kabar: (k) => void this.berubah(k),
      rampung: () => void this.rampung(),
      kemajuan: (b) => (this.kemajuan = b),
      ditolak: (isi, pesan) => (this.ditolak++, console.error('Ditolak server:', pesan, isi.slice(0, 300))),
      jam: (selisih) => (data.jamMundur = Math.abs(selisih) > 600_000),
    })
    this.sinkron.mulai()
  }

  /** Berhenti menyinkronkan tanpa memutuskan perangkat ini dari tokonya. */
  async matikan(giliran = ++this.pasangSinkron) {
    const s = this.sinkron
    this.sinkron = null
    await s?.henti()
    if (giliran !== this.pasangSinkron) return
    this.keadaan = 'mati'
    this.menunggu = 0
    this.kemajuan = null
    this.sampai = null
  }

  private async berubah(k: Keadaan) {
    this.keadaan = k
    if (k === 'dicabut') {
      data.tahap = 'dicabut'
      await data.aturLokal({ online: { ...data.lokal.online!, dicabut: true } })
    }
    // Toko dihapus dari server oleh pemiliknya: perangkat ini lanjut sebagai kasir biasa.
    if (k === 'dihapus') await this.lepas()
  }

  private async rampung() {
    this.kemajuan = null
    if (data.lokal.online?.belum) {
      await data.aturLokal({ online: { ...data.lokal.online, belum: undefined } })
      await data.muatIsi(false)
    }
  }

  antrean = (n: number, maks: number) => db.antrean(n, data.lokal.online!.jilid, maks)
  terima = (dok: SembarangDokumen[], tarik: number) => data.terima(dok, { tarik }, data.lokal.online!.jilid)
  async tandai(p: { tarik: number; dorong: number }) {
    await data.aturLokal(p)
    this.menunggu = await db.banyakSesudah(p.dorong)
  }

  // ---------- akun ----------

  private saya = (nama: string) => ({ id: data.lokal.perangkat, usaha: data.setelan.usaha, huruf: data.lokal.huruf, nama: nama.trim() || namaPerangkat() })

  /** Membuat toko di perangkat ini online. Mengembalikan kode pemulihan. */
  async daftar(i: { login: string; sandi: string; langganan: string; nama?: string }): Promise<string> {
    const login = periksaMasuk(i.login, i.sandi)
    const hasil = await minta<Terpasang>('daftar', {
      login, kunci: await olahSandi(login, i.sandi), kode: i.langganan, usaha: data.setelan.usaha, perangkat: this.saya(i.nama ?? ''),
    })
    await data.aturLokal({ ...this.catatanBaru(hasil, login), tarik: 0, dorong: 0 })
    await this.nyalakan()
    return hasil.pulih!
  }

  async masuk(i: { login: string; sandi: string; nama?: string }): Promise<Gabungan> {
    const login = periksaMasuk(i.login, i.sandi)
    return this.gabung(await minta<Terpasang>('masuk', { login, kunci: await olahSandi(login, i.sandi), perangkat: this.saya(i.nama ?? '') }), login)
  }
  /** Password baru dengan kode pemulihan, sekaligus masuk. */
  async pulihkan(i: { login: string; pulih: string; sandi: string; nama?: string }): Promise<Gabungan> {
    const login = periksaMasuk(i.login, i.sandi)
    const kunci = await olahSandi(login, i.sandi)
    return this.gabung(await minta<Terpasang>('pulihkan', { login, pulih: i.pulih, kunci, perangkat: this.saya(i.nama ?? '') }), login)
  }
  /** Dengan kode 8 huruf dari perangkat utama. */
  async pasangkan(kode: string, nama = ''): Promise<Gabungan> {
    return this.gabung(await minta<Terpasang>('pasangkan', { kode, perangkat: this.saya(nama) }))
  }

  private catatanBaru(h: Terpasang, login?: string): Partial<Lokal> {
    const online: SambunganToko = { token: h.token, jilid: h.jilid, tingkat: h.tingkat, ...(login && { login }) }
    return { online, perangkat: h.perangkat, huruf: h.huruf }
  }

  private async gabung(h: Terpasang, login?: string): Promise<Gabungan> {
    const baru = this.catatanBaru(h, login)
    if (data.setelan.usaha === h.usaha) {
      // Toko yang sama masuk lagi: isinya dipertahankan, dan penunjuk lama tetap berlaku selama catatan servernya masih yang dulu.
      const sama = data.lokal.online?.jilid === h.jilid
      await data.aturLokal({ ...baru, ...(!sama && { tarik: 0, dorong: 0 }) })
      await data.muatIsi()
      return { pulih: h.pulih }
    }
    const ganti = async () => {
      await this.matikan()
      await db.kosongkan()
      data.lokal = {
        perangkat: h.perangkat, huruf: h.huruf, cabang: h.cabang, cap: '', versiTabel: VERSI_TABEL, urutJual: 1, urutRetur: 1,
        ...baru, online: { ...baru.online!, belum: true }, tarik: 0, dorong: 0,
        ...(data.lokal.printer && { printer: data.lokal.printer }),
      }
      await data.aturLokal(data.lokal)
      await data.muatIsi()
    }
    if (!data.setelan.usaha) {
      await ganti()
      return { pulih: h.pulih }
    }
    return { pulih: h.pulih, tokoLain: { ganti, batal: () => minta('cabut', { id: h.perangkat }, h.token).then(() => {}, () => {}) } }
  }

  /** Mengeluarkan perangkat ini dari toko online. Isinya tetap ada. */
  async keluar() {
    const o = data.lokal.online
    if (!o) return
    await minta('cabut', { id: data.lokal.perangkat }, o.token)
    await this.lepas()
  }
  /** Lupa bahwa toko ini pernah online. */
  private async lepas() {
    await data.aturLokal({ online: undefined, tarik: undefined, dorong: undefined })
    await this.matikan()
  }
  /** Sesudah dicabut: menghapus semua isi toko dari perangkat ini. */
  async buangIsi() {
    await this.matikan()
    await db.kosongkan()
    location.reload()
  }

  // ---------- perangkat lain ----------

  private dalam = <T>(jalan: string, isi?: object) => minta<T>(jalan, isi, data.lokal.online?.token)

  /** Kode sekali pakai untuk satu perangkat baru, dan alamat untuk QR-nya. */
  async kodePasangan(cabang = 'utama'): Promise<{ kode: string; habis: number; alamat: string }> {
    const h = await this.dalam<{ kode: string; habis: number }>('kode', { cabang })
    const kode = `${h.kode.slice(0, 4)}-${h.kode.slice(4)}`
    return { kode, habis: h.habis, alamat: `${SERVER || location.origin}/#sambung=${kode}` }
  }
  daftarPerangkat = async () => {
    const h = await this.dalam<{ perangkat: PerangkatToko[]; sampai: number | null }>('perangkat')
    this.sampai = h.sampai
    return h.perangkat
  }
  cabut = (id: string) => this.dalam<void>('cabut', { id })
  ubahPerangkat = (id: string, nama: string, cabang: string) => this.dalam<void>('ubah', { id, nama: nama.trim(), cabang })

  /** Mengembalikan kode pemulihan yang baru; yang lama hangus. */
  async gantiSandi(sandi: string): Promise<string> {
    const login = periksaMasuk(data.lokal.online?.login ?? '', sandi)
    return (await this.dalam<{ pulih: string }>('sandi', { kunci: await olahSandi(login, sandi) })).pulih
  }
  /** Menghapus akun dan seluruh catatan toko dari server. Isi semua perangkat tetap ada. */
  async hapusDariServer(sandi: string) {
    const login = periksaMasuk(data.lokal.online?.login ?? '', sandi)
    await this.dalam('hapus', { login, kunci: await olahSandi(login, sandi) })
    await this.lepas()
  }
}

export const online = new Online()

/** Kode dari alamat QR ("#sambung=ABCD-EFGH"), lalu dihapus dari alamatnya. */
export function kodeDariAlamat(): string {
  const kode = /^#sambung=([A-Za-z0-9-]{8,12})$/.exec(location.hash)?.[1] ?? ''
  if (location.hash.startsWith('#sambung=')) {
    const bersihkan = () => location.hash.startsWith('#sambung=') && history.replaceState(history.state, '', location.pathname + location.search)
    bersihkan()
    // Entri riwayat sebelumnya masih memuat kodenya, dan muncul lagi tiap tombol kembali ditekan.
    addEventListener('popstate', bersihkan)
  }
  return kode.toUpperCase()
}
