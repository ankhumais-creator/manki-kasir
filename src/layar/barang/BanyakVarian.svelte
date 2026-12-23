<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { kunciStok } from '../../inti/hitung.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Barcode from './Barcode.svelte'
  import { varianBaru, type IsianVarian } from './rancangan.ts'

  /** Ukuran dan warna. Dibuat sekaligus dari dua daftar, lalu dirinci satu per satu kalau perlu. */
  let { isi = $bindable(), idBarang, satuan, harga, lacak, bernomor = false, lihatModal }: {
    isi: IsianVarian[]
    idBarang?: string
    satuan: string
    harga?: number
    lacak: boolean
    /** Stoknya masuk lewat Terima barang, bersama nomor serinya. */
    bernomor?: boolean
    lihatModal: boolean
  } = $props()

  let satu = $state('')
  let dua = $state('')
  let terbuka = $state('')
  const pecah = (t: string) => [...new Set(t.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean))]
  const calon = $derived.by(() => {
    const a = pecah(satu), b = pecah(dua)
    const semua = !a.length ? b : b.length ? a.flatMap((x) => b.map((y) => `${x} / ${y}`)) : a
    const ada = new Set(isi.map((v) => v.nama.trim().toLowerCase()))
    return semua.filter((n) => !ada.has(n.toLowerCase())).slice(0, 200)
  })
  function buat() {
    for (const nama of calon) isi.push(varianBaru(nama))
    satu = dua = ''
  }

  const stokKini = (v: IsianVarian) => data.stok.get(kunciStok(idBarang!, v.id))?.jumlah ?? 0
  const belumDibagi = $derived(idBarang && lacak && isi.length && !isi.some((v) => v.lama) ? (data.stok.get(idBarang)?.jumlah ?? 0) : 0)
</script>

{#if belumDibagi > 0}
  <p class="awas">Stok {jumlah(belumDibagi)} {satuan} yang ada sekarang belum dibagi. Isi stok tiap varian di bawah.</p>
{/if}

{#if isi.length}
  <ul>
    {#each isi as v, i (v.id)}
      <li class={{ buka: terbuka === v.id }}>
        <button type="button" class="pokok" aria-expanded={terbuka === v.id} onclick={() => (terbuka = terbuka === v.id ? '' : v.id)}>
          <b class="potong">{v.nama || 'Varian baru'}</b>
          <span class="redup angka potong">
            {[v.harga ? rp(v.harga) : 'harga sama', lacak && v.lama && `stok ${jumlah(stokKini(v))}`, v.barcode.length && 'ada barcode'].filter(Boolean).join(', ')}
          </span>
          <Ikon nama={terbuka === v.id ? 'caret-up' : 'caret-down'} ukuran={16} />
        </button>
        {#if lacak && !bernomor && !v.lama}
          <div class="stok"><Isian label="Stok awal {v.nama}" tanpaLabel jenis="jumlah" bind:nilai={isi[i].stok} contoh="Stok" /></div>
        {/if}
        {#if terbuka === v.id}
          <div class="rinci">
            <div class="penuh"><Isian label="Nama varian" bind:nilai={isi[i].nama} contoh="S / Hitam" maks={40} /></div>
            <Isian label="Harga jual" jenis="uang" bind:nilai={isi[i].harga} contoh={harga ? 'sama' : ''} />
            {#if lihatModal}<Isian label="Harga modal" jenis="uang" bind:nilai={isi[i].modal} contoh="sama" />{/if}
            <div class="penuh"><Barcode bind:kode={isi[i].barcode} /></div>
            <Tombol ragam="bahaya" ikon="trash" onklik={() => isi.splice(i, 1)}>Hapus varian ini</Tombol>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="redup">Untuk barang yang punya ukuran atau warna. Tulis daftarnya, dipisah koma, dan semua gabungannya dibuat sekaligus.</p>
{/if}

<div class="pembuat">
  <Isian label={isi.length ? 'Tambah pilihan' : 'Pilihan pertama'} bind:nilai={satu} contoh="S, M, L" maks={300} onenter={(e) => (e.preventDefault(), buat())} />
  <Isian label="Pilihan kedua" bind:nilai={dua} contoh="Hitam, Putih" maks={300} onenter={(e) => (e.preventDefault(), buat())} />
  <Tombol ikon="plus" nonaktif={!calon.length} onklik={buat}>{calon.length ? `Buat ${calon.length} varian` : 'Buat varian'}</Tombol>
</div>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    background: var(--kertas-redup);
  }
  .pokok {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: center;
    align-items: center;
    gap: 0 12px;
    min-height: 56px;
    padding: 6px 12px;
    line-height: 1.32;
  }
  .pokok > :global(svg) {
    grid-area: 1 / 2 / 3;
  }
  .pokok:focus-visible {
    outline-offset: -3px;
  }
  .pokok b {
    font-weight: 600;
  }
  .pokok span {
    font-size: var(--h-catatan);
  }
  .stok {
    width: 92px;
    padding-right: 4px;
  }
  .rinci {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px 10px;
    padding: 6px 12px 12px;
  }
  .rinci > :global(button) {
    grid-column: 1 / -1;
    justify-self: start;
    margin-left: -10px;
  }
  .penuh {
    grid-column: 1 / -1;
  }
  .pembuat {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px 10px;
  }
  .pembuat > :global(button) {
    grid-column: 1 / -1;
    box-shadow: inset 0 0 0 1px var(--garis);
  }
  .awas {
    font-weight: 600;
    color: var(--bahaya);
  }
</style>
