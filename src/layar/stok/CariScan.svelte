<script lang="ts">
  import Cari from '../../komponen/Cari.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { adaKamera } from '../../perangkat/kamera.ts'
  import Kamera from '../barang/Kamera.svelte'

  /** Isian cari dengan tombol kamera di sebelahnya. `scan` mengembalikan tulisan untuk hasil tiap barcode. */
  let { nilai = $bindable(''), label, onenter, scan }: {
    nilai: string
    label: string
    onenter?: () => void
    scan: (kode: string) => string
  } = $props()
  let kamera = $state(false)
</script>

<div class="alat">
  <Cari bind:nilai {label} {onenter} />
  {#if adaKamera()}
    <button type="button" aria-label={t('Scan barcode dengan kamera', 'Scan barcode with camera')} onclick={() => (kamera = true)}><Ikon nama="camera" ukuran={22} /></button>
  {/if}
</div>
{#if kamera}<Kamera tutup={() => (kamera = false)} dapat={scan} />{/if}

<style>
  .alat {
    display: flex;
    gap: 10px;
    padding: 4px var(--tepi) 8px;
    flex: none;
  }
  .alat > button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    flex: none;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
</style>
