<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { cekSeri } from '../../aplikasi/usaha.ts'
  import DuaBidang from '../../komponen/DuaBidang.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import BarisSku from './BarisSku.svelte'
  import CariScan from './CariScan.svelte'
  import IsianSesuaikan from './IsianSesuaikan.svelte'
  import { pasang } from './keadaan.svelte.ts'
  import { keSeri } from './seri.ts'
  import { cariSku, dariKode, semuaSku, skunya, type Sku } from './sku.ts'

  /** Rusak, hilang, dipakai sendiri, atau salah catat. */
  let { atas }: { atas: Snippet } = $props()
  const lebar = new MediaQuery('min-width: 760px')
  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let terpilih = $state.raw<Sku[] | null>(null)
  /** Unit bernomor seri yang dipilih, juga dari hasil scan. */
  let unit = $state.raw<string[]>([])
  const pilih = (s: Sku[] | null, u: string[] = []) => ((terpilih = s), (unit = u))

  const barang = $derived(data.urut.filter((b) => b.lacak))
  const daftar = $derived(cari.trim() ? cariSku(cari, barang) : barang.flatMap(semuaSku))

  async function scanSeri(kode: string) {
    const u = await cekSeri(kode)
    const s = u?.keadaan === 'ada' && u.cabang === data.lokal.cabang ? skunya(u.sku) : undefined
    bunyi(!!s)
    if (!u || !s) return kasir.kabari(u ? t(`Nomor ${u.kode} sudah nggak ada di stok`, `Serial ${u.kode} is no longer in stock`) : t(`${kode} belum ada di daftar barang`, `${kode} isn't in your items`))
    pilih([s], terpilih?.length === 1 && terpilih[0].sku === s.sku ? [...new Set([...unit, u.kode])] : [u.kode])
  }
  function scan(kode: string): string {
    const kena = dariKode(kode)
    if (!kena && data.punya('seri')) return keSeri(kode) ?? (void scanSeri(kode), t(`Mencari nomor ${kode}.`, `Looking up ${kode}.`))
    const b = kena?.pilihan[0].barang
    bunyi(!!b?.lacak)
    if (kena && b?.lacak) {
      pilih(kena.pilihan)
      return t(`${b.nama} dibuka. Tutup kamera buat mengisinya.`, `${b.nama} is open. Close the camera to fill it in.`)
    }
    const teks = b ? t(`Stok ${b.nama} nggak dihitung`, `Stock isn't tracked for ${b.nama}`) : t(`Barcode ${kode} belum ada di daftar barang`, `Barcode ${kode} isn't in your items`)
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
  <CariScan bind:nilai={cari} label={t('Cari barangnya', 'Search items')} onenter={() => daftar[0] && pilih([daftar[0]])} {scan} />
  <div class="gulir" bind:this={wadah}>
    {#if daftar.length}
      <Maya isi={daftar} {wadah} tinggi={60} kunci={(s) => s.sku}>
        {#snippet satu(s)}<BarisSku {s} terpilih={terpilih?.[0].sku === s.sku} onpilih={() => pilih([s])} />{/snippet}
      </Maya>
    {:else if cari.trim()}
      <div class="kosong"><Kosong judul={t(`Nggak ada “${cari.trim()}”`, `No match for “${cari.trim()}”`)}><Tombol onklik={() => (cari = '')}>{t('Lihat semua barang', 'Show all items')}</Tombol></Kosong></div>
    {:else}
      <div class="kosong">
        <Kosong judul={t('Belum ada stok yang dihitung', 'No tracked stock yet')} ket={t('Tambahkan barangnya dulu.', 'Add items first.')}>
          <Tombol onklik={() => kasir.pindah('barang')}>{t('Buka daftar barang', 'Open Items')}</Tombol>
        </Kosong>
      </div>
    {/if}
  </div>
{/snippet}

{#snippet panel()}
  {#key terpilih}
    {#if terpilih}<IsianSesuaikan pilihan={terpilih} bind:unit selesai={() => pilih(null)} />{/if}
  {/key}
{/snippet}

<DuaBidang judul={terpilih?.length === 1 ? terpilih[0].nama : (terpilih?.[0].barang.nama ?? '')} terbuka={!!terpilih} tutup={() => (terpilih = null)} {kiri} {panel} />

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
