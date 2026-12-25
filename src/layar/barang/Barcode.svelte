<script lang="ts">
  import { onDestroy } from 'svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { adaKamera } from '../../perangkat/kamera.ts'
  import Kamera from './Kamera.svelte'
  import { ambilPemakaiKode } from './kode.ts'

  /** Barcode milik satu barang, satuan, atau varian: diketik, dari alat scan, atau kamera. */
  let { kode = $bindable() }: { kode: string[] } = $props()

  const id = $props.id()
  const { periksa, arahkan } = ambilPemakaiKode()
  let teks = $state('')
  let salah = $state('')
  let kamera = $state(false)
  let aktif = false
  onDestroy(() => aktif && arahkan(null))

  export function tambah(mentah: string): boolean {
    const k = mentah.trim()
    salah = kode.includes(k) ? '' : (periksa(k) ?? '')
    if (salah) return false
    if (k && !kode.includes(k)) kode.push(k)
    teks = ''
    return true
  }
  const ketikan = () => teks.trim() && tambah(teks)
</script>

<div class={['isian', { salah }]} onfocusin={() => ((aktif = true), arahkan(tambah))}>
  <label for={id}>Barcode</label>
  {#if kode.length}
    <ul>
      {#each kode as k, i (k)}
        <li>
          <span class="angka">{k}</span>
          <button type="button" aria-label={t(`Hapus barcode ${k}`, `Remove barcode ${k}`)} onclick={() => kode.splice(i, 1)}><Ikon nama="x" ukuran={16} /></button>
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
      placeholder={kode.length ? t('Tambah yang lain', 'Add another') : t('Ketik atau scan', 'Type or scan')}
      autocomplete="off"
      maxlength="48"
      aria-describedby="{id}-ket"
      aria-invalid={!!salah}
      oninput={() => (salah = '')}
      onkeydown={(e) => {
        if (e.key !== 'Enter' || !teks.trim()) return
        e.preventDefault()
        ketikan()
      }}
      onblur={ketikan}
    />
    {#if adaKamera()}
      <button type="button" aria-label={t('Scan barcode dengan kamera', 'Scan barcode with camera')} onclick={() => (kamera = true)}><Ikon nama="camera" /></button>
    {/if}
  </span>
  {#if salah}<p id="{id}-ket" role="alert">{salah}</p>{/if}
</div>

{#if kamera}
  <Kamera
    tutup={() => (kamera = false)}
    dapat={(k) => {
      if (!tambah(k)) return salah
      kamera = false
      return k
    }}
  />
{/if}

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
    padding-left: 14px;
    background: var(--kertas);
    border-radius: var(--sudut);
    box-shadow: inset 0 0 0 1px var(--garis);
  }
  .kotak > :global(svg) {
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
  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sela);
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
  p {
    font-size: var(--h-catatan);
    font-weight: 600;
    color: var(--bahaya);
  }
</style>
