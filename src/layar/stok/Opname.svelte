<script lang="ts">
  import { untrack, type Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { simpanOpname } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah, type Draf } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kategori from '../../komponen/Kategori.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { angka, jumlah, rp, denganSatuan } from '../../inti/uang.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import BidangKerja from '../barang/BidangKerja.svelte'
  import KakiKerja from '../barang/KakiKerja.svelte'
  import CariScan from './CariScan.svelte'
  import { pasang, simpanDraf } from './keadaan.svelte.ts'
  import { bernomor } from './seri.ts'
  import { cariSku, dariKode, modalSku, namaLengkap, semuaSku, skunya, stokSku, type Sku } from './sku.ts'

  /** Menghitung barang di rak. Stok menurut sistem baru terlihat sesudah hitungannya diisi, supaya tidak tinggal disalin. */
  let { atas }: { atas: Snippet } = $props()

  const kosong = (): NonNullable<Draf['opname']> => ({ kategori: '', catatan: '', isi: {} })
  let isi = $state(untrack(() => structuredClone(data.lokal.draf?.opname)) ?? kosong())
  const batalDraf = simpanDraf('opname', () => isi)

  const lebar = new MediaQuery('min-width: 760px')
  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let saring = $state<'semua' | 'belum' | 'selisih'>('semua')
  /** Yang sedang diisi tidak hilang dari saringan sampai ditinggalkan. */
  let aktif = $state('')
  let discan = $state('')
  let periksa = $state(false)
  let sibuk = $state(false)

  // ---------- daftar ----------

  const abjad = new Intl.Collator('id', { numeric: true })
  const kategori = $derived(data.kategorinya(isi.kategori) ? isi.kategori : '')
  const barang = $derived.by(() => {
    const urutan = new Map(data.setelan.kategori.map((k, i) => [k.id, i]))
    return data.urut
      .filter((b) => b.lacak && !bernomor(b) && (!kategori || b.kategori === kategori))
      .sort((a, b) => (urutan.get(a.kategori) ?? 1e6) - (urutan.get(b.kategori) ?? 1e6) || abjad.compare(a.nama, b.nama))
  })
  const semua = $derived(barang.flatMap(semuaSku))
  /** Dihitung menurut nomor serinya, bukan jumlahnya. */
  const perUnit = $derived(data.urut.filter((b) => b.lacak && bernomor(b)).length)
  const belum = $derived(semua.filter((s) => !isi.isi[s.sku]).length)
  const beda = (sku: string) => (isi.isi[sku] ? isi.isi[sku].hitung - isi.isi[sku].sistem : 0)
  const tampil = $derived.by(() => {
    const dari = cari.trim() ? cariSku(cari, barang) : semua
    if (saring === 'belum') return dari.filter((s) => !isi.isi[s.sku] || s.sku === aktif)
    if (saring === 'selisih') return dari.filter((s) => beda(s.sku) || s.sku === aktif)
    return dari
  })

  const dihitung = $derived(
    Object.entries(isi.isi).flatMap(([sku, { sistem, hitung }]) => {
      const s = skunya(sku)
      return s ? [{ s, sistem, hitung, beda: hitung - sistem, nilai: Math.round((modalSku(sku) * (hitung - sistem)) / 1000) }] : []
    }),
  )
  const selisih = $derived(dihitung.filter((x) => x.beda).sort((a, b) => Math.abs(b.nilai) - Math.abs(a.nilai) || Math.abs(b.beda) - Math.abs(a.beda)))
  const nilai = $derived(selisih.reduce((t, x) => t + x.nilai, 0))
  const bertanda = (n: number, tulis: (n: number) => string) => (n > 0 ? '+' : '') + tulis(n)

  // ---------- mengisi ----------

  function catat(sku: string, hitung: Seribu | undefined) {
    if (hitung === undefined) delete isi.isi[sku]
    else isi.isi[sku] = { sistem: stokSku(sku), hitung }
  }
  function berikut(e: KeyboardEvent) {
    e.preventDefault()
    const isian = [...(wadah?.querySelectorAll<HTMLInputElement>('.baris input') ?? [])]
    const lanjut = isian[isian.indexOf(e.currentTarget as HTMLInputElement) + 1]
    if (lanjut) lanjut.focus()
    else (e.currentTarget as HTMLInputElement).blur()
  }
  function scan(kode: string): string {
    const kena = dariKode(kode)
    const b = kena?.pilihan[0].barang
    const bisa = !!b?.lacak && !bernomor(b)
    bunyi(bisa)
    if (!kena || !b || !bisa) {
      const teks = b?.lacak
        ? t(`${b.nama} dihitung per nomor seri, di Sesuaikan`, `${b.nama} is counted by serial number, in Adjust`)
        : b ? t(`Stok ${b.nama} nggak dihitung`, `Stock isn't tracked for ${b.nama}`) : t(`Barcode ${kode} belum ada di daftar barang`, `Barcode ${kode} isn't in your items`)
      kasir.kabari(teks)
      return teks
    }
    if (kena.pilihan.length > 1) {
      cari = b.nama
      return t(`${b.nama} punya beberapa varian. Tutup kamera, lalu isi hitungannya.`, `${b.nama} has several variants. Close the camera, then enter the counts.`)
    }
    const [s] = kena.pilihan
    catat(s.sku, (isi.isi[s.sku]?.hitung ?? 0) + (kena.satuan?.isi ?? 1000))
    discan = s.sku
    cari = ''
    wadah?.scrollTo(0, 0)
    return t(`${s.nama}, terhitung ${denganSatuan(isi.isi[s.sku].hitung, b.satuan)}`, `${s.nama}, counted ${denganSatuan(isi.isi[s.sku].hitung, b.satuan)}`)
  }
  pasang(() => {
    if (cari) cari = ''
    else return false
    return true
  }, scan)

  function ulang() {
    const lama = $state.snapshot(isi) as typeof isi
    isi = kosong()
    discan = ''
    periksa = false
    kasir.kabari(t('Semua hitungan dihapus', 'All counts cleared'), () => (isi = lama))
  }
  async function simpan() {
    if (sibuk || !dihitung.length) return
    sibuk = true
    try {
      const izin = await kasir.minta('stok', t(`Menyimpan opname ${dihitung.length} barang`, `Save a stock count of ${dihitung.length} ${dihitung.length === 1 ? 'item' : 'items'}`))
      if (!izin) return
      batalDraf()
      const betul = selisih.length
      await simpanOpname(
        dihitung.map(({ s, sistem, hitung }) => ({ sku: s.sku, sistem, hitung })),
        isi.catatan.trim() || undefined,
        { disetujui: izin.oleh, lokal: { draf: { ...data.lokal.draf, opname: undefined } } },
      )
      kasir.kabari(
        betul
          ? t(`Opname disimpan, stok ${betul} barang dibetulkan`, `Stock count saved, ${betul} ${betul === 1 ? 'item' : 'items'} corrected`)
          : t('Opname disimpan, semuanya pas', 'Stock count saved, everything matches'),
      )
      isi = kosong()
      discan = cari = ''
      saring = 'semua'
      periksa = false
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

{#snippet kepala()}
  {@render atas()}
  <CariScan bind:nilai={cari} label={t('Cari barang yang mau dihitung', 'Search items to count')} {scan} />
{/snippet}

{#snippet satu(s: Sku)}
  {const h = $derived(isi.isi[s.sku])}
  {const n = $derived(beda(s.sku))}
  <div class={['baris', { dihitung: h }]} onfocusin={() => (aktif = s.sku)} onfocusout={() => (aktif = '')}>
    <Cip barang={s.barang} sisi={44} />
    <span class="nama">
      <b>{namaLengkap(s)}</b>
      {#if !h}
        <span class="redup">{t('belum dihitung', 'not counted')}</span>
      {:else if n}
        <span class="beda angka">{t(`${bertanda(n, jumlah)} dari ${jumlah(h.sistem)} di catatan`, `${bertanda(n, jumlah)} vs. ${jumlah(h.sistem)} on record`)}{lihatModal && modalSku(s.sku) ? `, ${bertanda((modalSku(s.sku) * n) / 1000, rp)}` : ''}</span>
      {:else}
        <span class="pas angka">{t('pas dengan catatan', 'matches records')}</span>
      {/if}
    </span>
    <Isian
      label={t(`Hitungan ${s.nama}`, `Count for ${s.nama}`)}
      tanpaLabel
      jenis="jumlah"
      contoh="…"
      akhiran={s.barang.satuan}
      bind:nilai={() => h?.hitung, (x) => catat(s.sku, x as Seribu | undefined)}
      onenter={berikut}
    />
  </div>
{/snippet}

{#snippet daftar()}
  {#if !data.urut.some((b) => b.lacak)}
    <Kosong judul={t('Belum ada stok yang dihitung', 'No tracked stock yet')} ket={t('Tambahkan barangnya dulu, baru bisa dihitung.', 'Add items first, then you can count them.')}>
      <Tombol onklik={() => kasir.pindah('barang')}>{t('Buka daftar barang', 'Open Items')}</Tombol>
    </Kosong>
  {:else}
    <div class="saring">
      <Kategori pilihan={[{ id: '', nama: t('Semua', 'All') }, ...data.setelan.kategori]} terpilih={kategori} onpilih={(k) => ((isi.kategori = k), (cari = ''))} />
      <Segmen
        label={t('Yang ditampilkan', 'Show')}
        pilihan={[
          { id: 'semua', teks: t('Semua', 'All'), ket: angka(semua.length) },
          { id: 'belum', teks: t('Belum', 'Uncounted'), ket: angka(belum) },
          { id: 'selisih', teks: t('Selisih', 'Mismatch'), ket: angka(selisih.length) },
        ]}
        terpilih={saring}
        onpilih={(s) => (saring = s as typeof saring)}
      />
    </div>
    {#if perUnit}<p class="redup perunit">
        {t(
          `${perUnit} barang bernomor seri nggak ada di sini. Kalau ada yang hilang, pilih nomornya di Sesuaikan.`,
          `${perUnit} serialized ${perUnit === 1 ? "item isn't" : "items aren't"} listed here. Pick missing serials in Adjust.`,
        )}
      </p>{/if}
    {#if discan && skunya(discan) && !cari}
      <div class="discan"><p class="redup">{t('Baru discan', 'Just scanned')}</p>{@render satu(skunya(discan)!)}</div>
    {/if}
    {#if tampil.length}
      <Maya isi={tampil} {wadah} tinggi={lebar.current ? 64 : 80} sela={3} kunci={(s) => s.sku} {satu} />
    {:else if cari.trim()}
      <Kosong judul={t(`Nggak ada “${cari.trim()}” di sini`, `No match for “${cari.trim()}” here`)}>
        {#if kategori || saring !== 'semua'}<Tombol onklik={() => ((isi.kategori = ''), (saring = 'semua'))}>{t('Cari di semua barang', 'Search all items')}</Tombol>{/if}
      </Kosong>
    {:else if saring === 'belum'}
      <Kosong judul={t('Semuanya sudah dihitung', 'Everything is counted')} ket={t('Cek selisihnya, lalu simpan.', 'Check the mismatches, then save.')} />
    {:else if saring === 'selisih'}
      <Kosong judul={t('Belum ada selisih', 'No mismatches yet')} ket={t('Barang yang hitungannya beda dari catatan muncul di sini.', "Items with counts that don't match records show up here.")} />
    {:else}
      <Kosong judul={t('Nggak ada stok yang dihitung di kategori ini', 'No tracked stock in this category')} />
    {/if}
  {/if}
{/snippet}

{#snippet rincian()}
  {#if dihitung.length}
    <div class="rincian">
      <p>
        <b>{t(`${angka(dihitung.length)} dihitung`, `${angka(dihitung.length)} counted`)}</b>{belum
          ? t(`, ${angka(belum)} belum. Yang belum dihitung nggak diubah.`, `, ${angka(belum)} to go. Uncounted stock stays as is.`)
          : t(', semuanya lengkap.', ', all done.')}
      </p>
      {#if selisih.length}
        <ul>
          {#each selisih.slice(0, 60) as x (x.s.sku)}
            <li>
              <span>{x.s.nama}</span>
              <span class="kanan angka"><b>{bertanda(x.beda, jumlah)} {x.s.barang.satuan}</b>{#if lihatModal && x.nilai}<span class="redup">{bertanda(x.nilai, rp)}</span>{/if}</span>
            </li>
          {/each}
        </ul>
        {#if selisih.length > 60}<p class="redup">{t(`dan ${selisih.length - 60} lainnya`, `and ${selisih.length - 60} more`)}</p>{/if}
      {:else}
        <p>{t('Semua hitungannya pas dengan catatan.', 'Every count matches the records.')}</p>
      {/if}
      <Isian label={t('Catatan', 'Note')} bind:nilai={isi.catatan} contoh={t('boleh kosong', 'optional')} maks={120} />
      <div><Tombol ragam="bahaya" ikon="arrow-counter-clockwise" onklik={ulang}>{t('Hapus semua hitungan', 'Clear all counts')}</Tombol></div>
    </div>
  {:else}
    <p class="redup">{t('Isi jumlah yang benar-benar ada di rak, atau scan barangnya satu per satu. Boleh ditinggal dulu, hitungannya tersimpan sendiri.', "Enter what's actually on the shelf, or scan items one by one. Your counts save automatically, so you can come back later.")}</p>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja
    label={lihatModal && nilai ? t('Nilai selisih', 'Mismatch value') : selisih.length ? t('Selisih', 'Mismatch') : t('Dihitung', 'Counted')}
    nilai={lihatModal && nilai
      ? bertanda(nilai, rp)
      : t(`${selisih.length || dihitung.length} barang`, `${selisih.length || dihitung.length} ${(selisih.length || dihitung.length) === 1 ? 'item' : 'items'}`)}
    nonaktif={!dihitung.length || sibuk}
    onklik={() => (lebar.current ? simpan() : (periksa = true))}
  >
    {lebar.current ? t('Simpan opname', 'Save count') : t('Cek hitungan', 'Review count')}
  </KakiKerja>
{/snippet}

<BidangKerja judul={t('Hasil opname', 'Count results')} atas={kepala} isi={daftar} bind:wadah hanyaLebar {rincian} {kaki} />

{#if periksa}
  <Lembar judul={t('Hasil opname', 'Count results')} tutup={() => (periksa = false)}>
    {@render rincian()}
    {#snippet kaki()}<Tombol ragam="aksi" besar nonaktif={sibuk} onklik={simpan}>{t('Simpan opname', 'Save count')}</Tombol>{/snippet}
  </Lembar>
{/if}

<style>
  .perunit {
    margin-bottom: 10px;
  }
  .saring {
    display: grid;
    gap: 8px;
    margin: -8px 0 12px;
  }
  .saring > :global(.kategori) {
    margin-left: -10px;
  }
  .discan {
    display: grid;
    gap: 4px;
    margin-bottom: 16px;
  }
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 124px;
    align-items: center;
    gap: 0 12px;
    height: 100%;
    min-height: 64px;
    padding: 0 8px;
    border-radius: var(--sudut);
  }
  .dihitung {
    background: var(--kertas-redup);
  }
  .nama {
    display: grid;
    line-height: 1.28;
  }
  .nama b {
    font-size: 1rem;
    font-weight: 600;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .nama span {
    font-size: var(--h-catatan);
  }
  .beda,
  .pas {
    font-weight: 600;
  }
  .beda {
    color: var(--bahaya);
  }
  .pas {
    color: var(--baik);
  }
  .rincian {
    display: grid;
    gap: 14px;
  }
  .rincian > div:last-child {
    margin-left: -10px;
  }
  b {
    font-weight: 650;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--garis);
  }
  li > span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .kanan {
    display: grid;
    justify-items: end;
    white-space: nowrap;
  }
  @media (min-width: 760px) {
    .baris {
      grid-template-columns: 44px minmax(0, 1fr) 148px;
    }
  }
</style>
