<script lang="ts">
  import { cetakShift, isiShift } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { padaTanggal, semuaIsi } from '../data/db.ts'
  import { t } from '../inti/bahasa.ts'
  import { boleh } from '../inti/izin.ts'
  import { namaHari, pukul, tanggal, tulisTanggal } from '../inti/jam.ts'
  import type { Dokumen, Metode, Shift } from '../inti/jenis.ts'
  import { uangLaci } from '../inti/proyeksi.ts'
  import { rp } from '../inti/uang.ts'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Lembar from '../komponen/Lembar.svelte'
  import Maya from '../komponen/Maya.svelte'
  import Pas from '../komponen/Pas.svelte'
  import Struk from '../komponen/Struk.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { Kerja } from './lembar/kerja.svelte.ts'

  /** Uang menurut catatan hanya untuk yang berizin: kasir harus menghitung lacinya sendiri. */
  const melihat = boleh(data.saya!.peran, 'laci')
  const kerja = new Kerja()
  const s = $derived(data.shift)

  let lama = $state.raw<Shift[] | null>(null)
  let kas = $state.raw<Dokumen<'kas'>[]>([])
  $effect(() => {
    void data.denyut
    const kini = s
    let pergi = false
    const muat = async () => {
      const semua = [...(await semuaIsi('shift')).values()].filter((x) => x.cabang === data.lokal.cabang && x.tutup)
      const isiKas = kini ? await padaTanggal('kas', kini.tgl, data.tgl) : []
      if (pergi) return
      lama = semua.sort((a, b) => b.buka - a.buka)
      kas = isiKas.filter((k) => k.isi.shift === kini?.id && (k.isi.metode ?? 'tunai') === 'tunai').reverse()
    }
    muat().catch((e) => kasir.kabari(pesanSalah(e)))
    return () => (pergi = true)
  })

  const cara = $derived(s ? (Object.keys(NAMA_METODE) as Metode[]).filter((m) => s.bayar[m]) : [])
  const terbesar = $derived(s ? Math.max(1, ...cara.map((m) => s.bayar[m]!)) : 1)
  const saat = (w: number) => {
    const tgl = tanggal(w)
    return tgl === data.tgl ? t(`jam ${pukul(w)}`, pukul(w)) : `${namaHari(tgl)} ${tulisTanggal(tgl).slice(0, -5)}, ${pukul(w)}`
  }

  let pilih = $state.raw<Shift | null>(null)
  let wadah = $state<HTMLElement>()
</script>

<div class="shift">
  <div class="kepala"><Kepala /></div>
  <div class="gulung">
    <aside class="lempeng" aria-label={t('Shift berjalan', 'Current shift')}>
      {#if s}
        <p class="waktu"><span>{data.namaPengguna(s.pengguna)}</span><span>{t('sejak', 'since')} {saat(s.buka)}</span></p>
        {#if kas.length}
          <ul class="kas angka">
            {#each kas.slice(0, 6) as k (k.id)}
              <li><span class="potong">{k.isi.alasan}</span><span>{k.isi.nilai > 0 ? '+' : ''}{rp(k.isi.nilai)}</span></li>
            {/each}
          </ul>
        {/if}
        {#if melihat && cara.length}
          <ul class="cara angka">
            {#each cara as m (m)}
              <li>
                <span>{NAMA_METODE[m]}</span><span>{rp(s.bayar[m]!)}</span>
                <i><s style:transform="scaleX({Math.max(0, s.bayar[m]! / terbesar)})"></s></i>
              </li>
            {/each}
          </ul>
        {/if}
        <dl class="pokok angka">
          <div><dt>{t('Transaksi', 'Transactions')}</dt><dd>{s.jual}</dd></div>
          {#if melihat}<div><dt>{t('Kas awal', 'Starting cash')}</dt><dd>{rp(s.kasAwal)}</dd></div>{/if}
          <div><dt>{t('Kas masuk', 'Cash in')}</dt><dd>{rp(s.kasMasuk)}</dd></div>
          <div><dt>{t('Kas keluar', 'Cash out')}</dt><dd>{rp(s.kasKeluar)}</dd></div>
          {#if melihat && s.nilaiRetur}<div><dt>{t('Retur dan batal', 'Returns and voids')}</dt><dd>{rp(s.nilaiRetur)}</dd></div>{/if}
          {#if melihat}<div><dt>{t('Seharusnya di laci', 'Expected in drawer')}</dt><dd>{rp(uangLaci(s))}</dd></div>{/if}
        </dl>
        <div class="besar">
          <p>{melihat ? t('Penjualan', 'Sales') : t('Kas awal', 'Starting cash')}</p>
          <Pas teks={rp(melihat ? s.total : s.kasAwal)} maks={0.2} />
        </div>
      {:else}
        <div class="besar">
          <Pas teks={t('Belum buka', 'Not open')} maks={0.2} />
          <p class="ket">{t('Buka shift dulu sebelum terima uang, biar isi laci bisa dicocokkan saat tutup.', 'Open a shift before taking money, so the drawer can be checked at closing.')}</p>
        </div>
      {/if}
    </aside>

    <section class="riwayat gulir" bind:this={wadah}>
      <h2 class="kelompok">{t('Shift sebelumnya', 'Past shifts')}</h2>
      {#if lama?.length}
        <div class="daftar">
          <Maya isi={lama} {wadah} tinggi={62} sela={3} kunci={(x) => x.id}>
            {#snippet satu(x)}
              {const beda = $derived(x.tutup!.hitung - x.tutup!.sistem)}
              <button type="button" class="satu" disabled={!melihat} onclick={() => (pilih = x)}>
                <span class="nama">
                  <b class="potong">{namaHari(x.tgl)}, {tulisTanggal(x.tgl)}</b>
                  <span class="redup angka potong">{data.namaPengguna(x.pengguna)}, {t(`${pukul(x.buka)} sampai ${pukul(x.tutup!.waktu)}, ${x.jual} transaksi`, `${pukul(x.buka)} to ${pukul(x.tutup!.waktu)}, ${x.jual} ${x.jual === 1 ? 'transaction' : 'transactions'}`)}</span>
                </span>
                <span class="uang angka">
                  <b>{rp(melihat ? x.total : x.tutup!.hitung)}</b>
                  {#if melihat}<span class={{ kurang: beda < 0, redup: beda >= 0 }}>{!beda ? t('laci cocok', 'drawer matches') : beda < 0 ? t(`kurang ${rp(-beda)}`, `short ${rp(-beda)}`) : t(`lebih ${rp(beda)}`, `over ${rp(beda)}`)}</span>
                  {:else}<span class="redup">{t('dihitung', 'counted')}</span>{/if}
                </span>
              </button>
            {/snippet}
          </Maya>
        </div>
      {:else if lama}
        <Kosong
          judul={t('Belum ada shift yang ditutup', 'No closed shifts yet')}
          ket={melihat
            ? t('Tiap shift yang ditutup tercatat di sini, lengkap dengan selisih lacinya.', 'Closed shifts are listed here, with any drawer difference.')
            : t('Tiap shift yang ditutup tercatat di sini.', 'Closed shifts are listed here.')}
        />
      {/if}
    </section>
  </div>
  <div class="utama">
    <Tombol ragam="lempeng" onklik={() => (kasir.lembar = { jenis: 'kas' })}>{t('Kas masuk atau keluar', 'Cash in or out')}</Tombol>
    {#if s}
      <Tombol ragam="aksi" besar onklik={() => (kasir.lembar = { jenis: 'tutupshift' })}>{t('Tutup shift', 'Close shift')}</Tombol>
    {:else}
      <Tombol ragam="aksi" besar onklik={() => (kasir.lembar = { jenis: 'bukashift' })}>{t('Buka shift', 'Open shift')}</Tombol>
    {/if}
  </div>
</div>

{#if pilih}
  {const x = $derived(pilih)}
  <Lembar judul="Shift {tulisTanggal(x.tgl)}" tutup={() => (pilih = null)}>
    <Struk baris={isiShift(x)} label={t('Laporan shift', 'Shift report')} />
    {#snippet kaki()}<Tombol besar ikon="printer" nonaktif={kerja.sibuk} onklik={() => void kerja.jalankan(() => cetakShift(x))}>{t('Cetak', 'Print')}</Tombol>{/snippet}
  </Lembar>
{/if}

<style>
  .shift {
    height: 100%;
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
  }
  .gulung {
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .lempeng,
  .utama {
    background: var(--lempeng);
    color: var(--lempeng-tinta);
    --fokus: var(--aksi);
  }
  .lempeng {
    display: flex;
    flex-direction: column;
    gap: var(--j4);
    padding: var(--j4) var(--tepi) var(--j5);
  }
  .waktu {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-weight: 600;
    color: var(--lempeng-redup);
  }
  .besar {
    order: -1;
  }
  .besar p,
  dt {
    color: var(--lempeng-redup);
  }
  .besar .ket {
    margin-top: 10px;
  }
  .kas,
  .cara {
    display: grid;
    gap: 8px;
    font-weight: 600;
  }
  .kas li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .cara li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 5px 8px;
  }
  .cara i {
    grid-column: 1 / -1;
    height: 6px;
    border-radius: 3px;
    background: var(--lempeng-garis);
    overflow: hidden;
  }
  .cara s {
    display: block;
    height: 100%;
    background: var(--lempeng-redup);
    transform-origin: 0 0;
  }
  .pokok {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 20px;
  }
  dt {
    font-size: var(--h-catatan);
  }
  dd {
    font-size: var(--h-kelompok);
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .utama {
    display: grid;
    gap: 8px;
    padding: 12px var(--tepi) max(12px, env(safe-area-inset-bottom));
  }
  .riwayat {
    padding: var(--j5) var(--tepi) 20px;
  }
  h2 {
    margin-bottom: var(--j3);
  }
  .daftar {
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
    .satu:hover:not(:disabled) {
      background: var(--kertas-redup);
    }
  }
  .satu:focus-visible {
    outline-offset: -4px;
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
  .kurang {
    color: var(--bahaya);
    font-weight: 600;
  }

  @media (min-width: 760px) {
    .shift {
      grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) var(--lempeng-lebar);
    }
    .kepala {
      grid-area: 1 / 1;
      min-width: 0;
    }
    .gulung {
      display: contents;
    }
    .lempeng {
      grid-area: 1 / 2 / 3 / 3;
      min-height: 0;
      padding: 20px 18px 4px;
      overflow-y: auto;
    }
    /* Angka besarnya tepat di atas tombol, seperti total di Jual. */
    .besar {
      order: 0;
    }
    .waktu {
      margin-bottom: auto;
    }
    .utama {
      grid-area: 3 / 2;
      padding: 14px 18px 18px;
    }
    .riwayat {
      grid-area: 2 / 1 / 4 / 2;
      min-height: 0;
      padding-top: var(--j3);
    }
  }
  @media (min-width: 1100px) {
    .lempeng {
      padding: 26px 24px 4px;
      gap: 24px;
    }
    .utama {
      padding: 16px 24px 24px;
    }
    dt {
      font-size: var(--h-isi);
    }
  }
</style>
