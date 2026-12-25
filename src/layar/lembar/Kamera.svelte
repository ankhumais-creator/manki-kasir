<script lang="ts">
  import { untrack } from 'svelte'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { pindaiKamera } from '../../perangkat/kamera.ts'
  import { bunyi } from '../../perangkat/pindai.ts'

  /** Memindai terus-menerus: tiap kode langsung masuk keranjang dan terlihat di bawah gambarnya. */
  let video = $state<HTMLVideoElement>()
  let keadaan = $state<'siap-siap' | 'jalan' | 'gagal'>('siap-siap')
  let salah = $state('')
  let coba = $state(0)
  /** Naik tiap kode terbaca, untuk kilatan di bingkainya. */
  let kena = $state(0)
  let baru = $state<string[]>([])

  let akhir = '', kapan = 0
  function dapat(kode: string) {
    const kini = performance.now()
    // Barang yang masih dipegang di depan kamera terus terbaca; itu tetap satu barang.
    const samaTerus = kode === akhir && kini - kapan < 2200
    kapan = kini
    if (samaTerus) return
    akhir = kode
    if (kasir.lembar || kasir.persetujuan) return
    kena++
    navigator.vibrate?.(40)
    bunyi(kasir.pindai(kode) !== 'takdikenal')
  }

  $effect(() => {
    void coba
    if (!video) return
    let pergi = false
    let matikan = () => {}
    keadaan = 'siap-siap'
    pindaiKamera(video, dapat).then(
      (henti) => {
        if (pergi) return henti()
        matikan = henti
        keadaan = 'jalan'
      },
      (e) => {
        if (pergi) return
        salah = pesanSalah(e)
        keadaan = 'gagal'
      },
    )
    return () => {
      pergi = true
      matikan()
    }
  })

  // Yang baru masuk ada di atas, termasuk barang yang lebih dulu ditanya variannya.
  let semula = kasir.aktif
  $effect(() => {
    const kunci = kasir.aktif
    if (!kunci || kunci === semula) return
    semula = null
    baru = [kunci, ...untrack(() => baru).filter((x) => x !== kunci)].slice(0, 4)
  })
  const daftar = $derived(baru.map((kunci) => kasir.keranjang.findIndex((k) => k.kunci === kunci)).filter((i) => i >= 0))

  const tutup = () => (kasir.kamera = false)
</script>

<Lembar judul={t('Scan barcode', 'Scan barcode')} {tutup}>
  <div class="layar">
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} playsinline muted></video>
    {#if keadaan === 'jalan'}
      <span class="garis" aria-hidden="true"></span>
      {#key kena}{#if kena}<span class="kilat" aria-hidden="true"></span>{/if}{/key}
    {:else}
      <div class="ket">
        {#if keadaan === 'gagal'}
          <p>{salah}</p>
          <Tombol onklik={() => coba++}>{t('Coba lagi', 'Try again')}</Tombol>
        {:else}<p>{t('Menyalakan kamera', 'Starting camera')}</p>{/if}
      </div>
    {/if}
  </div>
  {#if daftar.length}
    <ul>
      {#each daftar as i (kasir.keranjang[i].kunci)}
        {const k = $derived(kasir.keranjang[i])}
        {const h = $derived(kasir.hitungan.baris[i])}
        {const barang = $derived(data.barangnya(k.id)!)}
        <li>
          <Cip {barang} sisi={44} />
          <span class="nama"><b class="potong">{h.nama}</b><span class="redup angka">{rp(h.kotor - h.potongan)}</span></span>
          <button type="button" aria-label={t(`Kurangi ${h.nama}`, `Decrease ${h.nama}`)} onclick={() => kasir.geser(k.kunci, -1)}><Ikon nama="minus" /></button>
          <output>{jumlah(k.jumlah)}</output>
          <button type="button" aria-label={t(`Tambah ${h.nama}`, `Increase ${h.nama}`)} onclick={() => kasir.geser(k.kunci, 1)}><Ikon nama="plus" /></button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="redup petunjuk">{t('Arahkan garis kuning ke barcode. Barang langsung masuk keranjang, satu demi satu.', 'Point the yellow line at a barcode. Items go straight into the cart, one by one.')}</p>
  {/if}
  {#snippet kaki()}
    <Tombol ragam="aksi" besar onklik={tutup}>{kasir.keranjang.length ? t(`Selesai, ${rp(kasir.tagihan)}`, `Done, ${rp(kasir.tagihan)}`) : t('Selesai', 'Done')}</Tombol>
  {/snippet}
</Lembar>

<style>
  .layar {
    position: relative;
    aspect-ratio: 4 / 3;
    max-height: 44vh;
    width: 100%;
    border-radius: var(--sudut-luar);
    overflow: hidden;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
  }
  video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .garis {
    position: absolute;
    left: 12%;
    right: 12%;
    top: calc(50% - 2px);
    height: 4px;
    border-radius: 2px;
    background: var(--aksi);
  }
  .kilat {
    position: absolute;
    inset: 0;
    background: var(--aksi);
    opacity: 0;
    animation: kilat var(--lambat) var(--lengkung);
  }
  @keyframes kilat {
    from {
      opacity: 0.7;
    }
  }
  .ket {
    position: absolute;
    inset: 0;
    display: grid;
    gap: var(--j3);
    place-content: center;
    justify-items: center;
    padding: var(--j5);
    text-align: center;
    font-weight: 600;
  }
  .ket :global(button) {
    color: var(--tinta);
  }
  ul {
    display: grid;
    gap: var(--sela);
    margin-top: var(--j3);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: flex;
    align-items: center;
    height: 60px;
    padding: 0 4px 0 8px;
    background: var(--kertas);
  }
  .nama {
    display: grid;
    flex: 1;
    min-width: 0;
    padding-left: 12px;
    line-height: 1.35;
  }
  b {
    font-weight: 600;
  }
  li button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 52px;
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  output {
    min-width: 28px;
    font: 780 1.25rem / 1 var(--lebar);
    text-align: center;
  }
  .petunjuk {
    margin-top: var(--j3);
  }
</style>
