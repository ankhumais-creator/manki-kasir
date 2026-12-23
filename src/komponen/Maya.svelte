<script lang="ts" generics="T">
  import type { Snippet } from 'svelte'

  /** Daftar atau mosaik panjang: hanya baris yang terlihat yang dibuat, jadi 10.000 barang tetap ringan. */
  let {
    isi,
    wadah,
    tinggi,
    kolom = 1,
    sela = 0,
    kunci,
    satu,
  }: {
    isi: T[]
    /** Elemen yang digulir. */
    wadah: HTMLElement | undefined
    /** Tinggi satu baris dalam px, tanpa sela. */
    tinggi: number
    kolom?: number
    sela?: number
    kunci: (x: T) => string
    satu: Snippet<[T, number]>
  } = $props()

  let akar = $state<HTMLElement>()
  let atas = $state(0)
  let tampak = $state(1000)
  $effect(() => {
    if (!wadah || !akar) return
    const w = wadah, a = akar
    const baca = () => {
      atas = w.getBoundingClientRect().top - a.getBoundingClientRect().top
      tampak = w.clientHeight
    }
    baca()
    w.addEventListener('scroll', baca, { passive: true })
    const ukur = new ResizeObserver(baca)
    ukur.observe(w)
    return () => {
      w.removeEventListener('scroll', baca)
      ukur.disconnect()
    }
  })

  const langkah = $derived(tinggi + sela)
  const banyak = $derived(Math.ceil(isi.length / kolom))
  const dari = $derived(Math.min(Math.max(0, Math.floor(atas / langkah) - 2), Math.max(0, banyak - 1)))
  const sampai = $derived(Math.min(banyak, Math.ceil((atas + tampak) / langkah) + 2))
  const terlihat = $derived(isi.slice(dari * kolom, Math.max(sampai, dari + 1) * kolom))
</script>

<div bind:this={akar} style:height="{Math.max(0, banyak * langkah - sela)}px">
  <div
    class="terlihat"
    style:transform="translateY({dari * langkah}px)"
    style:grid-template-columns="repeat({kolom}, minmax(0, 1fr))"
    style:grid-auto-rows="{tinggi}px"
    style:gap="{sela}px"
  >
    {#each terlihat as x, i (kunci(x))}{@render satu(x, dari * kolom + i)}{/each}
  </div>
</div>

<style>
  .terlihat {
    display: grid;
    will-change: transform;
  }
</style>
