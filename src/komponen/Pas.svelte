<script lang="ts">
  import { pas } from '../rupa/pas.ts'

  /** Satu baris teks yang selalu selebar bidangnya. `maks`: tinggi huruf terbesar, pecahan dari lebar bidang. */
  let { teks, maks = 0.2 }: { teks: string; maks?: number } = $props()
  const p = $derived(pas(teks, maks, 138))
</script>

<span class="pas">
  <span class="tinggi" style:height="{maks * 96}cqw">
    <span style:font-size="{p.ukuran * 100}cqw" style:font-stretch="{p.lebar}%">{teks}</span>
  </span>
</span>

<style>
  .pas {
    display: block;
    container-type: inline-size;
    font-family: var(--lebar);
    font-weight: 780;
    font-kerning: none;
    line-height: 0.96;
    white-space: nowrap;
  }
  .tinggi {
    display: flex;
    align-items: flex-end;
  }
</style>
