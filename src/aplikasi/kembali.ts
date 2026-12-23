import { asli, diAndroid } from '../perangkat/asli.ts'
import { kasir } from './kasir.svelte.ts'

/**
 * Tombol kembali Android menutup lembar atau layar lebih dulu, bukan langsung keluar dari aplikasi.
 * Satu entri riwayat selalu ditanam di depan; `mundur` mengembalikan false kalau memang sudah waktunya keluar.
 */
export function pasangKembali(mundur: () => boolean) {
  const tanam = () => history.pushState(null, '')
  tanam()
  addEventListener('popstate', () => {
    if (mundur()) return tanam()
    if (!diAndroid) return history.back()
    // Aplikasinya hanya pindah ke belakang, jadi tombol kembali harus tetap tertangkap saat dibuka lagi.
    tanam()
    void asli('keluar')
  })
}

/**
 * Dipakai di `$effect`: tombol kembali dan Esc menutup yang ini dulu. Yang dipasang belakangan didahulukan,
 * jadi lembar di atas panel cukup memasang miliknya sendiri.
 */
export function tahanMundur(mundur: () => boolean) {
  const luar = kasir.mundurDalam
  kasir.mundurDalam = mundur
  return () => {
    if (kasir.mundurDalam === mundur) kasir.mundurDalam = luar
  }
}
