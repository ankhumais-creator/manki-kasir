<script lang="ts">
  import type { Snippet } from 'svelte'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import Lembar from '../../komponen/Lembar.svelte'

  /** Bertanya sekali lagi sebelum sesuatu yang tidak bisa dikembalikan. Isinya menyebut akibatnya. */
  let { judul, tombol, nonaktif = false, jalankan, tutup, children }: {
    judul: string
    tombol: string
    nonaktif?: boolean
    jalankan: () => Promise<unknown>
    tutup: () => void
    children: Snippet
  } = $props()
  let sibuk = $state(false)
  let salah = $state('')

  async function ya() {
    sibuk = true
    salah = ''
    try {
      await jalankan()
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      sibuk = false
    }
  }
</script>

<Lembar {judul} tutup={() => !sibuk && tutup()}>
  <div class="isi">
    {@render children()}
    {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
  </div>
  {#snippet kaki()}<button type="button" class="ya" disabled={nonaktif || sibuk} onclick={ya}>{tombol}</button>{/snippet}
</Lembar>

<style>
  .isi {
    display: grid;
    gap: 14px;
    line-height: 1.45;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  .ya {
    width: 100%;
    min-height: 60px;
    padding: 8px 16px;
    background: var(--bahaya);
    color: var(--latar);
    border-radius: var(--sudut);
    font: 780 1.1875rem / 1.15 var(--lebar);
    font-stretch: 100%;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .ya:disabled {
    background: var(--mati);
    color: var(--mati-tinta);
  }
</style>
