<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { resepnya } from '../../aplikasi/usaha.ts'
  import DuaBidang from '../../komponen/DuaBidang.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { denganSatuan } from '../../inti/uang.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import { cukupUntuk } from '../barang/resep.ts'
  import BarisSku from './BarisSku.svelte'
  import CariScan from './CariScan.svelte'
  import IsianBuat from './IsianBuat.svelte'
  import { pasang } from './keadaan.svelte.ts'
  import { cariSku, dariKode, semuaSku, type Sku } from './sku.ts'

  /** Barang yang dibuat dulu lalu dijual: stok bahannya berkurang di sini, bukan saat terjual. */
  let { atas }: { atas: Snippet } = $props()
  const lebar = new MediaQuery('min-width: 760px')
  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let terpilih = $state.raw<Sku | null>(null)

  const bisa = (s: Sku) => s.barang.lacak && !!resepnya(s.barang, s.varian?.id)?.length
  const barang = $derived(data.urut.filter((b) => b.lacak && semuaSku(b).some(bisa)))
  const daftar = $derived((cari.trim() ? cariSku(cari, barang) : barang.flatMap(semuaSku)).filter(bisa))
  function ket(s: Sku) {
    const n = cukupUntuk(resepnya(s.barang, s.varian?.id)!)
    if (n === Infinity) return
    return n ? t(`bahan cukup buat ${denganSatuan(n * 1000, s.barang.satuan)}`, `enough for ${denganSatuan(n * 1000, s.barang.satuan)}`) : t('bahannya kurang', 'not enough ingredients')
  }

  function scan(kode: string): string {
    const kena = dariKode(kode)?.pilihan.filter(bisa) ?? []
    bunyi(kena.length > 0)
    if (kena.length === 1) {
      terpilih = kena[0]
      return t(`${kena[0].nama} dibuka. Tutup kamera buat mengisinya.`, `${kena[0].nama} is open. Close the camera to fill it in.`)
    }
    if (kena.length) {
      cari = kena[0].barang.nama
      return t(`${kena[0].barang.nama} punya beberapa varian. Tutup kamera, lalu pilih variannya.`, `${kena[0].barang.nama} has several variants. Close the camera, then pick one.`)
    }
    const teks = t(`${kode} bukan barang yang dibuat dari resep`, `${kode} isn't an item made from a recipe`)
    kasir.kabari(teks)
    return teks
  }
  pasang(() => {
    if (terpilih && !lebar.current) terpilih = null
    else if (cari) cari = ''
    else return false
    return true
  }, scan)
</script>

{#snippet kiri()}
  {@render atas()}
  {#if barang.length}
    <CariScan bind:nilai={cari} label={t('Cari yang mau dibuat', 'Search items to make')} onenter={() => daftar[0] && (terpilih = daftar[0])} {scan} />
  {/if}
  <div class="gulir" bind:this={wadah}>
    {#if daftar.length}
      <Maya isi={daftar} {wadah} tinggi={60} kunci={(s) => s.sku}>
        {#snippet satu(s)}<BarisSku {s} ket={ket(s)} terpilih={terpilih?.sku === s.sku} onpilih={() => (terpilih = s)} />{/snippet}
      </Maya>
    {:else if cari.trim()}
      <div class="kosong"><Kosong judul={t(`Nggak ada “${cari.trim()}”`, `No match for “${cari.trim()}”`)}><Tombol onklik={() => (cari = '')}>{t('Lihat semua', 'Show all')}</Tombol></Kosong></div>
    {:else}
      <div class="kosong">
        <Kosong
          judul={t('Belum ada barang yang dibikin buat stok', 'Nothing to make ahead yet')}
          ket={t('Isi resep di barangnya dan nyalakan hitung stoknya, lalu catat di sini tiap kali bikin. Yang baru dibuat waktu dipesan nggak perlu dicatat.', "Add a recipe to an item and turn on Track stock, then log each batch here. Made-to-order items don't need logging.")}
        >
          <Tombol onklik={() => kasir.pindah('barang')}>{t('Buka daftar barang', 'Open Items')}</Tombol>
        </Kosong>
      </div>
    {/if}
  </div>
{/snippet}

{#snippet panel()}
  {#key terpilih?.sku}
    {#if terpilih}<IsianBuat s={terpilih} selesai={() => (terpilih = null)} />{/if}
  {/key}
{/snippet}

<DuaBidang judul={terpilih?.nama ?? ''} terbuka={!!terpilih} tutup={() => (terpilih = null)} {kiri} {panel} />

<style>
  .gulir {
    flex: 1;
    min-height: 0;
    padding: 0 calc(var(--tepi) - 8px) var(--tepi);
  }
  .kosong {
    padding: 0 8px;
  }
</style>
