<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import type { Promo } from '../../inti/jenis.ts'
  import { promoAktif } from '../../inti/promo.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { kalimatPromo, type IsianPromo } from './promo.ts'
  import PromoIsian from './PromoIsian.svelte'

  let { awal }: { awal?: IsianPromo } = $props()

  /** Id promo yang sedang diubah, '' untuk yang baru, null untuk daftarnya. */
  let pilih = $state<string | null>(untrack(() => (awal ? (awal.id ?? '') : null)))
  const kembali = () => (pilih = null)
  $effect(() => {
    if (pilih !== null) return tahanMundur(() => (kembali(), true))
  })

  const urut = $derived([...data.setelan.promo].sort((a, b) => Number(!!a.nonaktif) - Number(!!b.nonaktif)))
  const keadaan = (p: Promo) =>
    p.nonaktif ? '' : p.sampai && p.sampai < data.tgl ? 'Sudah lewat tanggalnya.' : promoAktif([p], data.waktu, true).length ? 'Berlaku sekarang.' : ''

  async function nyala(p: Promo, hidup: boolean) {
    const { nonaktif: _, ...isi } = p
    try {
      await aturSetelan({ promo: data.setelan.promo.map((x) => (x.id === p.id ? { ...isi, ...(!hidup && { nonaktif: true }) } : x)) })
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

{#if pilih !== null}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />Semua promo</button>
  {#key pilih}<PromoIsian id={pilih || null} {awal} selesai={kembali} />{/key}
{:else}
  {#if urut.length}
    <ul>
      {#each urut as p (p.id)}
        <li>
          <Sakelar nama={p.nama} ket="{kalimatPromo(p)}. {keadaan(p)}" nyala={!p.nonaktif} onubah={(n) => nyala(p, n)} />
          <button type="button" aria-label="Ubah {p.nama}" onclick={() => (pilih = p.id)}>Ubah</button>
        </li>
      {/each}
    </ul>
    <p class="redup catatan">Potongannya masuk sendiri di kasir. Kalau beberapa promo kena barang yang sama, yang paling murah untuk pembeli yang dipakai.</p>
  {:else}
    <Kosong judul="Belum ada promo" ket="Misalnya kopi susu Rp15.000 tiap sore, beli 2 gratis 1, atau potong 10% kalau belanja di atas Rp100.000. Kasir tidak perlu menghitung sendiri." />
  {/if}
  <Tombol ikon="plus" onklik={() => (pilih = '')}>Tambah promo</Tombol>
{/if}

<style>
  li {
    border-top: 1px solid var(--garis);
    padding: 4px 0;
  }
  li:first-child {
    border-top: 0;
  }
  li > button {
    min-height: 44px;
    margin-top: -6px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--garis);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  .catatan {
    margin: 10px 0 16px;
    line-height: 1.45;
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
