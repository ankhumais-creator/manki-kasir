<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'

  /**
   * Pekerjaan satu layar penuh (terima barang, opname, impor): isinya di kiri, ringkasan dan tombol utamanya
   * di kanan selebar lempeng. Di HP ringkasannya menyusul di bawah isi, dan tombol utamanya jadi kaki.
   */
  let { atas, isi, rincian, kaki, wadah = $bindable(), hanyaLebar = false, judul }: {
    /** Selalu terlihat di atas isi yang digulir. */
    atas: Snippet
    isi: Snippet
    rincian?: Snippet
    kaki?: Snippet
    wadah?: HTMLElement
    /** Rincian tidak perlu diulang di HP, karena sudah terbaca di isinya. */
    hanyaLebar?: boolean
    judul: string
  } = $props()
  const lebar = new MediaQuery('min-width: 760px')
</script>

<div class={['kerja', { bersisi: rincian || kaki }]}>
  <div class="kiri">
    {@render atas()}
    <div class="badan gulir" bind:this={wadah}>
      {@render isi()}
      {#if rincian && !lebar.current && !hanyaLebar}<div class="susulan">{@render rincian()}</div>{/if}
    </div>
  </div>
  {#if kaki || (rincian && lebar.current)}
    <aside aria-label={judul}>
      {#if rincian && lebar.current}<div class="rincian gulir">{@render rincian()}</div>{/if}
      {#if kaki}<footer>{@render kaki()}</footer>{/if}
    </aside>
  {/if}
</div>

<style>
  .kerja {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .kiri {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .badan {
    flex: 1;
    min-height: 0;
    padding: 4px var(--tepi) 20px;
  }
  .susulan {
    margin-top: 20px;
  }
  /* Lempeng: isian dan tombol di dalamnya ikut memakai warnanya. */
  aside {
    --latar: var(--lempeng);
    --kertas: var(--lempeng-naik);
    --kertas-redup: var(--lempeng-garis);
    --tinta: var(--lempeng-tinta);
    --tinta-redup: var(--lempeng-redup);
    --garis: var(--lempeng-garis);
    --mati: var(--lempeng-naik);
    --mati-tinta: var(--lempeng-redup);
    --bahaya: var(--bahaya-lempeng);
    --fokus: var(--aksi);
    flex: none;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
  }
  footer {
    padding: 12px var(--tepi) max(12px, env(safe-area-inset-bottom));
  }
  @media (min-width: 760px) {
    .kerja.bersisi {
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
    }
    .rincian {
      flex: 1;
      min-height: 0;
      padding: 20px 18px;
    }
    footer {
      margin-top: auto;
      padding: 14px 18px 18px;
    }
  }
</style>
