import { t } from '../inti/bahasa.ts'
import type { SembarangDokumen } from '../inti/jenis.ts'

/**
 * Menyamakan catatan perangkat ini dengan server. Dua penunjuk sudah cukup:
 * `tarik` = nomor terakhir di server yang sudah diterima, `dorong` = nomor lokal terakhir yang sudah sampai ke server.
 * Kiriman yang terputus boleh diulang kapan saja, karena dokumen yang sama tidak pernah dihitung dua kali di kedua sisi.
 */
export interface Gudang {
  /**
   * Dokumen lokal yang belum pernah lewat server, sesudah nomor lokal `n`, sebagai teks JSON dan paling banyak kira-kira
   * `maks` huruf. `n` balasannya: nomor lokal terakhir yang sudah dilihat.
   */
  antrean(n: number, maks: number): Promise<{ isi: string[]; n: number }>
  /** Menyimpan dokumen dari server bersama penunjuknya, dalam satu transaksi. Balasannya nomor lokal terakhir sebelum dan sesudahnya. */
  terima(dok: SembarangDokumen[], tarik: number): Promise<{ sebelum: number; akhir: number } | null>
  tandai(penunjuk: { tarik: number; dorong: number }): Promise<void>
}

export type Keadaan =
  /** Belum pernah tersambung sejak dibuka. */
  | 'menyambung'
  | 'tersambung'
  | 'luring'
  /** Token ditolak: perangkat ini dikeluarkan dari toko. */
  | 'dicabut'
  /** Toko ini sudah dihapus dari server; isi perangkat tetap utuh. */
  | 'dihapus'
  /** Langganan habis: isi perangkat utuh, dan dicoba lagi sewaktu-waktu. */
  | 'berakhir'

export interface Pilihan {
  /** Alamat server tanpa garis miring di ujung. '' berarti alamat halaman ini. */
  server: string
  token: string
  tarik: number
  dorong: number
  gudang: Gudang
  kabar: (k: Keadaan) => void
  /** Satu putaran tarik dan dorong selesai tanpa kesalahan, atau semua isi server sudah diambil padahal langganannya habis. */
  rampung?: () => void
  /** Selisih jam server dikurangi jam perangkat, dalam ms. */
  jam?: (selisih: number) => void
  /** 0..1 saat mengambil banyak dokumen. */
  kemajuan?: (bagian: number) => void
  /** Satu catatan tidak diterima server dan dilewati. */
  ditolak?: (isi: string, pesan: string) => void
}

class Keluar extends Error {
  sebab: 'dicabut' | 'dihapus' | 'berakhir'
  constructor(sebab: 'dicabut' | 'dihapus' | 'berakhir') {
    super(sebab)
    this.sebab = sebab
  }
}
/** Server menolak isi kiriman: mengulang tidak akan menolong. */
class Ditolak extends Error {}
const TOLAK_ISI = [400, 413]

/** Sampai sebesar ini dikirim lewat sambungan langsung; selebihnya lewat HTTP yang dimampatkan. */
const BESAR_LANGSUNG = 60_000
const BESAR_KIRIMAN = 400_000
const PALING_LAMA = 60_000
const JEDA_BERAKHIR = 30 * 60_000

type Jawaban = { dari: number; n: number; tolak?: string; tolak_en?: string; status?: number }

export class Sinkron {
  private o: Pilihan
  private tarik: number
  private dorong: number
  private ws: WebSocket | null = null
  private keadaan: Keadaan = 'menyambung'
  private berhenti = false
  private sedang: Promise<void> | null = null
  private lagi = false
  /** Mungkin ada dokumen di server yang belum diambil. */
  private perluTarik = true
  private gagalBeruntun = 0
  /** Berapa kali server menutup sambungan karena langganan habis. */
  private ditutupHabis = 0
  private jedaUlang: ReturnType<typeof setTimeout> | undefined
  private denyut: ReturnType<typeof setInterval> | undefined
  private terakhirDengar = 0
  private nomor = 0
  private balasan = new Map<number, (p: Jawaban | null) => void>()

  constructor(o: Pilihan) {
    this.o = o
    this.tarik = o.tarik
    this.dorong = o.dorong
  }

  mulai() {
    this.sambung()
  }
  /** Selesai kalau tulisan yang sedang berjalan sudah tuntas. */
  async henti() {
    this.berhenti = true
    clearTimeout(this.jedaUlang)
    this.lepas()
    await this.sedang?.catch(() => {})
  }
  private get keluar() {
    return this.keadaan === 'dicabut' || this.keadaan === 'dihapus'
  }
  /** Ada dokumen baru di perangkat ini. */
  adaBaru() {
    if (this.keadaan === 'tersambung') void this.jalan()
  }
  /** Internet baru kembali atau aplikasi dibuka lagi: jangan menunggu jeda. */
  segera() {
    if (this.berhenti || this.keluar) return
    if (this.keadaan === 'tersambung') return void this.ping()
    clearTimeout(this.jedaUlang)
    this.gagalBeruntun = 0
    if (!this.ws) this.sambung()
  }

  /** Perangkat sendiri tahu jaringannya hilang: tidak perlu menunggu denyut yang tidak dijawab. */
  putus() {
    if (this.berhenti || this.keluar) return
    this.lepas()
    this.atur('luring')
    this.ulangi()
  }

  private atur(k: Keadaan) {
    if (this.keadaan === k || this.berhenti) return
    this.keadaan = k
    this.o.kabar(k)
  }

  // ---------- sambungan langsung ----------

  private sambung() {
    if (this.berhenti) return
    const alamat = (this.o.server || location.origin).replace(/^http/, 'ws') + '/api/sambung'
    let ws: WebSocket
    try {
      ws = new WebSocket(alamat, ['manki', this.o.token])
    } catch {
      return this.ulangi()
    }
    this.ws = ws
    let kenal = false
    const batas = setTimeout(() => !kenal && ws.close(), 15_000)
    ws.onmessage = (e) => {
      this.terakhirDengar = Date.now()
      if (e.data === 'pong') return
      const p = JSON.parse(e.data as string)
      if (p.t === 'halo') {
        kenal = true
        clearTimeout(batas)
        this.gagalBeruntun = 0
        this.o.jam?.(p.kini - Date.now())
        this.denyut = setInterval(() => this.ping(), 45_000)
        this.atur('tersambung')
        this.perluTarik = p.n > this.tarik
        void this.jalan()
      } else if (p.t === 'terima') this.balasan.get(p.i)?.(p)
      else if (p.t === 'ada') this.ambil()
      else if (p.t === 'dok') void this.dengar(p)
    }
    ws.onclose = (e) => {
      clearTimeout(batas)
      if (this.ws !== ws) return
      this.lepas()
      if (e.code === 4001) return this.atur(e.reason === 'dihapus' ? 'dihapus' : 'dicabut')
      if (e.code === 4002) {
        this.ditutupHabis++
        this.atur('berakhir')
        return this.ulangi()
      }
      // Kegagalan WebSocket tidak menyebut sebabnya; lewat HTTP ketahuan apakah tokennya ditolak atau memang tidak ada internet.
      if (kenal) this.ulangi()
      else void this.jalan().then(() => this.ulangi())
    }
    ws.onerror = () => {}
  }

  private lepas() {
    clearInterval(this.denyut)
    const ws = this.ws
    this.ws = null
    ws?.close()
    this.perluTarik = true
    for (const jawab of this.balasan.values()) jawab(null)
    this.balasan.clear()
  }

  private ulangi() {
    if (this.berhenti || this.keluar) return
    clearTimeout(this.jedaUlang)
    const tunggu = this.keadaan === 'berakhir' ? JEDA_BERAKHIR : Math.min(PALING_LAMA, 1000 * 2 ** this.gagalBeruntun++) * (0.7 + Math.random() * 0.6)
    this.jedaUlang = setTimeout(() => this.ws || this.sambung(), tunggu)
  }

  private ping() {
    const ws = this.ws
    if (ws?.readyState !== 1) return
    const kapan = Date.now()
    ws.send('ping')
    // Sambungan yang diam-diam mati (pindah wifi, HP tidur) hanya ketahuan dari tidak adanya jawaban.
    setTimeout(() => this.ws === ws && this.terakhirDengar < kapan && (this.lepas(), this.ulangi(), this.segera()), 10_000)
  }

  // ---------- tarik dan dorong ----------

  private ambil() {
    this.perluTarik = true
    void this.jalan()
  }

  /** Satu putaran pada satu waktu. Permintaan yang datang di tengahnya cukup menambah satu putaran lagi. */
  jalan(): Promise<void> {
    if (this.sedang) {
      this.lagi = true
      return this.sedang
    }
    this.sedang = this.putar().finally(() => (this.sedang = null))
    return this.sedang
  }

  private async putar() {
    // Kalau server menutup sambungan di tengah putaran ini, hasil putarannya sudah basi.
    const ditutup = this.ditutupHabis
    try {
      do {
        this.lagi = false
        if (this.perluTarik || !this.ws) await this.tarikSemua()
        await this.dorongSemua()
      } while (this.lagi && !this.berhenti)
      if (ditutup !== this.ditutupHabis) return
      this.atur('tersambung')
      if (!this.berhenti) this.o.rampung?.()
    } catch (e) {
      if (this.berhenti) return
      this.perluTarik = true
      if (e instanceof Keluar) {
        this.atur(e.sebab)
        this.lepas()
        this.ulangi()
      } else if (ditutup === this.ditutupHabis) {
        this.atur('luring')
        if (this.ws) {
          this.lepas()
          this.ulangi()
        }
      }
    }
  }

  /** Dokumen kecil yang dititipkan langsung di kabarnya. Kalau ada yang terlewat di tengah, ambil dari server. */
  private async dengar(p: { dari: number; n: number; dok: SembarangDokumen[] }) {
    if (this.sedang || p.dari > this.tarik) return this.ambil()
    if (p.n <= this.tarik) return
    this.sedang = this.simpan(p.dok, p.n).finally(() => (this.sedang = null))
    try {
      await this.sedang
      if (this.lagi) void this.jalan()
    } catch (e) {
      console.error(e)
      this.ambil()
    }
  }

  private async simpan(dok: SembarangDokumen[], n: number) {
    const nomor = await this.o.gudang.terima(dok, n)
    this.tarik = n
    // Kalau tidak ada yang mengantre di depannya, yang baru datang ini tidak perlu diperiksa lagi waktu mendorong.
    if (nomor && nomor.sebelum <= this.dorong) this.dorong = nomor.akhir
  }

  private async http(jalan: string, minta: RequestInit = {}): Promise<Response> {
    const r = await fetch(`${this.o.server}/api/${jalan}`, {
      ...minta,
      headers: { authorization: `Bearer ${this.o.token}`, ...minta.headers },
      signal: AbortSignal.timeout(60_000),
    })
    if (r.status === 401) throw new Keluar('dicabut')
    if (r.status === 402) throw new Keluar('berakhir')
    if (r.status === 410) throw new Keluar('dihapus')
    if (r.ok) return r
    const { pesan, pesan_en } = (await r.json().catch(() => ({}))) as { pesan?: string; pesan_en?: string }
    throw new (TOLAK_ISI.includes(r.status) ? Ditolak : Error)(pesan ? t(pesan, pesan_en ?? pesan) : t(`Server merespons kode ${r.status}`, `Server returned ${r.status}`))
  }

  private async tarikSemua() {
    // Dimatikan sebelum meminta: kabar baru yang datang di tengahnya harus menghasilkan satu tarikan lagi.
    this.perluTarik = false
    const mulai = this.tarik, dorong = this.dorong
    while (!this.berhenti) {
      const p = (await (await this.http(`tarik?n=${this.tarik}`)).json()) as { n: number; habis: boolean; akhir: number; dok: SembarangDokumen[]; berakhir?: boolean }
      if (p.n > this.tarik) await this.simpan(p.dok, p.n)
      if (p.akhir - mulai > 500) this.o.kemajuan?.((this.tarik - mulai) / (p.akhir - mulai))
      if (p.habis) {
        if (this.dorong !== dorong) await this.o.gudang.tandai({ tarik: this.tarik, dorong: this.dorong })
        if (p.berakhir) {
          // Unduhannya sudah lengkap walaupun kiriman ditolak: perangkat yang baru bergabung tidak boleh tertahan.
          if (!this.berhenti) this.o.rampung?.()
          throw new Keluar('berakhir')
        }
        return
      }
    }
  }

  private async dorongSemua() {
    while (!this.berhenti) {
      const { isi, n } = await this.o.gudang.antrean(this.dorong, BESAR_KIRIMAN)
      if (n <= this.dorong) return
      if (isi.length) await this.kirim(isi)
      this.dorong = n
      await this.o.gudang.tandai({ tarik: this.tarik, dorong: n })
    }
  }

  private async kirim(isi: string[]): Promise<void> {
    try {
      const { dari, n } = await this.antar(`[${isi.join(',')}]`)
      // Nomor milik kita sendiri tidak perlu ditarik lagi, asal tidak ada milik perangkat lain di antaranya.
      if (dari <= this.tarik) this.tarik = Math.max(this.tarik, n)
      else this.ambil()
    } catch (e) {
      if (!(e instanceof Ditolak)) throw e
      // Satu catatan yang ditolak tidak boleh menahan catatan lain: cari dengan membelah dua, lalu lewati.
      if (isi.length === 1) return this.o.ditolak?.(isi[0], e.message)
      const tengah = isi.length >> 1
      await this.kirim(isi.slice(0, tengah))
      await this.kirim(isi.slice(tengah))
    }
  }

  private async antar(isi: string): Promise<Jawaban> {
    const ws = this.ws
    if (ws?.readyState !== 1 || isi.length > BESAR_LANGSUNG) {
      const badan = await new Response(new Blob([isi]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
      return (await this.http('kirim', { method: 'POST', body: badan, headers: { 'x-mampat': 'gzip' } })).json() as Promise<Jawaban>
    }
    const i = ++this.nomor
    const jawaban = await new Promise<Jawaban | null>((ya) => {
      const batas = setTimeout(() => ya(null), 20_000)
      this.balasan.set(i, (p) => (clearTimeout(batas), ya(p)))
      ws.send(`{"t":"kirim","i":${i},"dok":${isi}}`)
    })
    this.balasan.delete(i)
    if (!jawaban) throw new Error(t('Server nggak merespons', "The server didn't respond"))
    if (jawaban.status === 402) throw new Keluar('berakhir')
    if (jawaban.tolak) throw new (TOLAK_ISI.includes(jawaban.status!) ? Ditolak : Error)(t(jawaban.tolak, jawaban.tolak_en ?? jawaban.tolak))
    return jawaban
  }
}
