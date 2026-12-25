<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import Ikon from './Ikon.svelte'
  import { t } from '../inti/bahasa.ts'

  /**
   * Susunan layar pengelolaan: daftar di kiri, isinya di kanan selebar lempeng.
   * Di HP panelnya menutup seluruh layar dan punya tombol kembali.
   */
  let {
    judul,
    terbuka,
    tutup,
    kiri,
    panel,
    kaki,
    alat,
  }: {
    judul: string
    /** Panel kanan sedang berisi. */
    terbuka: boolean
    tutup: () => void
    kiri: Snippet
    panel?: Snippet
    kaki?: Snippet
    /** Tombol kecil di ujung kanan judul panel. */
    alat?: Snippet
  } = $props()
  /** Panelnya menutupi daftar, jadi daftarnya tidak boleh kena fokus. */
  const sempit = new MediaQuery('max-width: 759px')
</script>

<div class={['layar', { terbuka }]}>
  <div class="kiri" inert={terbuka && sempit.current}>{@render kiri()}</div>
  {#if terbuka && panel}
    <section class="panel" aria-label={judul}>
      <header>
        <button type="button" class="tutup" aria-label={t('Kembali ke daftar', 'Back to list')} onclick={tutup}><Ikon nama="arrow-left" ukuran={22} /></button>
        <h2 class="potong">{judul}</h2>
        {@render alat?.()}
      </header>
      <div class="badan gulir">{@render panel()}</div>
      {#if kaki}<footer>{@render kaki()}</footer>{/if}
    </section>
  {/if}
</div>

<style>
  .layar {
    height: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .kiri {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .panel {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--kertas-redup);
  }
  header {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 56px;
    padding: 0 8px 0 6px;
    flex: none;
  }
  h2 {
    flex: 1;
    min-width: 0;
    font: 780 1.3125rem / 1.15 var(--lebar);
    font-stretch: 96%;
  }
  .tutup {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
  .badan {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) 20px;
    container-type: inline-size;
  }
  footer {
    display: grid;
    gap: 8px;
    padding: 12px var(--tepi) max(16px, env(safe-area-inset-bottom));
    flex: none;
  }
  @media (min-width: 760px) {
    .terbuka {
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
    }
    .panel {
      position: static;
    }
    header {
      height: 64px;
      padding-left: 18px;
    }
    .tutup {
      order: 9;
    }
    .tutup :global(svg) {
      transform: rotate(180deg);
    }
    footer {
      padding-bottom: 18px;
    }
  }
  @media (min-width: 1100px) {
    header {
      height: 72px;
      padding: 0 14px 0 24px;
    }
    footer {
      padding-bottom: 24px;
    }
  }
</style>
