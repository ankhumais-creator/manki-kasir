<script lang="ts" module>
  export interface Tindakan {
    ikon: string
    nama: string
    ket?: string
    bahaya?: boolean
    onklik: () => void
  }
</script>

<script lang="ts">
  import Ikon from '../../komponen/Ikon.svelte'

  /** Daftar yang bisa dilakukan pada satu pesanan. Yang bernilai false tidak tampil. */
  let { isi, sibuk = false }: { isi: (Tindakan | false | undefined)[]; sibuk?: boolean } = $props()
</script>

<ul>
  {#each isi.filter((t) => !!t) as t (t.nama)}
    <li>
      <button type="button" class={{ bahaya: t.bahaya }} disabled={sibuk} onclick={t.onklik}>
        <Ikon nama={t.ikon} ukuran={22} />
        <span><b>{t.nama}</b>{#if t.ket}<span class="redup angka">{t.ket}</span>{/if}</span>
      </button>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  button {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 58px;
    padding: 8px 16px;
    background: var(--kertas);
    line-height: 1.35;
  }
  button > span {
    display: grid;
  }
  @media (hover: hover) {
    button:hover:not(:disabled) {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .bahaya b,
  .bahaya :global(svg) {
    color: var(--bahaya);
  }
</style>
