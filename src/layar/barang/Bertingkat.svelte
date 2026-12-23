<script lang="ts">
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { tingkatBaru, type IsianTingkat } from './rancangan.ts'

  /** Beli banyak lebih murah. */
  let { isi = $bindable(), satuan, harga }: { isi: IsianTingkat[]; satuan: string; harga?: number } = $props()
  const tidakTurun = $derived(!!harga && isi.some((g) => g.harga && g.harga >= harga))
</script>

{#if isi.length}
  <div class="baris">
    {#each isi as g, i (g.id)}
      <Isian label="Beli mulai" tanpaLabel={i > 0} jenis="jumlah" bind:nilai={isi[i].mulai} akhiran={satuan} />
      <Isian label="Harga per {satuan}" tanpaLabel={i > 0} jenis="uang" bind:nilai={isi[i].harga} />
      <button type="button" aria-label="Hapus tingkat {i + 1}" onclick={() => isi.splice(i, 1)}><Ikon nama="x" ukuran={18} /></button>
    {/each}
  </div>
  {#if tidakTurun}<p class="awas">Ada harga yang tidak lebih murah dari harga biasa, jadi tidak pernah terpakai.</p>{/if}
{:else}
  <p class="redup">Harga lebih murah untuk pembelian banyak, misalnya mulai 10 {satuan}. Harganya terpasang sendiri di keranjang.</p>
{/if}
<Tombol ikon="plus" onklik={() => isi.push(tingkatBaru())}>Tambah tingkat</Tombol>

<style>
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 44px;
    gap: 8px 4px;
    align-items: end;
  }
  button {
    display: grid;
    place-items: center;
    height: 48px;
  }
  .awas {
    font-size: var(--h-catatan);
    font-weight: 600;
    color: var(--bahaya);
  }
</style>
