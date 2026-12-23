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
  import type { Seribu } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { angka, jumlah, rp } from '../../inti/uang.ts'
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
      const teks = b?.lacak ? `${b.nama} dihitung per nomor seri, di Sesuaikan` : b ? `Stok ${b.nama} tidak dihitung` : `Barcode ${kode} belum ada di daftar barang`
      kasir.kabari(teks)
      return teks
    }
    if (kena.pilihan.length > 1) {
      cari = b.nama
      return `${b.nama} punya beberapa varian. Tutup kamera, lalu isi hitungannya.`
    }
    const [s] = kena.pilihan
    catat(s.sku, (isi.isi[s.sku]?.hitung ?? 0) + (kena.satuan?.isi ?? 1000))
    discan = s.sku
    cari = ''
    wadah?.scrollTo(0, 0)
    return `${s.nama}, terhitung ${jumlah(isi.isi[s.sku].hitung)} ${b.satuan}`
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
    kasir.kabari('Semua hitungan dihapus', () => (isi = lama))
  }
  async function simpan() {
    if (sibuk || !dihitung.length) return
    sibuk = true
    try {
      const izin = await kasir.minta('stok', `Menyimpan opname ${dihitung.length} barang`)
      if (!izin) return
      batalDraf()
      const betul = selisih.length
      await simpanOpname(
        dihitung.map(({ s, sistem, hitung }) => ({ sku: s.sku, sistem, hitung })),
        isi.catatan.trim() || undefined,
        { disetujui: izin.oleh, lokal: { draf: { ...data.lokal.draf, opname: undefined } } },
      )
      kasir.kabari(betul ? `Opname disimpan, stok ${betul} barang dibetulkan` : 'Opname disimpan, semuanya pas')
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
  <CariScan bind:nilai={cari} label="Cari barang yang dihitung" {scan} />
{/snippet}

{#snippet satu(s: Sku)}
  {const h = $derived(isi.isi[s.sku])}
  {const n = $derived(beda(s.sku))}
  <div class={['baris', { dihitung: h }]} onfocusin={() => (aktif = s.sku)} onfocusout={() => (aktif = '')}>
    <Cip barang={s.barang} sisi={44} />
    <span class="nama">
      <b>{namaLengkap(s)}</b>
      {#if !h}
        <span class="redup">belum dihitung</span>
      {:else if n}
        <span class="beda angka">{bertanda(n, jumlah)} dari {jumlah(h.sistem)} di catatan{lihatModal && modalSku(s.sku) ? `, ${bertanda((modalSku(s.sku) * n) / 1000, rp)}` : ''}</span>
      {:else}
        <span class="pas angka">pas dengan catatan</span>
      {/if}
    </span>
    <Isian
      label="Hitungan {s.nama}"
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
    <Kosong judul="Belum ada stok yang dihitung" ket="Tambahkan barangnya dulu, baru bisa dihitung.">
      <Tombol onklik={() => kasir.pindah('barang')}>Buka daftar barang</Tombol>
    </Kosong>
  {:else}
    <div class="saring">
      <Kategori pilihan={[{ id: '', nama: 'Semua' }, ...data.setelan.kategori]} terpilih={kategori} onpilih={(k) => ((isi.kategori = k), (cari = ''))} />
      <Segmen
        label="Yang ditampilkan"
        pilihan={[{ id: 'semua', teks: 'Semua', ket: angka(semua.length) }, { id: 'belum', teks: 'Belum', ket: angka(belum) }, { id: 'selisih', teks: 'Selisih', ket: angka(selisih.length) }]}
        terpilih={saring}
        onpilih={(s) => (saring = s as typeof saring)}
      />
    </div>
    {#if perUnit}<p class="redup perunit">{perUnit} barang bernomor seri tidak ada di sini. Yang hilang dipilih nomornya di Sesuaikan.</p>{/if}
    {#if discan && skunya(discan) && !cari}
      <div class="discan"><p class="redup">Baru discan</p>{@render satu(skunya(discan)!)}</div>
    {/if}
    {#if tampil.length}
      <Maya isi={tampil} {wadah} tinggi={lebar.current ? 64 : 80} sela={3} kunci={(s) => s.sku} {satu} />
    {:else if cari.trim()}
      <Kosong judul="Tidak ada “{cari.trim()}” di sini">
        {#if kategori || saring !== 'semua'}<Tombol onklik={() => ((isi.kategori = ''), (saring = 'semua'))}>Cari di semua barang</Tombol>{/if}
      </Kosong>
    {:else if saring === 'belum'}
      <Kosong judul="Semuanya sudah dihitung" ket="Periksa selisihnya, lalu simpan." />
    {:else if saring === 'selisih'}
      <Kosong judul="Belum ada selisih" ket="Barang yang hitungannya berbeda dari catatan muncul di sini." />
    {:else}
      <Kosong judul="Kategori ini tidak punya stok" />
    {/if}
  {/if}
{/snippet}

{#snippet rincian()}
  {#if dihitung.length}
    <div class="rincian">
      <p><b>{angka(dihitung.length)} dihitung</b>{belum ? `, ${angka(belum)} belum. Yang belum dihitung tidak diubah.` : ', semuanya lengkap.'}</p>
      {#if selisih.length}
        <ul>
          {#each selisih.slice(0, 60) as x (x.s.sku)}
            <li>
              <span>{x.s.nama}</span>
              <span class="kanan angka"><b>{bertanda(x.beda, jumlah)} {x.s.barang.satuan}</b>{#if lihatModal && x.nilai}<span class="redup">{bertanda(x.nilai, rp)}</span>{/if}</span>
            </li>
          {/each}
        </ul>
        {#if selisih.length > 60}<p class="redup">dan {selisih.length - 60} lainnya</p>{/if}
      {:else}
        <p>Semua hitungannya pas dengan catatan.</p>
      {/if}
      <Isian label="Catatan" bind:nilai={isi.catatan} contoh="boleh kosong" maks={120} />
      <div><Tombol ragam="bahaya" ikon="arrow-counter-clockwise" onklik={ulang}>Hapus semua hitungan</Tombol></div>
    </div>
  {:else}
    <p class="redup">Isi jumlah yang benar-benar ada di rak, atau scan barangnya satu per satu. Boleh ditinggal dulu, hitungannya tersimpan sendiri.</p>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja
    label={lihatModal && nilai ? 'Nilai selisih' : selisih.length ? 'Selisih' : 'Dihitung'}
    nilai={lihatModal && nilai ? bertanda(nilai, rp) : `${selisih.length || dihitung.length} barang`}
    nonaktif={!dihitung.length || sibuk}
    onklik={() => (lebar.current ? simpan() : (periksa = true))}
  >
    {lebar.current ? 'Simpan opname' : 'Periksa selisih'}
  </KakiKerja>
{/snippet}

<BidangKerja judul="Hasil opname" atas={kepala} isi={daftar} bind:wadah hanyaLebar {rincian} {kaki} />

{#if periksa}
  <Lembar judul="Hasil opname" tutup={() => (periksa = false)}>
    {@render rincian()}
    {#snippet kaki()}<Tombol ragam="aksi" besar nonaktif={sibuk} onklik={simpan}>Simpan opname</Tombol>{/snippet}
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
