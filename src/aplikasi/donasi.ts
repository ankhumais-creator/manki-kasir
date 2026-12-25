import { bahasa, t } from '../inti/bahasa.ts'

/** Semua teks dan tautan donasi/saran Manki ada di sini. */
/** Ajakan donasi hanya muncul dalam bahasa Indonesia. */
export const adaDonasi = bahasa === 'id'

export const TEKS_DONASI = {
  judul: t('Aplikasi ini gratis', 'This app is free'),
  isi: t('Kalau kepake, boleh dukung pakai donasi. Jumlahnya bebas.', 'If you find it useful, you can donate any amount.'),
  qris: t('Donasi lewat QRIS', 'Donate with QRIS'),
  nanti: t('Nanti aja', 'Maybe later'),
  sudah: t('Aku sudah donasi', 'I already donated'),
  saran: t('Kirim saran', 'Send feedback'),
  dukung: t('Dukung pakai donasi', 'Donate'),
}

export const TAUTAN_DUKUNG = t('https://kodokapp.com/dukung', 'https://kodokapp.com/en/support')
export const tautanSaran = (versi: string) => `${t('https://kodokapp.com/saran', 'https://kodokapp.com/en/feedback')}?app=manki&v=${encodeURIComponent(versi)}`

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
