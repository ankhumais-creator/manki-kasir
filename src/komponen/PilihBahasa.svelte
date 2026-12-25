<script lang="ts">
  import { pilihanBahasa, simpanBahasa, t, type PilihanBahasa } from '../inti/bahasa.ts'
  import Kata from './Kata.svelte'
  import Segmen from './Segmen.svelte'

  /** Bahasa dibaca sekali saat halaman dimuat, jadi menggantinya memuat ulang. Keranjang sudah tersimpan sendiri. */
  let { kecil = false }: { kecil?: boolean } = $props()

  const PILIHAN: { id: PilihanBahasa; teks: string }[] = [
    { id: 'auto', teks: t('Otomatis', 'Automatic') },
    { id: 'id', teks: 'Indonesia' },
    { id: 'en', teks: 'English' },
  ]
  const kini = pilihanBahasa()
  function atur(p: PilihanBahasa) {
    if (p === kini) return
    simpanBahasa(p)
    location.reload()
  }
</script>

{#if kecil}
  <Kata pilihan={PILIHAN} nilai={kini} onpilih={atur} label={t('Bahasa', 'Language')} peran="pilihan" />
{:else}
  <Segmen label={t('Bahasa', 'Language')} pilihan={PILIHAN} terpilih={kini} onpilih={atur} />
{/if}
