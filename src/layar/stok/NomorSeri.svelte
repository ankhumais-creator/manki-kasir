<script lang="ts">
  import { onMount } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { kodeSeri } from '../../aplikasi/kasir.svelte.ts'
  import { cekSeri } from '../../aplikasi/usaha.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import { arahkanSeri, lepasSeri } from './seri.ts'

  /** Nomor seri barang yang masuk: discan atau diketik satu per satu, atau ditempel sekaligus dari daftar. */
  let { nomor = $bindable(), semua = [], bermasalah = $bindable(0), selesai }: {
    nomor: string[]
    /** Nomor di baris lain, supaya yang tertulis dua kali ketahuan. */
    semua?: string[]
    /** Banyaknya nomor yang masih tercatat ada di stok. */
    bermasalah?: number
    /** Enter selagi isiannya kosong. */
    selesai?: () => void
  } = $props()

  const id = $props.id()
  let teks = $state('')
  let salah = $state('')

  const diStok = new SvelteSet<string>()
  const diperiksa = new Set<string>()
  $effect(() => {
    for (const k of nomor) {
      if (diperiksa.has(k)) continue
      diperiksa.add(k)
      void cekSeri(k).then((s) => s?.keadaan === 'ada' && diStok.add(k))
    }
  })
  const masihAda = $derived(nomor.filter((k) => diStok.has(k)))
  $effect(() => {
    bermasalah = masihAda.length
  })

  /** false kalau ada yang sudah tertulis. */
  function tambah(mentah: string): boolean {
    const baru = [...new Set(mentah.split(/[\n\r\t,;]+/).map(kodeSeri).filter(Boolean))]
    const ada = baru.filter((k) => nomor.includes(k) || semua.includes(k))
    if (ada.length < baru.length) nomor = [...nomor, ...baru.filter((k) => !ada.includes(k))]
    salah = ada.length ? t(`${ada.join(', ')} sudah ada di daftar ini.`, `${ada.join(', ')} ${ada.length === 1 ? 'is' : 'are'} already on this list.`) : ''
    teks = ''
    return !ada.length
  }
  const scan = (kode: string) => (bunyi(tambah(kode)), salah || t(`${kodeSeri(kode)} masuk, sudah ${nomor.length} nomor.`, `${kodeSeri(kode)} added, ${nomor.length} ${nomor.length === 1 ? 'serial' : 'serials'} so far.`))
  onMount(() => {
    arahkanSeri(scan)
    return () => lepasSeri(scan)
  })

  function tempel(e: ClipboardEvent) {
    const isi = e.clipboardData?.getData('text').trim() ?? ''
    if (!/[\n\r\t,;]/.test(isi)) return
    e.preventDefault()
    tambah(isi)
  }
  function tekan(e: KeyboardEvent) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (teks.trim()) tambah(teks)
    else selesai?.()
  }
</script>

<div class={['isian', { salah }]} onfocusin={() => arahkanSeri(scan)} data-seri>
  <label for={id}>{nomor.length ? t(`Nomor seri, ${nomor.length} unit`, `Serial numbers, ${nomor.length} ${nomor.length === 1 ? 'unit' : 'units'}`) : t('Nomor seri', 'Serial numbers')}</label>
  {#if nomor.length}
    <ul class="gulir">
      {#each nomor as k (k)}
        <li class={{ dobel: diStok.has(k) }}>
          <span class="angka">{k}</span>
          <button type="button" aria-label={t(`Hapus nomor ${k}`, `Remove serial ${k}`)} onclick={() => (nomor = nomor.filter((x) => x !== k))}><Ikon nama="x" ukuran={16} /></button>
        </li>
      {/each}
    </ul>
  {/if}
  <span class="kotak">
    <Ikon nama="barcode" />
    <input
      {id}
      class="angka"
      bind:value={teks}
      placeholder={nomor.length ? t('Nomor berikutnya', 'Next serial') : t('Scan, ketik, atau tempel daftarnya', 'Scan, type, or paste a list')}
      autocomplete="off"
      autocapitalize="characters"
      aria-describedby="{id}-ket"
      aria-invalid={!!salah || masihAda.length > 0}
      oninput={() => (salah = '')}
      onpaste={tempel}
      onkeydown={tekan}
      onblur={() => teks.trim() && tambah(teks)}
    />
  </span>
  {#if salah || masihAda.length}
    <p id="{id}-ket" role="alert">{salah ||
        t(
          `${masihAda.join(', ')} masih tercatat ada di stok. Cek lagi nomornya, atau hapus dari daftar.`,
          `${masihAda.join(', ')} ${masihAda.length === 1 ? 'is' : 'are'} still listed in stock. Check the ${masihAda.length === 1 ? 'number' : 'numbers'}, or remove ${masihAda.length === 1 ? 'it' : 'them'} from this list.`,
        )}</p>
  {/if}
</div>

<style>
  .isian {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 5px;
    min-width: 0;
  }
  label {
    font-weight: 600;
  }
  .kotak {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px;
    background: var(--kertas);
    border-radius: var(--sudut);
    box-shadow: inset 0 0 0 1px var(--garis);
  }
  .kotak > :global(svg) {
    flex: none;
    color: var(--tinta-redup);
  }
  .kotak:focus-within {
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
  .salah .kotak {
    box-shadow: inset 0 0 0 2px var(--bahaya);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 48px;
    border: 0;
    background: none;
    outline: none;
    font-size: 1rem;
    font-weight: 550;
  }
  input::placeholder {
    color: var(--tinta-redup);
    opacity: 1;
    font-weight: 500;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sela);
    max-height: 238px;
  }
  li {
    display: flex;
    align-items: center;
    max-width: 100%;
    padding-left: 12px;
    background: var(--garis);
    border-radius: var(--sudut);
    font-weight: 600;
  }
  li span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .dobel {
    color: var(--bahaya);
    box-shadow: inset 0 0 0 2px var(--bahaya);
  }
  li button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
  }
  p {
    font-size: var(--h-catatan);
    font-weight: 600;
    color: var(--bahaya);
    overflow-wrap: anywhere;
  }
</style>
