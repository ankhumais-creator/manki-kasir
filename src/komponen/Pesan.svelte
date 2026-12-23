<script lang="ts">
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { geser } from '../rupa/gerak.ts'

  /** Kabar singkat. Dipasang App, atau lembar teratas selama ada lembar terbuka, supaya tidak pernah tertutup. */
</script>

<div class="pesan" role="status">
  {#if kasir.pesan}
    {#key kasir.pesan}
      <div class="isi" in:geser={{ y: 16 }}>
        <span>{kasir.pesan.teks}</span>
        {#if kasir.pesan.aksi}
          <button
            type="button"
            onclick={() => {
              const aksi = kasir.pesan?.aksi
              kasir.pesan = null
              aksi?.()
            }}>{kasir.pesan.tombol}</button
          >
        {/if}
      </div>
    {/key}
  {/if}
</div>

<style>
  .pesan {
    display: grid;
    justify-items: center;
    padding: 0 var(--tepi);
    pointer-events: none;
  }
  .isi {
    display: flex;
    align-items: center;
    min-height: 48px;
    padding: 6px 18px;
    background: var(--tinta);
    color: var(--latar);
    border-radius: var(--sudut);
    font-weight: 600;
    line-height: 1.35;
    pointer-events: auto;
  }
  button {
    min-height: 48px;
    margin: -6px -18px -6px 4px;
    padding: 0 18px;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  button:focus-visible {
    outline-color: var(--aksi);
    outline-offset: -4px;
  }
</style>
