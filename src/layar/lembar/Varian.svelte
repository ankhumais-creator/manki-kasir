<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, sisaStok } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Varian } from '../../inti/jenis.ts'
  import { angka, jumlah, rp } from '../../inti/uang.ts'
  import Etiket from '../../komponen/Etiket.svelte'
  import Lembar from '../../komponen/Lembar.svelte'

  /** Satu ketukan: pilih varian, langsung masuk keranjang. Nama berpola "M / Merah" jadi tabel ukuran dan warna. */
  let { id }: { id: string } = $props()
  // svelte-ignore state_referenced_locally
  const barang = data.barangnya(id)!
  const semua = barang.varian ?? []
  const harga = (v: Varian) => v.harga ?? barang.harga
  const samaHarga = semua.every((v) => harga(v) === harga(semua[0]))

  const pecah = semua.map((v) => v.nama.split('/').map((t) => t.trim()))
  const sumbu = (i: number) => [...new Set(pecah.map((p) => p[i]))]
  const tabel = (() => {
    if (semua.length < 4 || !pecah.every((p) => p.length === 2 && p[0] && p[1])) return null
    // Yang pilihannya lebih sedikit jadi kolom, supaya muat di HP.
    const k = sumbu(0).length <= sumbu(1).length ? 0 : 1
    const kolom = sumbu(k), baris = sumbu(1 - k)
    if (kolom.length > 5) return null
    const isi = (b: string, c: string) => semua[pecah.findIndex((p) => p[k] === c && p[1 - k] === b)] as Varian | undefined
    return { kolom, baris: baris.map((nama) => ({ nama, isi: kolom.map((c) => isi(nama, c)) })) }
  })()

  const tutup = () => (kasir.lembar = null)
  function pilih(varian: Varian) {
    if (!kasir.pilih({ barang, varian })) return
    kasir.cari = ''
    tutup()
  }
</script>

{#snippet ket(v: Varian)}
  {const stok = $derived(sisaStok(barang, v.id))}
  {#if stok !== null}<span class="angka">{stok > 0 ? t(`sisa ${jumlah(stok)}`, `${jumlah(stok)} left`) : t('habis', 'out')}</span>{/if}
  {#if !samaHarga}<span class="angka">{angka(harga(v))}</span>{/if}
{/snippet}

<Lembar judul={barang.nama} {tutup}>
  {#if samaHarga && harga(semua[0])}<p class="harga angka">{rp(harga(semua[0]))}</p>{/if}
  {#if tabel}
    <div class="tabel k-{barang.warna}" style:--kolom={tabel.kolom.length}>
      <span></span>
      {#each tabel.kolom as k (k)}<b class="kepala">{k}</b>{/each}
      {#each tabel.baris as b (b.nama)}
        <b class="samping">{b.nama}</b>
        {#each b.isi as v, i (i)}
          {#if v}
            <button type="button" class={{ habis: sisaStok(barang, v.id) === 0 }} aria-label="{b.nama} {tabel.kolom[i]}" onclick={() => pilih(v)}>
              {@render ket(v)}
              {#if !barang.lacak && samaHarga}<span>{t('Pilih', 'Pick')}</span>{/if}
            </button>
          {:else}<span class="tiada"></span>{/if}
        {/each}
      {/each}
    </div>
  {:else}
    <div class="petak k-{barang.warna}">
      {#each semua as v (v.id)}
        <button type="button" class={{ habis: sisaStok(barang, v.id) === 0 }} onclick={() => pilih(v)}>
          <span class="nama"><Etiket nama={v.nama} rasio={0.6} maks={0.34} /></span>
          <span class="ket">{@render ket(v)}</span>
        </button>
      {/each}
    </div>
  {/if}
</Lembar>

<style>
  .harga {
    margin: -4px 0 14px;
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .petak,
  .tabel {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .petak {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  button {
    background: var(--b);
    color: var(--t);
  }
  .habis {
    background: var(--kertas);
    color: var(--tinta-redup);
  }
  button:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  button:focus-visible {
    outline-offset: -4px;
    outline-color: currentColor;
  }
  .petak button {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 112px;
    padding: 10px;
  }
  .nama {
    --bidang: 100cqw;
  }
  .ket {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 8px;
    font-size: var(--h-catatan);
    font-weight: 600;
    line-height: 1.3;
  }
  .tabel {
    grid-template-columns: minmax(56px, auto) repeat(var(--kolom), minmax(0, 1fr));
    align-items: stretch;
  }
  .kepala,
  .samping {
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  .kepala {
    align-self: end;
    padding: 0 4px 5px;
    text-align: center;
  }
  .samping {
    align-self: center;
    padding-right: 10px;
  }
  .tabel button {
    display: grid;
    align-content: center;
    justify-items: center;
    min-height: 56px;
    font-size: var(--h-catatan);
    font-weight: 600;
    line-height: 1.3;
  }
  .tiada {
    background: var(--kertas-redup);
  }
</style>
