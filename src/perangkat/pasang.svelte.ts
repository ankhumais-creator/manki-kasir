/** Pemasangan aplikasi dan pembaruan versi. */
import { asli, diAndroid } from './asli.ts'

interface AjakanPasang extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

class Pasang {
  private ajakan = $state.raw<AjakanPasang | null>(null)
  private pekerja = $state.raw<ServiceWorker | null>(null)
  /** Aplikasi Android: alamat APK yang lebih baru dari yang terpasang. */
  apkBaru = $state('')
  /** Browser menawarkan pemasangan ke layar depan. */
  bisa = $derived(!!this.ajakan)
  /** Versi baru sudah terunduh lengkap dan tinggal dipakai. Di aplikasi Android: sudah ada dan bisa diunduh. */
  versiBaru = $derived(!!this.pekerja || !!this.apkBaru)
  /** Sedang berjalan sebagai aplikasi terpasang, bukan di tab browser. */
  terpasang = $state(diAndroid || matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone)

  siapkan() {
    // Berkas aplikasinya sudah ada di dalam APK.
    if (diAndroid) return
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      this.ajakan = e as AjakanPasang
    })
    addEventListener('appinstalled', () => ((this.ajakan = null), (this.terpasang = true)))
    if (import.meta.env.DEV || !('serviceWorker' in navigator) || location.protocol === 'file:') return
    const berganti = !!navigator.serviceWorker.controller
    navigator.serviceWorker.addEventListener('controllerchange', () => berganti && location.reload())
    void navigator.serviceWorker.register('./sw.js').then((r) => {
      const tunggu = () => r.waiting && navigator.serviceWorker.controller && (this.pekerja = r.waiting)
      tunggu()
      r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', tunggu))
      // Kasir membiarkan aplikasi terbuka berhari-hari, jadi pembaruan dicari sendiri.
      const cek = () => document.visibilityState === 'visible' && void r.update().catch(() => {})
      setInterval(cek, 3 * 3_600_000)
      document.addEventListener('visibilitychange', cek)
    }).catch((e) => console.warn('Mode luring belum siap', e))
  }

  async tawarkan() {
    const hasil = await this.ajakan?.prompt()
    if (hasil?.outcome === 'accepted') this.ajakan = null
  }
  /** Halaman dimuat ulang begitu versi barunya aktif. */
  pakaiVersiBaru = () => (this.apkBaru ? void asli('buka', { alamat: this.apkBaru }) : this.pekerja?.postMessage('pakai'))
}

export const pasang = new Pasang()
