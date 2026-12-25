<script lang="ts">
  import { t } from '../inti/bahasa.ts'
  import type { Seribu, Warna } from '../inti/jenis.ts'
  import { rp, denganSatuan } from '../inti/uang.ts'
  import { bagiBidang } from '../rupa/petak.ts'
  import Etiket from './Etiket.svelte'

  /** Barang terlaris: petak yang sama dengan di layar Jual, luasnya sebanding dengan omzetnya. */
  let {
    laku,
    onpilih,
  }: {
    /** Omzet terbesar dulu. */
    laku: { sku: string; nama: string; warna: Warna; satuan: string; jumlah: Seribu; omzet: number }[]
    /** Tanpa ini petaknya hanya untuk dilihat. */
    onpilih?: (sku: string) => void
  } = $props()

  let lebar = $state(0)
  let tinggi = $state(0)
  const sela = 3
  const banyak = $derived(lebar < 560 ? 7 : lebar < 900 ? 9 : 11)
  const berharga = $derived(laku.filter((l) => l.omzet > 0))
  const atas = $derived(berharga.slice(0, banyak))
  const lain = $derived(berharga.slice(banyak))
  const kotak = $derived(bagiBidang(atas.map((l) => l.omzet), lebar + sela, tinggi + sela))
</script>

<div class="peta" bind:clientWidth={lebar} bind:clientHeight={tinggi}>
  {#each kotak as k, i (atas[i].sku)}
    {const l = $derived(atas[i])}
    {const w = $derived(k.w - sela)}
    {const h = $derived(k.h - sela)}
    {const sisip = $derived(w > 150 ? 14 : 9)}
    {const bidang = $derived(w - 2 * sisip)}
    {const catatan = $derived(h > 104 && w > 102 ? 40 : h > 64 && w > 102 ? 20 : 0)}
    {const semua = $derived(`${l.nama}: ${rp(l.omzet)}, ${denganSatuan(l.jumlah, l.satuan)}`)}
    <svelte:element
      this={onpilih ? 'button' : 'div'}
      type={onpilih && 'button'}
      role={onpilih ? undefined : 'img'}
      class="petak k-{l.warna}"
      style:transform="translate({k.x}px,{k.y}px)"
      style:width="{w}px"
      style:height="{h}px"
      style:padding="{sisip}px"
      style:--bidang="{bidang}px"
      title={semua}
      aria-label={semua}
      onclick={onpilih && (() => onpilih(l.sku))}
    >
      <Etiket nama={l.nama} rasio={(h - 2 * sisip - catatan - 4) / bidang} maks={0.36} />
      {#if catatan}
        <span class="angka catat">
          <b>{rp(l.omzet)}</b>
          {#if catatan === 40}<span>{denganSatuan(l.jumlah, l.satuan)}</span>{/if}
        </span>
      {/if}
    </svelte:element>
  {/each}
</div>
{#if lain.length}
  {const sumbangan = $derived(rp(lain.reduce((n, l) => n + l.omzet, 0)))}
  <p class="redup angka">{t(`Penjualan dari ${lain.length} barang lain: ${sumbangan}.`, `${lain.length} more ${lain.length === 1 ? 'item' : 'items'} brought in ${sumbangan}.`)}</p>
{/if}

<style>
  .peta {
    position: relative;
    height: clamp(264px, 36vh, 520px);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .petak {
    position: absolute;
    left: 0;
    top: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: var(--b);
    color: var(--t);
    overflow: hidden;
  }
  .petak:focus-visible {
    outline-color: var(--t);
    outline-offset: -4px;
  }
  .catat {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 0 10px;
    line-height: 20px;
    white-space: nowrap;
  }
  .catat b {
    font-weight: 650;
  }
  p {
    margin-top: 8px;
    font-size: var(--h-catatan);
  }
  @media (max-width: 760px) {
    .peta {
      height: 440px;
    }
    .catat {
      font-size: var(--h-catatan);
    }
  }
</style>
