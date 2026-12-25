import { data } from '../../aplikasi/data.svelte.ts'
import { t } from '../../inti/bahasa.ts'
import { angka } from '../../inti/uang.ts'

/** Keadaan sinkron dalam kata-kata. null kalau toko ini hanya ada di perangkat ini. */
export function tulisSinkron(): { judul: string; ket: string } | null {
  const { keadaan, menunggu } = data.sinkron
  const catatan = t(`${angka(menunggu)} catatan`, `${angka(menunggu)} ${menunggu === 1 ? 'record' : 'records'}`)
  const antre = t(`${catatan} menunggu dikirim.`, `${catatan} waiting to send.`)
  if (keadaan === 'tersambung')
    return menunggu
      ? { judul: t(`Mengirim ${catatan}`, `Sending ${catatan}`), ket: t('Boleh ditinggal jualan.', 'You can keep selling.') }
      : { judul: t('Tersambung', 'Connected'), ket: t('Semua catatan sudah sampai di server.', 'Every record is on the server.') }
  if (keadaan === 'menyambung') return { judul: t('Menyambung ke server', 'Connecting to server'), ket: menunggu ? antre : '' }
  if (keadaan === 'luring')
    return {
      judul: t('Lagi nggak tersambung', 'Not connected'),
      ket: t(
        `Jualan tetap jalan. ${menunggu ? `${catatan} dikirim` : 'Catatannya dikirim'} otomatis begitu internetnya nyambung lagi.`,
        `You can keep selling. ${menunggu ? catatan : 'Records'} will send on ${menunggu === 1 ? 'its' : 'their'} own when the internet is back.`,
      ),
    }
  if (keadaan === 'berakhir')
    return {
      judul: t('Langganan berakhir', 'Subscription ended'),
      ket:
        t(
          'Jualan di perangkat ini tetap jalan, tapi catatannya nggak disamakan lagi dengan perangkat lain. Perpanjang lewat support@kodokapp.com.',
          "You can still sell on this device, but it no longer syncs with your other devices. Renew at support@kodokapp.com.",
        ) + (menunggu ? ` ${antre}` : ''),
    }
  return null
}
