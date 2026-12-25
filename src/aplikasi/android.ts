/**
 * Pekerjaan berkala sesudah aplikasi terbuka: hitungan pemakaian (web dan Android), lalu khusus
 * aplikasi Android cadangan harian ke folder Download dan kabar kalau ada versi baru.
 */
import { mount } from 'svelte'
import { version } from '../../package.json'
import { buatCadangan } from '../data/cadangan.ts'
import Donasi from '../layar/lembar/Donasi.svelte'
import { asli, diAndroid, keAndroid } from '../perangkat/asli.ts'
import { pasang } from '../perangkat/pasang.svelte.ts'
import { data } from './data.svelte.ts'
import { adaDonasi } from './donasi.ts'
import { bolehHitung, catatPakai } from './hitung.ts'

const AWALAN = 'manki-otomatis-'
const JAM = 3_600_000

/** Menyelamatkan data dari aplikasi yang terhapus. HP yang hilang tetap butuh cadangan keluar atau sinkron. */
async function cadanganHarian() {
  if ((data.tahap !== 'siap' && data.tahap !== 'kunci') || Date.now() - (data.lokal.cadanganOtomatis ?? 0) < 20 * JAM) return
  const berkas = await buatCadangan({ usaha: data.setelan.usaha, toko: data.setelan.nama })
  await keAndroid(new File([berkas], berkas.name.replace('manki-', AWALAN), { type: berkas.type }), 'unduhan', { awalan: AWALAN, sisakan: 7 })
  await data.aturLokal({ cadanganOtomatis: Date.now() })
}

async function cekVersi() {
  const server: string = import.meta.env.VITE_SERVER ?? ''
  if (!server || !navigator.onLine) return
  const [{ kode }, baru] = await Promise.all([asli('info'), fetch(`${server}/apk.json`, { cache: 'no-store' }).then((r) => r.json() as Promise<{ kode: number }>)])
  pasang.apkBaru = baru.kode > kode ? `${server}/manki.apk` : ''
}

async function hitung() {
  if (!bolehHitung(data.tahap, import.meta.env.VITE_SERVER || location.origin)) return
  await catatPakai({ brand: diAndroid ? 'apk' : 'web', android: /Android (\d+(\.\d+)?)/.exec(navigator.userAgent)?.[1] ?? '', appVersion: version })
}

export function jaga() {
  // Hanya di aplikasi resmi, sama dengan hitungan pemakaian.
  if (adaDonasi && bolehHitung('siap', import.meta.env.VITE_SERVER || location.origin)) mount(Donasi, { target: document.body })
  const cek = () => {
    // Gagal mengirim diam saja: dicoba lagi nanti.
    hitung().catch(() => {})
    if (!diAndroid) return
    cadanganHarian().catch((e) => console.warn('Cadangan otomatis belum berhasil', e))
    // Tanpa internet atau server sedang sibuk: dicoba lagi nanti.
    cekVersi().catch(() => {})
  }
  // Menunggu sebentar supaya tidak berebut dengan pembukaan aplikasi.
  setTimeout(cek, 20_000)
  setInterval(cek, JAM)
}
