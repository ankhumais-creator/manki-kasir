<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import { rp, denganSatuan } from '../../inti/uang.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import type { BarisLaku } from './olah.ts'

  let { laku, judul, laba, tutup, onpilih }: {
    laku: BarisLaku[]
    /** Rentangnya, misalnya "Selasa, 22 Desember". */
    judul: string
    laba: boolean
    tutup: () => void
    onpilih?: (sku: string) => void
  } = $props()

  type Urut = 'omzet' | 'jumlah' | 'laba'
  let urut = $state<Urut>('omzet')
  const PILIHAN: { id: Urut; teks: string }[] = [
    { id: 'omzet', teks: t('Omzet', 'Revenue') },
    { id: 'jumlah', teks: t('Banyaknya', 'Units') },
    { id: 'laba', teks: t('Laba', 'Profit') },
  ]
  const nilai = (l: BarisLaku) => (urut === 'laba' ? l.omzet - l.modal : l[urut])
  const isi = $derived([...laku].sort((a, b) => nilai(b) - nilai(a)))
  let wadah = $state<HTMLElement>()
</script>

<div class="semua">
  <header>
    <button type="button" aria-label={t('Kembali ke laporan', 'Back to reports')} onclick={tutup}><Ikon nama="arrow-left" ukuran={22} /></button>
    <h2 class="potong">{t(`${laku.length} barang terjual`, `${laku.length} ${laku.length === 1 ? 'item' : 'items'} sold`)}</h2>
    <span class="redup potong">{judul}</span>
  </header>
  <div class="urut"><Segmen label={t('Urutkan menurut', 'Sort by')} pilihan={laba ? PILIHAN : PILIHAN.slice(0, 2)} terpilih={urut} onpilih={(u) => (urut = u)} /></div>
  <div class="isi gulir" bind:this={wadah}>
    <Maya {isi} {wadah} tinggi={62} kunci={(l) => l.sku}>
      {#snippet satu(l)}
        <svelte:element this={onpilih ? 'button' : 'div'} type={onpilih && 'button'} role={onpilih ? undefined : 'listitem'} class="baris" onclick={onpilih && (() => onpilih(l.sku))}>
          <Cip barang={l} sisi={44} />
          <span class="nama">
            <b class="potong">{l.nama}</b>
            <span class="redup potong angka">{denganSatuan(l.jumlah, l.satuan)}</span>
          </span>
          <span class="nama uang angka">
            <b>{rp(l.omzet)}</b>
            {#if laba}<span class="redup">{t(`laba ${rp(l.omzet - l.modal)}`, `profit ${rp(l.omzet - l.modal)}`)}</span>{/if}
          </span>
        </svelte:element>
      {/snippet}
    </Maya>
  </div>
</div>

<style>
  .semua {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  header {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 56px;
    padding: 0 var(--tepi) 0 6px;
  }
  header button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
  }
  h2 {
    font: 780 1.3125rem / 1.15 var(--lebar);
    font-stretch: 96%;
  }
  header span {
    margin-left: 8px;
  }
  .urut {
    max-width: 420px;
    padding: 0 var(--tepi) 10px;
  }
  .isi {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--tepi);
  }
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    height: 100%;
    border-bottom: 1px solid var(--garis);
  }
  @media (hover: hover) {
    button.baris:hover {
      background: var(--kertas-redup);
    }
  }
  .baris:focus-visible {
    outline-offset: -3px;
  }
  .nama {
    display: grid;
    line-height: 1.35;
  }
  .uang {
    justify-items: end;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  @media (max-width: 480px) {
    header span {
      display: none;
    }
  }
</style>
