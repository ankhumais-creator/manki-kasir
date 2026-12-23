<script lang="ts">
  import { tenang } from '../../rupa/gerak.ts'
  import type { IdRentang } from './olah.ts'

  let {
    pilihan,
    awal,
    akhir,
    kini,
    onpilih,
  }: {
    pilihan: IdRentang
    /** Yang sedang tampil. Memilih tanggal sendiri berangkat dari sini. */
    awal: string
    akhir: string
    kini: string
    onpilih: (id: IdRentang, sendiri?: { awal: string; akhir: string }) => void
  } = $props()

  const RENTANG: { id: IdRentang; teks: string }[] = [
    { id: 'hariini', teks: 'Hari ini' },
    { id: 'kemarin', teks: 'Kemarin' },
    { id: '7hari', teks: '7 hari' },
    { id: 'bulanini', teks: 'Bulan ini' },
    { id: 'bulanlalu', teks: 'Bulan lalu' },
    { id: 'sendiri', teks: 'Pilih tanggal' },
  ]
  let tergeser = $state(false)

  function pilih(id: IdRentang, tombol: Element) {
    onpilih(id, { awal, akhir })
    tombol.scrollIntoView({ block: 'nearest', inline: 'center', behavior: tenang() ? 'auto' : 'smooth' })
  }
  /** Tanggal yang terbalik ditukar, bukan ditolak. */
  function ubah(a: string, z: string) {
    if (!a || !z) return
    const [x, y] = [a, z].map((t) => (t > kini ? kini : t)).sort()
    onpilih('sendiri', { awal: x, akhir: y })
  }
</script>

<div class={['rentang', { tergeser }]} role="group" aria-label="Rentang laporan" onscroll={(e) => (tergeser = e.currentTarget.scrollLeft > 8)}>
  {#each RENTANG as r (r.id)}
    <button type="button" class={{ aktif: r.id === pilihan }} aria-pressed={r.id === pilihan} onclick={(e) => pilih(r.id, e.currentTarget)}>{r.teks}</button>
  {/each}
</div>
{#if pilihan === 'sendiri'}
  <div class="tanggal angka">
    <label>Dari <input type="date" max={kini} value={awal} onchange={(e) => ubah(e.currentTarget.value, akhir)} /></label>
    <label>sampai <input type="date" max={kini} value={akhir} onchange={(e) => ubah(awal, e.currentTarget.value)} /></label>
  </div>
{/if}

<style>
  .rentang {
    --awal: 0px;
    --pudar: 24px;
    flex: 1;
    display: flex;
    min-width: 0;
    margin-left: -10px;
    padding-right: var(--pudar);
    overflow-x: auto;
    scrollbar-width: none;
    mask-image: linear-gradient(to right, transparent, #000 var(--awal), #000 calc(100% - var(--pudar)), transparent);
  }
  .tergeser {
    --awal: 24px;
  }
  button {
    flex: none;
    min-height: 44px;
    padding: 0 10px;
    font-weight: 550;
    white-space: nowrap;
    color: var(--tinta-redup);
  }
  @media (hover: hover) {
    button:hover {
      color: var(--tinta);
    }
  }
  .aktif {
    color: var(--tinta);
    font-weight: 700;
    box-shadow: inset 0 -3px var(--tinta);
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  .tanggal {
    order: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    width: 100%;
  }
  label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--tinta-redup);
  }
  input {
    min-height: 44px;
    padding: 0 12px;
    background: var(--kertas);
    border: 1px solid var(--garis);
    border-radius: var(--sudut);
    color: var(--tinta);
    font-weight: 600;
  }
</style>
