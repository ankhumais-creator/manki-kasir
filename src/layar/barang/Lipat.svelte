<script lang="ts">
  import type { Snippet } from 'svelte'
  import Ikon from '../../komponen/Ikon.svelte'

  /** Bagian isian yang jarang dipakai: terlipat, dengan ringkasan isinya. */
  let { judul, ringkas, buka = $bindable(false), children }: {
    judul: string
    ringkas: string
    buka?: boolean
    children: Snippet
  } = $props()
  const id = $props.id()
</script>

<section>
  <h3>
    <button type="button" aria-expanded={buka} aria-controls={id} onclick={() => (buka = !buka)}>
      <b>{judul}</b>
      <span class="redup potong">{buka ? '' : ringkas}</span>
      <Ikon nama={buka ? 'caret-up' : 'caret-down'} ukuran={16} />
    </button>
  </h3>
  <div {id} hidden={!buka}>{#if buka}<div class="isi">{@render children()}</div>{/if}</div>
</section>

<style>
  section {
    background: var(--kertas);
  }
  button {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 0 14px;
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  b {
    font-weight: 600;
  }
  span {
    text-align: right;
  }
  .isi {
    display: grid;
    gap: 14px;
    padding: 2px 14px 16px;
  }
</style>
