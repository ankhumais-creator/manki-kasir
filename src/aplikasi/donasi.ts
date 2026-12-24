/** Semua teks dan tautan donasi/saran Manki ada di sini. */
export const TEKS_DONASI = {
  judul: 'Aplikasi ini gratis',
  isi: 'Kalau kepake, boleh dukung pakai donasi. Jumlahnya bebas.',
  qris: 'Donasi lewat QRIS',
  nanti: 'Nanti aja',
  sudah: 'Aku sudah donasi',
  saran: 'Kirim saran',
  dukung: 'Dukung pakai donasi',
}

export const TAUTAN_DUKUNG = 'https://kodokapp.com/dukung'
export const tautanSaran = (versi: string) => `https://kodokapp.com/saran?app=manki&v=${encodeURIComponent(versi)}`

const KUNCI = 'manki.sudahdonasi'

export function sudahDonasi() {
  try {
    return localStorage.getItem(KUNCI) === '1'
  } catch {
    return false
  }
}

export function tandaiSudahDonasi() {
  try {
    localStorage.setItem(KUNCI, '1')
  } catch {
    // Penyimpanan tidak tersedia: popupnya muncul lagi lain kali.
  }
}
