<script lang="ts">
  import { untrack } from 'svelte'
  import { data } from '../../aplikasi/data.svelte.ts'
  import Tombol from '../../komponen/Tombol.svelte'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { denganSatuan } from '../../inti/uang.ts'
  import BarisGerak from './BarisGerak.svelte'
  import { uraiGerak, type Gerak } from './gerak.ts'
  import { semuaSku, skunya } from './sku.ts'

  /** Pergerakan stok satu barang dengan semua variannya, terbaru dulu. */
  let { barang }: { barang: Barang } = $props()

  const SEKALI = 40
  let maks = $state(SEKALI)
  let isi = $state.raw<Gerak[] | null>(null)
  let masihAda = $state(false)

  $effect(() => {
    void data.denyut
    const sku = semuaSku(barang).map((s) => s.sku), banyak = maks
    void Promise.all(sku.map((s) => db.gerakStok(s, banyak))).then((semua) =>
      untrack(() => {
        masihAda = semua.some((d) => d.length >= banyak)
        const sisa = new Map<string, number>(), lihatModal = !!data.saya && boleh(data.saya.peran, 'modal')
        // Tiap varian hanya dari dokumennya sendiri: dokumen lama milik varian lain akan melompati yang belum dimuat.
        isi = semua
          .flatMap((dok, i) => dok.flatMap((d) => uraiGerak([d], sisa, new Set([sku[i]]), lihatModal).map((g) => ({ n: d.n, g }))))
          .sort((a, b) => b.n - a.n)
          .map((x) => x.g)
      }),
    )
  })
</script>

<p class="redup">{t(`Stok sekarang ${denganSatuan(data.jumlahStok(barang) ?? 0, barang.satuan)}.`, `Current stock: ${denganSatuan(data.jumlahStok(barang) ?? 0, barang.satuan)}.`)}</p>
{#if isi?.length}
  <ul>
    {#each isi as g (g.kunci)}
      <li><BarisGerak g={barang.varian?.length ? { ...g, ket: [skunya(g.sku)?.varian?.nama, g.ket].filter(Boolean).join(', ') } : g} /></li>
    {/each}
  </ul>
  {#if masihAda}<Tombol onklik={() => (maks += SEKALI)}>{t('Muat yang lebih lama', 'Load older')}</Tombol>{/if}
{:else if isi}
  <p>{t('Belum ada pergerakan. Begitu barangnya masuk, terjual, atau dihitung, catatannya muncul di sini.', 'No movement yet. Records show up once this item is received, sold, or counted.')}</p>
{/if}

<style>
  ul {
    display: grid;
    gap: var(--sela);
    margin: 12px 0;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li {
    padding: 10px 14px;
    background: var(--kertas);
  }
  p + p {
    margin-top: 12px;
  }
</style>
