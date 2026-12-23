<script lang="ts" generics="T extends string">
  /** Pilihan berupa kata: yang aktif melebar, yang lain menyempit. Dipakai navigasi dan cara bayar. */
  let {
    pilihan,
    nilai,
    onpilih,
    label,
    peran = 'nav',
    rapat = false,
  }: {
    pilihan: { id: T; teks: string }[]
    nilai: T
    onpilih: (id: T) => void
    label: string
    peran?: 'nav' | 'pilihan'
    /** Banyak pilihan: dirapatkan di HP supaya muat tanpa digulir. */
    rapat?: boolean
  } = $props()
</script>

<div class={['kata', { rapat }]} role={peran === 'nav' ? 'navigation' : 'group'} aria-label={label}>
  {#each pilihan as p (p.id)}
    <button
      class={{ aktif: p.id === nilai }}
      aria-current={peran === 'nav' && p.id === nilai ? 'page' : undefined}
      aria-pressed={peran === 'pilihan' ? p.id === nilai : undefined}
      onclick={() => onpilih(p.id)}>{p.teks}</button
    >
  {/each}
</div>

<style>
  .kata {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }
  button {
    min-width: 44px;
    min-height: 44px;
    padding: 0 11px;
    border-radius: var(--sudut);
    font: 600 0.9375rem / 1 var(--teks);
    color: var(--tinta-redup);
    white-space: nowrap;
  }
  @media (hover: hover) {
    button:hover {
      color: var(--tinta);
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  .aktif {
    background: color-mix(in srgb, var(--aksi) 14%, transparent);
    color: var(--aksi);
    font-weight: 700;
  }
  @media (max-width: 480px) {
    .rapat button {
      min-width: 44px;
      padding: 0 7px;
      text-align: center;
      font-size: 0.875rem;
    }
  }
  @media (min-width: 1100px) {
    button {
      font-size: 1rem;
      padding: 0 13px;
    }
  }
</style>
