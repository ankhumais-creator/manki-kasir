<script lang="ts">
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, SANDI_TERPENDEK } from '../../aplikasi/online.svelte.ts'
  import Formulir from '../pengaturan/Formulir.svelte'
  import { tampilkanKode } from './pulih.ts'
  import Sandi from './Sandi.svelte'
  import { t } from '../../inti/bahasa.ts'

  let { selesai }: { selesai: () => void } = $props()
  let sandi = $state('')

  async function ganti() {
    tampilkanKode(await online.gantiSandi(sandi))
    kasir.kabari(t('Kata sandi sudah diganti', 'Password changed'))
    selesai()
  }
</script>

<Formulir tombol={t('Ganti kata sandi', 'Change password')} menunggu={t('Mengganti', 'Changing')} nonaktif={!sandi} simpan={ganti}>
  <Sandi label={t('Kata sandi baru', 'New password')} bind:nilai={sandi} ket={t(`Paling sedikit ${SANDI_TERPENDEK} huruf atau angka. Perangkat yang sudah tersambung nggak perlu masuk lagi.`, `At least ${SANDI_TERPENDEK} letters or numbers. Connected devices don't need to sign in again.`)} />
  <p class="redup">{t('Kode pemulihanmu ikut diganti. Yang baru tampil sesudah ini.', 'Your recovery code changes too. The new one shows next.')}</p>
</Formulir>
