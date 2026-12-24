<script lang="ts">
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, SANDI_TERPENDEK } from '../../aplikasi/online.svelte.ts'
  import Formulir from '../pengaturan/Formulir.svelte'
  import { tampilkanKode } from './pulih.ts'
  import Sandi from './Sandi.svelte'

  let { selesai }: { selesai: () => void } = $props()
  let sandi = $state('')

  async function ganti() {
    tampilkanKode(await online.gantiSandi(sandi))
    kasir.kabari('Kata sandi sudah diganti')
    selesai()
  }
</script>

<Formulir tombol="Ganti kata sandi" menunggu="Mengganti" nonaktif={!sandi} simpan={ganti}>
  <Sandi label="Kata sandi baru" bind:nilai={sandi} ket="Paling sedikit {SANDI_TERPENDEK} huruf atau angka. Perangkat yang sudah tersambung nggak perlu masuk lagi." />
  <p class="redup">Kode pemulihanmu ikut diganti. Yang baru tampil sesudah ini.</p>
</Formulir>
