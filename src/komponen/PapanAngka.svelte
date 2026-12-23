<script lang="ts">
  import Ikon from './Ikon.svelte'

  let {
    onketik,
    koma = false,
    pin = false,
    besar = false,
  }: {
    /** '0'..'9', '000', ',', atau 'hapus' */
    onketik: (tombol: string) => void
    koma?: boolean
    /** Tanpa tombol 000. */
    pin?: boolean
    besar?: boolean
  } = $props()

  const tombol = $derived(['7', '8', '9', '4', '5', '6', '1', '2', '3', koma ? ',' : pin ? '' : '000', '0', 'hapus'])
</script>

<div class={['papan', { besar }]}>
  {#each tombol as t (t)}
    {#if t}
      <button type="button" onclick={() => onketik(t)} aria-label={t === 'hapus' ? 'Hapus satu angka' : undefined}>
        {#if t === 'hapus'}<Ikon nama="backspace" ukuran={26} />{:else}{t}{/if}
      </button>
    {:else}
      <span></span>
    {/if}
  {/each}
</div>

<style>
  .papan {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: 1fr;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  button {
    display: grid;
    place-items: center;
    min-height: 50px;
    background: var(--kertas);
    font: 780 1.875rem / 1 var(--lebar);
    font-stretch: 100%;
  }
  button:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  @media (min-width: 1100px) {
    .papan.besar button {
      font-size: 2.5rem;
    }
  }
</style>
