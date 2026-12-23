<script lang="ts" generics="T extends string | number">
  import Ikon from './Ikon.svelte'

  /** Pilihan dari daftar panjang, memakai pemilih bawaan perangkat. Untuk 2-4 pilihan pakai Segmen. */
  let {
    label,
    nilai = $bindable(),
    pilihan,
    tanpaLabel = false,
    onubah,
  }: {
    label: string
    nilai: T | undefined
    pilihan: { id: T; teks: string }[]
    /** Labelnya hanya untuk pembaca layar, untuk pilihan di dalam baris daftar. */
    tanpaLabel?: boolean
    onubah?: () => void
  } = $props()
  const id = $props.id()
</script>

<div class="pilih">
  <label for={id} class={{ 'hanya-pembaca': tanpaLabel }}>{label}</label>
  <span>
    <select {id} bind:value={nilai} onchange={onubah}>
      {#each pilihan as p (p.id)}<option value={p.id}>{p.teks}</option>{/each}
    </select>
    <Ikon nama="caret-down" ukuran={16} />
  </span>
</div>

<style>
  .pilih {
    display: grid;
    gap: 5px;
    align-content: start;
    min-width: 0;
  }
  label {
    font-weight: 600;
  }
  span {
    position: relative;
    display: block;
  }
  span :global(svg) {
    position: absolute;
    right: 14px;
    top: 16px;
    pointer-events: none;
    color: var(--tinta-redup);
  }
  select {
    appearance: none;
    width: 100%;
    height: 48px;
    padding: 0 36px 0 14px;
    border: 0;
    border-radius: var(--sudut);
    background: var(--kertas);
    font: 550 1rem / 1.2 var(--teks);
    box-shadow: inset 0 0 0 1px var(--garis);
    text-overflow: ellipsis;
  }
  select:focus {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
</style>
