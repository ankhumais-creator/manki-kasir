<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { bukaWa } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import * as db from '../data/db.ts'
  import { t } from '../inti/bahasa.ts'
  import { kapan } from '../inti/jam.ts'
  import type { Pelanggan, SembarangDokumen } from '../inti/jenis.ts'
  import { angka, rp } from '../inti/uang.ts'
  import Cari from '../komponen/Cari.svelte'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Maya from '../komponen/Maya.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import BayarKasbon from './pelanggan/BayarKasbon.svelte'
  import Lihat from './pelanggan/Lihat.svelte'
  import { teksTagihan } from './pelanggan/tagih.ts'
  import Ubah, { type IsianPelanggan } from './pelanggan/Ubah.svelte'

  let cari = $state('')
  let saring = $state<'' | 'utang' | 'nonaktif'>('')
  /** `ubah`: isiannya yang terbuka. `id` null berarti pelanggan baru. */
  let dibuka = $state.raw<{ id: string | null; ubah?: boolean; sisa?: IsianPelanggan } | null>(null)
  let membayar = $state(false)

  const utangnya = (p: Pelanggan) => data.saldo.get(p.id)?.utang ?? 0
  const berutang = $derived(data.pelanggan.filter((p) => utangnya(p) > 0))
  const nonaktif = $derived(data.pelanggan.filter((p) => p.nonaktif))
  const daftar = $derived.by(() => {
    const kata = cari.trim().toLowerCase()
    const nomor = kata.replace(/\D/g, '')
    // Yang nonaktif tetap terlihat selama masih punya kasbon.
    return (saring === 'utang' ? berutang : saring === 'nonaktif' ? nonaktif : data.pelanggan.filter((p) => !p.nonaktif || utangnya(p) > 0))
      .filter((p) => !kata || [p.nama, p.alamat, p.catatan].some((t) => t?.toLowerCase().includes(kata)) || (nomor.length > 2 && p.telepon?.replace(/\D/g, '').includes(nomor)))
      .map((p) => ({ p, utang: utangnya(p) }))
      .sort((a, b) => Math.max(0, b.utang) - Math.max(0, a.utang) || a.p.nama.localeCompare(b.p.nama, 'id'))
  })

  const kini = $derived(dibuka?.id ? data.pelanggannya(dibuka.id) : undefined)
  const mengubah = $derived(!!dibuka && (dibuka.ubah || !dibuka.id))
  const utang = $derived(kini ? utangnya(kini) : 0)

  /** Semua catatan pelanggan yang terbuka: belanja, bayar kasbon, retur. */
  let dok = $state.raw<SembarangDokumen[]>([])
  $effect(() => {
    void data.denyut
    const id = kini?.id
    if (!id) return void (dok = [])
    let basi = false
    db.milikPelanggan(id).then((d) => !basi && (dok = d), (e) => kasir.kabari(pesanSalah(e)))
    return () => (basi = true)
  })

  function tutup() {
    dibuka = mengubah && dibuka?.id ? { id: dibuka.id } : null
  }
  $effect(() => {
    if (dibuka) return tahanMundur(() => (tutup(), true))
  })

  /** Isian yang ditinggal dibuka lagi, selama layar ini masih tampil. */
  const pulang = (id: string | null, sisa: IsianPelanggan) => (dibuka = { id, ubah: true, sisa })

  function jadikanPembeli() {
    if (!kini) return
    kasir.idPelanggan = kini.id
    kasir.pindah('jual')
    kasir.kabari(t(`${kini.nama} jadi pembelinya`, `Customer set to ${kini.nama}`))
  }
  let wadah = $state<HTMLElement>()
</script>

<DuaBidang judul={kini?.nama ?? t('Pelanggan baru', 'New customer')} terbuka={!!dibuka} {tutup}>
  {#snippet kiri()}
    <Kepala />
    <div class="alat">
      <Cari bind:nilai={cari} label={t('Cari nama atau nomor', 'Search name or number')} onenter={() => daftar[0] && (dibuka = { id: daftar[0].p.id })} />
      <Tombol ikon="user-plus" onklik={() => (dibuka = { id: null })}><span class="hanya-pembaca">{t('Pelanggan baru', 'New customer')}</span><span aria-hidden="true" class="panjang">{t('Pelanggan baru', 'New customer')}</span><span aria-hidden="true" class="pendek">{t('Baru', 'New')}</span></Tombol>
    </div>
    <div class="daftar gulir" bind:this={wadah}>
      {#if data.pelanggan.length}
        <div class="ringkas angka" role="group" aria-label={t('Filter cepat', 'Quick filters')}>
          <span class="redup">{t(`${angka(daftar.length)} pelanggan`, `${angka(daftar.length)} ${daftar.length === 1 ? 'customer' : 'customers'}`)}</span>
          {#if berutang.length || saring === 'utang'}
            <button type="button" class={{ nyala: saring === 'utang' }} aria-pressed={saring === 'utang'} onclick={() => (saring = saring === 'utang' ? '' : 'utang')}>
              {t(`${berutang.length} punya kasbon`, `${berutang.length} with a tab`)}, {rp(berutang.reduce((n, p) => n + utangnya(p), 0))}{#if saring === 'utang'}<Ikon nama="x" ukuran={14} />{/if}
            </button>
          {/if}
          {#if nonaktif.length || saring === 'nonaktif'}
            <button type="button" class={{ nyala: saring === 'nonaktif' }} aria-pressed={saring === 'nonaktif'} onclick={() => (saring = saring === 'nonaktif' ? '' : 'nonaktif')}>
              {t(`${nonaktif.length} nggak aktif`, `${nonaktif.length} inactive`)}{#if saring === 'nonaktif'}<Ikon nama="x" ukuran={14} />{/if}
            </button>
          {/if}
        </div>
      {/if}
      {#if daftar.length}
        <div class="judul baris redup" aria-hidden="true"><span>{t('Nama', 'Name')}</span><span class="lebar">{t('Nomor HP', 'Phone')}</span><span class="lebar kanan">{t('Total belanja', 'Total spent')}</span><span class="lebar kanan">{t('Terakhir datang', 'Last visit')}</span><span class="kanan">{t('Kasbon', 'Tab')}</span></div>
        <Maya isi={daftar} {wadah} tinggi={60} kunci={(d) => d.p.id}>
          {#snippet satu({ p, utang })}
            {const s = $derived(data.saldo.get(p.id))}
            {const lama = $derived(s?.terakhir ? kapan(s.terakhir, data.tgl) : t('belum pernah', 'never'))}
            <button type="button" class={['baris', { pilih: p.id === dibuka?.id }]} aria-pressed={p.id === dibuka?.id} onclick={() => (dibuka = { id: p.id })}>
              <span class="nama">
                <b class="potong">{p.nama}</b>
                <span class="redup potong lebar">{[p.member && 'Member', p.nonaktif && t('Nggak aktif', 'Inactive'), p.alamat].filter(Boolean).join(', ')}</span>
                <span class="redup potong sempit angka">{p.telepon || p.alamat || t('belum ada nomor HP', 'no phone number')}</span>
              </span>
              <span class="lebar potong angka">{p.telepon}</span>
              <span class="lebar kanan angka">{s?.belanja ? rp(s.belanja) : ''}</span>
              <span class="lebar kanan redup">{lama}</span>
              {#if utang > 0}<b class="kanan angka">{rp(utang)}</b>{:else}<span class="kanan redup sempit">{lama}</span>{/if}
            </button>
          {/snippet}
        </Maya>
      {:else if !data.pelanggan.length}
        <Kosong judul={t('Belum ada pelanggan', 'No customers yet')} ket={t('Catat yang sering belanja atau yang pakai kasbon. Kasbon dan riwayat belanjanya tercatat di sini.', 'Add your regulars and people who buy on a tab. You’ll see their tabs and history here.')}>
          <Tombol ragam="lempeng" ikon="user-plus" onklik={() => (dibuka = { id: null })}>{t('Tambah pelanggan pertama', 'Add first customer')}</Tombol>
        </Kosong>
      {:else}
        <Kosong
          judul={t('Nggak ada yang cocok', 'No matches')}
          ket={cari.trim()
            ? t(`Nggak ada pelanggan dengan nama atau nomor "${cari.trim()}".`, `No customer with the name or number "${cari.trim()}".`)
            : t('Nggak ada pelanggan di filter ini.', 'No customers match this filter.')}
        >
          {#if cari.trim()}
            <Tombol ikon="user-plus" onklik={() => (dibuka = { id: null, sisa: { nama: cari.trim() } })}>{t(`Tambah "${cari.trim()}"`, `Add "${cari.trim()}"`)}</Tombol>
          {:else}
            <Tombol onklik={() => (saring = '')}>{t('Lihat semua', 'See all')}</Tombol>
          {/if}
        </Kosong>
      {/if}
    </div>
  {/snippet}

  {#snippet alat()}
    {#if kini && !mengubah}
      <button type="button" class="ubah" onclick={() => (dibuka = { id: kini.id, ubah: true })}><Ikon nama="pencil-simple" /> {t('Ubah', 'Edit')}</button>
    {/if}
  {/snippet}

  {#snippet panel()}
    {#if dibuka && mengubah}
      {#key dibuka}
        <Ubah id={dibuka.id} awal={dibuka.sisa} {pulang} selesai={(id) => (dibuka = { id })} />
      {/key}
    {:else if kini}
      {#key kini.id}<Lihat pelanggan={kini} {dok} />{/key}
    {/if}
  {/snippet}

  {#snippet kaki()}
    {#if kini && !mengubah}
      <div class="berdua">
        {#if utang > 0}
          {#if kini.telepon}
            <Tombol ikon="whatsapp-logo" onklik={() => bukaWa(kini.telepon, teksTagihan(kini, utang, dok))}>{t('Tagih WhatsApp', 'Remind on WhatsApp')}</Tombol>
          {:else}
            <Tombol onklik={() => (dibuka = { id: kini.id, ubah: true })}>{t('Isi nomor HP', 'Add phone number')}</Tombol>
          {/if}
        {/if}
        {#if !kini.nonaktif}<Tombol onklik={jadikanPembeli}>{t('Jadikan pembeli', 'Set as customer')}</Tombol>{/if}
      </div>
      {#if utang > 0}<Tombol ragam="aksi" besar onklik={() => (membayar = true)}>{t('Bayar kasbon', 'Pay tab')}</Tombol>{/if}
    {/if}
  {/snippet}
</DuaBidang>

{#if membayar && kini}<BayarKasbon pelanggan={kini} tutup={() => (membayar = false)} />{/if}

<style>
  .alat {
    display: flex;
    gap: 10px;
    padding: 4px var(--tepi);
    flex: none;
  }
  .alat :global(button) {
    min-height: 48px;
  }
  .panjang {
    display: none;
  }
  .daftar {
    flex: 1;
    min-height: 0;
    padding: 0 calc(var(--tepi) - 12px) var(--tepi);
    container-type: inline-size;
  }
  .daftar > :global(div:last-child) {
    padding-inline: 0;
  }
  .ringkas {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 4px;
    min-height: 44px;
    padding-left: 12px;
  }
  .ringkas > span {
    margin-right: 8px;
  }
  .ringkas button {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 8px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--garis);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  .ringkas .nyala {
    text-decoration-color: var(--tinta);
  }
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 2px 14px;
    width: 100%;
    height: 100%;
    padding: 0 12px;
    border-radius: var(--sudut);
  }
  .judul,
  .lebar {
    display: none;
  }
  @media (hover: hover) {
    button.baris:hover {
      background: var(--kertas-redup);
    }
  }
  .baris:focus-visible {
    outline-offset: -3px;
  }
  .pilih,
  button.pilih:hover {
    background: var(--kertas);
  }
  .nama {
    display: grid;
    line-height: 1.35;
  }
  .nama b {
    font-size: 1rem;
    font-weight: 600;
  }
  b {
    font-weight: 650;
  }
  .kanan {
    text-align: right;
  }
  .berdua {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 8px;
  }
  .ubah {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 10px;
    border-radius: var(--sudut);
    font-weight: 600;
  }
  @container (min-width: 640px) {
    .baris {
      grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 118px 118px 118px;
    }
    .judul {
      display: grid;
      height: 32px;
      font-size: var(--h-catatan);
    }
    .lebar {
      display: block;
    }
    .sempit {
      display: none;
    }
  }
  @media (min-width: 1100px) {
    .panjang {
      display: inline;
    }
    .pendek {
      display: none;
    }
  }
</style>
