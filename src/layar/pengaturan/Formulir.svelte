<script lang="ts">
  import type { Snippet } from 'svelte'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Isian pendek dengan satu tombol. Enter juga menyimpan, dan kesalahannya tertulis di atas tombolnya. */
  let { tombol, menunggu = tombol, nonaktif = false, simpan, children }: {
    tombol: string
    /** Tulisan tombolnya selama menyimpan. */
    menunggu?: string
    nonaktif?: boolean
    simpan: () => Promise<unknown>
    children: Snippet
  } = $props()
  let sibuk = $state(false)
  let salah = $state('')
  let formulir: HTMLFormElement

  async function kirim(e: Event) {
    e.preventDefault()
    if (sibuk || nonaktif) return
    sibuk = true
    salah = ''
    try {
      await simpan()
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      sibuk = false
    }
  }
</script>

<form bind:this={formulir} onsubmit={kirim} novalidate>
  {@render children()}
  {#if salah}<p role="alert">{salah}</p>{/if}
  <button type="submit" hidden>{tombol}</button>
  <Tombol ragam="aksi" besar nonaktif={nonaktif || sibuk} onklik={() => formulir.requestSubmit()}>{sibuk ? menunggu : tombol}</Tombol>
</form>

<style>
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  p {
    color: var(--bahaya);
    font-weight: 600;
  }
</style>
