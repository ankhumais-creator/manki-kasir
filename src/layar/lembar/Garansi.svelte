<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, namaItem } from '../../aplikasi/kasir.svelte.ts'
  import { cekSeri } from '../../aplikasi/usaha.ts'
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
  const cabang = $derived(s && s.cabang !== data.lokal.cabang ? (data.setelan.cabang.find((c) => c.id === s!.cabang)?.nama ?? 'cabang lain') : '')
  const keadaan = $derived(
    !s ? ''
    : s.keadaan === 'ada' ? (cabang ? `Masih ada di ${cabang}` : 'Masih ada di toko')
    : s.keadaan === 'keluar' ? 'Sudah dikeluarkan dari stok'
    : !s.garansi ? 'Sudah terjual, tanpa garansi'
    : sisa >= 0 ? 'Masih bergaransi' : 'Garansinya sudah habis',
  )
  const rincian = $derived(
    s
      ? ([
          ['Nomor seri', s.kode],
          s.keadaan === 'terjual' && ['Terjual', tulisTanggal(s.tgl)],
          s.nomor && ['Struk', s.nomor],
          s.pelanggan && ['Pembeli', data.pelanggannya(s.pelanggan)?.nama ?? ''],
          s.garansi && ['Garansi sampai', `${tulisTanggal(s.garansi)}${sisa >= 0 ? `, ${angka(sisa)} hari lagi` : ''}`],
          cabang && ['Cabang', cabang],
        ].filter(Boolean) as [string, string][])
      : [],
  )
</script>

<Lembar judul="Cek nomor seri" tutup={() => (kasir.lembar = null)}>
  <div class="cari">
    <Cari bind:nilai={cari} label="Scan atau ketik nomornya" onenter={() => void cek()} />
    <Tombol nonaktif={!cari.trim()} onklik={() => void cek()}>Cek</Tombol>
  </div>
  {#if s}
    <p class="barang">{barang}</p>
    <p class={['keadaan', { habis: s.keadaan !== 'ada' && sisa < 0 }]}>{keadaan}</p>
    <dl class="angka">{#each rincian as [nama, isi] (nama)}<div><dt>{nama}</dt><dd>{isi}</dd></div>{/each}</dl>
  {:else if s === undefined}
    <p class="redup">Nomor ini belum pernah dicatat di toko ini. Periksa lagi ketikannya.</p>
  {/if}
  {#snippet kaki()}
    {#if s?.jual}<Tombol ragam="aksi" besar onklik={() => s?.jual && kasir.bukaStruk(s.jual)}>Buka struknya</Tombol>{/if}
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
