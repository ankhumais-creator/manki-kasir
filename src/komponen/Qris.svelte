<script lang="ts">
  import { t } from '../inti/bahasa.ts'
  /** Kode QR sebagai satu jalur SVG, dibuat di perangkat tanpa internet. */
  let { isi, label = t('Kode QRIS', 'QRIS code') }: { isi: string; label?: string } = $props()
  let kode = $state.raw<{ data: boolean[][]; size: number }>()
  // Pembuatnya diunduh saat pertama kali ditampilkan, supaya tidak memberatkan pembukaan pertama.
  $effect(() => {
    const teks = isi
    void import('uqr').then(({ encode }) => teks === isi && (kode = encode(teks, { border: 0, ecc: 'M' })))
  })
  const jalur = $derived(
    kode?.data
      .map((baris, y) => baris.map((nyala, x) => (nyala ? `M${x} ${y}h1v1h-1z` : '')).join(''))
      .join(''),
  )
</script>

<svg viewBox="0 0 {kode?.size ?? 1} {kode?.size ?? 1}" role="img" aria-label={label} shape-rendering="crispEdges">
  <path d={jalur} fill="#102a27" />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    aspect-ratio: 1;
  }
</style>
