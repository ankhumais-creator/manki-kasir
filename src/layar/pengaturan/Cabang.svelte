<script module lang="ts">
  export interface IsianCabang {
    /** Kosong untuk cabang baru. */
    id?: string
    nama: string
    alamat: string
    telepon: string
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import { online } from '../../aplikasi/online.svelte.ts'
  import { pakaiCabang, simpanCabang } from '../../aplikasi/usaha.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from './Isi.svelte'
  import { t } from '../../inti/bahasa.ts'

  let { awal }: { awal?: IsianCabang } = $props()

  const { cabang } = $derived(data.setelan)
  // `data.lokal` tidak reaktif; pindah cabang selalu memuat ulang seluruh isinya, termasuk setelan.
  const sini = $derived((data.setelan, data.lokal.cabang))

  /** Id cabang yang sedang diubah, '' untuk yang baru, null untuk daftarnya. */
  let pilih = $state<string | null>(untrack(() => (awal ? (awal.id ?? '') : null)))
  const kembali = () => (pilih = null)
  $effect(() => {
    if (pilih !== null) return tahanMundur(() => (kembali(), true))
  })

  const lama = $derived(cabang.find((c) => c.id === pilih))
  const asal = $derived<IsianCabang>({ id: pilih || undefined, nama: lama?.nama ?? '', alamat: lama?.alamat ?? '', telepon: lama?.telepon ?? '' })
  let isi = $state<IsianCabang>(untrack(() => awal ?? { nama: '', alamat: '', telepon: '' }))
  function buka(id: string) {
    pilih = id
    isi = { ...asal }
  }
  async function simpan() {
    await simpanCabang({ ...lama, id: lama?.id, nama: isi.nama, alamat: isi.alamat.trim() || undefined, telepon: isi.telepon.trim() || undefined })
    kembali()
  }

  /** Supaya daftar perangkat di bagian Online ikut benar. Tanpa internet cukup berlaku di sini. */
  async function beriTahuServer(cabang: string) {
    if (online.keadaan === 'mati') return
    const aku = (await online.daftarPerangkat()).find((p) => p.id === data.lokal.perangkat)
    if (aku) await online.ubahPerangkat(aku.id, aku.nama, cabang)
  }
  let sibuk = $state(false)
  async function pakai(id: string) {
    const nama = cabang.find((c) => c.id === id)!.nama
    sibuk = true
    try {
      await pakaiCabang(id)
      kasir.kabari(t(`Perangkat ini sekarang jualan buat ${nama}`, `This device now sells from ${nama}`))
      void beriTahuServer(id).catch(() => {})
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

{#if pilih !== null}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />{t('Semua cabang', 'All branches')}</button>
  <Isi bagian="cabang" {isi} {asal} {simpan}>
    <Isian label={t('Nama cabang', 'Branch name')} bind:nilai={isi.nama} maks={40} contoh={t('Pasar Kota', 'City Market')} fokus={!pilih} />
    <Isian label={t('Alamat', 'Address')} bind:nilai={isi.alamat} maks={160} baris={2} ket={t('Tercetak di struk cabang ini.', "Printed on this branch's receipts.")} />
    <Isian label={t('Telepon', 'Phone')} jenis="telepon" bind:nilai={isi.telepon} />
    {#if !pilih && !cabang.length}
      <p class="redup">{t('Toko yang sekarang jadi cabang pertama dengan nama Pusat. Stok dan catatannya tetap di sana.', 'Your current shop becomes the first branch, named Main. Its stock and records stay there.')}</p>
    {/if}
  </Isi>
{:else if !cabang.length}
  <p>{t(`${data.setelan.nama} masih satu tempat.`, `${data.setelan.nama} has one location.`)}</p>
  <p class="redup">
    {t('Tambah cabang kalau jualan di tempat lain. Daftar barang, harga, dan pelanggannya sama. Stok, shift, dan laporannya sendiri-sendiri. Barang bisa dikirim antar cabang.', 'Add a branch if you sell somewhere else too. Items, prices, and customers are shared. Stock, shifts, and reports are separate. You can transfer stock between branches.')}
  </p>
  <div class="tambah"><Tombol ikon="storefront" onklik={() => buka('')}>{t('Tambah cabang', 'Add branch')}</Tombol></div>
{:else}
  <ul>
    {#each cabang as c (c.id)}
      <li>
        <button type="button" onclick={() => buka(c.id)}>
          <span><b class="potong">{c.nama}</b><span class="redup">{c.alamat || t('Belum ada alamat', 'No address yet')}</span></span>
          <Ikon nama="caret-right" ukuran={16} />
        </button>
      </li>
    {/each}
  </ul>
  <div class="tambah"><Tombol ikon="storefront" onklik={() => buka('')}>{t('Tambah cabang', 'Add branch')}</Tombol></div>

  {#if cabang.length > 1}
    <h3>{t('Perangkat ini jualan buat', 'This device sells from')}</h3>
    <div class="pakai" role="group" aria-label={t('Cabang perangkat ini', "This device's branch")}>
      {#each cabang as c (c.id)}
        <button type="button" aria-pressed={c.id === sini} disabled={sibuk} onclick={() => pakai(c.id)}>
          <b class="potong">{c.nama}</b>
          {#if c.id === sini}<Ikon nama="check" />{/if}
        </button>
      {/each}
    </div>
    <p class="redup catatan">{t('Penjualan, stok, dan shift di perangkat ini masuk ke cabang itu.', 'Sales, stock, and shifts on this device go to that branch.')}</p>
  {/if}
{/if}

<style>
  p {
    line-height: 1.45;
  }
  p + .redup {
    margin-top: 6px;
  }
  ul,
  .pakai {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li button,
  .pakai button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 8px 14px;
    background: var(--kertas);
  }
  .pakai button {
    min-height: 52px;
  }
  .pakai [aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--tinta);
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    li button:hover,
    .pakai button:hover {
      background: var(--latar);
    }
  }
  li button:focus-visible,
  .pakai button:focus-visible {
    outline-offset: -4px;
  }
  li button > span {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .tambah {
    margin-top: 16px;
  }
  h3 {
    margin: 28px 0 8px;
    font-weight: 600;
  }
  .catatan {
    margin-top: 8px;
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-bottom: 8px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
</style>
