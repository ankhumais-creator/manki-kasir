<script lang="ts" generics="T extends string | number">
  /** Deretan pilihan menyatu. Dipakai untuk varian, saran cepat, dan setelan. */
  let {
    pilihan,
    terpilih,
    onpilih,
    label,
    kolom,
  }: {
    pilihan: { id: T; teks: string; ket?: string }[]
    terpilih: T | T[] | null
    onpilih: (id: T) => void
    label: string
    kolom?: number
  } = $props()
  const nyala = (id: T) => (Array.isArray(terpilih) ? terpilih.includes(id) : terpilih === id)
</script>

<div class="segmen" role="group" aria-label={label} style:--kolom={kolom ?? pilihan.length}>
  {#each pilihan as p (p.id)}
    <button type="button" class={{ nyala: nyala(p.id) }} aria-pressed={nyala(p.id)} onclick={() => onpilih(p.id)}>
      <span>{p.teks}</span>
      {#if p.ket}<small class="angka">{p.ket}</small>{/if}
    </button>
  {/each}
</div>

<style>
  .segmen {
    display: grid;
    grid-template-columns: repeat(var(--kolom), minmax(0, 1fr));
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  button {
    display: grid;
    align-content: center;
    justify-items: center;
    min-height: 48px;
    padding: 6px 8px;
    background: var(--kertas);
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas-redup);
    }
  }
  small {
    font-size: var(--h-catatan);
    font-weight: 500;
    color: var(--tinta-redup);
  }
  .nyala,
  .nyala:hover {
    background: var(--tinta);
    color: var(--latar);
  }
  .nyala small {
    color: inherit;
    opacity: 0.85;
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  .nyala:focus-visible {
    outline-color: var(--aksi);
  }
</style>
