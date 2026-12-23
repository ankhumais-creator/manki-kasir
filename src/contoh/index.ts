import type { Contoh } from './bantu.ts'

// Semuanya diimpor malas: baru diunduh saat toko contoh benar-benar dipilih.
const toko = import.meta.glob<Contoh[]>('./toko/*.ts', { import: 'default' })
const foto = import.meta.glob<string>('./foto/*.webp', { query: '?url', import: 'default' })

async function dataUrl(nama: string) {
  const alamat = await foto[`./foto/${nama}.webp`]?.()
  if (!alamat) return
  // Gagal mengambil foto tidak boleh menggagalkan pembuatan toko.
  const isi = await fetch(alamat).then((r) => (r.ok ? r.blob() : undefined), () => undefined)
  if (!isi) return
  return new Promise<string>((selesai, gagal) => {
    const baca = new FileReader()
    baca.onload = () => selesai(baca.result as string)
    baca.onerror = () => gagal(baca.error)
    baca.readAsDataURL(isi)
  })
}

export async function contohBarang(jenis: string): Promise<Contoh[]> {
  const isi = (await toko[`./toko/${jenis}.ts`]?.()) ?? []
  return Promise.all(isi.map(async (c) => (c.foto ? { ...c, foto: await dataUrl(c.foto) } : c)))
}
