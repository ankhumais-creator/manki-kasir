<script module lang="ts">
  interface Terbuka {
    tutup: () => void
  }
  /** Semua lembar yang sedang terbuka, yang teratas di ujung. */
  let tumpukan = $state.raw<Terbuka[]>([])
  export const adaLembar = () => tumpukan.length > 0
  /** Tombol kembali Android: menutup lembar teratas. false kalau tidak ada yang terbuka. */
  export function tutupTeratas(): boolean {
    const atas = tumpukan.at(-1)
    atas?.tutup()
    return !!atas
  }
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { t } from '../inti/bahasa.ts'
  import { geser } from '../rupa/gerak.ts'
  import Ikon from './Ikon.svelte'
  import Pesan from './Pesan.svelte'

  /** HP: naik dari bawah. Layar lebar: laci di sebelah lempeng, jadi uang tetap terlihat. */
  let {
    judul,
    tutup,
    children,
    kaki,
    tekan,
    badan = $bindable(),
  }: {
    judul: string
    tutup: () => void
    children: Snippet
    kaki?: Snippet
    /** Papan ketik, hanya diteruskan ke lembar teratas. */
    tekan?: (e: KeyboardEvent) => void
    /** Elemen isinya yang bergulir, untuk daftar `Maya` di dalam lembar. */
    badan?: HTMLElement
  } = $props()

  let dialog: HTMLDialogElement
  const lebar = innerWidth >= 760
  const aku: Terbuka = { tutup: () => tutup() }
  const teratas = $derived(tumpukan.at(-1) === aku)
  const lahir = performance.now()
  let keluar = false
  const lepas = () => (tumpukan = tumpukan.filter((x) => x !== aku))

  /** Panah berpindah antar tombol di isi lembar, jadi pilihan bisa diambil tanpa tetikus. */
  function papan(e: KeyboardEvent) {
    // Enter yang membuka lembar ini masih merambat ke sini; jangan sampai langsung menyimpannya.
    if (!teratas || e.timeStamp < lahir) return
    const arah = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!arah) return tekan?.(e)
    if ((e.target as Element).matches('input, textarea, select')) return
    const tombol = [...(badan?.querySelectorAll<HTMLElement>('button:not(:disabled), input') ?? [])]
    const i = tombol.indexOf(document.activeElement as HTMLElement)
    tombol[i < 0 && arah < 0 ? tombol.length - 1 : (i + arah + tombol.length) % tombol.length]?.focus()
    e.preventDefault()
  }

  onMount(() => {
    tumpukan = [...tumpukan, aku]
    dialog.showModal()
    // Fokus di lembarnya, bukan di tombol tutup, supaya angka bisa langsung diketik.
    dialog.focus()
    return lepas
  })
</script>

<svelte:window onkeydown={papan} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  aria-label={judul}
  tabindex="-1"
  oncancel={(e) => (e.preventDefault(), tutup())}
  onclose={() => !keluar && tutup()}
  onclick={(e) => e.target === dialog && tutup()}
  in:geser|global={lebar ? { x: 48 } : { y: 64 }}
  out:geser|global={{ y: lebar ? 0 : 64, x: lebar ? 48 : 0, duration: 140 }}
  onoutrostart={() => {
    keluar = true
    lepas()
    dialog.close()
  }}
>
  <div class="dalam">
    <header>
      <h2>{judul}</h2>
      <button type="button" onclick={tutup} aria-label={t('Tutup', 'Close')}><Ikon nama="x" /></button>
    </header>
    <div class="badan gulir" bind:this={badan}>{@render children()}</div>
    <div class="bawah">
      {#if teratas}<div class="kabar"><Pesan /></div>{/if}
      {#if kaki}<footer>{@render kaki()}</footer>{/if}
    </div>
  </div>
</dialog>

<style>
  dialog {
    position: fixed;
    inset: auto 0 0;
    display: flex;
    width: 100%;
    max-width: none;
    max-height: min(96%, 760px);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 16px 16px 0 0;
    background: var(--latar);
    color: var(--tinta);
    overflow: hidden;
    z-index: 40;
    outline: none;
  }
  dialog::backdrop {
    background: var(--tirai);
  }
  .dalam {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 8px 4px var(--tepi);
  }
  h2 {
    min-width: 0;
    font: 780 1.3125rem / 1.1 var(--lebar);
    font-stretch: 96%;
    overflow-wrap: anywhere;
  }
  header button {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
  }
  .badan {
    flex: 1;
    min-height: 0;
    padding: 8px var(--tepi) 20px;
  }
  .bawah {
    position: relative;
    flex: none;
  }
  .kabar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(100% + 8px);
    z-index: 2;
    pointer-events: none;
  }
  footer {
    padding: 12px var(--tepi) max(16px, env(safe-area-inset-bottom));
  }
  @media (min-width: 760px) {
    dialog {
      inset: 0 var(--lempeng-lebar) 0 auto;
      width: 420px;
      height: 100%;
      max-height: none;
      border-radius: 16px 0 0 16px;
    }
    header {
      padding-top: 18px;
    }
    footer {
      padding-bottom: 24px;
    }
  }
</style>
