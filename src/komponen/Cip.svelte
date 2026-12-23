<script lang="ts">
  import { data } from '../aplikasi/data.svelte.ts'
  import type { Barang } from '../inti/jenis.ts'
  import Etiket from './Etiket.svelte'

  /** Kemasan kecil untuk baris daftar: foto kalau ada, kalau tidak kata pertama namanya. */
  let { barang, sisi = 48 }: { barang: Pick<Barang, 'nama' | 'warna' | 'foto'>; sisi?: number } = $props()
  const foto = $derived(data.foto(barang.foto))
</script>

<span class="cip k-{barang.warna}" style:--sisi="{sisi}px" aria-hidden="true">
  {#if foto}<img src={foto} alt="" loading="lazy" />{:else}<Etiket nama={barang.nama} rasio={1} maks={0.46} />{/if}
</span>

<style>
  .cip {
    --bidang: calc(var(--sisi) - 10px);
    flex: none;
    display: grid;
    align-content: center;
    width: var(--sisi);
    height: var(--sisi);
    padding: 0 5px;
    background: var(--b);
    color: var(--t);
    border-radius: 6px;
    overflow: hidden;
  }
  img {
    width: var(--sisi);
    height: var(--sisi);
    margin: 0 -5px;
    object-fit: cover;
  }
</style>
