/**
 * Alat scan barcode mengetik seperti keyboard, tetapi jauh lebih cepat dari jari dan ditutup Enter.
 * Ketikannya sempat masuk ke isian yang sedang aktif, jadi `ingat` mengembalikan keadaan sebelum scan dimulai.
 */
export function pasangPemindai(terima: (kode: string) => void, ingat: () => () => void): () => void {
  let isi = ''
  let terakhir = 0
  let pulihkan = () => {}
  const tekan = (e: KeyboardEvent) => {
    if (e.key === 'Shift') return
    const cepat = e.timeStamp - terakhir < 60
    if ((e.key === 'Enter' || e.key === 'Tab') && isi.length >= 6 && cepat) {
      e.preventDefault()
      e.stopImmediatePropagation()
      const kode = isi
      isi = ''
      pulihkan()
      return terima(kode)
    }
    if (e.key.length !== 1 || e.ctrlKey || e.altKey || e.metaKey) return void (isi = '')
    if (!cepat || !isi) {
      isi = ''
      const isian = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ? e.target : null
      const lama = isian?.value
      const lain = ingat()
      pulihkan = () => {
        if (isian && isian.value !== lama) {
          isian.value = lama!
          isian.dispatchEvent(new Event('input', { bubbles: true }))
        }
        lain()
      }
    }
    isi += e.key
    terakhir = e.timeStamp
  }
  addEventListener('keydown', tekan, true)
  return () => removeEventListener('keydown', tekan, true)
}

let suara: AudioContext | undefined
/** Bunyi pendek: tinggi kalau dikenal, rendah kalau tidak. */
export function bunyi(baik: boolean) {
  try {
    suara ??= new AudioContext()
    const nada = suara.createOscillator(), keras = suara.createGain()
    const t = suara.currentTime
    nada.frequency.value = baik ? 1760 : 220
    keras.gain.setValueAtTime(0.12, t)
    keras.gain.exponentialRampToValueAtTime(0.001, t + (baik ? 0.09 : 0.28))
    nada.connect(keras).connect(suara.destination)
    nada.start(t)
    nada.stop(t + 0.3)
  } catch {
    // Tanpa suara pun scan tetap jalan.
  }
}
