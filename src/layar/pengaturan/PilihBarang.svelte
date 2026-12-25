<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Cari from '../../komponen/Cari.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Memilih beberapa barang dan kategori sekaligus. Pilihannya langsung berlaku. */
  let { barang = $bindable(), kategori = $bindable(), tutup }: { barang: string[]; kategori: string[]; tutup: () => void } = $props()

  const BANYAK = 60
  let cari = $state('')
  const kata = $derived(cari.trim())
  const semua = $derived(kata ? data.indeks.cari(data.dijual, kata) : data.dijual)
  const balik = (isi: string[], id: string) => (isi.includes(id) ? isi.filter((x) => x !== id) : [...isi, id])
  const dipilih = $derived(barang.length + kategori.length)
</script>

{#snippet baris(nama: string, ket: string, nyala: boolean, onklik: () => void)}
  <button type="button" aria-pressed={nyala} onclick={onklik}>
    <span><b class="potong">{nama}</b>{#if ket}<span class="redup angka">{ket}</span>{/if}</span>
    {#if nyala}<Ikon nama="check" />{/if}
  </button>
{/snippet}

<Lembar judul={t('Pilih barang atau kategori', 'Choose items or categories')} {tutup}>
  <div class="cari"><Cari bind:nilai={cari} label={t('Cari barang', 'Search items')} /></div>
  {#if !kata && data.kategoriJual.length}
    <h3>{t('Seluruh isi kategori', 'Whole categories')}</h3>
    <div class="daftar">
      {#each data.kategoriJual as k (k.id)}{@render baris(k.nama, '', kategori.includes(k.id), () => (kategori = balik(kategori, k.id)))}{/each}
    </div>
  {/if}
  <h3>{kata ? t(`${angka(semua.length)} barang cocok`, `${angka(semua.length)} matching ${semua.length === 1 ? 'item' : 'items'}`) : t('Barang satu per satu', 'Individual items')}</h3>
  <div class="daftar">
    {#each semua.slice(0, BANYAK) as b (b.id)}{@render baris(b.nama, b.harga ? rp(b.harga) : '', barang.includes(b.id), () => (barang = balik(barang, b.id)))}{/each}
  </div>
  {#if semua.length > BANYAK}<p class="redup">{t(`${angka(semua.length - BANYAK)} barang lagi. Ketik namanya kalau mau cari.`, `${angka(semua.length - BANYAK)} more ${semua.length - BANYAK === 1 ? 'item' : 'items'}. Type a name to search.`)}</p>{/if}
  {#snippet kaki()}<Tombol ragam="aksi" besar onklik={tutup}>{dipilih ? t(`Pakai ${dipilih} pilihan`, `Use ${dipilih} selected`) : t('Semua barang', 'All items')}</Tombol>{/snippet}
</Lembar>

<style>
  .cari {
    position: sticky;
    top: -8px;
    z-index: 1;
    display: flex;
    margin: -8px calc(-1 * var(--tepi)) 0;
    padding: 8px var(--tepi);
    background: var(--latar);
  }
  h3 {
    margin: 14px 0 8px;
    font-weight: 600;
  }
  .daftar {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    padding: 6px 14px;
    background: var(--kertas);
  }
  button > span {
    display: flex;
    flex: 1;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  [aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--tinta);
    border-radius: var(--sudut);
  }
  b {
    font-weight: 600;
  }
  p {
    margin-top: 10px;
  }
</style>
