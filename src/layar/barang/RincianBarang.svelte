<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Etiket from '../../komponen/Etiket.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { rp, denganSatuan } from '../../inti/uang.ts'
  import { semuaSku, skunya, stokSku } from '../stok/sku.ts'
  import KaitanBarang from './KaitanBarang.svelte'
  import { tulisGaransi } from './rancangan.ts'

  /** Untuk kasir: semua harga dan stok satu barang, tanpa modal dan tanpa isian. */
  let { barang: b }: { barang: Barang } = $props()
  const foto = $derived(data.foto(b.foto))
  const harga = $derived<[string, number][]>([
    ...(b.varian?.some((v) => v.harga) ? b.varian.map((v): [string, number] => [v.nama, v.harga ?? b.harga]) : [[`Per ${b.satuan}`, b.harga] as [string, number]]),
    ...(b.grosir ?? []).map((g): [string, number] => [t(`Beli mulai ${denganSatuan(g.mulai, b.satuan)}`, `${denganSatuan(g.mulai, b.satuan)} or more`), g.harga]),
    ...(b.hargaMember ? [['Member', b.hargaMember] as [string, number]] : []),
    ...(b.satuanLain ?? []).map((s): [string, number] => [t(`Per ${s.nama}, isi ${denganSatuan(s.isi, b.satuan)}`, `Per ${s.nama} of ${denganSatuan(s.isi, b.satuan)}`), s.harga]),
  ])
  const kode = $derived([...(b.barcode ?? []), ...(b.varian ?? []).flatMap((v) => v.barcode ?? []), ...(b.satuanLain ?? []).flatMap((s) => s.barcode ?? [])])
</script>

<div class={['pratinjau', `k-${b.warna}`, { berfoto: foto }]}>
  {#if foto}<img src={foto} alt={t(`Foto ${b.nama}`, `Photo of ${b.nama}`)} />{/if}
  <div class="tulis"><Etiket nama={b.nama} rasio={foto ? 0.9 : 0.42} maks={foto ? 0.3 : 0.2} /><span>{[b.isi, data.kategorinya(b.kategori)].filter(Boolean).join(', ')}</span></div>
</div>

{#snippet daftar(judul: string, isi: { nama: string; nilai: string; tipis?: boolean }[])}
  <h3>{judul}</h3>
  <dl>
    {#each isi as x, i (i)}<div><dt>{x.nama}</dt><dd class={['angka', { tipis: x.tipis }]}>{x.nilai}</dd></div>{/each}
  </dl>
{/snippet}

{@render daftar(t('Harga', 'Price'), harga.map(([nama, n]) => ({ nama, nilai: n ? rp(n) : t('ditanya saat dijual', 'set at checkout') })))}
{#if b.lacak && data.punya('stok')}
  {@render daftar(t('Stok', 'Stock'), semuaSku(b).map((s) => ({ nama: s.varian?.nama ?? t('Sekarang', 'Current'), nilai: denganSatuan(stokSku(s.sku), b.satuan), tipis: stokSku(s.sku) <= 0 })))}
{/if}
{#if b.resep?.length}
  {@render daftar(t('Dibuat dari', 'Made from'), b.resep.map((r) => ({ nama: skunya(r.sku)?.nama ?? t('Bahan sudah dihapus', 'Deleted ingredient'), nilai: denganSatuan(r.jumlah, skunya(r.sku)?.barang.satuan ?? '') })))}
{/if}
{#if b.garansi || b.seri || b.kedaluwarsa}
  {@render daftar(t('Keterangan', 'Details'), [
    ...(b.garansi ? [{ nama: t('Garansi', 'Warranty'), nilai: tulisGaransi(b.garansi) }] : []),
    ...(b.seri ? [{ nama: t('Nomor seri', 'Serial number'), nilai: t('tiap unit', 'each unit') }] : []),
    ...(b.kedaluwarsa ? [{ nama: t('Tanggal kedaluwarsa', 'Expiry date'), nilai: t('dicatat', 'tracked') }] : []),
  ])}
{/if}
<KaitanBarang barang={b} />
{#if kode.length}{@render daftar('Barcode', kode.map((k) => ({ nama: k, nilai: '' })))}{/if}

<style>
  .pratinjau {
    --bidang: calc(100cqw - 32px);
    display: grid;
    background: var(--b);
    color: var(--t);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .berfoto {
    --bidang: calc(50cqw - 32px);
    grid-template-columns: 1fr 1fr;
  }
  img {
    width: 100%;
    height: 100%;
    max-height: 176px;
    object-fit: cover;
  }
  .tulis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    min-height: 150px;
    padding: 16px;
    font-weight: 600;
  }
  h3 {
    margin: 20px 0 6px;
    font-weight: 600;
  }
  dl {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 11px 14px;
    background: var(--kertas);
  }
  dt {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  dd {
    font-weight: 650;
    white-space: nowrap;
  }
  .tipis {
    color: var(--bahaya);
  }
</style>
