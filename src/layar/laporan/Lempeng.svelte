<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { pukul } from '../../inti/jam.ts'
  import type { Metode } from '../../inti/jenis.ts'
  import { banyakJual, labaBersih, labaKotor, omzet } from '../../inti/laporan.ts'
  import { uangLaci } from '../../inti/proyeksi.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Pas from '../../komponen/Pas.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { tulisRentang, type Isi } from './olah.ts'

  let { isi, laba, seluruh, kini }: {
    isi: Isi
    /** Boleh melihat laba. */
    laba: boolean
    /** Laporan seluruh toko, bukan penjualan sendiri. */
    seluruh: boolean
    /** Waktu sekarang. */
    kini: number
  } = $props()

  const h = $derived(isi.total)
  const uang = $derived(omzet(h))
  const transaksi = $derived(banyakJual(h))
  const buka = $derived([...isi.hari.values()].filter((x) => x.jual).length)
  const hariIni = $derived(isi.rentang.awal === data.tgl)
  const sehari = $derived(isi.rentang.awal === isi.rentang.akhir)
  const cara = $derived((Object.entries(h.bayar) as [Metode, number][]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]))

  const pokok = $derived(
    [
      laba && [t('Laba kotor', 'Gross profit'), rp(labaKotor(h))],
      laba && labaBersih(h) !== labaKotor(h) && [t('Laba bersih', 'Net profit'), rp(labaBersih(h))],
      [t('Transaksi', 'Transactions'), angka(transaksi)],
      [t('Rata-rata belanja', 'Average sale'), rp(transaksi ? uang / transaksi : 0)],
      !sehari && [t('Rata-rata per hari buka', 'Average per open day'), rp(buka ? uang / buka : 0)],
      hariIni && seluruh && data.shift && [t('Uang di laci', 'In the drawer'), rp(uangLaci(data.shift))],
    ].filter((x): x is [string, string] => !!x),
  )
</script>

<aside class="lempeng" aria-label={t('Uang', 'Money')}>
  <p class="waktu">
    {tulisRentang(isi.rentang, data.tgl)}
    <span>{hariIni ? t(`sampai ${pukul(kini)}`, `as of ${pukul(kini)}`) : sehari ? '' : t(`${buka} hari buka`, `${buka} open ${buka === 1 ? 'day' : 'days'}`)}</span>
  </p>
  <div>
    <p class="label">{seluruh ? t('Omzet', 'Revenue') : t('Penjualanmu', 'Your sales')}</p>
    <div class="besar"><Pas teks={rp(uang)} maks={0.2} /></div>
  </div>

  <dl class="pokok angka">
    {#each pokok as [nama, nilai] (nama)}<div><dt>{nama}</dt><dd>{nilai}</dd></div>{/each}
  </dl>

  {#if cara.length}
    <div class="cara">
      <h2>{t('Cara bayar', 'Payment methods')}</h2>
      <ul class="angka">
        {#each cara as [metode, nilai] (metode)}
          {const bagian = $derived(uang > 0 ? Math.min(1, Math.max(0, nilai / uang)) : 0)}
          <li>
            <span>{NAMA_METODE[metode]}</span>
            <span>{rp(nilai)}</span>
            <span class="persen">{Math.round(bagian * 100)}%</span>
            <i><s style:transform="scaleX({bagian})"></s></i>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if hariIni && data.punya('shift')}
    <div class="tutup">
      <Tombol ragam="aksi" besar onklik={() => (kasir.lembar = { jenis: data.shift ? 'tutupshift' : 'bukashift' })}>
        {data.shift ? t('Tutup shift', 'Close shift') : t('Buka shift', 'Open shift')}
      </Tombol>
    </div>
  {/if}
</aside>

<style>
  .lempeng {
    display: grid;
    gap: var(--j5);
    padding: var(--j4) var(--tepi) var(--j5);
    background: var(--lempeng);
    color: var(--lempeng-tinta);
    border-bottom: 1px solid var(--garis);
    flex: none;
  }
  .lempeng :global(:focus-visible) {
    outline-color: var(--aksi);
  }
  .label,
  .waktu,
  dt,
  h2,
  .persen {
    color: var(--lempeng-redup);
  }
  .waktu {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: -10px;
    font-weight: 600;
  }
  .waktu span {
    white-space: nowrap;
  }
  .besar {
    margin-top: 2px;
  }
  .pokok {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 20px;
  }
  dt,
  h2 {
    font-size: var(--h-catatan);
  }
  dd {
    font-size: var(--h-kelompok);
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  h2 {
    margin-bottom: 6px;
  }
  ul {
    display: grid;
    gap: 9px;
  }
  li {
    display: grid;
    grid-template-columns: 1fr auto 44px;
    gap: 5px 8px;
    font-weight: 600;
  }
  .persen {
    text-align: right;
    font-weight: 500;
  }
  i {
    grid-column: 1 / -1;
    height: 6px;
    border-radius: 3px;
    background: var(--lempeng-garis);
    overflow: hidden;
  }
  s {
    display: block;
    height: 100%;
    background: var(--aksi);
    transform-origin: 0 0;
  }

  @media (min-width: 760px) {
    .lempeng {
      display: flex;
      flex-direction: column;
      padding: 20px 18px 18px;
      border-bottom: 0;
      border-left: 1px solid var(--garis);
      overflow-y: auto;
    }
    /* Rincian menumpuk dari bawah, omzet tetap tepat di atas tombol seperti di Jual. */
    .waktu {
      order: -3;
      margin-bottom: auto;
    }
    .cara {
      order: -2;
    }
    .pokok {
      order: -1;
    }
    .tutup {
      margin-top: -10px;
    }
  }
  @media (min-width: 1100px) {
    .lempeng {
      padding: 26px 24px 24px;
      gap: 28px;
    }
    h2,
    dt {
      font-size: var(--h-isi);
    }
    .tutup {
      margin-top: -18px;
    }
  }
</style>
