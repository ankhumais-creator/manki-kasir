<script lang="ts">
  import type { Snippet } from 'svelte'
  /** Keadaan kosong: apa yang belum ada, dan langkah berikutnya. */
  let { judul, ket, children }: { judul: string; ket?: string; children?: Snippet } = $props()
</script>

<div>
  <p class="kelompok">{judul}</p>
  {#if ket}<p class="redup">{ket}</p>{/if}
  {@render children?.()}
</div>

<style>
  div {
    display: grid;
    gap: var(--j3);
    justify-items: start;
    max-width: 400px;
    padding: var(--j5) 0;
  }
</style>
