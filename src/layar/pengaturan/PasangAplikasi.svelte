<script lang="ts">
  import Tombol from '../../komponen/Tombol.svelte'
  import { pasang } from '../../perangkat/pasang.svelte.ts'
  import { t } from '../../inti/bahasa.ts'

  /** Tawaran memasang Manki ke layar depan. Kosong kalau sudah terpasang atau browsernya tidak bisa. */
  const android = /Android/.test(navigator.userAgent)
  // iPad mengaku sebagai Mac, tetapi punya layar sentuh.
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
</script>

{#if android && !pasang.terpasang}
  <div>
    <p>{t('Aplikasi Android bisa cetak langsung ke printer Bluetooth, USB, dan Wi-Fi tanpa jendela cetak.', 'The Android app prints straight to Bluetooth, USB, and Wi-Fi printers, no print dialog.')}</p>
    <a href="./manki.apk" download>{t('Unduh aplikasi Android', 'Download Android app')}</a>
  </div>
{/if}
{#if pasang.bisa}
  <div>
    <p>{t('Bisa dibuka dari layar depan, tampil layar penuh, dan tetap jalan tanpa internet.', 'Opens from your home screen, full screen, and works offline.')}</p>
    <Tombol ikon="download-simple" onklik={() => pasang.tawarkan()}>{t('Pasang di perangkat ini', 'Install on this device')}</Tombol>
  </div>
{:else if apple && !pasang.terpasang}
  <div>
    <p>{t('Pasang Manki di layar depan: pencet Bagikan di Safari, lalu Tambah ke Layar Utama.', 'Add Manki to your home screen: tap Share in Safari, then Add to Home Screen.')}</p>
  </div>
{/if}

<style>
  div {
    display: grid;
    gap: 10px;
    justify-items: start;
  }
</style>
