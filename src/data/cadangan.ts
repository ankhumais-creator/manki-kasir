import { t } from '../inti/bahasa.ts'
import type { SembarangDokumen } from '../inti/jenis.ts'
import { sah } from '../inti/dokumen.ts'
import { asli, banyakDokumen, catat, sesudah } from './db.ts'

/**
 * Berkas cadangan: baris pertama keterangan, lalu satu dokumen per baris, lalu baris penutup berisi jumlahnya.
 * Tanpa baris penutup berarti berkasnya terpotong dan ditolak.
 */
export interface Keterangan {
  manki: 1
  usaha: string
  toko: string
  dibuat: number
}

export async function buatCadangan(ket: Omit<Keterangan, 'manki' | 'dibuat'>, kemajuan?: (bagian: number) => void): Promise<File> {
  const semua = await banyakDokumen()
  const kata = new TextEncoder()
  let n = 0, banyak = 0, awal = true
  const sumber = new ReadableStream<Uint8Array<ArrayBuffer>>({
    async pull(keluar) {
      if (awal) {
        awal = false
        return keluar.enqueue(kata.encode(JSON.stringify({ manki: 1, ...ket, dibuat: Date.now() }) + '\n'))
      }
      const isi = await sesudah(n, 1000)
      if (!isi.length) {
        keluar.enqueue(kata.encode(JSON.stringify({ akhir: banyak }) + '\n'))
        return keluar.close()
      }
      n = isi.at(-1)!.n
      banyak += isi.length
      keluar.enqueue(kata.encode(isi.map((d) => JSON.stringify(asli(d)) + '\n').join('')))
      kemajuan?.(Math.min(1, banyak / semua))
    },
  })
  const isi = await new Response(sumber.pipeThrough(new CompressionStream('gzip'))).blob()
  const d = new Date()
  const dua = (x: number) => String(x).padStart(2, '0')
  const nama = ket.toko.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'toko'
  const waktu = `${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}`
  return new File([isi], `manki-${nama}-${waktu}.manki`, { type: 'application/gzip' })
}

export interface Cadangan extends Keterangan {
  dokumen: SembarangDokumen[]
}

/** Membaca dan memeriksa seluruh berkas sebelum ada yang ditulis. */
export async function bacaCadangan(berkas: Blob): Promise<Cadangan> {
  let teks: string
  try {
    teks = await new Response(berkas.stream().pipeThrough(new DecompressionStream('gzip'))).text()
  } catch {
    throw new Error(t('Berkas ini bukan cadangan Manki, atau rusak.', "This isn't a Manki backup, or it's damaged."))
  }
  const baris = teks.split('\n').filter(Boolean)
  let ket: Keterangan, akhir: { akhir?: number }, dokumen: unknown[]
  try {
    ket = JSON.parse(baris[0])
    akhir = JSON.parse(baris.at(-1)!)
    dokumen = baris.slice(1, -1).map((b) => JSON.parse(b))
  } catch {
    throw new Error(t('Berkas cadangan ini rusak.', 'This backup file is damaged.'))
  }
  if (ket?.manki !== 1) throw new Error(t('Berkas ini bukan cadangan Manki.', "This isn't a Manki backup."))
  if (akhir.akhir !== dokumen.length) throw new Error(t('Berkas cadangan ini terpotong. Pakai berkas lain.', 'This backup file is incomplete. Use another file.'))
  if (!dokumen.every(sah)) throw new Error(t('Isi berkas cadangan ini nggak dikenali.', "Manki can't read what's in this backup."))
  return { ...ket, dokumen }
}

/** Dokumen yang sudah ada dilewati, jadi aman dipulihkan berkali-kali. Mengembalikan banyaknya yang baru. */
export async function pulihkan(c: Cadangan, kemajuan?: (bagian: number) => void): Promise<number> {
  let baru = 0
  for (let i = 0; i < c.dokumen.length; i += 500) {
    baru += (await catat(c.dokumen.slice(i, i + 500))).baru.length
    kemajuan?.(Math.min(1, (i + 500) / c.dokumen.length))
  }
  return baru
}
