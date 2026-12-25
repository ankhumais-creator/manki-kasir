import { t } from '../inti/bahasa.ts'
import { asli, diAndroid } from '../perangkat/asli.ts'
import { data } from './data.svelte.ts'
import { kasir, NAMA_METODE } from './kasir.svelte.ts'

/** Layar kedua yang menghadap pembeli. Isinya dikirim dari sini; layar itu sendiri tidak membuka data toko. */
export interface IsiLayar {
  toko: string
  warna: string
  baris: { nama: string; ket: string; nilai: number }[]
  total: number
  /** Yang sudah tertutup uang muka, poin, dan potongan. */
  rincian: [string, number][]
  tahap: 'kosong' | 'jual' | 'bayar' | 'selesai'
  cara?: string
  qris?: string
  diterima?: number
  kembali?: number
  antrean?: string
}
const SALURAN = 'manki.pelanggan', INGAT = 'manki.layarpelanggan'

let saluran: BroadcastChannel | null = null
function susun(): IsiLayar {
  const { setelan } = data, d = kasir.layar === 'selesai' ? kasir.terakhir : null
  const dasar = { toko: setelan.nama, warna: setelan.warna }
  if (d) {
    const kembali = d.isi.diterima ? d.isi.diterima - (d.isi.bayar.find((b) => b.metode === 'tunai')?.nilai ?? d.isi.total) : 0
    return { ...dasar, tahap: 'selesai', baris: [], rincian: [], total: d.isi.total, kembali, diterima: d.isi.diterima, antrean: d.isi.antrean }
  }
  if (!kasir.keranjang.length) return { ...dasar, tahap: 'kosong', baris: [], rincian: [], total: 0 }
  const { hitungan: h, tagihan, dariDp, poin, cara, diterima } = kasir
  const rincian: [string, number][] = [
    [t('Diskon', 'Discount'), -h.potonganStruk], [t('Layanan', 'Service charge'), h.layanan], [setelan.pajak.nama, setelan.pajak.cara === 'tambah' ? h.pajak : 0],
    [t('Uang muka', 'Deposit'), -dariDp], [t('Poin', 'Points'), -(poin?.nilai ?? 0)],
  ]
  const membayar = kasir.layar === 'bayar'
  return {
    ...dasar, tahap: membayar ? 'bayar' : 'jual', total: tagihan, rincian: rincian.filter(([, n]) => n),
    baris: h.baris.map((b) => ({ nama: b.nama, ket: `${b.jumlah / 1000}`.replace('.', ','), nilai: b.kotor - b.potongan })),
    ...(membayar && { cara: cara === 'campuran' ? t('Campuran', 'Split') : NAMA_METODE[cara], ...(cara === 'qris' && setelan.qris && { qris: setelan.qris }), ...(cara === 'tunai' && diterima && { diterima, kembali: Math.max(0, diterima - tagihan) }) }),
  }
}
/** Mulai mengabari layar kedua. Aman dipanggil berkali-kali. */
export function siarkan() {
  if (saluran) return
  saluran = new BroadcastChannel(SALURAN)
  let kini = $state.raw<IsiLayar>()
  const kirim = () => kini && saluran!.postMessage($state.snapshot(kini))
  saluran.onmessage = kirim
  $effect.root(() => {
    $effect(() => {
      kini = susun()
      kirim()
    })
  })
}
/** Yang pernah memakai layar kedua disiapkan lagi tiap kali aplikasinya dibuka. */
export function lanjutkan() {
  siarkan()
  if (diAndroid) void asli('layarKedua', { buka: true }).catch(() => {})
}
/** Membuka jendelanya, untuk digeser ke layar yang menghadap pembeli. */
export async function bukaLayarPelanggan() {
  localStorage.setItem(INGAT, '1')
  siarkan()
  if (diAndroid) {
    if (!(await asli('layarKedua', { buka: true })).ada) throw new Error(t('Layar kedua belum tersambung. Colokkan layarnya dulu, lalu coba lagi.', 'No second screen connected. Plug it in, then try again.'))
  } else if (!open('./?pelanggan', 'manki-pelanggan', 'popup,width=1024,height=640')) throw new Error(t('Pop-up diblokir browser. Izinkan pop-up buat Manki, lalu coba lagi.', 'Your browser blocked the window. Allow pop-ups for Manki, then try again.'))
}
