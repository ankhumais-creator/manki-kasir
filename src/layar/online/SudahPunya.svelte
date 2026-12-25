<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'

  /** Jalan kedua di layar Mulai. Terbuka sendiri kalau datang dari QR, atau isi tokonya belum selesai diunduh. */
  let terbuka = $state(location.hash.startsWith('#sambung=') || !!data.lokal.online?.belum)
</script>

<Tombol ikon="device-mobile" onklik={() => (terbuka = true)}>{t('Sudah punya toko di Manki', 'I have a Manki shop')}</Tombol>
{#if terbuka}
  {#await import('./Gabung.svelte') then G}<G.default tutup={() => (terbuka = false)} />{/await}
{/if}
