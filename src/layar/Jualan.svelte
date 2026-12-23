<script lang="ts">
  import { onMount } from 'svelte'
  import { cetakStruk, printer } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { geser } from '../rupa/gerak.ts'
  import Bayar from './Bayar.svelte'
  import Jual from './Jual.svelte'
  import Lempeng from './Lempeng.svelte'
  import Selesai from './Selesai.svelte'

  /** Jual, Bayar, dan Selesai di kiri; lempeng uang di kanan tidak pernah berganti. */

  // Gagal mencetak hanya dikabarkan: transaksinya sudah tersimpan dan kasir tetap bisa melanjutkan.
  kasir.sesudahJual = (d) => {
    if (printer().otomatis) cetakStruk(d).catch((e) => kasir.kabari(pesanSalah(e)))
  }
  // Layar dapur membaca pesanannya sendiri; ini hanya untuk tempat yang memakai printer.
  kasir.keDapur = (p, isi) =>
    void import('../aplikasi/usaha.ts').then((u) => u.cetakTiket(p, isi)).catch((e) => kasir.kabari(pesanSalah(e)))
  onMount(() => {
    if (data.punya('dapur')) setTimeout(() => void import('../aplikasi/usaha.ts').then((u) => u.bereskanPesanan()).catch(() => {}), 5000)
  })
</script>

<div class={['jualan', { berpesanan: kasir.berpesanan }]}>
  <main>
    {#if kasir.layar === 'bayar'}
      <div class="bidang" in:geser={{ x: 32 }}><Bayar /></div>
    {:else}
      <div class="bidang"><Jual /></div>
    {/if}
    {#if kasir.layar === 'selesai' && kasir.terakhir}<Selesai d={kasir.terakhir} />{/if}
  </main>
  <Lempeng />
</div>

<style>
  .jualan {
    height: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    /* HP: ruang untuk kaki lempeng yang menempel di bawah. */
    padding-bottom: var(--kaki);
  }
  .berpesanan {
    padding-bottom: calc(var(--kaki) + 52px);
  }
  main {
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  .bidang {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  @media (min-width: 760px) {
    .jualan {
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
      padding-bottom: 0 !important;
    }
  }
</style>
