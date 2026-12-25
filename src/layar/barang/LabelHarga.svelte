<script lang="ts">
  import { untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { labelHtml } from '../../inti/label.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import { lewatBrowser } from '../../perangkat/cetak.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import CariScan from '../stok/CariScan.svelte'
  import { pasang } from '../stok/keadaan.svelte.ts'
  import { hargaSku, semuaSku } from '../stok/sku.ts'
  import BidangKerja from './BidangKerja.svelte'
  import KakiKerja from './KakiKerja.svelte'
  import KepalaKerja from './KepalaKerja.svelte'

  /** Label rak dengan barcode. Berisi barang yang sedang tampil di daftar, atau satu barang saja. */
  let { barang, satu, tutup }: { barang: Barang[]; satu: boolean; tutup: () => void } = $props()

  interface Calon {
    kunci: string
    barang: Barang
    nama: string
    harga: number
    satuan: string
    barcode?: string
  }
  /** Tiap varian dan tiap satuan punya labelnya sendiri. Yang harganya ditanya saat dijual tidak punya label. */
  const calonnya = (b: Barang): Calon[] =>
    [
      ...semuaSku(b).map((s) => ({ kunci: s.sku, barang: b, nama: s.nama, harga: hargaSku(s), satuan: b.satuan, barcode: s.varian?.barcode?.[0] ?? b.barcode?.[0] })),
      ...(b.satuanLain ?? []).map((s) => ({ kunci: `${b.id}|${s.id}`, barang: b, nama: b.nama, harga: s.harga, satuan: s.nama, barcode: s.barcode?.[0] })),
    ].filter((c) => c.harga)

  const lebar = new MediaQuery('min-width: 760px')
  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let ukuran = $state<'a4' | '58' | '80'>('a4')
  /** Barang di luar saringan yang ditambahkan lewat scan. */
  let tambahan = $state.raw<Barang[]>([])
  const semua = $derived([...tambahan, ...barang].flatMap(calonnya))
  let banyak = $state<Record<string, number>>(untrack(() => (satu ? Object.fromEntries(barang.flatMap(calonnya).slice(0, 1).map((c) => [c.kunci, 1])) : {})))

  const tampil = $derived.by(() => {
    const t = cari.trim().toLowerCase()
    return t ? semua.filter((c) => c.nama.toLowerCase().includes(t) || c.barcode?.includes(t)) : semua
  })
  const jumlah = $derived(semua.reduce((t, c) => t + (banyak[c.kunci] ?? 0), 0))
  const geser = (c: Calon, n: number) => (banyak[c.kunci] = Math.max(0, Math.min(999, (banyak[c.kunci] ?? 0) + n)))

  function scan(kode: string): string {
    const kena = data.indeks.kodenya(kode)
    bunyi(!!kena)
    if (!kena) {
      kasir.kabari(t(`Barcode ${kode} belum ada di daftar barang`, `Barcode ${kode} isn't in your items`))
      return t(`Barcode ${kode} belum ada di daftar barang.`, `Barcode ${kode} isn't in your items.`)
    }
    const b = kena.barang
    if (!barang.some((x) => x.id === b.id) && !tambahan.some((x) => x.id === b.id)) tambahan = [b, ...tambahan]
    const c = calonnya(b).find((c) => c.kunci === (kena.satuan ? `${b.id}|${kena.satuan.id}` : kena.varian ? `${b.id}:${kena.varian.id}` : c.kunci))
    if (!c) return t(`${b.nama} belum punya harga.`, `${b.nama} has no price yet.`)
    geser(c, 1)
    return t(`${c.nama}, ${banyak[c.kunci]} label`, `${c.nama}, ${banyak[c.kunci]} ${banyak[c.kunci] === 1 ? 'label' : 'labels'}`)
  }
  pasang(() => {
    if (cari) cari = ''
    else tutup()
    return true
  }, scan)

  async function cetak() {
    try {
      const label = semua.flatMap((c) => Array.from({ length: banyak[c.kunci] ?? 0 }, () => ({ nama: c.nama, harga: c.harga, satuan: c.satuan, barcode: c.barcode })))
      await lewatBrowser(labelHtml(label, ukuran))
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

{#snippet kepala()}
  <KepalaKerja judul={t('Label harga', 'Price labels')} kembali={tutup} />
  <CariScan bind:nilai={cari} label={t('Cari barang', 'Search items')} {scan} />
{/snippet}

{#snippet pilihUkuran()}
  <div class="ukuran">
    <p class="kelompok">{t('Ukuran kertas', 'Paper size')}</p>
    <Segmen
      label={t('Ukuran kertas', 'Paper size')}
      pilihan={[
        { id: 'a4', teks: 'A4', ket: t('24 per lembar', '24 per sheet') },
        { id: '58', teks: '58 mm', ket: t('printer struk', 'receipt printer') },
        { id: '80', teks: '80 mm', ket: t('printer struk', 'receipt printer') },
      ]}
      terpilih={ukuran}
      onpilih={(u) => (ukuran = u as typeof ukuran)}
    />
  </div>
{/snippet}

{#snippet isi()}
  {#if !lebar.current}{@render pilihUkuran()}{/if}
  <div class="alat">
    <p class="redup">{t(`${angka(tampil.length)} pilihan`, `${angka(tampil.length)} ${tampil.length === 1 ? 'choice' : 'choices'}`)}</p>
    <Tombol ragam="polos" nonaktif={!jumlah} onklik={() => (banyak = {})}>{t('Kosongkan', 'Clear')}</Tombol>
    <Tombol nonaktif={!tampil.length} onklik={() => (banyak = { ...banyak, ...Object.fromEntries(tampil.map((c) => [c.kunci, banyak[c.kunci] || 1])) })}>{t('Satu tiap barang', 'One each')}</Tombol>
  </div>
  {#if tampil.length}
    <Maya isi={tampil} {wadah} tinggi={64} sela={3} kunci={(c) => c.kunci}>
      {#snippet satu(c)}
        {const n = $derived(banyak[c.kunci] ?? 0)}
        <div class={['baris', { dipilih: n }]}>
          <Cip barang={c.barang} sisi={44} />
          <span class="nama">
            <b class="potong">{c.nama}</b>
            <span class="redup potong angka">{rp(c.harga)} /{c.satuan}{#if !c.barcode}<span class="panjang">{t(', tanpa barcode', ', no barcode')}</span>{/if}</span>
          </span>
          <span class="geser">
            <button type="button" aria-label={t(`Kurangi label ${c.nama}`, `Fewer labels for ${c.nama}`)} disabled={!n} onclick={() => geser(c, -1)}><Ikon nama="minus" ukuran={18} /></button>
            <b class="angka" aria-label={t(`${n} label`, `${n} ${n === 1 ? 'label' : 'labels'}`)}>{n}</b>
            <button type="button" aria-label={t(`Tambah label ${c.nama}`, `More labels for ${c.nama}`)} onclick={() => geser(c, 1)}><Ikon nama="plus" ukuran={18} /></button>
          </span>
        </div>
      {/snippet}
    </Maya>
  {:else}
    <Kosong judul={cari.trim() ? t(`Nggak ada “${cari.trim()}”`, `No match for “${cari.trim()}”`) : t('Belum ada barang yang punya harga', 'No items with a price yet')} />
  {/if}
{/snippet}

{#snippet rincian()}
  {@render pilihUkuran()}
{/snippet}

{#snippet kaki()}
  {const lembaran = $derived(Math.ceil(jumlah / 24))}
  <KakiKerja
    label={ukuran === 'a4' && jumlah ? t(`${lembaran} lembar A4`, `${lembaran} A4 ${lembaran === 1 ? 'sheet' : 'sheets'}`) : t('Yang dicetak', 'To print')}
    nilai={t(`${angka(jumlah)} label`, `${angka(jumlah)} ${jumlah === 1 ? 'label' : 'labels'}`)}
    nonaktif={!jumlah}
    onklik={cetak}
  >{t('Cetak label', 'Print labels')}</KakiKerja>
{/snippet}

<BidangKerja judul={t('Cetak label', 'Print labels')} atas={kepala} {isi} bind:wadah hanyaLebar {rincian} {kaki} />

<style>
  .ukuran {
    display: grid;
    gap: 10px;
    margin-bottom: 12px;
  }
  .alat {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 8px;
  }
  .alat p {
    flex: 1;
  }
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    height: 100%;
    padding: 0 6px 0 8px;
    border-radius: var(--sudut);
  }
  .dipilih {
    background: var(--kertas-redup);
  }
  .nama {
    display: grid;
    line-height: 1.32;
  }
  .nama b {
    font-size: 1rem;
    font-weight: 600;
  }
  .panjang {
    display: none;
  }
  @media (min-width: 760px) {
    .panjang {
      display: inline;
    }
  }
  .geser {
    display: flex;
    align-items: center;
  }
  .geser b {
    min-width: 34px;
    text-align: center;
    font: 780 1.1875rem / 1 var(--lebar);
    font-stretch: 90%;
  }
  .geser button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
  .geser button:disabled {
    background: none;
    color: var(--tinta-redup);
    opacity: 0.5;
  }
</style>
