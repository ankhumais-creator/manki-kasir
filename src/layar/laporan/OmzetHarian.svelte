<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Batang from '../../komponen/Batang.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import { perWaktu, satuanWaktu, type Isi } from './olah.ts'

  /** Omzet sepanjang rentang. Sebagai daftar, tiap barisnya membuka laporan hari itu. */
  let { isi, kini, onbuka }: { isi: Isi; kini: string; onbuka: (awal: string, akhir: string) => void } = $props()

  const batang = $derived(perWaktu(isi, kini))
  const per = $derived(satuanWaktu(isi.rentang))
  const judul = $derived(t(`Omzet per ${per}`, `Revenue by ${{ hari: 'day', minggu: 'week', bulan: 'month' }[per]}`))
  let tabel = $state(false)
</script>

<section>
  <header>
    <h2 class="kelompok">{judul}</h2>
    <button type="button" class="ganti" aria-label={tabel ? t('Tampilkan sebagai grafik', 'Show as chart') : t('Tampilkan sebagai daftar', 'Show as list')} onclick={() => (tabel = !tabel)}>
      <Ikon nama={tabel ? 'chart-bar' : 'rows'} ukuran={22} />
    </button>
  </header>
  {#if tabel}
    <ul class="angka">
      {#each [...batang].reverse() as b (b.kunci)}
        <li>
          <button type="button" onclick={() => onbuka(b.awal, b.akhir)}>
            <span>{b.ket[0]}</span>
            <span class="redup">{t(`${angka(b.jual)} transaksi`, `${angka(b.jual)} ${b.jual === 1 ? 'transaction' : 'transactions'}`)}</span>
            <b>{rp(b.nilai ?? 0)}</b>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <Batang isi={batang} label={judul} />
  {/if}
</section>

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
  }
  .ganti {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--sudut);
  }
  li {
    border-top: 1px solid var(--garis);
  }
  li button {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 112px;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 44px;
  }
  li b {
    font-weight: 650;
    text-align: right;
  }
  @media (hover: hover) {
    .ganti:hover,
    li button:hover {
      background: var(--kertas);
    }
  }
  li button:focus-visible {
    outline-offset: -3px;
  }
  @media (max-width: 480px) {
    li button {
      grid-template-columns: minmax(0, 1fr) auto;
      padding: 6px 0;
    }
    li .redup {
      grid-row: 2;
      font-size: var(--h-catatan);
    }
    li b {
      grid-row: 1 / 3;
      grid-column: 2;
    }
  }
</style>
