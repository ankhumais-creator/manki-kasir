<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte'
  import { data, pesanSalah, type BarisDraf, type Draf } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { cekSeri, cetakKiriman, kirimCabang } from '../../aplikasi/usaha.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import type { Dokumen } from '../../inti/jenis.ts'
  import { jumlah } from '../../inti/uang.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import BidangKerja from '../barang/BidangKerja.svelte'
  import KakiKerja from '../barang/KakiKerja.svelte'
  import BarisSku from './BarisSku.svelte'
  import CariScan from './CariScan.svelte'
  import PilihUnit from './PilihUnit.svelte'
  import { pasang, simpanDraf } from './keadaan.svelte.ts'
  import { bernomor } from './seri.ts'
  import { cariSku, dariKode, skunya, stokSku, type Sku } from './sku.ts'
  import { urai, type Uraian } from './terima.ts'

  /** Barang dari cabang ini ke cabang lain. */
  let { atas }: { atas: Snippet } = $props()

  const kosong = (): NonNullable<Draf['kirim']> => ({ ke: '', catatan: '', baris: [] })
  let isi = $state(untrack(() => structuredClone(data.lokal.draf?.kirim)) ?? kosong())
  const batalDraf = simpanDraf('kirim', () => isi)

  let wadah = $state<HTMLElement>()
  let cari = $state('')
  let sibuk = $state(false)
  let terkirim = $state.raw<Dokumen<'pindah'> | null>(null)

  const tujuan = $derived(data.setelan.cabang.filter((c) => !c.nonaktif && c.id !== data.lokal.cabang))
  const ke = $derived(tujuan.find((c) => c.id === isi.ke) ?? (tujuan.length === 1 ? tujuan[0] : undefined))
  const dilacak = $derived(data.urut.filter((b) => b.lacak))
  const hasil = $derived(cari.trim() ? cariSku(cari, dilacak, 50) : [])
  const baris = $derived(isi.baris.map((b, i) => ({ b, i, u: urai(b) })).filter((x): x is { b: BarisDraf; i: number; u: Uraian } => !!x.u))

  function tambah(s: Sku, satuan = '', scan = false): BarisDraf {
    const seri = bernomor(s.barang)
    let b = isi.baris.find((x) => x.sku === s.sku && (seri || (x.satuan ?? '') === satuan))
    if (!b) {
      isi.baris.unshift({ sku: s.sku, satuan: seri ? '' : satuan })
      b = isi.baris[0]
    }
    if (scan && !seri) b.jumlah = (b.jumlah ?? 0) + 1000
    cari = ''
    const i = isi.baris.indexOf(b)
    void tick().then(() => {
      const li = wadah?.querySelector(`[data-i="${i}"]`)
      li?.scrollIntoView({ block: 'nearest' })
      if (!scan) li?.querySelector<HTMLElement>('input, [role=checkbox]')?.focus()
    })
    return b
  }
  async function scanSeri(kode: string) {
    const u = await cekSeri(kode)
    const s = u?.keadaan === 'ada' && u.cabang === data.lokal.cabang ? skunya(u.sku) : undefined
    bunyi(!!s)
    if (!u || !s) return kasir.kabari(u ? `Nomor ${u.kode} tidak ada di stok sini` : `${kode} belum ada di daftar barang`)
    const b = tambah(s, '', true)
    if (!b.seri?.includes(u.kode)) b.seri = [...(b.seri ?? []), u.kode]
  }
  function scan(kode: string): string {
    const kena = dariKode(kode)
    const barang = kena?.pilihan[0].barang
    if (!kena && data.punya('seri')) return void scanSeri(kode), `Mencari nomor ${kode}.`
    bunyi(!!barang?.lacak)
    if (!kena || !barang?.lacak) {
      const teks = barang ? `Stok ${barang.nama} tidak dihitung` : `Barcode ${kode} belum ada di daftar barang`
      kasir.kabari(teks)
      return teks
    }
    if (kena.pilihan.length > 1) {
      cari = barang.nama
      return `${barang.nama} punya beberapa varian. Tutup kamera, lalu pilih variannya.`
    }
    const b = tambah(kena.pilihan[0], kena.satuan?.id, true)
    return bernomor(barang) ? `${kena.pilihan[0].nama}. Sekarang scan nomor serinya.` : `${kena.pilihan[0].nama}, ${jumlah(b.jumlah!)} ${kena.satuan?.nama ?? barang.satuan}`
  }
  pasang(() => {
    if (!cari) return false
    cari = ''
    return true
  }, scan)

  function hapus(i: number) {
    const [b] = $state.snapshot(isi.baris.splice(i, 1)) as BarisDraf[]
    kasir.kabari('Dihapus dari kiriman', () => isi.baris.splice(i, 0, b))
  }

  async function simpan() {
    if (sibuk) return
    if (!ke) return kasir.kabari('Pilih cabang tujuannya dulu')
    const belum = baris.find((x) => !x.u.masuk)
    if (belum) return kasir.kabari(`${belum.u.seri ? 'Pilih unit' : 'Isi jumlah'} ${belum.u.s.nama} dulu`)
    sibuk = true
    try {
      const izin = await kasir.minta('stok', `Mengirim ${baris.length} barang ke ${ke.nama}`)
      if (!izin) return
      batalDraf()
      terkirim = await kirimCabang(
        ke.id,
        baris.map(({ b, u }) => ({ sku: b.sku, jumlah: u.masuk, ...(u.seri && { seri: $state.snapshot(b.seri) }) })),
        isi.catatan.trim() || undefined,
        { disetujui: izin.oleh, lokal: { draf: { ...data.lokal.draf, kirim: undefined } } },
      )
      isi = kosong()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

{#snippet kepala()}
  {@render atas()}
  <CariScan bind:nilai={cari} label="Cari barang yang dikirim" onenter={() => hasil[0] && tambah(hasil[0])} {scan} />
{/snippet}

{#snippet isian()}
  {#if cari.trim()}
    {#each hasil as s (s.sku)}
      <BarisSku {s} onpilih={() => tambah(s)} />
    {:else}
      <Kosong judul="Tidak ada “{cari.trim()}”"><Tombol onklik={() => (cari = '')}>Bersihkan pencarian</Tombol></Kosong>
    {/each}
  {:else if baris.length}
    <ul>
      {#each baris as { b, i, u } (b)}
        {const kini = $derived(stokSku(b.sku))}
        <li data-i={i}>
          <Cip barang={u.s.barang} sisi={44} />
          <span class="nama">
            <b>{u.s.nama}</b>
            <span class={u.masuk > kini ? 'kurang' : 'redup'}>di sini {u.masuk > kini ? 'cuma ' : ''}{jumlah(kini)} {u.s.barang.satuan}</span>
          </span>
          {#if !u.seri}
            <div class="banyak">
              <Isian label="Jumlah {u.s.nama}" tanpaLabel jenis="jumlah" contoh="0" bind:nilai={isi.baris[i].jumlah} />
              {#if u.s.barang.satuanLain?.length}
                <Pilih
                  label="Satuan {u.s.nama}"
                  tanpaLabel
                  bind:nilai={() => b.satuan ?? '', (v) => (b.satuan = v)}
                  pilihan={[{ id: '', teks: u.s.barang.satuan }, ...u.s.barang.satuanLain.map((x) => ({ id: x.id, teks: x.nama }))]}
                />
              {:else}
                <span class="redup potong">{u.s.barang.satuan}</span>
              {/if}
            </div>
          {/if}
          <button type="button" class="hapus" aria-label="Hapus {u.s.nama} dari kiriman" onclick={() => hapus(i)}><Ikon nama="x" ukuran={18} /></button>
          {#if u.seri}<div class="unit"><PilihUnit sku={b.sku} bind:terpilih={() => b.seri ?? [], (n) => (b.seri = n)} /></div>{/if}
        </li>
      {/each}
    </ul>
  {:else}
    <Kosong judul="Barang apa yang dikirim?" ket="Cari namanya, atau langsung scan. Stok di sini berkurang dan stok di cabang tujuannya bertambah sekaligus." />
  {/if}
{/snippet}

{#snippet rincian()}
  {#if baris.length}
    <div class="rincian">
      {#if tujuan.length > 1}
        <Pilih label="Dikirim ke" bind:nilai={() => ke?.id ?? '', (v) => (isi.ke = v ?? '')} pilihan={[{ id: '', teks: 'Pilih cabang' }, ...tujuan.map((c) => ({ id: c.id, teks: c.nama }))]} />
      {:else}
        <p>Dikirim ke <b>{ke?.nama}</b></p>
      {/if}
      <Isian label="Catatan" bind:nilai={isi.catatan} contoh="misalnya nama yang membawa" maks={120} />
    </div>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja label={ke ? `Ke ${ke.nama}` : 'Dikirim'} nilai="{baris.length} barang" nonaktif={!baris.length || sibuk} onklik={simpan}>Kirim</KakiKerja>
{/snippet}

<BidangKerja judul="Kiriman" atas={kepala} isi={isian} bind:wadah {rincian} {kaki} />

{#if terkirim}
  <Lembar judul="Kiriman tercatat" tutup={() => (terkirim = null)}>
    <p>Stoknya sudah pindah ke {data.setelan.cabang.find((c) => c.id === terkirim?.isi.ke)?.nama}. Surat jalannya bisa ikut dibawa bersama barangnya.</p>
    {#snippet kaki()}
      <div class="sesudah">
        <Tombol besar onklik={() => (terkirim = null)}>Selesai</Tombol>
        <Tombol ragam="aksi" besar ikon="printer" onklik={() => void cetakKiriman(terkirim!)}>Surat jalan</Tombol>
      </div>
    {/snippet}
  </Lembar>
{/if}

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    align-items: center;
    gap: 8px 12px;
    padding: 8px 4px 8px 10px;
    background: var(--kertas-redup);
  }
  .nama {
    display: grid;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .nama b {
    font-size: 1rem;
    font-weight: 600;
  }
  .nama span {
    font-size: var(--h-catatan);
  }
  .kurang {
    color: var(--bahaya);
    font-weight: 600;
  }
  .banyak {
    display: grid;
    grid-template-columns: 96px 124px;
    align-items: center;
    gap: 10px;
    grid-column: 2 / -1;
    grid-row: 2;
  }
  .hapus {
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
  }
  .unit {
    grid-column: 2 / -1;
    padding-right: 10px;
  }
  .rincian {
    display: grid;
    gap: 14px;
  }
  .sesudah {
    display: grid;
    grid-template-columns: 1fr 1.4fr;
    gap: 10px;
  }
  @media (min-width: 760px) {
    li {
      grid-template-columns: 44px minmax(0, 1fr) auto 44px;
    }
    .banyak {
      grid-column: auto;
      grid-row: auto;
    }
  }
</style>
