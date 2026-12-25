<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, namaItem } from '../../aplikasi/kasir.svelte.ts'
  import { cekSeri } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import { selisihHari, tulisTanggal } from '../../inti/jam.ts'
  import type { Seri } from '../../inti/jenis.ts'
  import { angka } from '../../inti/uang.ts'
  import Cari from '../../komponen/Cari.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Riwayat satu unit menurut nomor serinya: dijual kapan, ke siapa, dan masih bergaransi atau tidak. */
  let { kode }: { kode: string } = $props()
  // svelte-ignore state_referenced_locally
  let cari = $state(kode)
  let s = $state.raw<Seri | undefined | null>(null)

  const cek = async () => (s = cari.trim() ? await cekSeri(cari) : null)
  void cek()

  const barang = $derived(s && namaItem({ id: s.sku.split(':')[0], varian: s.sku.split(':')[1], jumlah: 0, pilihan: [], tambah: 0 }))
  const sisa = $derived(s?.garansi ? selisihHari(data.tgl, s.garansi) : 0)
  const cabang = $derived(s && s.cabang !== data.lokal.cabang ? (data.setelan.cabang.find((c) => c.id === s!.cabang)?.nama ?? t('cabang lain', 'another branch')) : '')
  const keadaan = $derived(
    !s ? ''
    : s.keadaan === 'ada' ? (cabang ? t(`Masih ada di ${cabang}`, `Still at ${cabang}`) : t('Masih ada di toko', 'Still in the shop'))
    : s.keadaan === 'keluar' ? t('Sudah dikeluarkan dari stok', 'Removed from stock')
    : !s.garansi ? t('Sudah terjual, tanpa garansi', 'Sold, no warranty')
    : sisa >= 0 ? t('Masih bergaransi', 'Under warranty') : t('Garansinya sudah habis', 'Warranty expired'),
  )
  const rincian = $derived(
    s
      ? ([
          [t('Nomor seri', 'Serial number'), s.kode],
          s.keadaan === 'terjual' && [t('Terjual', 'Sold'), tulisTanggal(s.tgl)],
          s.nomor && [t('Struk', 'Receipt'), s.nomor],
          s.pelanggan && [t('Pembeli', 'Buyer'), data.pelanggannya(s.pelanggan)?.nama ?? ''],
          s.garansi && [t('Garansi sampai', 'Warranty until'), `${tulisTanggal(s.garansi)}${sisa >= 0 ? t(`, ${angka(sisa)} hari lagi`, `, ${angka(sisa)} ${sisa === 1 ? 'day' : 'days'} left`) : ''}`],
          cabang && [t('Cabang', 'Branch'), cabang],
        ].filter(Boolean) as [string, string][])
      : [],
  )
</script>

<Lembar judul={t('Cek nomor seri', 'Check serial number')} tutup={() => (kasir.lembar = null)}>
  <div class="cari">
    <Cari bind:nilai={cari} label={t('Scan atau ketik nomornya', 'Scan or type the number')} onenter={() => void cek()} />
    <Tombol nonaktif={!cari.trim()} onklik={() => void cek()}>{t('Cek', 'Check')}</Tombol>
  </div>
  {#if s}
    <p class="barang">{barang}</p>
    <p class={['keadaan', { habis: s.keadaan !== 'ada' && sisa < 0 }]}>{keadaan}</p>
    <dl class="angka">{#each rincian as [nama, isi] (nama)}<div><dt>{nama}</dt><dd>{isi}</dd></div>{/each}</dl>
  {:else if s === undefined}
    <p class="redup">{t('Nomor ini belum pernah dicatat di toko ini. Cek lagi ketikannya.', 'This number hasn’t been recorded in this shop. Check what you typed.')}</p>
  {/if}
  {#snippet kaki()}
    {#if s?.jual}<Tombol ragam="aksi" besar onklik={() => s?.jual && kasir.bukaStruk(s.jual)}>{t('Buka struknya', 'Open receipt')}</Tombol>{/if}
  {/snippet}
</Lembar>

<style>
  .cari {
    display: flex;
    gap: 8px;
    margin-bottom: 16px;
  }
  .cari :global(button) {
    min-height: 48px;
  }
  .barang {
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .keadaan {
    margin: 2px 0 14px;
    font: 780 1.75rem / 1.1 var(--lebar);
    font-stretch: 92%;
    color: var(--baik);
  }
  .habis {
    color: var(--bahaya);
  }
  dl div {
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    gap: 12px;
    padding: 6px 0;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 550;
    overflow-wrap: anywhere;
  }
</style>
