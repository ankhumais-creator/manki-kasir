import { t } from '../../inti/bahasa.ts'
const SISI = 320
const BATAS = 25_000

/** Foto dari kamera atau berkas menjadi data URL kecil: paling panjang 320 px dan sekitar 25 KB. */
export async function kecilkan(berkas: Blob): Promise<string> {
  const gambar = await createImageBitmap(berkas).catch(() => {
    throw new Error(t('Foto ini nggak bisa dibuka. Pakai foto JPG atau PNG.', "This photo can't be opened. Use a JPG or PNG."))
  })
  const skala = Math.min(1, SISI / Math.max(gambar.width, gambar.height))
  const kanvas = document.createElement('canvas')
  kanvas.width = Math.max(1, Math.round(gambar.width * skala))
  kanvas.height = Math.max(1, Math.round(gambar.height * skala))
  const k = kanvas.getContext('2d')!
  k.imageSmoothingQuality = 'high'
  k.drawImage(gambar, 0, 0, kanvas.width, kanvas.height)
  gambar.close()
  const tulis = (mutu: number) => {
    const webp = kanvas.toDataURL('image/webp', mutu)
    // Browser yang tidak bisa menulis WebP diam-diam memberi PNG yang besar.
    return webp.startsWith('data:image/webp') ? webp : kanvas.toDataURL('image/jpeg', mutu)
  }
  let hasil = tulis(0.82)
  for (let mutu = 0.7; hasil.length * 0.75 > BATAS && mutu > 0.2; mutu -= 0.12) hasil = tulis(mutu)
  return hasil
}
