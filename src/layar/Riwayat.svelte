<script lang="ts">
  import { cetakRetur, cetakStruk, isiStruk, kirimStruk, riwayatHari, type RiwayatHari } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import { bernomor, dokumen, statusJual, tentangJual } from '../data/db.ts'
  import { t } from '../inti/bahasa.ts'
  import { boleh } from '../inti/izin.ts'
  import { geserTanggal, namaHari, pukul, tulisTanggal } from '../inti/jam.ts'
  import type { Dokumen, SembarangDokumen, StatusJual } from '../inti/jenis.ts'
  import { rp } from '../inti/uang.ts'
  import Cari from '../komponen/Cari.svelte'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Maya from '../komponen/Maya.svelte'
  import Struk from '../komponen/Struk.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { Kerja } from './lembar/kerja.svelte.ts'
  import Retur from './lembar/Retur.svelte'

  type Satu = Dokumen<'jual'> | Dokumen<'retur'>
  const melihatUang = boleh(data.saya!.peran, 'laporan')
  const kerja = new Kerja()

  /** Kosong berarti hari ini, jadi layarnya ikut berganti saat harinya berganti. */
  let hari = $state('')
  const tgl = $derived(hari || data.tgl)
  let isi = $state.raw<RiwayatHari | null>(null)
  $effect(() => {
    void data.denyut
    let pergi = false
    riwayatHari(tgl).then((r) => !pergi && (isi = r), (e) => kasir.kabari(pesanSalah(e)))
    return () => (pergi = true)
  })
  const keHari = (t: string) => {
    hari = t >= data.tgl ? '' : t
    wadah?.scrollTo(0, 0)
  }
  const semua = $derived<Satu[]>(isi ? [...isi.jual, ...isi.retur].sort((a, b) => b.waktu - a.waktu) : [])
  const uang = $derived(isi ? isi.jual.reduce((t, d) => t + d.isi.total, 0) - isi.retur.reduce((t, d) => t + d.isi.total, 0) : 0)

  // ---------- cari ----------

  let cari = $state('')
  /** Struk bernomor itu dari tanggal mana pun. Hurufnya boleh tidak ditulis. */
  let lintas = $state.raw<Satu[]>([])
  $effect(() => {
    const m = /^([a-z]{0,4})[\s-]*0*(\d{1,6})$/i.exec(cari.trim())
    if (!m) return void (lintas = [])
    let pergi = false
    const huruf = m[1] ? [m[1].toUpperCase()] : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
    const nomor = huruf.flatMap((h) => [h, `R${h}`]).map((h) => `${h}-${m[2].padStart(6, '0')}`)
    void Promise.all(nomor.map(bernomor)).then((d) => {
      if (!pergi) lintas = (d.flat() as SembarangDokumen[]).filter((x): x is Satu => x.jenis === 'jual' || x.jenis === 'retur')
    })
    return () => (pergi = true)
  })
  const barangnya = (d: Satu) => {
    const nama = d.isi.baris.map((b) => b.nama)
    return nama.length > 2 ? t(`${nama.slice(0, 2).join(', ')}, dan ${nama.length - 2} lagi`, `${nama.slice(0, 2).join(', ')}, and ${nama.length - 2} more`) : nama.join(', ')
  }
  const kata = $derived(cari.trim().toLowerCase())
  const baris = $derived.by(() => {
    if (!kata) return semua
    const cocok = semua.filter((d) =>
      [d.isi.nomor, data.pelanggannya(d.isi.pelanggan)?.nama, ...d.isi.baris.map((b) => b.nama)].join(' ').toLowerCase().includes(kata),
    )
    const ada = new Set(cocok.map((d) => d.id))
    return [...lintas.filter((d) => !ada.has(d.id)), ...cocok]
  })

  // ---------- satu struk ----------

  let pilih = $state(kasir.tujuanStruk)
  kasir.tujuanStruk = ''
  let rinci = $state.raw<{ d: Dokumen<'jual'>; status?: StatusJual; lalu: Dokumen<'retur'>[] } | null>(null)
  let lembar = $state<'retur' | 'batal' | null>(null)
  $effect(() => {
    void data.denyut
    const id = pilih
    if (!id) return void (rinci = null)
    let pergi = false
    void Promise.all([dokumen(id), statusJual([id]), tentangJual(id)]).then(([d, status, tentang]) => {
      if (pergi || d?.jenis !== 'jual') return
      rinci = { d, status: status.get(id), lalu: tentang.filter((x) => x.jenis === 'retur') as Dokumen<'retur'>[] }
    })
    return () => (pergi = true)
  })
  const buka = (d: Satu) => (pilih = d.jenis === 'jual' ? d.id : d.isi.jual)
  const tutup = () => (pilih = '')
  $effect(() => {
    if (pilih) return tahanMundur(() => (tutup(), true))
  })
  const habis = $derived(!rinci || rinci.d.isi.baris.every((b, i) => (rinci!.status?.retur[i] ?? 0) >= b.jumlah))

  let wadah = $state<HTMLElement>()
  let tanggalan: HTMLInputElement
</script>

{#snippet kiri()}
  <Kepala />
  <div class="alat">
    <div class="hari">
      <button type="button" aria-label={t('Hari sebelumnya', 'Previous day')} onclick={() => keHari(geserTanggal(tgl, -1))}><Ikon nama="caret-right" /></button>
      <button type="button" class="tanggal" onclick={() => tanggalan.showPicker()}>
        <b>{hari ? namaHari(tgl) : t('Hari ini', 'Today')}</b><span class="redup">{tulisTanggal(tgl)}</span>
        <input bind:this={tanggalan} type="date" tabindex="-1" aria-label={t('Pilih tanggal', 'Pick a date')} value={tgl} max={data.tgl} onchange={(e) => e.currentTarget.value && keHari(e.currentTarget.value)} />
      </button>
      <button type="button" aria-label={t('Hari berikutnya', 'Next day')} disabled={!hari} onclick={() => keHari(geserTanggal(tgl, 1))}><Ikon nama="caret-right" /></button>
      {#if hari}<button type="button" class="pulang" onclick={() => keHari(data.tgl)}>{t('Hari ini', 'Today')}</button>{/if}
    </div>
    <Cari bind:nilai={cari} label={t('Nomor struk, barang, pelanggan', 'Receipt no., item, customer')} onenter={() => baris[0] && buka(baris[0])} />
  </div>
  <div class="daftar gulir" bind:this={wadah}>
    {#if isi && semua.length && !kata}
      <p class="ringkas angka redup">{t(`${isi.jual.length} transaksi`, `${isi.jual.length} ${isi.jual.length === 1 ? 'transaction' : 'transactions'}`)}{melihatUang ? `, ${rp(uang)}` : ''}</p>
    {/if}
    {#if baris.length}
      <div class="isi">
        <Maya isi={baris} {wadah} tinggi={62} sela={3} kunci={(d) => d.id}>
          {#snippet satu(d)}
            {const batal = $derived(d.jenis === 'jual' && isi?.status.get(d.id)?.batal)}
            {const nilaiRetur = $derived((d.jenis === 'jual' && isi?.status.get(d.id)?.nilai) || 0)}
            {const pelanggan = $derived(data.pelanggannya(d.isi.pelanggan)?.nama)}
            <button type="button" class={['satu', { aktif: pilih && pilih === (d.jenis === 'jual' ? d.id : d.isi.jual) }]} onclick={() => buka(d)}>
              <span class="jam angka">{d.tgl === tgl ? pukul(d.waktu) : tulisTanggal(d.tgl).slice(0, -5)}</span>
              <span class="nama">
                {#if d.jenis === 'jual'}
                  <b class="potong">{barangnya(d)}</b>
                  <span class="redup angka potong">
                    {[d.isi.nomor, d.isi.bayar.map((b) => NAMA_METODE[b.metode]).join(t(' dan ', ' and ')), pelanggan].filter(Boolean).join(', ')}
                  </span>
                {:else}
                  <b class="potong">{d.isi.batal ? t('Batal', 'Void') : t('Retur', 'Return')} {d.isi.nomorJual}</b>
                  <span class="redup angka potong">{[d.isi.nomor, d.isi.alasan, barangnya(d)].join(', ')}</span>
                {/if}
              </span>
              <span class="uang angka">
                <b class={{ coret: batal, turun: d.jenis === 'retur' }}>{d.jenis === 'jual' ? rp(d.isi.total) : rp(-d.isi.total)}</b>
                {#if batal}<span class="tanda">{t('batal', 'void')}</span>{:else if nilaiRetur}<span class="tanda">{t(`retur ${rp(nilaiRetur)}`, `returned ${rp(nilaiRetur)}`)}</span>{/if}
              </span>
            </button>
          {/snippet}
        </Maya>
      </div>
    {:else if isi}
      {#if kata}
        <Kosong judul={t('Nggak ada yang cocok', 'No matches')} ket={t('Barang dan pelanggan dicari di tanggal ini aja. Nomor struk dicari di semua tanggal.', 'Item and customer search only checks this date. Receipt numbers check all dates.')} />
      {:else}
        <Kosong judul={hari ? t('Nggak ada transaksi di hari itu', 'No sales that day') : t('Belum ada transaksi hari ini', 'No sales yet today')} ket={hari ? undefined : t('Begitu ada yang bayar, struknya muncul di sini.', 'Receipts show up here as people pay.')}>
          {#if !hari}<Tombol onklik={() => kasir.pindah('jual')}>{t('Mulai jualan', 'Start selling')}</Tombol>{/if}
        </Kosong>
      {/if}
    {/if}
  </div>
{/snippet}

{#snippet panel()}
  {#if rinci}
    {const { d, status, lalu } = $derived(rinci)}
    {#each lalu as r (r.id)}
      <div class="retur">
        <p>
          <b>{r.isi.batal ? t('Dibatalkan', 'Voided') : t('Diretur', 'Returned')} {r.tgl === d.tgl ? t('jam', 'at') : tulisTanggal(r.tgl)} {pukul(r.waktu)}</b>
          <span class="redup">{r.isi.alasan}, {t(`oleh ${data.namaPengguna(r.pengguna)}`, `by ${data.namaPengguna(r.pengguna)}`)}{r.disetujui ? t(`, disetujui ${data.namaPengguna(r.disetujui)}`, `, approved by ${data.namaPengguna(r.disetujui)}`) : ''}</span>
          <span class="angka">{t(`${r.isi.baris.length} macam barang`, `${r.isi.baris.length} ${r.isi.baris.length === 1 ? 'item' : 'items'}`)}, {rp(r.isi.total)}</span>
        </p>
        <button type="button" aria-label={t(`Cetak bukti ${r.isi.nomor}`, `Print slip ${r.isi.nomor}`)} onclick={() => void kerja.jalankan(() => cetakRetur(r))}><Ikon nama="printer" /></button>
      </div>
    {/each}
    <Struk baris={isiStruk(d, { batal: status?.batal })} label={t(`Struk ${d.isi.nomor}`, `Receipt ${d.isi.nomor}`)} />
    {#if d.disetujui}<p class="redup setuju">{t(`Diskon atau harganya disetujui ${data.namaPengguna(d.disetujui)}.`, `Discount or price approved by ${data.namaPengguna(d.disetujui)}.`)}</p>{/if}
  {/if}
{/snippet}

{#snippet kaki()}
  {#if rinci}
    {const { d } = $derived(rinci)}
    <div class="tindakan">
      <Tombol ikon="printer" nonaktif={kerja.sibuk} onklik={() => void kerja.jalankan(() => cetakStruk(d, { salinan: true, batal: rinci?.status?.batal }))}>{t('Cetak ulang', 'Reprint')}</Tombol>
      <Tombol ikon="whatsapp-logo" onklik={() => kirimStruk(d)}>WhatsApp</Tombol>
      {#if !habis}
        <Tombol onklik={() => (lembar = 'retur')}>{t('Retur', 'Return')}</Tombol>
        <Tombol onklik={() => (lembar = 'batal')}>{t('Batalkan', 'Void')}</Tombol>
      {/if}
      {#if data.punya('suratjalan')}
        <Tombol onklik={() => void kerja.jalankan(async () => (await import('../aplikasi/usaha.ts')).cetakFaktur(d))}>{t('Faktur', 'Invoice')}</Tombol>
        <Tombol onklik={() => void kerja.jalankan(async () => (await import('../aplikasi/usaha.ts')).cetakSuratJalan(d))}>{t('Surat jalan', 'Delivery note')}</Tombol>
      {/if}
    </div>
  {/if}
{/snippet}

<DuaBidang judul={rinci?.d.isi.nomor ?? t('Struk', 'Receipt')} terbuka={!!pilih} {tutup} {kiri} {panel} {kaki} />

{#if lembar && rinci}
  <Retur d={rinci.d} status={rinci.status} lalu={rinci.lalu} batal={lembar === 'batal'} tutup={() => (lembar = null)} />
{/if}

<style>
  .alat {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 4px var(--tepi) 10px;
    flex: none;
  }
  .alat > :global(.cari) {
    flex: 1 1 240px;
  }
  .hari {
    display: flex;
    flex: 1 1 auto;
    max-width: 480px;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .hari button {
    display: grid;
    place-items: center;
    min-width: 48px;
    height: 48px;
    background: var(--kertas);
  }
  .hari button:first-child :global(svg) {
    transform: rotate(180deg);
  }
  .hari button:disabled {
    color: var(--tinta-redup);
    opacity: 0.5;
  }
  .hari button:focus-visible {
    outline-offset: -4px;
  }
  .hari .tanggal {
    position: relative;
    display: flex;
    flex: 1;
    align-items: baseline;
    justify-content: center;
    align-content: center;
    gap: 7px;
    padding: 13px 12px 0;
    white-space: nowrap;
  }
  .tanggal input {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
  }
  .hari .pulang {
    padding: 0 14px;
    font-weight: 600;
  }
  .daftar {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) 20px;
  }
  .ringkas {
    padding: 2px 0 10px;
    font-weight: 600;
  }
  .isi {
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .satu {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    height: 62px;
    padding: 0 14px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .satu:hover {
      background: var(--kertas-redup);
    }
  }
  .satu:focus-visible {
    outline-offset: -4px;
  }
  .satu.aktif {
    background: var(--tinta);
    color: var(--latar);
    --tinta-redup: var(--latar);
    --bahaya: var(--latar);
  }
  .jam {
    flex: none;
    min-width: 40px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
  .nama,
  .uang {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  .nama {
    flex: 1;
  }
  .uang {
    justify-items: end;
  }
  b {
    font-weight: 650;
  }
  .coret {
    text-decoration: line-through;
  }
  .turun,
  .tanda {
    color: var(--bahaya);
  }
  .tanda {
    font-size: var(--h-catatan);
    font-weight: 600;
  }
  .retur {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
    padding: 10px 4px 10px 14px;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
  .retur p {
    display: grid;
    flex: 1;
    min-width: 0;
    line-height: 1.4;
  }
  .retur button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
  }
  .setuju {
    margin-top: var(--j3);
  }
  .tindakan {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .tindakan :global(button) {
    min-height: 50px;
  }
</style>
