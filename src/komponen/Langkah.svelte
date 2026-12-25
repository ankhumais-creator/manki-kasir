<script lang="ts">
  import Ikon from './Ikon.svelte'
  import { t } from '../inti/bahasa.ts'

  /** Angka kecil yang cukup ditambah dan dikurangi. */
  let { nilai, tulis = String(nilai), min = 0, maks = Infinity, langkah = 1, label, onubah }: {
    nilai: number
    /** Cara menulis angkanya, kalau bukan angka biasa. */
    tulis?: string
    min?: number
    maks?: number
    langkah?: number
    label: string
    onubah: (nilai: number) => void
  } = $props()
</script>

<span class="langkah" role="group" aria-label={label}>
  <button type="button" aria-label={t(`Kurangi ${label}`, `Decrease ${label}`)} disabled={nilai <= min} onclick={() => onubah(Math.max(min, nilai - langkah))}><Ikon nama="minus" /></button>
  <output class={['angka', { redup: nilai <= min }]}>{tulis}</output>
  <button type="button" aria-label={t(`Tambah ${label}`, `Increase ${label}`)} disabled={nilai >= maks} onclick={() => onubah(Math.min(maks, nilai + langkah))}><Ikon nama="plus" /></button>
</span>

<style>
  .langkah {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: none;
  }
  button {
    display: grid;
    place-items: center;
    width: 46px;
    height: 44px;
    border-radius: var(--sudut);
    background: var(--kertas-redup);
  }
  button:disabled {
    opacity: 0.4;
  }
  button:not(:disabled):active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  output {
    min-width: 44px;
    padding: 0 4px;
    text-align: center;
    font: 780 1.25rem / 1 var(--lebar);
    font-stretch: 90%;
  }
</style>
