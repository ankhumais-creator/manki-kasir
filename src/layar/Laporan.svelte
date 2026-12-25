<script lang="ts" module>
  import type { IdRentang } from './laporan/olah.ts'
  /** Bertahan selama barangnya sedang dilihat, supaya tombol kembali pulang ke rentang yang sama. */
  let pilihan = $state<{ id: IdRentang; awal: string; akhir: string }>({ id: 'hariini', awal: '', akhir: '' })
</script>

<script lang="ts">
  import { onDestroy } from 'svelte'
  import '../komponen/ikon-kelola.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import { t } from '../inti/bahasa.ts'
  import { boleh, type Izin } from '../inti/izin.ts'
  import { pukul, selisihHari, tanggal, tulisTanggal } from '../inti/jam.ts'
  import type { Janggal } from '../inti/janggal.ts'
  import type { PerMetode } from '../inti/jenis.ts'
  import { omzet } from '../inti/laporan.ts'
  import { perkiraanHabis } from '../inti/stok.ts'
  import { angka, rp, denganSatuan } from '../inti/uang.ts'
  import Batang from '../komponen/Batang.svelte'
  import Cip from '../komponen/Cip.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kata from '../komponen/Kata.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import PetaLaku from '../komponen/PetaLaku.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import Ekspor from './laporan/Ekspor.svelte'
  import Lempeng from './laporan/Lempeng.svelte'
  import { barisLaku, besar, muatIsi, namaBiasa, perJam, perKategori, susunKabar, susunRentang, tulisRentang, type Isi } from './laporan/olah.ts'
  import OmzetHarian from './laporan/OmzetHarian.svelte'
  import Rentang from './laporan/Rentang.svelte'
  import Rincian from './laporan/Rincian.svelte'
  import SemuaBarang from './laporan/SemuaBarang.svelte'

  const bisa = (izin: Izin) => !!data.saya && boleh(data.saya.peran, izin)
  /** Tanpa izin ini hanya penjualannya sendiri hari ini, tanpa laba. */
  const seluruh = $derived(bisa('laporan'))
  const laba = $derived(seluruh && bisa('modal'))

  // Selain ke barang dan stok, kunjungan berikutnya mulai dari hari ini lagi.
  onDestroy(() => {
    if (kasir.layar !== 'barang' && kasir.layar !== 'stok') pilihan = { id: 'hariini', awal: '', akhir: '' }
  })

  let kini = $state(data.kini())
  $effect(() => {
    const jam = setInterval(() => (kini = data.kini()), 30_000)
    return () => clearInterval(jam)
  })

  const rentang = $derived(susunRentang(seluruh ? pilihan.id : 'hariini', data.tgl, pilihan))
  const bercabang = $derived(seluruh && data.setelan.cabang.length > 1)
  let cabang = $state(data.lokal.cabang)
  /** Isi yang lama tetap tampil sampai yang baru selesai dibaca. */
  let isi = $state.raw<Isi | null>(null)
  let salah = $state('')
  $effect(() => {
    void data.denyut
    if (!data.tgl) return
    let basi = false
    muatIsi(rentang, data.tgl, seluruh ? undefined : data.saya?.id, bercabang ? cabang : undefined).then(
      (h) => {
        if (basi) return
        isi = h
        salah = ''
        kini = data.kini()
      },
      (e) => {
        if (!basi) salah = pesanSalah(e)
      },
    )
    return () => (basi = true)
  })

  const sehari = $derived(isi?.rentang.awal === isi?.rentang.akhir)
  const hariIni = $derived(isi?.rentang.awal === data.tgl)
  const jamKini = $derived(new Date(kini).getHours())
  const laku = $derived(isi ? barisLaku(isi.total) : [])
  const kategori = $derived(perKategori(laku))
  const jam = $derived(isi ? perJam(isi, hariIni ? jamKini : null) : [])

  const tipis = $derived(
    data.punya('stok') && seluruh
      ? data.urut
          .filter(data.menipis)
          .map((b) => ({ b, sisa: data.jumlahStok(b)!, laku: data.lakuPerHari(b) }))
          .sort((x, y) => x.sisa / (x.laku || 1) - y.sisa / (y.laku || 1))
      : [],
  )
  const kabar = $derived.by(() => {
    if (!isi) return ''
    if (!seluruh) return isi.total.jual ? t('Ini penjualanmu sendiri hari ini.', 'These are just your sales today.') : t('Kamu belum jual apa-apa hari ini.', "You haven't sold anything today.")
    const stok = !hariIni || !data.punya('stok') ? '' : tipis.length ? t(` ${tipis.length} barang perlu dibeli lagi.`, ` ${tipis.length} ${tipis.length === 1 ? 'item needs' : 'items need'} restocking.`) : t(' Semua stok aman.', ' All stock looks good.')
    return susunKabar(isi, { tgl: data.tgl, jam: jamKini }) + stok
  })

  const pekerja = $derived(Object.entries(isi?.total.kasir ?? {}).sort((a, b) => b[1].total - a[1].total))
  const petugas = $derived(Object.entries(isi?.total.petugas ?? {}).sort((a, b) => b[1][1] - a[1][1]))
  /** Yang layak ditanyakan: banyak batal, diskon besar, uang laci selisih. */
  let janggal = $state.raw<Janggal[]>([])
  $effect(() => {
    if (!isi || !seluruh || selisihHari(isi.rentang.awal, isi.rentang.akhir) > 31) return void (janggal = [])
    let basi = false
    const { awal, akhir } = isi.rentang
    void import('../aplikasi/usaha.ts').then((u) => u.tandaJanggal(awal, akhir)).then((j) => !basi && (janggal = j), () => {})
    return () => (basi = true)
  })
  const isiMetode = (p: PerMetode) => Object.values(p).reduce((t, n) => t + n, 0)
  /** Uang di luar penjualan. */
  const kas = $derived.by(() => {
    if (!isi) return []
    const h = isi.total
    const semua: [string, number, boolean][] = [
      [t('Kasbon diberikan', 'Added to tabs'), h.bayar.kasbon ?? 0, data.punya('kasbon')],
      [t('Kasbon dibayar', 'Tab payments'), isiMetode(h.kasbonDibayar), data.punya('kasbon')],
      [t('Kas masuk', 'Cash in'), h.kasMasuk, false],
      [t('Kas keluar', 'Cash out'), h.kasKeluar, data.punya('shift')],
      [t('Belanja barang', 'Stock purchases'), h.belanja, data.punya('stok')],
    ]
    return semua.filter(([, nilai, dipakai]) => nilai || dipakai)
  })

  let tabel = $state(false)
  let semua = $state(false)
  let ekspor = $state(false)
  $effect(() => {
    if (semua) return tahanMundur(() => ((semua = false), true))
  })
  const buka = $derived(bisa('barang') ? (sku: string) => kasir.bukaBarang({ id: sku.split(':')[0] }) : undefined)
  function pilih(id: IdRentang, sendiri = { awal: '', akhir: '' }) {
    pilihan = { id, ...sendiri }
    semua = false
  }
</script>

<div class={['laporan', { dalam: semua }]}>
  <div class="kiri">
    <Kepala />
    {#if semua && isi}
      <SemuaBarang {laku} {laba} judul={tulisRentang(isi.rentang, data.tgl)} tutup={() => (semua = false)} onpilih={buka} />
    {:else}
      {#if seluruh}
        <div class="saring">
          <Rentang pilihan={pilihan.id} awal={rentang.awal} akhir={rentang.akhir} kini={data.tgl} onpilih={pilih} />
          <button type="button" class="simpan" aria-label={t('Simpan buat Excel', 'Save for Excel')} disabled={!isi} onclick={() => (ekspor = true)}>
            <Ikon nama="download-simple" /><span>{t('Simpan buat Excel', 'Save for Excel')}</span>
          </button>
        </div>
      {/if}

      {#if bercabang}
        <div class="cabang">
          <Kata pilihan={[{ id: '', teks: t('Semua', 'All') }, ...data.setelan.cabang.map((c) => ({ id: c.id, teks: c.nama }))]} nilai={cabang} onpilih={(c) => (cabang = c)} label={t('Cabang', 'Branch')} peran="pilihan" rapat />
        </div>
      {/if}
      <div class="halaman gulir">
        {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
        {#if isi}
          <p class="kabar">{kabar}</p>

          {#if !sehari && isi.total.jual}
            <OmzetHarian {isi} kini={data.tgl} onbuka={(awal, akhir) => pilih('sendiri', { awal, akhir })} />
          {/if}

          {#if laku.length}
            <section>
              <header>
                <h2 class="kelompok">{t('Paling laku', 'Best sellers')}</h2>
                <span class="redup">{t('ukuran kotak sesuai omzetnya', 'tile size shows revenue')}</span>
                <button type="button" class="ganti" aria-label={tabel ? t('Tampilkan sebagai kartu', 'Show as tiles') : t('Tampilkan sebagai daftar', 'Show as list')} onclick={() => (tabel = !tabel)}>
                  <Ikon nama={tabel ? 'grid-four' : 'rows'} ukuran={22} />
                </button>
              </header>
              {#if tabel}
                <ol class="daftar">
                  {#each laku.slice(0, 12) as l (l.sku)}
                    <li>
                      <Cip barang={l} sisi={40} />
                      <span class="potong">{l.nama}</span>
                      <span class="redup angka">{denganSatuan(l.jumlah, l.satuan)}</span>
                      <b class="angka">{rp(l.omzet)}</b>
                      <i style:transform="scaleX({Math.max(0, l.omzet / (laku[0].omzet || 1))})"></i>
                    </li>
                  {/each}
                </ol>
              {:else}
                <PetaLaku {laku} onpilih={buka} />
              {/if}
              <div class="lanjut"><Tombol onklik={() => (semua = true)}>{t(`Lihat semua ${laku.length} barang`, `See all ${laku.length} ${laku.length === 1 ? 'item' : 'items'}`)}</Tombol></div>
            </section>
          {/if}

          {#if janggal.length}
            <section>
              <header><h2 class="kelompok">{t('Perlu diperiksa', 'Worth checking')}</h2></header>
              <ul class="nilai angka">
                {#each janggal.slice(0, 6) as j (j.jenis + j.waktu + j.teks)}
                  <li>
                    <span>{j.teks}</span>
                    {#if j.jual}<button type="button" class="lihat" onclick={() => kasir.bukaStruk(j.jual!)}>{t('Lihat struk', 'View receipt')}</button>{/if}
                    <span class="redup">{[j.pengguna && data.namaPengguna(j.pengguna), sehari ? pukul(j.waktu) : `${tulisTanggal(tanggal(j.waktu))}, ${pukul(j.waktu)}`].filter(Boolean).join(', ')}</span>
                  </li>
                {/each}
              </ul>
            </section>
          {/if}

          {#if isi.cabang}
            <section>
              <header><h2 class="kelompok">{t('Per cabang', 'By branch')}</h2></header>
              <ul class="nilai angka">
                {#each isi.cabang as c (c.id)}
                  <li>
                    <b class="potong">{c.nama}</b>
                    <b>{rp(omzet(c.total))}</b>
                    <span class="redup">{t(`${angka(c.total.jual - c.total.batal)} transaksi`, `${angka(c.total.jual - c.total.batal)} ${c.total.jual - c.total.batal === 1 ? 'transaction' : 'transactions'}`)}</span>
                  </li>
                {/each}
              </ul>
            </section>
          {/if}

          <div class="dua">
            <div class="lajur">
              {#if jam.length}
                <section class="u1">
                  <header><h2 class="kelompok">{t('Jam ramai', 'Busy hours')}</h2></header>
                  <Batang
                    isi={jam}
                    label={t('Penjualan per jam', 'Sales by hour')}
                    legenda={isi.minggu.length ? { batang: hariIni ? t('Hari ini', 'Today') : t('Hari itu', 'That day'), biasa: besar(namaBiasa(isi)) } : undefined}
                  />
                </section>
              {/if}
              {#if seluruh && pekerja.length && data.pengguna.length > 1}
                <section class="u4">
                  <header><h2 class="kelompok">{t('Per kasir', 'By cashier')}</h2></header>
                  <ul class="nilai angka">
                    {#each pekerja as [id, k] (id)}
                      <li>
                        <b class="potong">{data.namaPengguna(id)}</b>
                        <b>{rp(k.total)}</b>
                        <span class="redup">
                          {[
                            t(`${angka(k.jual)} transaksi`, `${angka(k.jual)} ${k.jual === 1 ? 'transaction' : 'transactions'}`),
                            k.potongan ? t(`diskon ${rp(k.potongan)}`, `discounts ${rp(k.potongan)}`) : '',
                            k.retur ? t(`${k.retur} retur ${rp(k.nilaiRetur)}`, `${k.retur} ${k.retur === 1 ? 'return' : 'returns'} ${rp(k.nilaiRetur)}`) : '',
                            k.batal ? t(`${k.batal} dibatalkan ${rp(k.nilaiBatal)}`, `${k.batal} voided ${rp(k.nilaiBatal)}`) : '',
                          ].filter(Boolean).join(', ')}
                        </span>
                      </li>
                    {/each}
                  </ul>
                </section>
              {/if}
              {#if seluruh && petugas.length}
                <section class="u4">
                  <header><h2 class="kelompok">{t('Per petugas', 'By staff')}</h2></header>
                  <ul class="nilai angka">
                    {#each petugas as [id, [banyak, nilai, komisi]] (id)}
                      <li>
                        <b class="potong">{data.namaPengguna(id)}</b>
                        <b>{rp(komisi)}</b>
                        <span class="redup">{t(`komisi dari ${angka(banyak)} jasa senilai ${rp(nilai)}`, `commission on ${angka(banyak)} ${banyak === 1 ? 'job' : 'jobs'} worth ${rp(nilai)}`)}</span>
                      </li>
                    {/each}
                  </ul>
                </section>
              {/if}
              {#if isi.total.jual || isi.total.nilaiRetur}
                <section class="u5">
                  <header><h2 class="kelompok">{laba ? t('Dari harga sampai laba', 'From price to profit') : t('Rincian', 'Breakdown')}</h2></header>
                  <Rincian h={isi.total} {laba} />
                </section>
              {/if}
            </div>
            <div class="lajur">
              {#if hariIni && seluruh && data.punya('stok')}
                <section class="u2">
                  <header><h2 class="kelompok">{t('Stok menipis', 'Low stock')}</h2></header>
                  {#if tipis.length}
                    <ul class="tipis">
                      {#each tipis.slice(0, 5) as { b, sisa, laku } (b.id)}
                        <li>
                          <button type="button" onclick={() => kasir.bukaBarang({ id: b.id })}>
                            <Cip barang={b} sisi={44} />
                            <span>
                              <b class="potong">{b.nama}</b>
                              <span class="redup potong">{perkiraanHabis(sisa, laku) || t('di bawah batas minimal', 'below minimum')}</span>
                            </span>
                            <span class="sisa angka">{denganSatuan(sisa, b.satuan)}</span>
                          </button>
                        </li>
                      {/each}
                    </ul>
                    {#if tipis.length > 5}
                      <div class="lanjut"><Tombol onklik={() => kasir.pindah('stok')}>{t(`Lihat semua ${tipis.length} barang`, `See all ${tipis.length} items`)}</Tombol></div>
                    {/if}
                  {:else}
                    <p class="redup">{t('Semua stok cukup sampai besok.', 'Enough stock through tomorrow.')}</p>
                  {/if}
                </section>
              {/if}
              {#if kategori.length > 1}
                <section class="u3">
                  <header><h2 class="kelompok">{t('Per kategori', 'By category')}</h2></header>
                  <ul class="nilai angka">
                    {#each kategori as k (k.id)}
                      <li>
                        <span class="potong">{k.nama}</span>
                        <b>{rp(k.omzet)}</b>
                        <i style:transform="scaleX({Math.max(0, k.omzet / (kategori[0].omzet || 1))})"></i>
                      </li>
                    {/each}
                  </ul>
                </section>
              {/if}
              {#if kas.length && seluruh}
                <section class="u6">
                  <header><h2 class="kelompok">{t('Kasbon dan kas', 'Tabs and cash')}</h2></header>
                  <ul class="nilai angka">
                    {#each kas as [nama, nilai] (nama)}<li><span>{nama}</span><b>{rp(nilai)}</b></li>{/each}
                  </ul>
                </section>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  {#if isi}<Lempeng {isi} {laba} {seluruh} {kini} />{/if}
</div>

{#if ekspor && isi}<Ekspor {isi} {laku} {laba} tutup={() => (ekspor = false)} />{/if}

<style>
  .cabang {
    padding: 0 var(--tepi);
    flex: none;
  }
  .lihat {
    min-height: 44px;
    margin: -10px 0;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .laporan {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }
  .kiri {
    display: contents;
  }
  .laporan :global(.kepala) {
    position: sticky;
    top: 0;
    z-index: 5;
    background: var(--latar);
  }
  .saring {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 8px;
    padding: 0 8px 8px var(--tepi);
    flex: none;
  }
  .simpan {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 44px;
    min-height: 44px;
    border-radius: var(--sudut);
    font-weight: 600;
  }
  .simpan span {
    display: none;
  }
  .halaman {
    order: 2;
    padding: 0 var(--tepi) var(--j6);
  }
  .laporan :global(.lempeng) {
    order: 1;
  }
  /* Daftar semua barang menutup layar HP dan bergulir sendiri. */
  .dalam {
    overflow: hidden;
  }
  .dalam .kiri {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .dalam :global(.lempeng) {
    display: none;
  }

  .kabar {
    margin-top: var(--j5);
    font-size: var(--h-kelompok);
    font-weight: 550;
    line-height: 1.35;
    letter-spacing: -0.012em;
    max-width: 44em;
    text-wrap: balance;
  }
  .salah {
    margin-top: var(--j5);
    color: var(--bahaya);
    font-weight: 600;
  }
  .halaman :global(section) {
    margin-top: var(--j5);
    min-width: 0;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
  }
  header .redup {
    display: none;
    padding-top: 3px;
    font-size: var(--h-catatan);
  }
  .ganti {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-left: auto;
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    .ganti:hover,
    .simpan:hover {
      background: var(--kertas);
    }
  }
  .lanjut {
    margin-top: 10px;
  }
  .dua {
    display: flex;
    flex-direction: column;
  }
  .lajur {
    display: contents;
  }
  .u1 {
    order: 1;
  }
  .u2 {
    order: 2;
  }
  .u3 {
    order: 3;
  }
  .u4 {
    order: 4;
  }
  .u5 {
    order: 5;
  }
  .u6 {
    order: 6;
  }

  .daftar {
    display: grid;
    gap: 2px;
  }
  .daftar li {
    position: relative;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto 104px;
    align-items: center;
    gap: 12px;
    padding: 6px 0 9px;
    font-weight: 600;
  }
  .daftar b {
    text-align: right;
    font-weight: 650;
  }
  .daftar .redup {
    font-weight: 500;
  }
  .daftar i,
  .nilai i {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2px;
    height: 3px;
    border-radius: 2px;
    background: var(--tinta);
    transform-origin: 0 0;
  }
  .daftar i {
    left: 52px;
  }

  .nilai li {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 16px;
    padding: 7px 0 10px;
    border-bottom: 1px solid var(--garis);
  }
  .nilai li:has(i) {
    border: 0;
  }
  .nilai b {
    font-weight: 650;
  }
  .nilai .redup {
    grid-column: 1 / -1;
    line-height: 1.35;
  }

  .tipis {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .tipis button {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 8px 14px 8px 8px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .tipis button:hover {
      background: var(--kertas-redup);
    }
  }
  .tipis button:focus-visible {
    outline-offset: -4px;
  }
  .tipis button > span:nth-of-type(2) {
    display: grid;
    line-height: 1.32;
  }
  .tipis b {
    font-weight: 600;
    font-size: 1rem;
  }
  .sisa {
    font-weight: 650;
  }

  @media (min-width: 760px) {
    .laporan {
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
      overflow: hidden;
    }
    .kiri {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .dalam :global(.lempeng) {
      display: flex;
    }
    .saring {
      padding-right: var(--tepi);
    }
    .halaman {
      flex: 1;
      min-height: 0;
      padding-bottom: var(--tepi);
    }
    .kabar {
      margin-top: var(--j2);
    }
  }
  @media (min-width: 1100px) {
    header .redup {
      display: block;
    }
    .simpan {
      padding: 0 12px;
    }
    .simpan span {
      display: inline;
    }
    .dua {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: var(--j6);
    }
    .lajur {
      display: block;
      min-width: 0;
    }
  }
</style>
