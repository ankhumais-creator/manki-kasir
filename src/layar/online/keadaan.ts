import { data } from '../../aplikasi/data.svelte.ts'
import { angka } from '../../inti/uang.ts'

/** Keadaan sinkron dalam kata-kata. null kalau toko ini hanya ada di perangkat ini. */
export function tulisSinkron(): { judul: string; ket: string } | null {
  const { keadaan, menunggu } = data.sinkron
  const catatan = `${angka(menunggu)} catatan`
  if (keadaan === 'tersambung')
    return menunggu
      ? { judul: `Mengirim ${catatan}`, ket: 'Boleh ditinggal jualan.' }
      : { judul: 'Tersambung', ket: 'Semua catatan sudah sampai di server.' }
  if (keadaan === 'menyambung') return { judul: 'Menyambung ke server', ket: menunggu ? `${catatan} menunggu dikirim.` : '' }
  if (keadaan === 'luring')
    return {
      judul: 'Sedang tidak tersambung',
      ket: `Jualan tetap jalan. ${menunggu ? `${catatan} terkirim` : 'Catatannya terkirim'} sendiri begitu internetnya kembali.`,
    }
  if (keadaan === 'berakhir')
    return {
      judul: 'Langganan berakhir',
      ket: `Jualan di perangkat ini tetap jalan, tapi catatannya tidak lagi disamakan dengan perangkat lain. Perpanjang lewat support@kodokapp.com.${menunggu ? ` ${catatan} menunggu dikirim.` : ''}`,
    }
  return null
}
