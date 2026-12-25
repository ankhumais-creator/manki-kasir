<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { sesuaikanStok } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { daftarKedaluwarsa, type AkanKedaluwarsa } from '../../aplikasi/usaha.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { tulisTanggal } from '../../inti/jam.ts'
  import { rp, denganSatuan } from '../../inti/uang.ts'
  import BidangKerja from '../barang/BidangKerja.svelte'
  import KakiKerja from '../barang/KakiKerja.svelte'
  import PilihUnit from './PilihUnit.svelte'
  import { pasang } from './keadaan.svelte.ts'
  import { bernomor } from './seri.ts'
  import { modalSku } from './sku.ts'

  /** Yang sudah lewat tanggalnya, lalu yang sebentar lagi. */
  let { atas }: { atas: Snippet } = $props()
  const lebar = new MediaQuery('min-width: 760px')
  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  let wadah = $state<HTMLElement>()
  let daftar = $state.raw<AkanKedaluwarsa[] | null>(null)
  $effect(() => {
    void data.denyut
    void daftarKedaluwarsa(60).then((d) => (daftar = d))
  })

  const KELOMPOK = [
    { nama: t('Sudah lewat', 'Expired'), sampai: -1 },
    { nama: t('Dalam 7 hari', 'Within 7 days'), sampai: 7 },
    { nama: t('Dalam 30 hari', 'Within 30 days'), sampai: 30 },
    { nama: t('Dalam 60 hari', 'Within 60 days'), sampai: 60 },
  ]
  type Baris = { judul: string; banyak: number } | { x: AkanKedaluwarsa }
  const baris = $derived(
    KELOMPOK.flatMap(({ nama, sampai }, i): Baris[] => {
      const isi = (daftar ?? []).filter((x) => x.hari <= sampai && (!i || x.hari > KELOMPOK[i - 1].sampai))
      return isi.length ? [{ judul: nama, banyak: isi.length }, ...isi.map((x) => ({ x }))] : []
    }),
  )
  const lewat = $derived((daftar ?? []).filter((x) => x.hari < 0))
  /** Yang bernomor seri dipilih unitnya satu per satu. */
  const sekaligus = $derived(lewat.filter((x) => !bernomor(x.barang)))
  const kapan = (hari: number) => {
    if (hari < 0) return t(`lewat ${-hari} hari`, `${-hari} ${hari === -1 ? 'day' : 'days'} ago`)
    if (!hari) return t('hari ini terakhir', 'expires today')
    return hari === 1 ? t('besok', 'tomorrow') : t(`${hari} hari lagi`, `${hari} days left`)
  }
  const senilai = (isi: { x: AkanKedaluwarsa; n: Seribu }[]) => Math.round(isi.reduce((t, { x, n }) => t + (modalSku(x.sku) * n) / 1000, 0))

  /** Yang sedang dibuang: satu barang bisa sebagian, beberapa sekaligus selalu semuanya. */
  let buang = $state.raw<AkanKedaluwarsa[] | null>(null)
  let banyak = $state<Seribu | undefined>()
  let unit = $state.raw<string[]>([])
  let sibuk = $state(false)
  const satu = $derived(buang?.length === 1 ? buang[0] : undefined)
  const berunit = $derived(!!satu && bernomor(satu.barang))
  const dibuang = $derived((buang ?? []).map((x) => ({ x, n: !satu ? x.sisa : berunit ? unit.length * 1000 : (banyak ?? 0) })))
  function mulai(isi: AkanKedaluwarsa[]) {
    buang = isi
    banyak = isi[0].sisa
    unit = []
  }
  async function simpan() {
    if (sibuk || !dibuang.some(({ n }) => n)) return
    sibuk = true
    try {
      const izin = await kasir.minta('stok', satu ? t(`Membuang ${satu.nama}`, `Discard ${satu.nama}`) : t(`Membuang ${dibuang.length} barang kedaluwarsa`, `Discard ${dibuang.length} expired ${dibuang.length === 1 ? 'item' : 'items'}`))
      if (!izin) return
      await sesuaikanStok(
        'kedaluwarsa',
        dibuang.map(({ x, n }) => ({ sku: x.sku, ubah: -n, exp: x.tgl, ...(berunit && { seri: unit }) })),
        undefined,
        { disetujui: izin.oleh },
      )
      kasir.kabari(
        satu
          ? t(`${denganSatuan(dibuang[0].n, satu.barang.satuan)} ${satu.nama} keluar dari stok`, `${denganSatuan(dibuang[0].n, satu.barang.satuan)} of ${satu.nama} removed from stock`)
          : t(`${dibuang.length} barang keluar dari stok`, `${dibuang.length} ${dibuang.length === 1 ? 'item' : 'items'} removed from stock`),
      )
      buang = null
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
  pasang(() => false)
</script>

{#snippet isi()}
  {#if baris.length}
    <Maya isi={baris} {wadah} tinggi={lebar.current ? 62 : 70} kunci={(b) => ('x' in b ? b.x.sku + b.x.tgl : b.judul)}>
      {#snippet satu(b)}
        {#if 'x' in b}
          <div class="baris">
            <Cip barang={b.x.barang} sisi={44} />
            <span class="nama">
              <b class="potong">{b.x.nama}</b>
              <span class={['potong', b.x.hari < 0 ? 'lewat' : 'redup']}>{tulisTanggal(b.x.tgl)}, {kapan(b.x.hari)}</span>
            </span>
            <span class="angka">{denganSatuan(b.x.sisa, b.x.barang.satuan)}</span>
            <button type="button" aria-label={t(`Buang ${b.x.nama}, ${tulisTanggal(b.x.tgl)}`, `Discard ${b.x.nama}, ${tulisTanggal(b.x.tgl)}`)} onclick={() => mulai([b.x])}>{t('Buang', 'Discard')}</button>
          </div>
        {:else}
          <h3 class="kelompok">{b.judul}<span class="redup">{t(`${b.banyak} barang`, `${b.banyak} ${b.banyak === 1 ? 'item' : 'items'}`)}</span></h3>
        {/if}
      {/snippet}
    </Maya>
  {:else if daftar && data.urut.some((b) => b.kedaluwarsa)}
    <Kosong judul={t('Nggak ada yang hampir kedaluwarsa', 'Nothing expiring soon')} ket={t('Yang tanggalnya tinggal 60 hari muncul di sini, yang sudah lewat paling atas.', 'Items expiring within 60 days show up here, expired ones on top.')} />
  {:else if daftar}
    <Kosong judul={t('Belum ada barang bertanggal', 'No dated items yet')} ket={t('Nyalakan “Punya tanggal kedaluwarsa” di barangnya, lalu isi tanggalnya tiap kali barangnya datang.', 'Turn on “Has an expiry date” on the item, then enter the date each time stock arrives.')}>
      <Tombol onklik={() => kasir.pindah('barang')}>{t('Buka daftar barang', 'Open Items')}</Tombol>
    </Kosong>
  {/if}
{/snippet}

{#snippet kaki()}
  <KakiKerja label={t('Sudah lewat', 'Expired')} nilai={t(`${lewat.length} barang`, `${lewat.length} ${lewat.length === 1 ? 'item' : 'items'}`)} onklik={() => mulai(sekaligus.length ? sekaligus : lewat.slice(0, 1))}>
    {lewat.length > 1 ? t('Buang semua', 'Discard all') : t('Buang', 'Discard')}
  </KakiKerja>
{/snippet}

<BidangKerja judul={t('Sudah lewat', 'Expired')} {atas} {isi} bind:wadah kaki={lewat.length ? kaki : undefined} />

{#if buang}
  <Lembar judul={satu ? t(`Buang ${satu.nama}`, `Discard ${satu.nama}`) : t('Buang yang sudah lewat', 'Discard expired')} tutup={() => (buang = null)}>
    <div class="buang">
      {#if satu}
        <p>{t(`Kedaluwarsa ${tulisTanggal(satu.tgl)}, tercatat sisa ${denganSatuan(satu.sisa, satu.barang.satuan)}.`, `Expiry date ${tulisTanggal(satu.tgl)}. Records show ${denganSatuan(satu.sisa, satu.barang.satuan)} left.`)}</p>
        {#if berunit}<PilihUnit sku={satu.sku} bind:terpilih={unit} />
        {:else}<Isian label={t('Berapa yang dibuang', 'How many to discard')} jenis="jumlah" bind:nilai={banyak} akhiran={satu.barang.satuan} contoh="0" onenter={(e) => (e.preventDefault(), void simpan())} />{/if}
      {:else}
        <ul>
          {#each buang as x (x.sku + x.tgl)}<li><span>{x.nama}</span><b class="angka">{denganSatuan(x.sisa, x.barang.satuan)}</b></li>{/each}
        </ul>
      {/if}
      {#if lihatModal && senilai(dibuang)}<p class="redup">{t(`Nilai modalnya ${rp(senilai(dibuang))}, dicatat sebagai rugi.`, `Cost value ${rp(senilai(dibuang))}, recorded as a loss.`)}</p>{/if}
    </div>
    {#snippet kaki()}
      <Tombol ragam="aksi" besar nonaktif={sibuk || !dibuang.some(({ n }) => n)} onklik={simpan}>
        {satu
          ? t(`Buang ${denganSatuan(dibuang[0].n, satu.barang.satuan)}`, `Discard ${denganSatuan(dibuang[0].n, satu.barang.satuan)}`)
          : t(`Buang ${dibuang.length} barang`, `Discard ${dibuang.length} ${dibuang.length === 1 ? 'item' : 'items'}`)}
      </Tombol>
    {/snippet}
  </Lembar>
{/if}

<style>
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 12px;
    height: 100%;
  }
  .nama {
    display: grid;
    line-height: 1.32;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .nama span {
    font-size: var(--h-catatan);
  }
  .lewat {
    color: var(--bahaya);
    font-weight: 600;
  }
  .baris > .angka {
    white-space: nowrap;
  }
  .baris button {
    min-height: 44px;
    padding: 0 14px;
    background: var(--kertas);
    border-radius: var(--sudut);
    font-weight: 600;
  }
  h3 {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    height: 100%;
    padding-bottom: 6px;
    align-items: end;
  }
  h3 span {
    font-size: var(--h-catatan);
    font-weight: 500;
  }
  .buang {
    display: grid;
    gap: 16px;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--garis);
  }
  li span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  li b {
    white-space: nowrap;
  }
</style>
