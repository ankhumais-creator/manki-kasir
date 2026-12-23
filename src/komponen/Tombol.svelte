<script lang="ts">
  import type { Snippet } from 'svelte'
  import Ikon from './Ikon.svelte'

  let {
    ragam = 'biasa',
    ikon,
    pintas,
    besar = false,
    nonaktif = false,
    onklik,
    children,
  }: {
    ragam?: 'aksi' | 'biasa' | 'lempeng' | 'polos' | 'bahaya'
    ikon?: string
    /** Pintasan keyboard, hanya tampil di perangkat dengan tetikus. */
    pintas?: string
    besar?: boolean
    nonaktif?: boolean
    onklik: (e: MouseEvent) => void
    children: Snippet
  } = $props()
</script>

<button class="{ragam} {besar ? 'besar' : ''}" type="button" disabled={nonaktif} onclick={onklik}>
  {#if ikon}<Ikon nama={ikon} ukuran={besar ? 22 : 19} />{/if}
  <span>{@render children()}</span>
  {#if pintas}<span class="pintas"><kbd>{pintas}</kbd></span>{/if}
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-height: 44px;
    padding: 0 16px;
    border-radius: var(--sudut);
    font-weight: 600;
    white-space: nowrap;
    transition: transform var(--cepat) var(--lengkung);
  }
  button:active:not(:disabled) {
    transform: scale(0.97);
  }
  .biasa {
    background: var(--kertas);
  }
  @media (hover: hover) {
    .biasa:hover {
      background: var(--kertas-redup);
    }
  }
  .lempeng {
    background: var(--lempeng-naik);
    color: var(--lempeng-tinta);
  }
  @media (hover: hover) {
    .lempeng:hover {
      background: var(--lempeng-garis);
    }
  }
  .polos {
    padding: 0 10px;
  }
  .bahaya {
    padding: 0 10px;
    color: var(--bahaya);
  }
  .aksi {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  @media (hover: hover) {
    .aksi:hover:not(:disabled) {
      background: var(--aksi-tekan);
    }
  }
  .besar {
    width: 100%;
    min-height: 60px;
    padding-block: 8px;
    font: 780 1.3125rem / 1.05 var(--lebar);
    font-stretch: 108%;
    /* Yang tidak muat satu baris turun ke baris kedua, tidak terpotong. */
    white-space: normal;
    text-wrap: balance;
  }
  button:disabled {
    background: var(--mati);
    color: var(--mati-tinta);
  }
  .pintas {
    display: none;
    font: 600 var(--h-catatan) / 1 var(--teks);
    opacity: 0.72;
  }
  kbd {
    font: inherit;
  }
  @media (hover: hover) and (min-width: 1100px) {
    .pintas {
      display: inline;
    }
    .besar {
      min-height: 68px;
      font-size: 1.5625rem;
    }
    /* Tulisannya tetap di tengah, dan petunjuk tombolnya hilang kalau sisa tempat di sampingnya tidak cukup. */
    .besar:has(.pintas) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    }
    .besar span:not(.pintas) {
      grid-column: 2;
    }
    .besar .pintas {
      container-type: inline-size;
      display: block;
      text-align: right;
    }
    .besar kbd {
      display: none;
    }
    @container (min-width: 48px) {
      .besar kbd {
        display: inline;
      }
    }
  }
</style>
