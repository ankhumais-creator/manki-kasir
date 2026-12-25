<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import type { Harian } from '../../inti/jenis.ts'
  import { biaya, labaBersih, labaKotor, omzet, pajakBersih } from '../../inti/laporan.ts'
  import { KATEGORI_KAS } from '../../inti/modul.ts'
  import { rp } from '../../inti/uang.ts'

  /** Dari harga barang sampai laba, urut seperti hitungannya. */
  let { h, laba }: { h: Harian; laba: boolean } = $props()

  const batal = $derived(Object.values(h.kasir).reduce((t, k) => t + k.nilaiBatal, 0))
  /** Pajak yang ditambahkan di atas harga; yang sudah termasuk tidak menambah total. */
  const pajakTambah = $derived(h.total - (h.kotor - h.potongan + h.layanan + h.bulat))

  /** Nama, nilai, dan apakah ini hasil hitungan. */
  const baris = $derived(
    ([
      [t('Harga barang', 'Item prices'), h.kotor],
      [t('Potongan', 'Discounts'), -h.potongan],
      [t('Biaya layanan', 'Service charge'), h.layanan],
      [t('Pajak ditambahkan', 'Tax added'), pajakTambah],
      [t('Pembulatan', 'Rounding'), h.bulat],
      // Tanpa retur, penjualan dan omzet angkanya sama.
      ...(h.nilaiRetur ? [[t('Penjualan', 'Sales'), h.total, true]] : []),
      [`${t('Retur', 'Returns')}${h.retur ? ` (${h.retur})` : ''}`, batal - h.nilaiRetur],
      [`${t('Dibatalkan', 'Voided')}${h.batal ? ` (${h.batal})` : ''}`, -batal],
      [t('Omzet', 'Revenue'), omzet(h), true],
      [t('Pajak terkumpul', 'Tax collected'), -pajakBersih(h)],
      ...(laba ? [[t('Modal barang', 'Item cost'), h.modalRetur - h.modal], [t('Laba kotor', 'Gross profit'), labaKotor(h), true]] : []),
      ...(laba && labaBersih(h) !== labaKotor(h)
        ? [[t('Barang rusak dan hilang', 'Damaged and lost items'), -h.susut], ...biaya(h).map(([k, n]) => [KATEGORI_KAS[k].nama, -n]), [t('Laba bersih', 'Net profit'), labaBersih(h), true]]
        : []),
    ] as [string, number, boolean?][]).filter(([, n, hasil]) => n || hasil),
  )
</script>

<dl class="angka">
  {#each baris as [nama, nilai, hasil] (nama)}
    <div class={{ hasil }}><dt>{nama}</dt><dd>{rp(nilai)}</dd></div>
  {/each}
</dl>

<style>
  div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 5px 0;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 550;
  }
  .hasil {
    margin-bottom: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--garis);
  }
  .hasil dt,
  .hasil dd {
    color: var(--tinta);
    font-weight: 700;
  }
</style>
