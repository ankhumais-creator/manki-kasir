<script lang="ts" module>
  export interface Batang {
    kunci: string
    /** Tulisan di bawah sumbu. */
    sumbu: string
    /** null: belum berjalan. */
    nilai: number | null
    /** Pembandingnya, digambar sebagai garis pendek. */
    biasa?: number
    /** Baris keterangan di bawah angkanya. */
    ket: string[]
  }
</script>

<script lang="ts">
  import { t } from '../inti/bahasa.ts'
  import { rp, rpRingkas } from '../inti/uang.ts'

  /** Grafik batang rupiah satu seri. Angkanya terbaca dengan disentuh, tetikus, atau panah kiri kanan. */
  let { isi, label, legenda }: { isi: Batang[]; label: string; legenda?: { batang: string; biasa: string } } = $props()

  const tertinggi = $derived(Math.max(1000, ...isi.map((b) => Math.max(b.nilai ?? 0, b.biasa ?? 0))))
  /** Garis bantu di angka bulat, paling banyak tiga. */
  const langkah = $derived.by(() => {
    const kasar = tertinggi / 3
    const pangkat = 10 ** Math.floor(Math.log10(kasar))
    return [1, 2, 2.5, 5, 10].map((k) => k * pangkat).find((n) => n >= kasar)!
  })
  const atas = $derived(langkah * Math.ceil((tertinggi * 1.02) / langkah))
  const garis = $derived(Array.from({ length: Math.round(atas / langkah) + 1 }, (_, i) => i * langkah))
  const tinggi = (n: number) => `${(Math.max(0, n) / atas) * 100}%`
  const letak = (i: number) => `${((i + 0.5) / isi.length) * 100}%`

  const puncak = $derived(isi.reduce((t, b, i) => ((b.nilai ?? 0) > (isi[t].nilai ?? 0) ? i : t), 0))
  let sorot = $state<number | null>(null)
  const kini = $derived(sorot === null ? undefined : isi[sorot])

  let lebar = $state(0)
  /** Tulisan sumbu dijarangkan sampai tidak bertabrakan. */
  const tiap = $derived(Math.max(1, Math.ceil(((Math.max(...isi.map((b) => b.sumbu.length)) * 7.5 + 7) * isi.length) / (lebar || 1))))

  const baca = (b: Batang) =>
    [b.nilai === null ? t('Belum mulai', 'Not yet') : rp(b.nilai), ...b.ket, b.biasa !== undefined && legenda ? `${legenda.biasa} ${rp(b.biasa)}` : ''].filter(Boolean)

  function arahkan(e: PointerEvent & { currentTarget: HTMLElement }) {
    const k = e.currentTarget.getBoundingClientRect()
    sorot = Math.max(0, Math.min(isi.length - 1, Math.floor(((e.clientX - k.left) / k.width) * isi.length)))
  }
  function geserPanah(e: KeyboardEvent) {
    const dari = sorot ?? puncak
    const ke = { ArrowLeft: dari - 1, ArrowRight: dari + 1, Home: 0, End: isi.length - 1 }[e.key]
    if (ke === undefined) return
    e.preventDefault()
    sorot = Math.max(0, Math.min(isi.length - 1, ke))
  }
</script>

<div class="wadah angka">
  {#if legenda}
    <div class="legenda">
      <span><i class="contoh"></i>{legenda.batang}</span>
      <span><i class="contohgaris"></i>{legenda.biasa}</span>
    </div>
  {/if}
  <div class="grafik">
    <div
      class="bidang"
      bind:clientWidth={lebar}
      role="slider"
      tabindex="0"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={isi.length - 1}
      aria-valuenow={sorot ?? puncak}
      aria-valuetext={baca(isi[sorot ?? puncak] ?? isi[0]).join(', ')}
      onpointerdown={arahkan}
      onpointermove={arahkan}
      onpointerleave={(e) => e.pointerType === 'mouse' && (sorot = null)}
      onkeydown={geserPanah}
      onblur={() => (sorot = null)}
    >
      {#each garis as g (g)}
        <span class="garis" style:bottom={tinggi(g)}><em>{g ? rpRingkas(g) : '0'}</em></span>
      {/each}
      {#each isi as b, i (b.kunci)}
        {#if b.nilai}
          <span class={['batang', { redam: kini && sorot !== i }]} style:left={letak(i)} style:height={tinggi(b.nilai)} style:width="min(24px, {64 / isi.length}%)"></span>
        {/if}
        {#if b.biasa}
          <span class="biasa" style:left={letak(i)} style:bottom={tinggi(b.biasa)} style:width="min(32px, {88 / isi.length}%)"></span>
        {/if}
      {/each}
      {#if kini && sorot !== null}
        {const [nilai, ...ket] = $derived(baca(kini))}
        <div class="info" style:left="clamp(84px, {letak(sorot)}, calc(100% - 84px))">
          <b>{nilai}</b>
          {#each ket as k (k)}<span>{k}</span>{/each}
        </div>
      {:else if isi[puncak]?.nilai}
        <b class="puncak" style:left="clamp(22px, {letak(puncak)}, calc(100% - 22px))" style:bottom="calc({tinggi(Math.max(isi[puncak].nilai, isi[puncak].biasa ?? 0))} + 6px)">
          {rpRingkas(isi[puncak].nilai)}
        </b>
      {/if}
    </div>
    <div class="sumbu" aria-hidden="true">
      {#each isi as b, i (b.kunci)}{#if i % tiap === 0}<span style:left={letak(i)}>{b.sumbu}</span>{/if}{/each}
    </div>
  </div>
</div>

<style>
  .wadah {
    --seri: #0b6e66;
    font-size: var(--h-catatan);
    color: var(--tinta-redup);
  }
  :global([data-tampil='gelap']) .wadah {
    --seri: #38cfc1;
  }
  .legenda {
    display: flex;
    flex-wrap: wrap;
    gap: 4px var(--j4);
  }
  .legenda span {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .contoh {
    width: 10px;
    height: 12px;
    border-radius: 3px 3px 0 0;
    background: var(--seri);
  }
  .contohgaris {
    width: 16px;
    height: 2px;
    background: var(--tinta);
  }
  .grafik {
    padding: var(--j4) 0 0 46px;
  }
  .bidang {
    position: relative;
    height: 184px;
    cursor: default;
    touch-action: pan-y;
  }
  .bidang:focus-visible {
    outline-offset: 4px;
  }
  .garis {
    position: absolute;
    left: 0;
    right: 0;
    height: 1px;
    background: var(--garis);
  }
  em {
    position: absolute;
    right: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%);
    font-style: normal;
    white-space: nowrap;
  }
  .batang {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    border-radius: 4px 4px 0 0;
    background: var(--seri);
    transition: opacity var(--cepat);
  }
  .redam {
    opacity: 0.45;
  }
  .biasa {
    position: absolute;
    height: 2px;
    margin-bottom: -1px;
    transform: translateX(-50%);
    background: var(--tinta);
    box-shadow: 0 0 0 1px var(--latar);
  }
  .puncak {
    position: absolute;
    transform: translateX(-50%);
    color: var(--tinta);
    font-weight: 700;
    white-space: nowrap;
  }
  .sumbu {
    position: relative;
    height: 20px;
    margin-top: 6px;
  }
  .sumbu span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .info {
    position: absolute;
    top: -14px;
    z-index: 1;
    display: grid;
    width: 168px;
    padding: 8px 11px 9px;
    transform: translateX(-50%);
    background: var(--tinta);
    color: var(--latar);
    border-radius: 6px;
    line-height: 1.35;
    pointer-events: none;
  }
  .info b {
    font-size: var(--h-isi);
    font-weight: 700;
  }
</style>
