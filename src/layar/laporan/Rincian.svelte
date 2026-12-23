<script lang="ts">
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
      ['Harga barang', h.kotor],
      ['Potongan', -h.potongan],
      ['Biaya layanan', h.layanan],
      ['Pajak ditambahkan', pajakTambah],
      ['Pembulatan', h.bulat],
      // Tanpa retur, penjualan dan omzet angkanya sama.
      ...(h.nilaiRetur ? [['Penjualan', h.total, true]] : []),
      [`Retur${h.retur ? ` (${h.retur})` : ''}`, batal - h.nilaiRetur],
      [`Dibatalkan${h.batal ? ` (${h.batal})` : ''}`, -batal],
      ['Omzet', omzet(h), true],
      ['Pajak terkumpul', -pajakBersih(h)],
      ...(laba ? [['Modal barang', h.modalRetur - h.modal], ['Laba kotor', labaKotor(h), true]] : []),
      ...(laba && labaBersih(h) !== labaKotor(h)
        ? [['Barang rusak dan hilang', -h.susut], ...biaya(h).map(([k, n]) => [KATEGORI_KAS[k].nama, -n]), ['Laba bersih', labaBersih(h), true]]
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
