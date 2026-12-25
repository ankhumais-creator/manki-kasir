<script lang="ts">
  import { untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import '../komponen/ikon-kelola.ts'
  import { aturAktif, simpanBerkas } from '../aplikasi/aksi.ts'
  import { data, pesanSalah, type Opsi } from '../aplikasi/data.svelte.ts'
  import { berkasBarang } from '../aplikasi/impor.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import Cari from '../komponen/Cari.svelte'
  import Cip from '../komponen/Cip.svelte'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kategori from '../komponen/Kategori.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Lembar from '../komponen/Lembar.svelte'
  import Maya from '../komponen/Maya.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { t } from '../inti/bahasa.ts'
  import type { Barang } from '../inti/jenis.ts'
  import { boleh } from '../inti/izin.ts'
  import { rp, denganSatuan } from '../inti/uang.ts'
  import { bunyi } from '../perangkat/pindai.ts'
  import AturKategori from './barang/AturKategori.svelte'
  import Impor from './barang/Impor.svelte'
  import IsianBarang from './barang/IsianBarang.svelte'
  import LabelHarga from './barang/LabelHarga.svelte'
  import RincianBarang from './barang/RincianBarang.svelte'
  import { gandakan, rancangan, type Rancangan } from './barang/rancangan.ts'
  import { modalBahan } from './barang/resep.ts'
  import GerakStok from './stok/GerakStok.svelte'
  import { pasang } from './stok/keadaan.svelte.ts'
  import IsianSesuaikan from './stok/IsianSesuaikan.svelte'
  import { semuaSku } from './stok/sku.ts'

  type Saring = '' | 'menipis' | 'tanpaharga' | 'tanpamodal' | 'tanpakategori' | 'nonaktif'
  type Panel = { jenis: 'barang'; id: string } | { jenis: 'baru'; awal: Rancangan } | { jenis: 'kategori' }

  const lebar = new MediaQuery('min-width: 760px')
  const peran = $derived(data.saya?.peran ?? 'kasir')
  const bolehUbah = $derived(boleh(peran, 'barang'))
  const lihatModal = $derived(boleh(peran, 'modal'))
  const berstok = $derived(data.punya('stok'))

  // ---------- daftar ----------

  let cari = $state('')
  let kategori = $state('')
  let saring = $state<Saring>('')
  let wadah = $state<HTMLElement>()

  /** Modal satu satuan dasar. Varian yang modalnya berbeda diambil tengahnya. */
  function modalnya(b: Barang): number {
    if (!b.lacak && b.resep) return Math.round(modalBahan(b.resep))
    const m = data.semuaSku(b).flatMap((sku) => data.stok.get(sku)?.modal || [])
    return m.length ? Math.round(m.reduce((t, n) => t + n, 0) / m.length / 1000) : 0
  }
  const hargaVarian = (b: Barang) => (b.varian?.length ? b.varian.map((v) => v.harga ?? b.harga) : [b.harga])
  const termurah = (b: Barang) => Math.min(...hargaVarian(b))

  const SARING: Record<Exclude<Saring, ''>, { teks: string; cocok: (b: Barang) => boolean }> = {
    menipis: { teks: t('menipis', 'low'), cocok: (b) => data.menipis(b) },
    tanpaharga: { teks: t('tanpa harga', 'no price'), cocok: (b) => !b.harga && !hargaVarian(b).some((n) => n) && !data.hanyaBahan(b) },
    tanpamodal: { teks: t('tanpa modal', 'no cost'), cocok: (b) => b.lacak && !modalnya(b) },
    tanpakategori: { teks: t('tanpa kategori', 'no category'), cocok: (b) => !data.kategorinya(b.kategori) },
    nonaktif: { teks: t('nonaktif', 'inactive'), cocok: (b) => !!b.nonaktif },
  }
  const tersaring = $derived((Object.keys(SARING) as (keyof typeof SARING)[]).filter((s) => (s !== 'menipis' || berstok) && (s !== 'tanpamodal' || lihatModal)))
  const banyak = $derived.by(() => {
    const n: Record<string, number> = {}
    for (const s of tersaring) n[s] = (s === 'nonaktif' ? data.barang : data.urut).reduce((t, b) => t + Number(SARING[s].cocok(b)), 0)
    return n
  })

  const daftar = $derived.by(() => {
    const teks = cari.trim()
    // Barang nonaktif tidak ada di indeks pencarian.
    if (saring === 'nonaktif')
      return data.barang.filter((b) => b.nonaktif && (teks ? b.nama.toLowerCase().includes(teks.toLowerCase()) || !!b.barcode?.includes(teks) : !kategori || b.kategori === kategori))
    const isi = teks ? data.indeks.cari(data.urut, teks) : kategori ? data.urut.filter((b) => b.kategori === kategori) : data.urut
    return saring ? isi.filter(SARING[saring].cocok) : isi
  })
  $effect(() => {
    void cari, void kategori, void saring
    untrack(() => wadah?.scrollTo(0, 0))
  })

  // ---------- panel ----------

  let isian = $state<IsianBarang | null>()
  let impor = $state<Impor | null>()
  /** Di layar lebar barang pertama langsung terbuka, supaya panelnya tidak kosong. */
  let panel = $state.raw<Panel | null>(lebar.current && !kasir.tujuanBarang && data.urut.length ? { jenis: 'barang', id: data.urut[0].id } : null)
  let dipilihSendiri = $state(false)
  /** Persetujuan atasan, berlaku untuk satu isian saja. */
  let izin = $state.raw<Opsi | null>(null)
  let halaman = $state.raw<{ jenis: 'impor' } | { jenis: 'label'; barang: Barang[]; satu: boolean } | null>(null)
  let lembar = $state<'kelola' | 'gerak' | 'sesuaikan' | null>(null)
  /** Yang akan dilakukan sesudah isian yang belum disimpan diurus. */
  let tanya = $state.raw<(() => void) | null>(null)

  const dibuka = $derived(panel?.jenis === 'barang' ? data.barangnya(panel.id) : undefined)
  const mengubah = $derived(bolehUbah || !!izin)
  const judul = $derived(
    panel?.jenis === 'kategori' ? t('Kategori', 'Categories')
    : panel?.jenis === 'baru' ? t('Barang baru', 'New item')
    : mengubah ? t('Ubah barang', 'Edit item')
    : t('Rincian barang', 'Item details'),
  )

  function pergi(lanjut: () => void) {
    if (isian?.berubah()) tanya = lanjut
    else lanjut()
  }
  const buka = (p: Panel | null, i: Opsi | null = null) => ((panel = p), (izin = i), (dipilihSendiri = true))

  function pilih(id: string) {
    if (panel?.jenis === 'barang' && panel.id === id) return void (dipilihSendiri = true)
    pergi(() => buka({ jenis: 'barang', id }))
  }
  function baru(awal: Partial<Barang> = {}) {
    pergi(async () => {
      const ok = await kasir.minta('barang', t('Menambah barang', 'Add an item'))
      if (ok) buka({ jenis: 'baru', awal: rancangan({ kategori: kategori || undefined, ...awal }) }, { disetujui: ok.oleh })
    })
  }
  async function mulaiUbah() {
    const ok = await kasir.minta('barang', t(`Mengubah ${dibuka?.nama}`, `Edit ${dibuka?.nama}`))
    if (ok) izin = { disetujui: ok.oleh }
  }

  function sesudah(id: string, lagi: boolean) {
    if (panel?.jenis !== 'baru') return lebar.current ? undefined : buka(null)
    const { kategori: k, satuan } = data.barangnya(id)!
    cari = kategori = saring = ''
    if (lagi) buka({ jenis: 'baru', awal: rancangan({ kategori: k, satuan }) }, izin)
    else buka(lebar.current ? { jenis: 'barang', id } : null)
  }
  async function simpanDulu() {
    const lanjut = tanya
    tanya = null
    if (await isian?.simpan()) lanjut?.()
  }
  function buangPerubahan() {
    const lanjut = tanya
    tanya = null
    isian = null
    panel = null
    lanjut?.()
  }

  const aksiBarang = {
    gerak: () => (lembar = 'gerak'),
    sesuaikan: () => (lembar = 'sesuaikan'),
    gandakan: (r: Rancangan) => pergi(() => buka({ jenis: 'baru', awal: gandakan(r) }, izin)),
    label: () => pergi(() => dibuka && (halaman = { jenis: 'label', barang: [dibuka], satu: true })),
    aktif: (nyala: boolean) => pergi(() => dibuka && void aturAktifnya(dibuka, nyala)),
  }
  async function aturAktifnya(b: Barang, nyala: boolean) {
    // Selama nonaktif, barcode-nya boleh dipakai barang lain.
    const bentrok = nyala && [b, ...(b.varian ?? []), ...(b.satuanLain ?? [])].flatMap((x) => x.barcode ?? []).map((k) => ({ k, milik: data.indeks.kodenya(k)?.barang })).find((x) => x.milik)
    if (bentrok) return kasir.kabari(t(`Barcode ${bentrok.k} sekarang dipakai ${bentrok.milik!.nama}. Hapus dulu dari salah satunya.`, `Barcode ${bentrok.k} is already used by ${bentrok.milik!.nama}. Remove it from one of them first.`))
    try {
      await aturAktif(b.id, nyala, izin ?? undefined)
      if (!nyala && !lebar.current) buka(null)
      kasir.kabari(t(`${b.nama} ${nyala ? 'aktif lagi' : 'dinonaktifkan'}`, `${b.nama} ${nyala ? 'is active again' : 'deactivated'}`), nyala ? undefined : () => void aturAktifnya(b, true))
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }

  // ---------- alat ----------

  type Alat = 'kategori' | 'impor' | 'ekspor' | 'label' | 'stok'
  function kelola(kerja: Alat) {
    lembar = null
    if (kerja === 'stok') return kasir.pindah('stok')
    pergi(async () => {
      if (kerja === 'label') return void (halaman = { jenis: 'label', barang: daftar, satu: false })
      const ok = await kasir.minta('barang', { kategori: t('Mengatur kategori', 'Manage categories'), impor: t('Mengimpor barang', 'Import items'), ekspor: t('Mengekspor barang', 'Export items') }[kerja])
      if (!ok) return
      if (kerja === 'kategori') buka({ jenis: 'kategori' }, { disetujui: ok.oleh })
      else if (kerja === 'impor') (izin = { disetujui: ok.oleh }), (halaman = { jenis: 'impor' })
      else
        try {
          await simpanBerkas(berkasBarang())
          kasir.kabari(t(`${data.urut.length} barang diekspor`, `${data.urut.length} ${data.urut.length === 1 ? 'item' : 'items'} exported`))
        } catch (e) {
          if ((e as Error).name !== 'AbortError') kasir.kabari(pesanSalah(e))
        }
    })
  }
  const ALAT = $derived<{ id: Alat; ikon: string; nama: string; ket: string }[]>([
    { id: 'kategori', ikon: 'stack', nama: t('Kategori', 'Categories'), ket: t('Tambah, ganti nama, dan urutkan', 'Add, rename, and reorder') },
    { id: 'impor', ikon: 'upload-simple', nama: t('Impor barang', 'Import items'), ket: t('Dari Excel atau berkas CSV, ribuan sekaligus', 'From Excel or CSV, thousands at once') },
    { id: 'ekspor', ikon: 'download-simple', nama: t('Ekspor ke CSV', 'Export to CSV'), ket: t('Buat dibuka di Excel, bisa diimpor lagi', 'Opens in Excel, can be imported again') },
    { id: 'label', ikon: 'tag', nama: t('Label harga', 'Price labels'), ket: t('Cetak label rak dengan barcode', 'Print shelf labels with barcodes') },
    ...(berstok ? [{ id: 'stok' as const, ikon: 'warehouse', nama: t('Stok', 'Stock'), ket: t('Terima barang, opname, dan yang menipis', 'Receive items, stock count, and low stock') }] : []),
  ])

  // ---------- dari luar: layar lain, tombol kembali, alat scan ----------

  $effect(() => {
    const tujuan = kasir.tujuanBarang
    if (!tujuan) return
    untrack(() => {
      kasir.tujuanBarang = null
      if ('id' in tujuan) return pilih(tujuan.id)
      const ada = tujuan.barcode && data.indeks.kodenya(tujuan.barcode)?.barang
      if (ada) pilih(ada.id)
      else baru({ nama: tujuan.nama, barcode: tujuan.barcode ? [tujuan.barcode] : undefined })
    })
  })

  pasang(
    () => {
      if (panel && !lebar.current) pergi(() => buka(null))
      else if (cari) cari = ''
      else return false
      return true
    },
    (kode) => {
      const milik = data.indeks.kodenya(kode)?.barang
      const keIsian = panel?.jenis === 'baru' || isian?.isianKodeAktif() || ((dipilihSendiri || isian?.berubah()) && (!milik || milik.id === dibuka?.id))
      if (isian && keIsian) return isian.terimaKode(kode)
      bunyi(!!milik)
      if (milik) pilih(milik.id)
      else baru({ barcode: [kode] })
    },
  )
  $effect(() => {
    const tahan = (lanjut: () => void) => {
      if (impor?.sedangSimpan()) return kasir.kabari(t('Tunggu sampai impornya selesai.', 'Wait for the import to finish.')), true
      if (!isian?.berubah()) return false
      tanya = lanjut
      return true
    }
    kasir.tahanPindah = tahan
    return () => {
      if (kasir.tahanPindah === tahan) kasir.tahanPindah = null
    }
  })
</script>

{#snippet kiri()}
  <Kepala />
  <div class="alat">
    <Cari bind:nilai={cari} label={t('Cari barang', 'Search items')} onenter={() => daftar[0] && pilih(daftar[0].id)} />
    <Tombol ikon="plus" onklik={() => baru()}><span class="hanya-pembaca">{t('Barang baru', 'New item')}</span><span aria-hidden="true" class="panjang">{t('Barang baru', 'New item')}</span><span aria-hidden="true" class="pendek">{t('Baru', 'New')}</span></Tombol>
    <button type="button" class="kelola" aria-label={t('Kelola barang', 'Manage items')} onclick={() => (lembar = 'kelola')}><Ikon nama="dots-three-vertical" ukuran={22} /></button>
  </div>
  <div class="saring">
    <Kategori pilihan={[{ id: '', nama: t('Semua', 'All') }, ...data.setelan.kategori]} terpilih={cari.trim() ? null : kategori} onpilih={(k) => ((cari = ''), (kategori = k))} />
  </div>

  <div class={['tabel gulir', { tanpamodal: !lihatModal, tanpastok: !berstok }]} bind:this={wadah}>
    {#if data.barang.length}
      <div class="ringkas" role="group" aria-label={t('Filter cepat', 'Quick filters')}>
        <span class="redup">{t(`${daftar.length} barang`, `${daftar.length} ${daftar.length === 1 ? 'item' : 'items'}`)}</span>
        {#each tersaring as s (s)}
          {#if banyak[s] || saring === s}
            <button type="button" class={{ nyala: saring === s }} aria-pressed={saring === s} onclick={() => (saring = saring === s ? '' : s)}>
              {banyak[s]} {SARING[s].teks}{#if saring === s}<Ikon nama="x" ukuran={14} />{/if}
            </button>
          {/if}
        {/each}
      </div>
    {/if}
    {#if daftar.length}
      <div class="judul baris redup" aria-hidden="true">
        <span></span><span>{t('Nama', 'Name')}</span><span class="kanan stok">{t('Stok', 'Stock')}</span><span class="kanan modal">{t('Modal', 'Cost')}</span><span class="kanan">{t('Harga jual', 'Price')}</span><span class="kanan untung">{t('Untung', 'Margin')}</span>
      </div>
      <Maya isi={daftar} {wadah} tinggi={60} kunci={(b) => b.id}>
        {#snippet satu(b)}
          {const n = $derived(data.jumlahStok(b))}
          {const tipis = $derived(berstok && data.menipis(b))}
          {const harga = $derived(termurah(b))}
          {const modal = $derived(lihatModal ? modalnya(b) : 0)}
          {const terpilih = $derived(panel?.jenis === 'barang' && panel.id === b.id)}
          <button type="button" class={['baris', { pilih: terpilih }]} aria-pressed={terpilih} onclick={() => pilih(b.id)}>
            <Cip barang={b} sisi={44} />
            <span class="nama">
              <b class="potong">{b.nama}</b>
              <span class="redup potong lebar">{[b.isi, data.kategorinya(b.kategori), b.varian?.length && t(`${b.varian.length} varian`, `${b.varian.length} ${b.varian.length === 1 ? 'variant' : 'variants'}`)].filter(Boolean).join(', ')}</span>
              <span class={['redup potong sempit', { tipis }]}>
                {n === null || !berstok ? [b.isi, data.kategorinya(b.kategori)].filter(Boolean).join(', ') : n === 0 ? t('stok habis', 'out of stock') : t(`stok ${denganSatuan(n, b.satuan)}`, `${denganSatuan(n, b.satuan)} in stock`)}
              </span>
            </span>
            <span class={['kanan angka stok potong', { tipis }]}>{n === null ? '' : n === 0 ? t('habis', 'out') : denganSatuan(n, b.satuan)}</span>
            <span class="kanan angka modal redup">{modal ? rp(modal) : ''}</span>
            {#if harga}
              <b class="kanan angka harga">{rp(harga)}{hargaVarian(b).some((h) => h !== harga) ? '+' : ''}</b>
            {:else}
              <span class="kanan redup harga">{data.hanyaBahan(b) ? t('bahan', 'ingredient') : t('isi saat jual', 'set at sale')}</span>
            {/if}
            <span class={['kanan angka untung redup', { tipis: modal > harga && harga }]}>{modal && harga ? `${Math.round(((harga - modal) / harga) * 100)}%` : ''}</span>
          </button>
        {/snippet}
      </Maya>
    {:else if !data.barang.length}
      <Kosong judul={t('Belum ada barang', 'No items yet')} ket={t('Tambah satu per satu, atau ambil sekaligus dari Excel.', 'Add them one by one, or import them from Excel.')}>
        <div class="tombol">
          <Tombol ragam="lempeng" ikon="plus" onklik={() => baru()}>{t('Tambah barang pertama', 'Add first item')}</Tombol>
          <Tombol ikon="upload-simple" onklik={() => kelola('impor')}>{t('Impor dari Excel', 'Import from Excel')}</Tombol>
        </div>
      </Kosong>
    {:else if cari.trim()}
      {const teks = $derived(cari.trim())}
      <Kosong judul={t(`Nggak ada “${teks}”${saring ? ` yang ${SARING[saring].teks}` : ''}`, `No “${teks}”${saring ? ` under “${SARING[saring].teks}”` : ''}`)}>
        <div class="tombol">
          {#if saring}<Tombol onklik={() => (saring = '')}>{t('Cari di semua barang', 'Search all items')}</Tombol>{/if}
          <Tombol ikon="plus" onklik={() => baru(/^\d{6,}$/.test(teks) ? { barcode: [teks] } : { nama: teks })}>{t('Tambah barang ini', 'Add this item')}</Tombol>
        </div>
      </Kosong>
    {:else if saring}
      <Kosong judul={t(`Nggak ada lagi yang ${SARING[saring].teks}`, `No more “${SARING[saring].teks}” items`)}><Tombol onklik={() => (saring = '')}>{t('Lihat semua barang', 'See all items')}</Tombol></Kosong>
    {:else}
      <Kosong judul={t(`${data.kategorinya(kategori)} masih kosong`, `${data.kategorinya(kategori)} is empty`)}><Tombol ikon="plus" onklik={() => baru()}>{t('Tambah barang di sini', 'Add an item here')}</Tombol></Kosong>
    {/if}
  </div>
{/snippet}

{#snippet isiPanel()}
  {#if panel?.jenis === 'kategori'}
    <AturKategori opsi={izin ?? undefined} />
  {:else if panel && mengubah}
    {#key panel}
      <IsianBarang
        bind:this={isian}
        barang={dibuka}
        awal={panel.jenis === 'baru' ? panel.awal : rancangan(dibuka)}
        opsi={izin ?? undefined}
        {sesudah}
        aksi={aksiBarang}
      />
    {/key}
  {:else if dibuka}
    <RincianBarang barang={dibuka} />
  {/if}
{/snippet}

{#snippet kaki()}
  {#if mengubah}
    <Tombol ragam="aksi" besar nonaktif={isian?.sedangSimpan()} onklik={() => isian?.simpan()}>{t('Simpan', 'Save')}</Tombol>
    {#if panel?.jenis === 'baru'}<Tombol onklik={() => isian?.simpan(true)}>{t('Simpan, lalu tambah lagi', 'Save and add another')}</Tombol>{/if}
  {:else}
    <Tombol onklik={mulaiUbah}>{t('Ubah barang', 'Edit item')}</Tombol>
  {/if}
{/snippet}

<div class="akar">
  {#if halaman?.jenis === 'impor'}
    <Impor bind:this={impor} opsi={izin ?? undefined} tutup={() => (halaman = null)} />
  {:else if halaman?.jenis === 'label'}
    <LabelHarga barang={halaman.barang} satu={halaman.satu} tutup={() => (halaman = null)} />
  {:else}
    <DuaBidang {judul} terbuka={!!panel} tutup={() => pergi(() => buka(null))} {kiri} panel={isiPanel} kaki={panel?.jenis === 'kategori' ? undefined : kaki} />
  {/if}

  {#if lembar === 'kelola'}
    <Lembar judul={t('Kelola barang', 'Manage items')} tutup={() => (lembar = null)}>
      <ul class="daftar">
        {#each ALAT as a (a.id)}
          <li>
            <button type="button" onclick={() => kelola(a.id)}>
              <Ikon nama={a.ikon} ukuran={22} /><span><b>{a.nama}</b><span class="redup">{a.ket}</span></span>
            </button>
          </li>
        {/each}
      </ul>
    </Lembar>
  {:else if lembar === 'gerak' && dibuka}
    <Lembar judul={dibuka.nama} tutup={() => (lembar = null)}><GerakStok barang={dibuka} /></Lembar>
  {:else if lembar === 'sesuaikan' && dibuka}
    <Lembar judul={t('Sesuaikan stok', 'Adjust stock')} tutup={() => (lembar = null)}><IsianSesuaikan pilihan={semuaSku(dibuka)} selesai={() => (lembar = null)} /></Lembar>
  {/if}

  {#if tanya}
    <Lembar judul={t('Simpan dulu?', 'Save first?')} tutup={() => (tanya = null)}>
      <p>{t('Perubahan barang ini belum disimpan.', "Your changes to this item aren't saved yet.")}</p>
      {#snippet kaki()}
        <div class="tanya">
          <Tombol ragam="aksi" besar onklik={simpanDulu}>{t('Simpan', 'Save')}</Tombol>
          <Tombol onklik={() => (tanya = null)}>{t('Lanjut mengisi', 'Keep editing')}</Tombol>
          <Tombol ragam="bahaya" onklik={buangPerubahan}>{t('Buang perubahan', 'Discard changes')}</Tombol>
        </div>
      {/snippet}
    </Lembar>
  {/if}
</div>

<style>
  .akar {
    display: contents;
  }
  .alat {
    display: flex;
    gap: 10px;
    padding: 4px var(--tepi);
    flex: none;
  }
  .alat :global(button) {
    min-height: 48px;
  }
  .alat .kelola {
    display: grid;
    place-items: center;
    width: 48px;
    flex: none;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
  .panjang {
    display: none;
  }
  .saring {
    flex: none;
    padding: 0 0 0 calc(var(--tepi) - 10px);
  }

  .tabel {
    flex: 1;
    min-height: 0;
    padding: 4px calc(var(--tepi) - 8px) var(--tepi);
  }
  .ringkas {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 4px;
    padding: 0 0 0 8px;
  }
  .ringkas span {
    margin-right: 8px;
  }
  .ringkas button {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 8px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--garis);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  .ringkas .nyala {
    text-decoration-color: var(--tinta);
  }
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 2px 14px;
    width: 100%;
    min-height: 60px;
    padding: 0 12px 0 8px;
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    button.baris:hover {
      background: var(--kertas-redup);
    }
  }
  .baris:focus-visible {
    outline-offset: -3px;
  }
  .pilih,
  button.pilih:hover {
    background: var(--kertas);
  }
  .judul,
  .stok,
  .modal,
  .untung,
  .lebar {
    display: none;
  }
  .nama {
    display: grid;
    line-height: 1.32;
  }
  .baris b {
    font-size: 1rem;
    font-weight: 600;
  }
  .kanan {
    text-align: right;
    white-space: nowrap;
  }
  .tipis {
    color: var(--bahaya);
    font-weight: 650;
  }
  .harga {
    min-width: 82px;
  }
  .tombol {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .daftar {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .daftar button {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    min-height: 68px;
    padding: 10px 16px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .daftar button:hover {
      background: var(--kertas-redup);
    }
  }
  .daftar button:focus-visible {
    outline-offset: -3px;
  }
  .daftar button > span {
    display: grid;
    line-height: 1.35;
  }
  .daftar b {
    font-size: 1rem;
    font-weight: 600;
  }
  .tanya {
    display: grid;
    gap: 8px;
  }

  @media (min-width: 480px) {
    .panjang {
      display: inline;
    }
    .pendek {
      display: none;
    }
  }
  @media (min-width: 1100px) {
    .baris {
      grid-template-columns: 44px minmax(0, 1fr) 108px 96px 104px 64px;
    }
    .tanpamodal .baris {
      grid-template-columns: 44px minmax(0, 1fr) 108px 104px;
    }
    .tanpastok .baris {
      grid-template-columns: 44px minmax(0, 1fr) 96px 104px 64px;
    }
    .tanpastok.tanpamodal .baris {
      grid-template-columns: 44px minmax(0, 1fr) 104px;
    }
    .tabel:not(.tanpastok) .stok,
    .tabel:not(.tanpamodal) .modal,
    .tabel:not(.tanpamodal) .untung,
    .lebar {
      display: block;
    }
    .sempit {
      display: none;
    }
    .judul {
      display: grid;
      position: sticky;
      top: -4px;
      z-index: 1;
      min-height: 36px;
      background: var(--latar);
      border-radius: 0;
      font-size: var(--h-catatan);
    }
  }
</style>
