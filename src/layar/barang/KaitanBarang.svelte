<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { stokCabang } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Barang, Seribu } from '../../inti/jenis.ts'
  import { denganSatuan } from '../../inti/uang.ts'
  import { dipakaiDi } from './resep.ts'

  /** Hubungan barang ini dengan yang lain: barang yang dibuat darinya, dan stoknya di tiap cabang. */
  let { barang: b }: { barang: Barang } = $props()

  const pemakai = $derived(dipakaiDi(b))
  let cabang = $state.raw<{ id: string; nama: string; jumlah: Seribu }[]>([])
  $effect(() => {
    void data.denyut
    if (!b.lacak || !data.punya('stok') || data.setelan.cabang.length < 2) return void (cabang = [])
    void Promise.all(data.semuaSku(b).map(stokCabang)).then((sku) => {
      cabang = sku[0].flatMap(({ cabang: c }, i) => {
        const jumlah = sku.reduce((t, s) => t + s[i].jumlah, 0)
        return c.nonaktif && !jumlah ? [] : [{ id: c.id, nama: c.nama, jumlah }]
      })
    })
  })
</script>

{#if cabang.length}
  <h3>{t('Stok tiap cabang', 'Stock by branch')}</h3>
  <ul>
    {#each cabang as c (c.id)}
      <li>
        <span>{c.nama}{c.id === data.lokal.cabang ? t(' (di sini)', ' (here)') : ''}</span>
        <b class={['angka', { habis: c.jumlah <= 0 }]}>{denganSatuan(c.jumlah, b.satuan)}</b>
      </li>
    {/each}
  </ul>
{/if}
{#if pemakai.length}
  <h3>{t('Dipakai di', 'Used in')}</h3>
  <ul>
    {#each pemakai as p (p.barang.id)}
      <li>
        <button type="button" onclick={() => kasir.bukaBarang({ id: p.barang.id })}>
          <span>{p.barang.nama}</span><span class="redup angka">{denganSatuan(p.jumlah, b.satuan)} per {p.barang.satuan}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  h3 {
    margin: 20px 0 6px;
    font-weight: 600;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li {
    background: var(--kertas);
  }
  li:not(:has(button)),
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: 100%;
    min-height: 48px;
    padding: 8px 14px;
    text-align: left;
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  button span:last-child {
    text-align: right;
  }
  b {
    font-weight: 650;
    white-space: nowrap;
  }
  .habis {
    color: var(--bahaya);
  }
</style>
