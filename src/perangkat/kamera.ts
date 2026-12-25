/** Membaca barcode dan QR dari kamera atau gambar. Pembaca bawaan browser dipakai kalau ada; sisanya diunduh saat dibutuhkan. */
import { t } from '../inti/bahasa.ts'

interface Pembaca {
  detect(sumber: ImageBitmapSource): Promise<{ rawValue: string }[]>
}
const FORMAT = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] as const

let pembaca: Promise<Pembaca> | undefined
export function siapkanPembaca(): Promise<Pembaca> {
  pembaca ??= muat().catch((e) => {
    pembaca = undefined
    throw e
  })
  return pembaca
}

async function muat(): Promise<Pembaca> {
  const Bawaan = (globalThis as { BarcodeDetector?: { new (o: object): Pembaca; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector
  if (Bawaan) {
    const bisa = await Bawaan.getSupportedFormats()
    if (bisa.includes('ean_13') && bisa.includes('qr_code')) return new Bawaan({ formats: FORMAT.filter((f) => bisa.includes(f)) })
  }
  const [{ BarcodeDetector, prepareZXingModule }, { default: wasm }] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  prepareZXingModule({ overrides: { locateFile: (nama: string, awal: string) => (nama.endsWith('.wasm') ? wasm : awal + nama) } })
  return new BarcodeDetector({ formats: [...FORMAT] })
}

/** Isi barcode atau QR pertama di gambar. null kalau tidak ada yang terbaca. */
export async function bacaGambar(berkas: Blob): Promise<string | null> {
  const gambar = await createImageBitmap(berkas)
  try {
    return (await (await siapkanPembaca()).detect(gambar))[0]?.rawValue ?? null
  } finally {
    gambar.close()
  }
}

export const adaKamera = () => !!navigator.mediaDevices?.getUserMedia

/**
 * Menyalakan kamera belakang di elemen video dan memanggil `dapat` untuk tiap kode yang terlihat.
 * Kode yang sama baru dibaca lagi sesudah 1,5 detik. Mengembalikan fungsi untuk mematikan kamera.
 */
export async function pindaiKamera(video: HTMLVideoElement, dapat: (kode: string) => void): Promise<() => void> {
  let aliran: MediaStream
  try {
    aliran = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    })
  } catch (e) {
    throw new Error(
      (e as Error).name === 'NotAllowedError' ? t('Izinkan kamera buat Manki di setelan browser, lalu coba lagi.', 'Allow camera access for Manki in your browser settings, then try again.') : t('Kamera nggak bisa dibuka. Tutup aplikasi lain yang memakainya.', "Can't open the camera. Close other apps that are using it."),
      { cause: e },
    )
  }
  let jalan = true
  const matikan = () => {
    jalan = false
    for (const t of aliran.getTracks()) t.stop()
    video.srcObject = null
  }
  try {
    video.srcObject = aliran
    await video.play()
    const alat = await siapkanPembaca()
    let terakhir = '', kapan = 0
    const lihat = async () => {
      if (!jalan) return
      const kode = video.readyState >= 2 ? (await alat.detect(video).catch(() => []))[0]?.rawValue : undefined
      const kini = performance.now()
      if (jalan && kode && (kode !== terakhir || kini - kapan > 1500)) {
        terakhir = kode
        kapan = kini
        dapat(kode)
      }
      setTimeout(lihat, 90)
    }
    void lihat()
    return matikan
  } catch (e) {
    matikan()
    throw e
  }
}
