<script lang="ts">
  import { simpanBarang } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { boleh } from '../../inti/izin.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Cari from '../../komponen/Cari.svelte'
  import Cip from '../../komponen/Cip.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Pas from '../../komponen/Pas.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { bunyi } from '../../perangkat/pindai.ts'
  import { Kerja } from './kerja.svelte.ts'

  /** Barcode yang belum dikenal: didaftarkan sebagai barang baru, atau dipasangkan ke barang yang sudah ada. */
  let { kode }: { kode: string } = $props()
  const berizin = boleh(data.saya!.peran, 'barang')
  const kerja = new Kerja()

  let badan = $state<HTMLElement>()
  let cari = $state('')
  /** Barangnya sudah dipilih, tinggal varian atau satuan yang mana. */
  let barang = $state.raw<Barang | null>(null)
  const hasil = $derived(data.indeks.cari(data.urut, cari))
  const bagian = $derived(
    !barang ? []
    : barang.varian?.length ? barang.varian.map((v) => ({ id: v.id, nama: v.nama, ket: rp(v.harga ?? barang!.harga) }))
    : [
        { id: '', nama: barang.satuan, ket: rp(barang.harga) },
        ...(barang.satuanLain ?? []).map((s) => ({ id: s.id, nama: s.nama, ket: t(`isi ${jumlah(s.isi)}, ${rp(s.harga)}`, `holds ${jumlah(s.isi)}, ${rp(s.harga)}`) })),
      ],
  )

  const tutup = () => {
    if (barang) barang = null
    else kasir.lembar = null
  }
  const pilih = (b: Barang) => (b.varian?.length || b.satuanLain?.length ? (barang = b) : void pasangkan(b, ''))

  const pasangkan = (b: Barang, bagian: string) =>
    kerja.jalankan(async () => {
      const izin = await kasir.minta('barang', t(`Sambungkan barcode ke ${b.nama}`, `Link the barcode to ${b.nama}`))
      if (!izin) return
      const { id, ...isi } = b
      const beri = <T extends { barcode?: string[] }>(x: T): T => ({ ...x, barcode: [...(x.barcode ?? []), kode] })
      const satu = <T extends { id: string; barcode?: string[] }>(x: T) => (x.id === bagian ? beri(x) : x)
      const baru =
        !bagian ? beri(isi)
        : isi.varian?.length ? { ...isi, varian: isi.varian.map(satu) }
        : { ...isi, satuanLain: isi.satuanLain?.map(satu) }
      await simpanBarang(id, { barang: baru }, { disetujui: izin.oleh })
      kasir.lembar = null
      bunyi(kasir.pindai(kode) !== 'takdikenal')
    })
</script>

<Lembar judul={barang ? barang.nama : t('Barcode belum dikenal', 'Unknown barcode')} {tutup} bind:badan>
  <div class="kode angka"><Pas teks={kode} maks={0.15} /></div>
  {#if barang}
    <p class="ket">{t('Barcode ini ada di kemasan yang mana?', 'Which package has this barcode?')}</p>
    <div class="daftar">
      {#each bagian as b (b.id)}
        <button class="satu" type="button" disabled={kerja.sibuk} onclick={() => void pasangkan(barang!, b.id)}>
          <b>{b.nama}</b><span class="redup angka">{b.ket}</span>
        </button>
      {/each}
    </div>
  {:else}
    <p class="ket">
      {berizin
        ? t('Barang lama yang kemasannya ganti? Sambungkan barcode ini ke barangnya.', 'Old item in new packaging? Link this barcode to it.')
        : t('Sambungkan ke barangnya pakai PIN atasan, atau tutup lalu cari namanya.', 'Link it with a manager PIN, or close this and search by name.')}
    </p>
    <div class="cari"><Cari bind:nilai={cari} label={t('Cari barang', 'Search items')} onenter={() => hasil[0] && pilih(hasil[0])} /></div>
    <div class="daftar">
      <Maya isi={hasil} wadah={badan} tinggi={56} sela={3} kunci={(b) => b.id}>
        {#snippet satu(b)}
          <button class="satu" type="button" disabled={kerja.sibuk} onclick={() => pilih(b)}>
            <Cip barang={b} sisi={40} />
            <b class="potong">{b.nama}</b>
            <span class="redup angka">{b.harga ? rp(b.harga) : ''}</span>
          </button>
        {/snippet}
      </Maya>
    </div>
    {#if !hasil.length}<p class="redup">{t('Nggak ada barang bernama itu.', 'No item by that name.')}</p>{/if}
  {/if}
  {#snippet kaki()}
    {#if berizin && !barang}
      <Tombol ragam="aksi" besar onklik={() => kasir.bukaBarang({ barcode: kode })}>{t('Tambah barang baru', 'Add as new item')}</Tombol>
    {:else}
      <Tombol besar onklik={tutup}>{barang ? t('Pilih barang lain', 'Pick another item') : t('Tutup', 'Close')}</Tombol>
    {/if}
  {/snippet}
</Lembar>

<style>
  .kode {
    margin: 6px 0 12px;
  }
  .ket {
    margin-bottom: var(--j3);
  }
  .cari {
    position: sticky;
    top: -8px;
    z-index: 1;
    display: flex;
    padding: 8px 0 10px;
    margin-top: -8px;
    background: var(--latar);
  }
  .daftar {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .satu {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    height: 56px;
    padding: 0 16px 0 8px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .satu:hover {
      background: var(--kertas-redup);
    }
  }
  .satu:focus-visible {
    outline-offset: -4px;
  }
  .satu b {
    flex: 1;
    min-width: 0;
    font-weight: 600;
  }
  .satu > b:first-child {
    padding-left: 8px;
  }
</style>
