<script lang="ts">
  import Ikon from './Ikon.svelte'
  import { t } from '../inti/bahasa.ts'

  /** Isian cari untuk layar pengelolaan. F2 memindahkan kursor ke sini. */
  let { nilai = $bindable(''), label = t('Cari', 'Search'), onenter, ontombol }: {
    nilai: string
    label?: string
    onenter?: () => void
    /** Tombol lain selagi mengetik, misalnya panah untuk memilih hasil. */
    ontombol?: (e: KeyboardEvent) => void
  } = $props()
  let isian: HTMLInputElement
</script>

<label class="cari">
  <Ikon nama="magnifying-glass" />
  <span class="hanya-pembaca">{label}</span>
  <input bind:this={isian} bind:value={nilai} data-cari type="text" placeholder={label} autocomplete="off" onkeydown={(e) => (e.key === 'Enter' ? onenter?.() : ontombol?.(e))} />
  {#if nilai}
    <button type="button" aria-label={t('Hapus pencarian', 'Clear search')} onclick={() => ((nilai = ''), isian.focus())}><Ikon nama="x" ukuran={18} /></button>
  {/if}
</label>

<style>
  .cari {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
    height: 48px;
    padding-left: 14px;
    background: var(--kertas);
    border-radius: var(--sudut);
    cursor: text;
  }
  .cari:focus-within {
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    background: none;
    outline: none;
    font-size: 1rem;
  }
  input::placeholder {
    color: var(--tinta-redup);
    opacity: 1;
  }
  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
</style>
