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
  import { t } from '../../inti/bahasa.ts'
  import type { Dokumen } from '../../inti/jenis.ts'
  import { denganSatuan } from '../../inti/uang.ts'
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
    if (!u || !s) return kasir.kabari(u ? t(`Nomor ${u.kode} nggak ada di stok sini`, `Serial ${u.kode} isn't in stock here`) : t(`${kode} belum ada di daftar barang`, `${kode} isn't in your items`))
    const b = tambah(s, '', true)
    if (!b.seri?.includes(u.kode)) b.seri = [...(b.seri ?? []), u.kode]
  }
  function scan(kode: string): string {
    const kena = dariKode(kode)
    const barang = kena?.pilihan[0].barang
    if (!kena && data.punya('seri')) return void scanSeri(kode), t(`Mencari nomor ${kode}.`, `Looking up ${kode}.`)
    bunyi(!!barang?.lacak)
    if (!kena || !barang?.lacak) {
      const teks = barang
        ? t(`Stok ${barang.nama} nggak dihitung`, `Stock isn't tracked for ${barang.nama}`)
        : t(`Barcode ${kode} belum ada di daftar barang`, `Barcode ${kode} isn't in your items`)
      kasir.kabari(teks)
      return teks
    }
    if (kena.pilihan.length > 1) {
      cari = barang.nama
      return t(`${barang.nama} punya beberapa varian. Tutup kamera, lalu pilih variannya.`, `${barang.nama} has several variants. Close the camera, then pick one.`)
    }
    const b = tambah(kena.pilihan[0], kena.satuan?.id, true)
    return bernomor(barang) ? t(`${kena.pilihan[0].nama}. Sekarang scan nomor serinya.`, `${kena.pilihan[0].nama}. Now scan its serial numbers.`) : `${kena.pilihan[0].nama}, ${denganSatuan(b.jumlah!, kena.satuan?.nama ?? barang.satuan)}`
  }
  pasang(() => {
    if (!cari) return false
    cari = ''
    return true
  }, scan)

  function hapus(i: number) {
    const [b] = $state.snapshot(isi.baris.splice(i, 1)) as BarisDraf[]
    kasir.kabari(t('Dihapus dari kiriman', 'Removed from the transfer'), () => isi.baris.splice(i, 0, b))
  }

  async function simpan() {
    if (sibuk) return
    if (!ke) return kasir.kabari(t('Pilih cabang tujuannya dulu', 'Pick the destination branch first'))
    const belum = baris.find((x) => !x.u.masuk)
    if (belum) return kasir.kabari(
        belum.u.seri
          ? t(`Pilih unit ${belum.u.s.nama} dulu`, `Pick units of ${belum.u.s.nama} first`)
          : t(`Isi jumlah ${belum.u.s.nama} dulu`, `Enter a quantity for ${belum.u.s.nama} first`),
      )
    sibuk = true
    try {
      const izin = await kasir.minta('stok', t(`Mengirim ${baris.length} barang ke ${ke.nama}`, `Transfer ${baris.length} ${baris.length === 1 ? 'item' : 'items'} to ${ke.nama}`))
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
  <CariScan bind:nilai={cari} label={t('Cari barang yang mau dikirim', 'Search items to send')} onenter={() => hasil[0] && tambah(hasil[0])} {scan} />
{/snippet}

{#snippet isian()}
  {#if cari.trim()}
    {#each hasil as s (s.sku)}
      <BarisSku {s} onpilih={() => tambah(s)} />
    {:else}
      <Kosong judul={t(`Nggak ada “${cari.trim()}”`, `No match for “${cari.trim()}”`)}><Tombol onklik={() => (cari = '')}>{t('Hapus pencarian', 'Clear search')}</Tombol></Kosong>
    {/each}
  {:else if baris.length}
    <ul>
      {#each baris as { b, i, u } (b)}
        {const kini = $derived(stokSku(b.sku))}
        <li data-i={i}>
          <Cip barang={u.s.barang} sisi={44} />
          <span class="nama">
            <b>{u.s.nama}</b>
            <span class={u.masuk > kini ? 'kurang' : 'redup'}>
              {u.masuk > kini
                ? t(`di sini cuma ${denganSatuan(kini, u.s.barang.satuan)}`, `only ${denganSatuan(kini, u.s.barang.satuan)} here`)
                : t(`di sini ${denganSatuan(kini, u.s.barang.satuan)}`, `${denganSatuan(kini, u.s.barang.satuan)} here`)}
            </span>
          </span>
          {#if !u.seri}
            <div class="banyak">
              <Isian label={t(`Jumlah ${u.s.nama}`, `Qty of ${u.s.nama}`)} tanpaLabel jenis="jumlah" contoh="0" bind:nilai={isi.baris[i].jumlah} />
              {#if u.s.barang.satuanLain?.length}
                <Pilih
                  label={t(`Satuan ${u.s.nama}`, `Unit for ${u.s.nama}`)}
                  tanpaLabel
                  bind:nilai={() => b.satuan ?? '', (v) => (b.satuan = v)}
                  pilihan={[{ id: '', teks: u.s.barang.satuan }, ...u.s.barang.satuanLain.map((x) => ({ id: x.id, teks: x.nama }))]}
                />
              {:else}
                <span class="redup potong">{u.s.barang.satuan}</span>
              {/if}
            </div>
          {/if}
          <button type="button" class="hapus" aria-label={t(`Hapus ${u.s.nama} dari kiriman`, `Remove ${u.s.nama} from the transfer`)} onclick={() => hapus(i)}><Ikon nama="x" ukuran={18} /></button>
          {#if u.seri}<div class="unit"><PilihUnit sku={b.sku} bind:terpilih={() => b.seri ?? [], (n) => (b.seri = n)} /></div>{/if}
        </li>
      {/each}
    </ul>
  {:else}
    <Kosong judul={t('Barang apa yang dikirim?', 'What are you sending?')} ket={t('Cari namanya, atau langsung scan. Stok di sini berkurang dan stok di cabang tujuannya bertambah sekaligus.', 'Search by name or just scan. Stock drops here and rises at the other branch at the same time.')} />
  {/if}
{/snippet}

{#snippet rincian()}
  {#if baris.length}
    <div class="rincian">
      {#if tujuan.length > 1}
        <Pilih label={t('Dikirim ke', 'Send to')} bind:nilai={() => ke?.id ?? '', (v) => (isi.ke = v ?? '')} pilihan={[{ id: '', teks: t('Pilih cabang', 'Pick a branch') }, ...tujuan.map((c) => ({ id: c.id, teks: c.nama }))]} />
      {:else}
        <p>{t('Dikirim ke', 'Send to')} <b>{ke?.nama}</b></p>
      {/if}
      <Isian label={t('Catatan', 'Note')} bind:nilai={isi.catatan} contoh={t('misalnya nama yang membawa', "e.g. who's carrying it")} maks={120} />
    </div>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja
    label={ke ? t(`Ke ${ke.nama}`, `To ${ke.nama}`) : t('Dikirim', 'To send')}
    nilai={t(`${baris.length} barang`, `${baris.length} ${baris.length === 1 ? 'item' : 'items'}`)}
    nonaktif={!baris.length || sibuk}
    onklik={simpan}
  >{t('Kirim', 'Transfer')}</KakiKerja>
{/snippet}

<BidangKerja judul={t('Kiriman', 'Transfer')} atas={kepala} isi={isian} bind:wadah {rincian} {kaki} />

{#if terkirim}
  <Lembar judul={t('Kiriman tercatat', 'Transfer saved')} tutup={() => (terkirim = null)}>
    {const nama = $derived(data.setelan.cabang.find((c) => c.id === terkirim?.isi.ke)?.nama)}
    <p>{t(`Stoknya sudah pindah ke ${nama}. Surat jalannya bisa ikut dibawa bareng barangnya.`, `Stock has moved to ${nama}. Send the delivery note along with the goods.`)}</p>
    {#snippet kaki()}
      <div class="sesudah">
        <Tombol besar onklik={() => (terkirim = null)}>{t('Selesai', 'Done')}</Tombol>
        <Tombol ragam="aksi" besar ikon="printer" onklik={() => void cetakKiriman(terkirim!)}>{t('Surat jalan', 'Delivery note')}</Tombol>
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
