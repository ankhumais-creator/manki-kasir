<script lang="ts">
  import type { Snippet } from 'svelte'
  import Pas from '../../komponen/Pas.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Kaki lempeng: angka terpentingnya, lalu satu tombol utama. Di HP keduanya bersebelahan. */
  let { label, nilai, nonaktif = false, onklik, children }: {
    label: string
    nilai: string
    nonaktif?: boolean
    onklik: () => void
    children: Snippet
  } = $props()
</script>

<div class="kaki">
  <div class="ringkas"><span class="label">{label}</span><Pas teks={nilai} maks={0.2} /></div>
  <Tombol ragam="aksi" besar {nonaktif} {onklik}>{@render children()}</Tombol>
</div>

<style>
  .kaki {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 138px;
    align-items: center;
    gap: var(--j4);
  }
  .ringkas {
    min-width: 0;
  }
  .label {
    display: block;
    font-size: var(--h-catatan);
    color: var(--tinta-redup);
  }
  .kaki :global(.besar) {
    padding: 0 8px;
    line-height: 1.05;
    font-size: 1.125rem;
    font-stretch: 100%;
    text-align: center;
    white-space: normal;
  }
  @media (min-width: 760px) {
    .kaki {
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
    }
    .label {
      font-size: var(--h-isi);
    }
    .kaki :global(.besar) {
      font-size: 1.3125rem;
      font-stretch: 104%;
    }
  }
</style>
