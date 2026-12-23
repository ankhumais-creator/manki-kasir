<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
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

<Lembar judul="Pilih barang atau kategori" {tutup}>
  <div class="cari"><Cari bind:nilai={cari} label="Cari barang" /></div>
  {#if !kata && data.kategoriJual.length}
    <h3>Seluruh isi kategori</h3>
    <div class="daftar">
      {#each data.kategoriJual as k (k.id)}{@render baris(k.nama, '', kategori.includes(k.id), () => (kategori = balik(kategori, k.id)))}{/each}
    </div>
  {/if}
  <h3>{kata ? `${angka(semua.length)} barang cocok` : 'Barang satu per satu'}</h3>
  <div class="daftar">
    {#each semua.slice(0, BANYAK) as b (b.id)}{@render baris(b.nama, b.harga ? rp(b.harga) : '', barang.includes(b.id), () => (barang = balik(barang, b.id)))}{/each}
  </div>
  {#if semua.length > BANYAK}<p class="redup">{angka(semua.length - BANYAK)} barang lagi. Ketik namanya untuk mencari.</p>{/if}
  {#snippet kaki()}<Tombol ragam="aksi" besar onklik={tutup}>{dipilih ? `Pakai ${dipilih} pilihan` : 'Semua barang'}</Tombol>{/snippet}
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
