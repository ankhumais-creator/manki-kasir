<script lang="ts">
  import { tick } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  import { boleh } from '../inti/izin.ts'
  import type { Barang } from '../inti/jenis.ts'
  import { jumlah, rp } from '../inti/uang.ts'
  import Cip from '../komponen/Cip.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kategori from '../komponen/Kategori.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Maya from '../komponen/Maya.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { terbangkan } from '../komponen/terbang.ts'
  import { adaKamera } from '../perangkat/kamera.ts'
  import { pasang } from '../perangkat/pasang.svelte.ts'

  const SELA = 7
  const TINGGI_BARIS = 58

  let wadah = $state<HTMLElement>()
  let isian: HTMLInputElement
  let petak = $state(data.lokal.petak !== 'daftar')

  // Kartu katalog presisi: 2 kolom di HP, 3–6 kolom di tablet/desktop mengikuti lebar etalase.
  let lebar = $state(0)
  const lapang = new MediaQuery('min-width: 760px')
  const kolom = $derived(Math.max(2, Math.floor((lebar + SELA) / (lapang.current ? 182 : 162))))
  const tinggiPetak = $derived(lapang.current ? 124 : 114)

  const sentuh = new MediaQuery('pointer: coarse')
  const kamera = $derived(sentuh.current && adaKamera())
  const bolehTambah = $derived(!!data.saya && boleh(data.saya.peran, 'barang'))
  const kategori = $derived([{ id: '', nama: t('Semua', 'All') }, ...data.setelan.kategori])
  const teksCari = $derived(kasir.cari.trim())

  $effect(() => {
    void teksCari
    void kasir.kategori
    wadah?.scrollTo(0, 0)
  })

  async function ketuk(b: Barang, el: Element) {
    if (!kasir.pilih({ barang: b })) return
    navigator.vibrate?.(8)
    await tick()
    terbangkan(b, el, kasir.aktif)
  }

  /** Enter: barcode yang diketik lengkap, atau hasil pertama. */
  function ambil() {
    if (!teksCari) return
    const kena = data.indeks.kodenya(teksCari) ?? (kasir.hasilCari.length ? { barang: kasir.hasilCari[0] } : undefined)
    if (kena) {
      kasir.pilih(kena)
      kasir.cari = ''
    } else if (/^\d{6,}$/.test(teksCari)) kasir.pindai(teksCari)
  }

  function panah(e: KeyboardEvent) {
    const semua = [...wadah!.querySelectorAll<HTMLElement>('.barang')]
    const i = semua.indexOf(document.activeElement as HTMLElement)
    if (i < 0) return
    const turun = petak ? kolom : kolomDaftar
    const geser = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: turun, ArrowUp: -turun }[e.key]
    if (!geser) return
    e.preventDefault()
    if (i + geser < 0) isian.focus()
    else semua[Math.min(semua.length - 1, i + geser)].focus()
  }

  function gantiTampilan() {
    petak = !petak
    void data.aturLokal({ petak: petak ? 'petak' : 'daftar' })
  }

  const kolomDaftar = $derived(Math.max(1, Math.floor(lebar / 310)))

  function harga(b: Barang): string {
    const semua = b.varian?.length ? b.varian.map((v) => v.harga ?? b.harga) : [b.harga]
    const murah = Math.min(...semua)
    if (Math.max(...semua) > murah) return t(`mulai ${rp(murah)}`, `from ${rp(murah)}`)
    return murah ? rp(murah) : t('isi harga', 'enter price')
  }
  const ukuran = (b: Barang) => b.isi || (b.timbang || ['set', 'pasang', 'pair'].includes(b.satuan) ? `/${b.satuan}` : '')
  const stokP = (b: Barang, s: number) => Math.min(100, s > 0 ? Math.max(8, Math.round((s * 20) / Math.max(b.batasStok || 10000, 10000))) : 0)
</script>

{#snippet lencana(banyak: number)}
  <span class="hanya-pembaca">{t('di keranjang ', 'in cart ')}</span>{jumlah(banyak)}
{/snippet}

{#snippet kemasan(b: Barang, i: number)}
  {const banyak = $derived(kasir.diKeranjang[b.id])}
  {const foto = $derived(data.foto(b.foto))}
  {const stok = $derived(data.jumlahStok(b))}
  {const rendah = $derived(data.menipis(b) || (stok !== null && stok <= 0))}
  {const teks = $derived(harga(b))}
  <button
    type="button"
    class={['barang kemasan', { ada: banyak, pertama: teksCari && !i }]}
    onclick={(e) => ketuk(b, e.currentTarget)}
  >
    <span class="sku-atas">
      <span class="pil-satuan potong">{b.satuan || 'pcs'}</span>
      {#if banyak}{#key banyak}<span class="lencana">{@render lencana(banyak)}</span>{/key}
      {:else if b.isi}<em class="kode potong">{b.isi}</em>{/if}
    </span>
    <span class="sku-tengah">
      {#if foto}<img src={foto} alt="" />{/if}
      <span class="judul">{b.nama}</span>
    </span>
    {#if stok !== null}
      <span class={['bilah-stok', { rendah }]} aria-hidden="true"><i style:width="{stokP(b, stok)}%"></i></span>
    {/if}
    <span class="harga angka">
      <b>{teks}</b>
      {#if stok !== null}
        <em class={{ rendah }}>{stok > 0 ? t(`Stok ${jumlah(stok)}`, `Stock ${jumlah(stok)}`) : t('Habis', 'Out')}</em>
      {:else if ukuran(b)}
        <em class="potong">{ukuran(b)}</em>
      {/if}
    </span>
  </button>
{/snippet}

{#snippet baris(b: Barang, i: number)}
  {const banyak = $derived(kasir.diKeranjang[b.id])}
  {const sisa = $derived(data.menipis(b) ? data.jumlahStok(b) : null)}
  <button
    type="button"
    class={['barang baris', `k-${b.warna}`, { ada: banyak, pertama: teksCari && !i }]}
    onclick={(e) => ketuk(b, e.currentTarget)}
  >
    <span class="muka">
      <Cip barang={b} sisi={44} />
      {#if banyak}{#key banyak}<b>{@render lencana(banyak)}</b>{/key}{/if}
    </span>
    <span class="nama"><span>{b.nama}</span>{#if sisa === null}<em class="potong">{ukuran(b)}</em>{:else}<em class="rendah">{sisa > 0 ? t(`sisa ${jumlah(sisa)}`, `${jumlah(sisa)} left`) : t('habis', 'out')}</em>{/if}</span>
    <span class="angka">{harga(b)}</span>
  </button>
{/snippet}

<Kepala />

<div class="alat">
  <label class={['cari', { isi: kasir.cari }]}>
    <Ikon nama="magnifying-glass" />
    <span class="hanya-pembaca">{t('Cari barang', 'Search items')}</span>
    <input
      bind:this={isian}
      bind:value={kasir.cari}
      data-cari
      type="text"
      placeholder={t('Cari atau scan barcode', 'Search or scan barcode')}
      autocomplete="off"
      enterkeyhint="done"
      onfocus={(e) => e.currentTarget.select()}
      onkeydown={(e) => {
        if (e.key === 'Enter') ambil()
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          wadah?.querySelector<HTMLElement>('.barang')?.focus()
        }
      }}
    />
    <kbd>F2</kbd>
    {#if kasir.cari}
      <button type="button" class="hapus" aria-label={t('Hapus pencarian', 'Clear search')} onclick={() => ((kasir.cari = ''), isian.focus())}>
        <Ikon nama="x" ukuran={18} />
      </button>
    {/if}
  </label>

  <div class="saring">
    <Kategori pilihan={kategori} terpilih={teksCari ? null : kasir.kategori} onpilih={(k) => ((kasir.kategori = k), (kasir.cari = ''))} />
  </div>

  <button type="button" class="tombol" aria-label={petak ? t('Tampilkan sebagai daftar', 'Show as list') : t('Tampilkan sebagai kartu', 'Show as tiles')} onclick={gantiTampilan}>
    <Ikon nama={petak ? 'rows' : 'grid-four'} ukuran={22} />
  </button>
  {#if kamera}
    <button type="button" class="tombol" aria-label={t('Scan barcode pakai kamera', 'Scan barcode with camera')} onclick={() => (kasir.kamera = true)}>
      <Ikon nama="barcode" ukuran={24} />
    </button>
  {/if}
</div>

{#if pasang.versiBaru && kasir.layar === 'jual' && !kasir.keranjang.length && !kasir.lembar && !kasir.persetujuan && !kasir.kamera}
  <p class="versi"><span>{t('Versi baru siap.', 'New version ready.')}</span><button type="button" onclick={pasang.pakaiVersiBaru}>{t('Pakai sekarang', 'Update now')}</button></p>
{/if}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="etalase gulir" bind:this={wadah} onkeydown={panah}>
  <div bind:clientWidth={lebar}>
    {#if !kasir.hasilCari.length}
      <div class="kosong">
        {#if teksCari}
          <p class="kelompok">{t(`Nggak ada “${teksCari}”.`, `No “${teksCari}” found.`)}</p>
          <p class="redup">
            {bolehTambah
              ? t('Cek ejaannya, atau tambah sebagai barang baru biar bisa langsung dijual.', 'Check the spelling, or add it as a new item and sell it right away.')
              : t('Cek ejaannya, atau minta pemilik tambah barang ini.', 'Check the spelling, or ask the owner to add it.')}
          </p>
        {:else if data.urut.length}
          <p class="kelompok">{t(`Belum ada barang di ${data.kategorinya(kasir.kategori)}.`, `No items in ${data.kategorinya(kasir.kategori)} yet.`)}</p>
          <p class="redup">{t('Kategori barang bisa diganti kapan aja di layar Barang.', "You can change an item's category anytime on the Items screen.")}</p>
        {:else}
          <p class="kelompok">{t('Belum ada barang.', 'No items yet.')}</p>
          <p class="redup">{bolehTambah ? t('Tambah satu, lalu langsung bisa dijual dari sini.', 'Add one, then sell it right from here.') : t('Minta pemilik tambah barang dulu.', 'Ask the owner to add items first.')}</p>
        {/if}
        {#if bolehTambah}
          <Tombol ikon="plus" onklik={() => kasir.bukaBarang({ nama: teksCari || undefined })}>
            {teksCari ? t('Tambah barang ini', 'Add this item') : data.urut.length ? t('Tambah barang', 'Add item') : t('Tambah barang pertama', 'Add first item')}
          </Tombol>
        {/if}
      </div>
    {:else if lebar && petak}
      <div class="mosaik">
        <Maya isi={kasir.hasilCari} {wadah} tinggi={tinggiPetak} {kolom} sela={SELA} kunci={(b) => b.id} satu={kemasan} />
      </div>
    {:else if lebar}
      <Maya isi={kasir.hasilCari} {wadah} tinggi={TINGGI_BARIS} kolom={kolomDaftar} kunci={(b) => b.id} satu={baris} />
    {/if}
  </div>
</div>

<style>
  /* Alat. HP: di bawah, tepat di atas lempeng, terjangkau jempol. */
  .alat {
    order: 2;
    display: flex;
    align-items: center;
    height: 52px;
    padding: 0 4px;
    flex: none;
  }
  .cari {
    position: relative;
    display: flex;
    align-items: center;
    height: 44px;
    width: 44px;
    padding-left: 12px;
    border-radius: var(--sudut);
    overflow: hidden;
    flex: none;
    cursor: text;
  }
  .cari input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0 10px;
    border: 0;
    background: none;
    outline: none;
    font-size: 1rem;
    opacity: 0;
  }
  .cari input::placeholder {
    color: var(--tinta-redup);
    opacity: 1;
  }
  .cari:focus-within,
  .cari.isi {
    flex: 1;
    margin: 0 4px;
    background: var(--kertas);
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
  .cari:focus-within input,
  .cari.isi input {
    opacity: 1;
  }
  .cari:focus-within ~ .saring,
  .cari.isi ~ .saring {
    display: none;
  }
  .cari kbd {
    display: none;
  }
  .hapus {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
  .saring {
    flex: 1;
    min-width: 0;
  }
  .tombol {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    .tombol:hover {
      background: var(--kertas);
    }
  }

  .versi {
    order: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    padding-left: var(--tepi);
    background: var(--kertas-redup);
    font-weight: 550;
    flex: none;
  }
  .versi button {
    min-height: 44px;
    padding: 0 var(--tepi);
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .etalase {
    flex: 1;
    min-height: 0;
  }

  .kemasan {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding: 9px 10px;
    background: var(--kertas);
    border: 1px solid var(--garis);
    border-left: 3px solid transparent;
    border-radius: var(--sudut);
    font-size: var(--h-catatan);
    overflow: hidden;
  }
  .kemasan.ada {
    border-color: var(--aksi);
  }
  .barang:focus-visible {
    outline-offset: -3px;
    outline-color: var(--fokus);
    z-index: 1;
  }
  .sku-atas,
  .harga {
    display: flex;
    justify-content: space-between;
    gap: 6px;
  }
  .sku-atas {
    align-items: center;
    min-height: 20px;
  }
  .pil-satuan {
    padding: 2px 6px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--aksi) 12%, transparent);
    color: var(--aksi);
    font: 700 0.6875rem / 1.2 var(--teks);
    text-transform: uppercase;
    max-width: 68%;
  }
  .kode {
    color: var(--tinta-redup);
    font: 600 0.6875rem / 1 var(--teks);
  }
  .sku-tengah {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-height: 0;
  }
  .sku-tengah img {
    width: 38px;
    height: 38px;
    flex: none;
    object-fit: cover;
    border-radius: 4px;
  }
  .judul,
  .baris .nama > span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .judul {
    font: 600 0.875rem / 1.24 var(--teks);
  }
  .bilah-stok {
    height: 3px;
    border-radius: 2px;
    background: var(--garis);
    overflow: hidden;
    flex: none;
  }
  .bilah-stok i {
    display: block;
    height: 100%;
    background: var(--aksi);
  }
  .rendah i {
    background: var(--bahaya);
  }
  .harga {
    align-items: baseline;
    margin-top: auto;
    white-space: nowrap;
  }
  .harga b {
    font: 700 0.875rem / 1.2 var(--teks);
  }
  em {
    font: 500 0.75rem / 1.2 var(--teks);
    color: var(--tinta-redup);
  }
  em.rendah {
    color: var(--bahaya);
    font-weight: 700;
  }
  .lencana {
    min-width: 22px;
    padding: 0 6px;
    border-radius: 4px;
    background: var(--aksi);
    color: var(--aksi-tinta);
    font: 700 0.75rem / 20px var(--teks);
    text-align: center;
    animation: lompat 180ms var(--lengkung);
  }
  @keyframes lompat {
    from {
      transform: scale(1.25);
    }
  }

  /* Daftar padat */
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-width: 0;
    margin: 0 6px;
    padding: 0 10px 0 7px;
    border-radius: 6px;
    font-weight: 600;
    overflow: hidden;
  }
  .baris:focus-visible {
    outline-color: var(--fokus);
  }
  @media (hover: hover) {
    .baris:hover {
      background: var(--kertas-redup);
    }
  }
  .baris:active,
  .baris.ada {
    background: var(--kertas);
  }
  .baris .nama {
    display: grid;
    min-width: 0;
    line-height: 1.2;
    font-size: 1rem;
  }
  .baris em {
    font-size: var(--h-catatan);
  }
  /* Di keranjang: jumlahnya menutupi gambar, jadi barisnya terbaca "5 Mi goreng". */
  .muka {
    position: relative;
  }
  .muka b {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--aksi);
    color: var(--aksi-tinta);
    border-radius: 6px;
    font: 700 1rem / 1 var(--teks);
    animation: lompat 180ms var(--lengkung);
  }

  /* Yang diambil kalau Enter ditekan. */
  @media (hover: hover) {
    .kemasan:hover,
    .kemasan.pertama,
    .baris.pertama {
      box-shadow: inset 0 0 0 2px var(--aksi);
    }
  }

  .kosong {
    display: grid;
    justify-items: start;
    gap: var(--j3);
    max-width: 380px;
    padding: var(--j6) var(--tepi);
  }

  @media (min-width: 760px) {
    .alat {
      order: 0;
      flex-wrap: wrap;
      height: auto;
      gap: 6px 10px;
      padding: 10px calc(var(--tepi) - 10px) 8px var(--tepi);
    }
    .cari,
    .cari:focus-within,
    .cari.isi {
      flex: 1 1 220px;
      max-width: 440px;
      margin: 0;
      background: var(--kertas);
      border: 1px solid var(--garis);
    }
    .cari {
      height: 44px;
      padding-left: 14px;
    }
    .cari input {
      opacity: 1;
    }
    .cari:focus-within ~ .saring,
    .cari.isi ~ .saring {
      display: block;
    }
    .saring {
      order: 3;
      flex: 1 1 100%;
    }
    .saring + .tombol {
      margin-left: auto;
    }
    .etalase {
      margin: 0 0 0 var(--tepi);
      padding-right: calc(var(--tepi) - 10px);
      padding-bottom: var(--tepi);
      scrollbar-gutter: stable;
    }
    .judul,
    .harga b {
      font-size: 0.9375rem;
    }
    .baris {
      margin: 0 6px 0 0;
    }
    .kosong {
      padding-left: 0;
    }
  }
  @media (min-width: 1100px) {
    .alat {
      flex-wrap: nowrap;
      gap: var(--j4);
      padding-bottom: 14px;
    }
    .saring {
      order: 0;
      flex: 1 1 auto;
    }
    .cari,
    .cari:focus-within,
    .cari.isi {
      flex: 0 1 360px;
    }
    .cari kbd {
      display: block;
      margin-right: 14px;
      font: 600 var(--h-catatan) / 1 var(--teks);
      color: var(--tinta-redup);
    }
    .cari.isi kbd {
      display: none;
    }
  }
</style>
