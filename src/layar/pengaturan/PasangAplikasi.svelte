<script lang="ts">
  import Tombol from '../../komponen/Tombol.svelte'
  import { pasang } from '../../perangkat/pasang.svelte.ts'

  /** Tawaran memasang Manki ke layar depan. Kosong kalau sudah terpasang atau browsernya tidak bisa. */
  const android = /Android/.test(navigator.userAgent)
  // iPad mengaku sebagai Mac, tetapi punya layar sentuh.
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
</script>

{#if android && !pasang.terpasang}
  <div>
    <p>Aplikasi Android bisa mencetak langsung ke printer Bluetooth, USB, dan Wi-Fi tanpa jendela cetak.</p>
    <a href="./manki.apk" download>Unduh aplikasi Android</a>
  </div>
{/if}
{#if pasang.bisa}
  <div>
    <p>Buka langsung dari layar depan, layar penuh, dan tetap jalan tanpa internet.</p>
    <Tombol ikon="download-simple" onklik={() => pasang.tawarkan()}>Pasang di perangkat ini</Tombol>
  </div>
{:else if apple && !pasang.terpasang}
  <div>
    <p>Pasang Manki di layar depan: ketuk tombol Bagikan di Safari, lalu Tambah ke Layar Utama.</p>
  </div>
{/if}

<style>
  div {
    display: grid;
    gap: 10px;
    justify-items: start;
  }
</style>
