<script lang="ts">
  import { susun } from '../rupa/pas.ts'

  /** Nama barang sebagai gambar kemasannya. Induk wajib memberi --bidang (lebar bidang tulis). */
  let { nama, rasio = 0.78, maks = 0.38 }: { nama: string; rasio?: number; maks?: number } = $props()
  const s = $derived(susun(nama, rasio, maks))
</script>

<span class="etiket" style:font-size="calc(var(--bidang) * {s.ukuran.toFixed(4)})">
  {#each s.baris as b, i (i)}<span style:font-stretch="{b.lebar}%">{b.teks}</span>{' '}{/each}
</span>

<style>
  .etiket {
    display: block;
    font-family: var(--lebar);
    font-weight: 780;
    font-kerning: none;
    line-height: 0.9;
    white-space: nowrap;
  }
  .etiket span {
    display: block;
  }
</style>
