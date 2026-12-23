<script lang="ts">
  import type { Snippet } from 'svelte'
  import Pas from '../../komponen/Pas.svelte'

  /** Angka yang sedang diketik, selalu selebar lembarnya, dengan akibatnya di bawah. */
  let { teks, samar = false, children }: { teks: string; samar?: boolean; children?: Snippet } = $props()
</script>

<div class={['hasil', { samar }]}>
  <Pas {teks} maks={0.2} />
  {#if children}<p class="angka">{@render children()}</p>{/if}
</div>

<style>
  .hasil {
    margin: 14px 0 16px;
  }
  p {
    margin-top: 8px;
    font-size: var(--h-nama);
    font-weight: 600;
    line-height: 1.35;
  }
  p :global(.redup) {
    font-weight: 500;
  }
  .samar :global(.pas) {
    color: var(--tinta-redup);
    opacity: 0.72;
  }
</style>
