<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { terimaBarang } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah, type BarisDraf, type Draf } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import * as db from '../../data/db.ts'
  import { boleh } from '../../inti/izin.ts'
  import { geserTanggal } from '../../inti/jam.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import BidangKerja from '../barang/BidangKerja.svelte'
  import KakiKerja from '../barang/KakiKerja.svelte'
  import BarisSku from './BarisSku.svelte'
  import BarisTerima from './BarisTerima.svelte'
  import CariScan from './CariScan.svelte'
  import Jangka from './Jangka.svelte'
  import PilihPemasok from './PilihPemasok.svelte'
  import { pasang, simpanDraf } from './keadaan.svelte.ts'
  import { bernomor, keSeri } from './seri.ts'
  import { cariSku, dariKode, type Sku } from './sku.ts'
  import { hargaBaru, urai, type Uraian } from './terima.ts'

  let { atas }: { atas: Snippet } = $props()

  const kosong = (): NonNullable<Draf['terima']> => ({ pemasok: '', catatan: '', baris: [] })
  let isi = $state(untrack(() => structuredClone(data.lokal.draf?.terima)) ?? kosong())
  const batalDraf = simpanDraf('terima', () => isi)

  const sebaris = new MediaQuery('min-width: 1240px')
  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let terbuka = $state.raw<BarisDraf | null>(null)
  let takDikenal = $state('')
  let sibuk = $state(false)

  let pemasokLama = $state.raw<string[]>([])
  void db.padaTanggal('terima', geserTanggal(data.tgl, -365), data.tgl).then(
    (d) => (pemasokLama = [...new Set(d.reverse().flatMap((x) => x.isi.pemasok?.trim() || []))].slice(0, 30)),
  )

  const dilacak = $derived(data.urut.filter((b) => b.lacak))
  const hasil = $derived(cari.trim() ? cariSku(cari, dilacak, 50) : [])
  /** Barang yang sudah dihapus dari daftar dilewati. */
  const baris = $derived(isi.baris.map((b, i) => ({ b, i, u: urai(b) })).filter((x): x is { b: BarisDraf; i: number; u: Uraian } => !!x.u))
  const total = $derived(baris.reduce((t, x) => t + x.u.biaya, 0))
  const naik = $derived(lihatModal ? baris.filter((x) => x.u.naik && x.u.masuk).length : 0)

  // ---------- pemasok dan pembayaran ----------

  const berpemasok = $derived(data.punya('pemasok'))
  const pemasok = $derived(berpemasok ? data.pemasoknya(isi.idPemasok)?.nama : isi.pemasok.trim() || undefined)
  const bisaUtang = $derived(berpemasok && lihatModal)
  const dibayar = $derived(!bisaUtang || !isi.bayar ? total : isi.bayar === 'tempo' ? 0 : Math.min(total, isi.dibayar ?? 0))
  const bisaLaci = $derived(lihatModal && data.punya('shift') && !!data.shift && dibayar > 0)

  function aturBayar(cara: 'lunas' | 'sebagian' | 'tempo') {
    isi.bayar = cara === 'lunas' ? undefined : cara
    if (isi.bayar) isi.tempo ??= geserTanggal(data.tgl, 30)
  }

  const keCari = () => document.querySelector<HTMLInputElement>('[data-cari]')?.focus()

  function tambah(s: Sku, satuan: string, scan: boolean) {
    const seri = bernomor(s.barang)
    // Barang yang sama bisa punya beberapa baris menurut tanggalnya; yang sedang dibuka didahulukan.
    const cocok = (x: BarisDraf) => x.sku === s.sku && (seri || (x.satuan ?? '') === satuan)
    let b = isi.baris.find((x) => x === terbuka && cocok(x)) ?? isi.baris.find(cocok)
    if (!b) {
      isi.baris.unshift({ sku: s.sku, satuan: seri ? '' : satuan })
      b = isi.baris[0]
    }
    if (scan && !seri) b.jumlah = (b.jumlah ?? 0) + 1000
    cari = takDikenal = ''
    buka(b, !scan || seri)
    return b
  }
  function buka(b: BarisDraf, isikan: boolean, isian = 'input') {
    terbuka = b
    void tick().then(() => {
      const li = wadah?.querySelector(`[data-i="${isi.baris.indexOf(b)}"]`)
      li?.scrollIntoView({ block: 'nearest' })
      if (isikan) (li?.querySelector<HTMLInputElement>('[data-seri] input') ?? li?.querySelector<HTMLInputElement>(isian))?.focus()
    })
  }
  /** Barang yang sama datang dengan tanggal kedaluwarsa lain. */
  function tanggalLain(i: number) {
    const { sku, satuan, harga } = isi.baris[i]
    isi.baris.splice(i + 1, 0, { sku, satuan, harga })
    buka(isi.baris[i + 1], true)
  }

  /** Mengembalikan tulisan untuk hasil scan lewat kamera. */
  function scan(kode: string): string {
    const kena = dariKode(kode)
    const barang = kena?.pilihan[0].barang
    const seri = kena ? undefined : keSeri(kode)
    if (seri) return seri
    bunyi(!!barang?.lacak)
    if (!kena || !barang) {
      takDikenal = kode
      return `Barcode ${kode} belum ada di daftar barang.`
    }
    if (!barang.lacak) {
      kasir.kabari(`Stok ${barang.nama} tidak dihitung`)
      return `Stok ${barang.nama} tidak dihitung.`
    }
    if (kena.pilihan.length > 1) {
      cari = barang.nama
      return `${barang.nama} punya beberapa varian. Tutup kamera, lalu pilih variannya.`
    }
    const b = tambah(kena.pilihan[0], kena.satuan?.id ?? '', true)
    if (bernomor(barang)) return `${kena.pilihan[0].nama}. Sekarang scan nomor serinya.`
    return `${kena.pilihan[0].nama}, ${jumlah(b.jumlah!)} ${kena.satuan?.nama ?? barang.satuan}`
  }

  pasang(() => {
    if (cari) cari = ''
    else if (terbuka && !sebaris.current) terbuka = null
    else return false
    return true
  }, scan)

  function hapus(i: number) {
    const [b] = $state.snapshot(isi.baris.splice(i, 1)) as BarisDraf[]
    kasir.kabari('Dihapus dari isian', () => isi.baris.splice(i, 0, b))
  }
  function kosongkan() {
    const lama = $state.snapshot(isi) as typeof isi
    isi = kosong()
    kasir.kabari('Isian dikosongkan', () => (isi = lama))
  }

  async function simpan() {
    if (sibuk) return
    const kurang = baris.find((x) => !x.u.masuk || (x.u.exp && !x.b.exp))
    if (kurang) {
      const { masuk, seri, s } = kurang.u
      kasir.kabari(`Isi ${masuk ? 'tanggal kedaluwarsa' : seri ? 'nomor seri' : 'jumlah'} ${s.nama} dulu`)
      return buka(kurang.b, true, masuk ? 'input[type=date]' : 'input')
    }
    const utang = total - dibayar
    if (utang && !isi.idPemasok) return kasir.kabari('Pilih pemasoknya dulu, supaya utangnya tercatat atas namanya')
    if (isi.bayar === 'sebagian' && !dibayar) return kasir.kabari('Isi berapa yang sudah dibayar')
    sibuk = true
    try {
      const izin = await kasir.minta('stok', `Menerima ${baris.length} barang`)
      if (!izin) return
      batalDraf()
      await terimaBarang(
        baris.map(({ b, u }) => ({
          sku: b.sku, jumlah: u.masuk, biaya: u.biaya, ...(u.exp && { exp: b.exp }), ...(u.seri && { seri: $state.snapshot(b.seri) }),
        })),
        {
          pemasok, catatan: isi.catatan.trim() || undefined,
          ...(berpemasok && { idPemasok: isi.idPemasok }),
          ...(utang && { utang, tempo: isi.tempo || undefined }),
          ...(bisaLaci && isi.laci && { laci: dibayar }),
        },
        hargaBaru($state.snapshot(isi.baris) as BarisDraf[]),
        { disetujui: izin.oleh, lokal: { draf: { ...data.lokal.draf, terima: undefined } } },
      )
      kasir.kabari(`${baris.length} barang masuk ke stok`)
      isi = kosong()
      terbuka = null
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

{#snippet kepala()}
  {@render atas()}
  <CariScan bind:nilai={cari} label="Cari barang yang datang" onenter={() => hasil[0] && tambah(hasil[0], '', false)} {scan} />
  {#if takDikenal}
    <div class="tak" role="status">
      <p>Barcode <b class="angka">{takDikenal}</b> belum ada di daftar barang.</p>
      <Tombol ikon="plus" onklik={() => kasir.bukaBarang({ barcode: takDikenal })}>Tambah barang</Tombol>
      <button type="button" aria-label="Abaikan barcode ini" onclick={() => (takDikenal = '')}><Ikon nama="x" ukuran={18} /></button>
    </div>
  {/if}
{/snippet}

{#snippet isian()}
  {#if cari.trim()}
    {#each hasil as s (s.sku)}
      <BarisSku {s} onpilih={() => tambah(s, '', false)} />
    {:else}
      <Kosong judul="Tidak ada “{cari.trim()}”">
        <Tombol ikon="plus" onklik={() => kasir.bukaBarang(/^\d{6,}$/.test(cari.trim()) ? { barcode: cari.trim() } : { nama: cari.trim() })}>Tambah barang ini</Tombol>
      </Kosong>
    {/each}
  {:else if baris.length}
    {#if sebaris.current}
      <div class="judul redup" aria-hidden="true"><span>Barang</span><span>Jumlah</span><span>Satuan</span>{#if lihatModal}<span>Harga per satuan</span><span>atau total</span>{/if}</div>
    {/if}
    <ul>
      {#each baris as { b, i, u } (b)}
        <BarisTerima
          bind:b={isi.baris[i]}
          {i}
          {u}
          seriLain={isi.baris.flatMap((x) => (x === b ? [] : (x.seri ?? [])))}
          {lihatModal}
          lebar={sebaris.current}
          terbuka={terbuka === b}
          onbuka={() => (terbuka = terbuka === b ? null : b)}
          onhapus={() => hapus(i)}
          ontanggal={() => tanggalLain(i)}
          selesai={keCari}
        />
      {/each}
    </ul>
  {:else}
    <Kosong judul="Barang apa yang datang?" ket="Cari namanya, atau langsung scan barcode-nya. Isiannya tersimpan sendiri, jadi boleh ditinggal dulu." />
  {/if}
{/snippet}

{#snippet rincian()}
  {#if baris.length || isi.pemasok || isi.idPemasok || isi.catatan}
    <div class="rincian">
      {#if berpemasok}
        <PilihPemasok bind:id={isi.idPemasok} />
      {:else}
        <Isian label="Pemasok" bind:nilai={isi.pemasok} contoh="boleh kosong" maks={60} saran={pemasokLama} />
      {/if}
      {#if bisaUtang && total}
        <Segmen
          label="Pembayaran"
          pilihan={[{ id: 'lunas', teks: 'Lunas' }, { id: 'sebagian', teks: 'Sebagian' }, { id: 'tempo', teks: 'Tempo' }]}
          terpilih={isi.bayar ?? 'lunas'}
          onpilih={(c) => aturBayar(c as 'lunas' | 'sebagian' | 'tempo')}
        />
        {#if isi.bayar === 'sebagian'}
          <Isian label="Dibayar sekarang" jenis="uang" bind:nilai={isi.dibayar} contoh="0" ket={isi.dibayar ? `Sisanya jadi utang, ${rp(total - dibayar)}` : undefined} />
        {/if}
        {#if isi.bayar}<Jangka label="Jatuh tempo" bind:nilai={isi.tempo} hari={[7, 14, 30]} />{/if}
      {/if}
      {#if bisaLaci}
        <Sakelar nama="Uangnya dari laci" ket="{rp(dibayar)} dicatat sebagai uang keluar untuk belanja" nyala={!!isi.laci} onubah={(n) => (isi.laci = n || undefined)} />
      {/if}
      <Isian label="Catatan" bind:nilai={isi.catatan} contoh="misalnya nomor nota" maks={120} />
      {#if naik}<p>{naik} barang harga belinya naik. Harga jual barunya bisa diisi di barisnya.</p>{/if}
      <div><Tombol ragam="bahaya" ikon="trash" onklik={kosongkan}>Kosongkan isian</Tombol></div>
    </div>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja label={lihatModal ? `Total ${baris.length} barang` : 'Barang datang'} nilai={lihatModal ? rp(total) : `${baris.length} barang`} nonaktif={!baris.length || sibuk} onklik={simpan}>
    Masukkan ke stok
  </KakiKerja>
{/snippet}

<BidangKerja judul="Barang datang" atas={kepala} isi={isian} bind:wadah {rincian} {kaki} />

<style>
  .tak {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 var(--tepi) 8px;
    padding: 4px 4px 4px 14px;
    background: var(--garis);
    border-radius: var(--sudut);
  }
  .tak p {
    flex: 1;
    min-width: 0;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .tak button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    flex: none;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .judul {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 88px 124px 148px 156px 44px;
    gap: 8px;
    padding: 0 4px 6px 66px;
    font-size: var(--h-catatan);
  }
  .rincian {
    display: grid;
    gap: 14px;
  }
  .rincian > div:last-child {
    margin-left: -10px;
  }
</style>
