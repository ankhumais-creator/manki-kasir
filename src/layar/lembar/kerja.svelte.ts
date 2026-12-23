import { pesanSalah } from '../../aplikasi/data.svelte.ts'
import { kasir } from '../../aplikasi/kasir.svelte.ts'

/** Satu penyimpanan: tombolnya terkunci selama berjalan, dan kegagalannya dikabarkan tanpa menghapus isian. */
export class Kerja {
  sibuk = $state(false)
  jalankan = async (tugas: () => Promise<unknown>) => {
    if (this.sibuk) return
    this.sibuk = true
    try {
      await tugas()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      this.sibuk = false
    }
  }
}
