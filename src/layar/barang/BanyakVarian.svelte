<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { kunciStok } from '../../inti/hitung.ts'
  import { jumlah, rp, denganSatuan } from '../../inti/uang.ts'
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
  <p class="awas">{t(`Stok ${denganSatuan(belumDibagi, satuan)} yang ada sekarang belum dibagi. Isi stok tiap varian di bawah.`, `Your current stock of ${denganSatuan(belumDibagi, satuan)} isn't split yet. Enter stock for each variant below.`)}</p>
{/if}

{#if isi.length}
  <ul>
    {#each isi as v, i (v.id)}
      <li class={{ buka: terbuka === v.id }}>
        <button type="button" class="pokok" aria-expanded={terbuka === v.id} onclick={() => (terbuka = terbuka === v.id ? '' : v.id)}>
          <b class="potong">{v.nama || t('Varian baru', 'New variant')}</b>
          <span class="redup angka potong">
            {[v.harga ? rp(v.harga) : t('harga sama', 'same price'), lacak && v.lama && t(`stok ${jumlah(stokKini(v))}`, `${jumlah(stokKini(v))} in stock`), v.barcode.length && t('ada barcode', 'has barcode')].filter(Boolean).join(', ')}
          </span>
          <Ikon nama={terbuka === v.id ? 'caret-up' : 'caret-down'} ukuran={16} />
        </button>
        {#if lacak && !bernomor && !v.lama}
          <div class="stok"><Isian label={t(`Stok awal ${v.nama}`, `Opening stock for ${v.nama}`)} tanpaLabel jenis="jumlah" bind:nilai={isi[i].stok} contoh={t('Stok', 'Stock')} /></div>
        {/if}
        {#if terbuka === v.id}
          <div class="rinci">
            <div class="penuh"><Isian label={t('Nama varian', 'Variant name')} bind:nilai={isi[i].nama} contoh={t('S / Hitam', 'S / Black')} maks={40} /></div>
            <Isian label={t('Harga jual', 'Price')} jenis="uang" bind:nilai={isi[i].harga} contoh={harga ? t('sama', 'same') : ''} />
            {#if lihatModal}<Isian label={t('Harga modal', 'Cost')} jenis="uang" bind:nilai={isi[i].modal} contoh={t('sama', 'same')} />{/if}
            <div class="penuh"><Barcode bind:kode={isi[i].barcode} /></div>
            <Tombol ragam="bahaya" ikon="trash" onklik={() => isi.splice(i, 1)}>{t('Hapus varian ini', 'Remove this variant')}</Tombol>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="redup">{t('Buat barang yang punya ukuran atau warna. Tulis daftarnya, pisah koma, semua gabungannya dibuat sekaligus.', 'For items with sizes or colors. Separate options with commas to create every combination at once.')}</p>
{/if}

<div class="pembuat">
  <Isian label={isi.length ? t('Tambah pilihan', 'Add options') : t('Pilihan pertama', 'First options')} bind:nilai={satu} contoh="S, M, L" maks={300} onenter={(e) => (e.preventDefault(), buat())} />
  <Isian label={t('Pilihan kedua', 'Second options')} bind:nilai={dua} contoh={t('Hitam, Putih', 'Black, White')} maks={300} onenter={(e) => (e.preventDefault(), buat())} />
  <Tombol ikon="plus" nonaktif={!calon.length} onklik={buat}>{calon.length ? t(`Buat ${calon.length} varian`, `Create ${calon.length} ${calon.length === 1 ? 'variant' : 'variants'}`) : t('Buat varian', 'Create variants')}</Tombol>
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
