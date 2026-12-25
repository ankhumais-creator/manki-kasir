/** Jembatan ke bagian asli aplikasi Android: cetak langsung, simpan berkas, layar kedua. Di browser tidak ada. */
import { t } from '../inti/bahasa.ts'

interface Pos {
  postMessage(teks: string): void
  onmessage: ((e: MessageEvent<string>) => void) | null
}
interface Jalan {
  info: { versi: string; kode: number; model: string; android: number }
  'printer.cari': { nama: string; alamat: string }[]
  'printer.cetak': object
  'bluetooth.setelan': object
  'berkas.buka': { berkas: string }
  'berkas.tulis': object
  'berkas.tutup': { tempat?: string }
  cetakHalaman: object
  nyala: object
  buka: object
  keluar: object
  layarKedua: { ada: boolean }
}

const pos = (globalThis as { mankiAsli?: Pos }).mankiAsli
export const diAndroid = !!pos

const menunggu = new Map<number, { ya: (hasil: never) => void; tidak: (e: Error) => void }>()
let nomor = 0
if (pos)
  pos.onmessage = (e) => {
    const { id, hasil, salah } = JSON.parse(e.data) as { id: number; hasil?: never; salah?: string }
    const j = menunggu.get(id)
    menunggu.delete(id)
    if (salah) j?.tidak(new Error(salah))
    else j?.ya(hasil!)
  }

/** Pesan galatnya sudah siap dibaca pengguna. */
export function asli<A extends keyof Jalan>(aksi: A, isi: object = {}): Promise<Jalan[A]> {
  return new Promise((ya, tidak) => {
    if (!pos) return tidak(new Error(t('Cuma bisa dari aplikasi Android.', 'This only works in the Android app.')))
    menunggu.set(++nomor, { ya, tidak })
    pos.postMessage(JSON.stringify({ id: nomor, aksi, ...isi }))
  })
}

export const base64 = (isi: Blob) =>
  new Promise<string>((ya, tidak) => {
    const baca = new FileReader()
    baca.onload = () => ya((baca.result as string).split(',', 2)[1] ?? '')
    baca.onerror = () => tidak(baca.error)
    baca.readAsDataURL(isi)
  })

/** `sisakan`: berkas lama yang namanya diawali `awalan` dihapus, tinggal sekian yang terbaru. */
export async function keAndroid(berkas: File, tujuan: 'unduhan' | 'bagikan', lain: { sisakan?: number; awalan?: string } = {}) {
  const { berkas: id } = await asli('berkas.buka', { nama: berkas.name, jenis: berkas.type || 'application/octet-stream' })
  const POTONG = 384 * 1024
  for (let i = 0; i < berkas.size; i += POTONG) await asli('berkas.tulis', { berkas: id, isi: await base64(berkas.slice(i, i + POTONG)) })
  return asli('berkas.tutup', { berkas: id, tujuan, ...lain })
}
