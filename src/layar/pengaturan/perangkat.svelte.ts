import { cadangkan, PRINTER, printer } from '../../aplikasi/aksi.ts'
import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
import { kasir } from '../../aplikasi/kasir.svelte.ts'
import * as db from '../../data/db.ts'
import { kapan, pukul, selisihHari, tanggal, waktuCap } from '../../inti/jam.ts'
import type { Printer } from '../../inti/jenis.ts'

/** Hari tanpa salinan di luar perangkat sebelum diperingatkan. */
const BATAS = 7

/** Printer dan cadangan perangkat ini. `data.lokal` tidak reaktif, jadi yang tampil di layar dipegang di sini. */
class Perangkat {
  printer = $state.raw<Printer>(PRINTER)
  /** Printer tiket menurut nama tempatnya: "Dapur", "Bar". */
  stasiun = $state.raw<Record<string, Printer>>({})
  /** Waktu cadangan terakhir yang keluar dari perangkat ini. */
  cadangan = $state<number | undefined>()
  /** Banyak transaksi di perangkat ini, dan tanggal yang pertama. */
  transaksi = $state(0)
  private pertama = $state<string | undefined>()
  /** 0..1 selama berkas cadangan dibuat. */
  kemajuan = $state<number | null>(null)

  /** Dipanggil saat layarnya dibuka dan tiap ada catatan baru. */
  async muat() {
    this.printer = printer()
    this.stasiun = data.lokal.printerStasiun ?? {}
    this.cadangan = data.lokal.cadangan
    ;[this.transaksi, this.pertama] = await Promise.all([db.banyakJual(), db.hariPertama(data.lokal.cabang)])
  }

  /** Sudah berapa hari ada transaksi yang hanya tersimpan di perangkat ini. */
  private hariSendirian = $derived.by(() => {
    void data.denyut
    if (!this.transaksi || !this.pertama || data.sinkron.keadaan !== 'mati') return 0
    if (this.cadangan && waktuCap(data.lokal.cap) <= this.cadangan) return 0
    return selisihHari(this.cadangan ? tanggal(this.cadangan) : this.pertama, tanggal(data.kini()))
  })
  rawan = $derived(this.hariSendirian >= BATAS)

  tulisan = $derived.by(() => {
    if (!this.cadangan) return this.rawan ? `${this.hariSendirian} hari berjualan tanpa cadangan` : 'Belum pernah dicadangkan'
    const lama = kapan(tanggal(this.cadangan), tanggal(data.kini()))
    return `Terakhir dicadangkan ${lama}${lama === 'hari ini' ? ` jam ${pukul(this.cadangan)}` : ''}`
  })

  async aturPrinter(p: Printer) {
    this.printer = p
    await data.aturLokal({ printer: p })
  }
  /** null: tempat itu tidak memakai printer. */
  async aturStasiun(tempat: string, p: Printer | null) {
    const { [tempat]: _, ...lain } = this.stasiun
    this.stasiun = p ? { ...lain, [tempat]: p } : lain
    await data.aturLokal({ printerStasiun: this.stasiun })
  }

  cadangkan = async () => {
    if (this.kemajuan !== null) return
    this.kemajuan = 0
    try {
      await cadangkan((n) => (this.kemajuan = n))
      this.cadangan = data.lokal.cadangan
      kasir.kabari('Berkas cadangan sudah dibuat')
    } catch (e) {
      // Lembar berbagi ditutup tanpa memilih tujuan.
      kasir.kabari((e as Error).name === 'AbortError' ? 'Belum dicadangkan, berkasnya belum dikirim ke mana pun' : pesanSalah(e))
    } finally {
      this.kemajuan = null
    }
  }
}

export const perangkat = new Perangkat()
