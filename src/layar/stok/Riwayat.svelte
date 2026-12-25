<script lang="ts">
  import { untrack, type Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { data } from '../../aplikasi/data.svelte.ts'
  import DuaBidang from '../../komponen/DuaBidang.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { JenisDokumen, SembarangDokumen } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { geserTanggal, namaHari, selisihHari, tulisTanggal } from '../../inti/jam.ts'
  import BarisGerak from './BarisGerak.svelte'
  import GerakStok from './GerakStok.svelte'
  import { uraiGerak, type Gerak } from './gerak.ts'
  import { pasang } from './keadaan.svelte.ts'
  import { skunya } from './sku.ts'

  /** Semua pergerakan stok, hari ini dulu. Ketuk satu untuk melihat riwayat barangnya. */
  let { atas }: { atas: Snippet } = $props()

  type Saring = 'semua' | 'masuk' | 'jual' | 'ubah'
  const JENIS: Record<Saring, JenisDokumen[]> = { semua: ['terima', 'jual', 'retur', 'stok', 'pindah'], masuk: ['terima', 'pindah'], jual: ['jual', 'retur'], ubah: ['stok'] }

  const lebar = new MediaQuery('min-width: 760px')
  let wadah = $state<HTMLElement>()
  let saring = $state<Saring>('semua')
  /** Berapa hari ke belakang yang dimuat. */
  let mundur = $state(2)
  let pertama = $state('')
  let gerak = $state.raw<Gerak[] | null>(null)
  let terpilih = $state('')
  const s = $derived(skunya(terpilih))

  void db.hariPertama(data.lokal.cabang).then((t) => (pertama = t ?? data.tgl))
  $effect(() => {
    void data.denyut
    const awal = geserTanggal(data.tgl, -mundur)
    void Promise.all(JENIS.semua.map((j) => db.padaTanggal(j, awal, data.tgl) as Promise<SembarangDokumen[]>)).then((d) =>
      untrack(() => {
        const dok = d.flat().sort((a, b) => (a.cap < b.cap ? 1 : -1))
        gerak = uraiGerak(dok, new Map(), null, !!data.saya && boleh(data.saya.peran, 'modal'))
      }),
    )
  })

  const hari = $derived.by(() => {
    const hasil = new Map<string, Gerak[]>()
    for (const g of gerak ?? []) if (JENIS[saring].includes(g.jenis) && !(saring === 'masuk' && g.ubah < 0)) hasil.set(g.tgl, [...(hasil.get(g.tgl) ?? []), g])
    return [...hasil]
  })
  const masihAda = $derived(!!pertama && geserTanggal(data.tgl, -mundur) > pertama)

  pasang(() => {
    if (!terpilih || lebar.current) return false
    terpilih = ''
    return true
  })
</script>

{#snippet kiri()}
  {@render atas()}
  <div class="saring">
    <Segmen
      label={t('Yang ditampilkan', 'Show')}
      pilihan={[
        { id: 'semua', teks: t('Semua', 'All') }, { id: 'masuk', teks: t('Masuk', 'In') },
        { id: 'jual', teks: t('Terjual', 'Sold') }, { id: 'ubah', teks: t('Koreksi', 'Changes') },
      ]}
      terpilih={saring}
      onpilih={(x) => (saring = x as Saring)}
    />
  </div>
  <div class="gulir" bind:this={wadah}>
    {#each hari as [tgl, isi] (tgl)}
      <h3>{tgl === data.tgl ? t('Hari ini', 'Today') : selisihHari(tgl, data.tgl) === 1 ? t('Kemarin', 'Yesterday') : `${namaHari(tgl)}, ${tulisTanggal(tgl)}`}</h3>
      <Maya {isi} {wadah} tinggi={72} sela={3} kunci={(g) => g.kunci}>
        {#snippet satu(g)}
          <button type="button" class={{ terpilih: terpilih === g.sku }} onclick={() => (terpilih = g.sku)}>
            <BarisGerak {g} nama={skunya(g.sku)?.nama ?? t('Barang yang sudah dihapus', 'Deleted item')} tanggal={false} />
          </button>
        {/snippet}
      </Maya>
    {:else}
      {#if gerak}
        <Kosong
          judul={masihAda ? t(`Nggak ada dalam ${mundur + 1} hari terakhir`, `Nothing in the last ${mundur + 1} days`) : t('Belum ada catatannya', 'No records yet')}
          ket={masihAda ? undefined : t('Barang yang masuk, terjual, dan dihitung ulang tercatat di sini dengan waktu dan orangnya.', 'Items received, sold, and recounted show up here with who did it and when.')}
        />
      {/if}
    {/each}
    {#if gerak && masihAda}<div class="lagi"><Tombol onklik={() => (mundur += 7)}>{t('Muat 7 hari sebelumnya', 'Load 7 more days')}</Tombol></div>{/if}
  </div>
{/snippet}

{#snippet panel()}
  {#if s}<GerakStok barang={s.barang} />{/if}
{/snippet}

<DuaBidang judul={s?.barang.nama ?? ''} terbuka={!!s} tutup={() => (terpilih = '')} {kiri} {panel} />

<style>
  .saring {
    padding: 4px var(--tepi) 8px;
    flex: none;
  }
  .gulir {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--tepi);
  }
  h3 {
    margin: 12px 0 8px;
    font-weight: 650;
  }
  button {
    display: flex;
    align-items: center;
    width: 100%;
    height: 100%;
    padding: 0 14px;
    background: var(--kertas-redup);
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas);
    }
  }
  .terpilih {
    background: var(--kertas);
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  .lagi {
    margin-top: 16px;
  }
</style>
