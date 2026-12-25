<script lang="ts">
  import { simpanBerkas } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import { csvBarang, csvHarian, csvTransaksi } from './ekspor.ts'
  import { tulisRentang, type BarisLaku, type Isi } from './olah.ts'

  let { isi, laku, laba, tutup }: { isi: Isi; laku: BarisLaku[]; laba: boolean; tutup: () => void } = $props()

  const PILIHAN: { nama: string; ket: string; susun: () => File | Promise<File> }[] = [
    { nama: t('Ringkasan per hari', 'Daily summary'), ket: t('Satu baris per hari: omzet, potongan, pajak, cara bayar, kas', 'One row per day: revenue, discounts, tax, payments, cash'), susun: () => csvHarian(isi, laba) },
    { nama: t('Per barang', 'By item'), ket: t('Jumlah terjual dan omzet tiap barang', 'Units sold and revenue per item'), susun: () => csvBarang(isi, laku, laba) },
    { nama: t('Daftar transaksi', 'Transaction list'), ket: t('Tiap struk, retur, dan pembatalan', 'Every receipt, return, and void'), susun: () => csvTransaksi(isi) },
  ]
  let sibuk = $state(false)

  async function simpan(susun: () => File | Promise<File>) {
    sibuk = true
    try {
      await simpanBerkas(await susun())
      tutup()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

<Lembar judul={t('Simpan buat Excel', 'Save for Excel')} {tutup}>
  <p class="redup">{t(`${tulisRentang(isi.rentang, data.tgl)}. File CSV, bisa dibuka di Excel atau Google Sheets.`, `${tulisRentang(isi.rentang, data.tgl)}. CSV files open in Excel or Google Sheets.`)}</p>
  <ul>
    {#each PILIHAN as p (p.nama)}
      <li>
        <button type="button" disabled={sibuk} onclick={() => simpan(p.susun)}>
          <b>{p.nama}</b>
          <span class="redup">{p.ket}</span>
          <Ikon nama="download-simple" />
        </button>
      </li>
    {/each}
  </ul>
</Lembar>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    margin-top: 16px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  button {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0 12px;
    width: 100%;
    min-height: 68px;
    padding: 10px 16px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  span {
    grid-column: 1;
    line-height: 1.35;
  }
  button :global(svg) {
    grid-column: 2;
    grid-row: 1 / 3;
  }
</style>
