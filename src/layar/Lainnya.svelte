<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { kunciLayar } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, type Layar } from '../aplikasi/kasir.svelte.ts'
  import { pukul } from '../inti/jam.ts'
  import { boleh, NAMA_PERAN, type Izin } from '../inti/izin.ts'
  import { angka, rp } from '../inti/uang.ts'
  import Kepala from '../komponen/Kepala.svelte'
  import { menuSisa } from '../komponen/menu.svelte.ts'
  import Tombol from '../komponen/Tombol.svelte'
  import { pasang } from '../perangkat/pasang.svelte.ts'
  import { tulisSinkron } from './online/keadaan.ts'
  import { bukaPengaturan } from './pengaturan/buka.svelte.ts'
  import PasangAplikasi from './pengaturan/PasangAplikasi.svelte'
  import { perangkat } from './pengaturan/perangkat.svelte.ts'

  $effect(() => {
    void data.denyut
    void perangkat.muat()
  })

  const sinkron = $derived(tulisSinkron())
  const layarPelanggan = () =>
    void import('../aplikasi/pelanggan-lihat.svelte.ts').then((p) => p.bukaLayarPelanggan()).catch((e) => kasir.kabari(pesanSalah(e)))
  const bisa = (izin: Izin) => !!data.saya && boleh(data.saya.peran, izin)
  const saya = $derived(data.saya ? data.hari.kasir[data.saya.id] : undefined)
  const pemakai = $derived(data.pengguna.filter((p) => !p.nonaktif && p.peran !== 'petugas').length)

  const stok = () => {
    const dihitung = data.barang.filter((b) => !b.nonaktif && b.lacak)
    const tipis = dihitung.filter(data.menipis).length
    return !dihitung.length ? 'Belum ada barang yang dihitung' : tipis ? `${angka(tipis)} barang menipis` : 'Semua cukup sampai besok'
  }
  const berutang = $derived([...data.saldo.values()].filter((s) => s.utang > 0))
  const pelanggan = () => {
    if (berutang.length) return `Kasbon ${rp(berutang.reduce((t, s) => t + s.utang, 0))} dari ${angka(berutang.length)} orang`
    const n = data.pelanggan.filter((p) => !p.nonaktif).length
    return n ? `${angka(n)} orang, tidak ada kasbon` : 'Belum ada yang dicatat'
  }

  const pemasok = () => {
    const utang = data.pemasok.reduce((t, p) => t + Math.max(0, data.saldo.get(p.id)?.utang ?? 0), 0)
    const n = data.pemasok.filter((p) => !p.nonaktif).length
    return utang ? `Utang ${rp(utang)}` : n ? `${angka(n)} pemasok, tidak ada utang` : 'Belum ada yang dicatat'
  }

  /** Tujuan yang dipakai toko ini dan boleh dibuka orang ini, masing-masing dengan keadaannya sekarang. */
  const tujuan = $derived(
    ([
      ...menuSisa().map((m) => [m.id, m.teks, m.ket] as [Layar, string, string]),
      !bisa('laporan') && ['hariini', 'Penjualanku', saya ? `${angka(saya.jual - saya.batal)} transaksi hari ini` : 'Belum ada hari ini'],
      data.punya('stok') && bisa('stok') && ['stok', 'Stok', stok()],
      (data.punya('pelanggan') || data.punya('kasbon') || data.punya('member') || berutang.length) && bisa('pelanggan') && ['pelanggan', 'Pelanggan', pelanggan()],
      data.punya('pemasok') && bisa('stok') && ['pemasok', 'Pemasok', pemasok()],
      data.punya('shift') && ['shift', 'Shift', data.shift ? `Buka sejak ${pukul(data.shift.buka)}` : 'Belum dibuka'],
      ['pengaturan', 'Pengaturan', pasang.versiBaru ? 'Versi baru siap dipakai' : perangkat.printer.jalur === 'browser' ? 'Printer struk belum dipilih' : `Printer ${perangkat.printer.nama}`],
    ] as (false | [Layar, string, string])[]).filter((t): t is [Layar, string, string] => !!t),
  )
</script>

<div class="lainnya gulir">
  <Kepala />
  <div class="isi">
    <nav aria-label="Lainnya">
      {#each tujuan as [id, nama, ket] (id)}
        <button type="button" onclick={() => kasir.pindah(id)}>
          <b>{nama}</b>
          <span class="redup angka">{ket}</span>
        </button>
      {/each}
      {#if !data.punya('shift')}
        <button type="button" onclick={() => (kasir.lembar = { jenis: 'kas' })}><b>Catat pengeluaran</b><span class="redup">Listrik, plastik, gaji harian</span></button>
      {/if}
      {#if data.punya('seri')}
        <button type="button" onclick={() => (kasir.lembar = { jenis: 'garansi', kode: '' })}><b>Cek nomor seri</b><span class="redup">Garansi dan riwayat satu unit</span></button>
      {/if}
    </nav>

    <div class="samping">
      {#if sinkron || bisa('pengaturan')}
        <section>
          <h2>{sinkron?.judul ?? 'Hanya di perangkat ini'}</h2>
          <p>{sinkron?.ket ?? 'Jadikan online supaya penjualannya bisa dipantau dari HP lain, dan tetap aman kalau perangkat ini hilang.'}</p>
          {#if bisa('pengaturan')}<Tombol ikon="cloud-check" onklik={() => bukaPengaturan('online')}>{sinkron ? 'Atur perangkat' : 'Jadikan online'}</Tombol>{/if}
        </section>
      {/if}
      <section class={['cadangan', { rawan: perangkat.rawan }]}>
        <h2>{perangkat.tulisan}</h2>
        {#if bisa('cadangan')}
          <p>
            {perangkat.rawan
              ? `Kalau perangkat ini hilang atau rusak, catatan ${angka(perangkat.transaksi)} transaksi ikut hilang.`
              : 'Berkas cadangan menyelamatkan data toko kalau perangkat ini hilang.'}
          </p>
          <Tombol ragam={perangkat.rawan ? 'aksi' : 'biasa'} ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null} onklik={perangkat.cadangkan}>
            {perangkat.kemajuan === null ? 'Cadangkan sekarang' : `Menyusun berkas, ${Math.round(perangkat.kemajuan * 100)}%`}
          </Tombol>
        {:else if perangkat.rawan}
          <p>Beri tahu pemilik toko supaya datanya dicadangkan.</p>
        {/if}
      </section>

      {#if data.saya}
        <section>
          <h2>{data.saya.nama}</h2>
          <p>{NAMA_PERAN[data.saya.peran].nama}</p>
          {#if data.saya.pin}
            <Tombol ikon="lock" onklik={kunciLayar}>{pemakai > 1 ? 'Ganti pengguna' : 'Kunci layar'}</Tombol>
          {:else if bisa('pengguna')}
            <Tombol ikon="user-plus" onklik={() => bukaPengaturan('pengguna')}>Tambah kasir atau PIN</Tombol>
          {/if}
        </section>
      {/if}

      <section>
        <h2>Layar pelanggan</h2>
        <p>Pembeli melihat belanjaannya, totalnya, dan kode QRIS di layar kedua.</p>
        <Tombol ikon="monitor" onklik={layarPelanggan}>Buka layar pelanggan</Tombol>
      </section>
      <section><PasangAplikasi /></section>
    </div>
  </div>
</div>

<style>
  .lainnya {
    height: 100%;
  }
  .isi {
    display: grid;
    gap: var(--j5);
    padding: var(--j2) var(--tepi) var(--j6);
  }
  nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-content: start;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  nav button {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 20px;
    min-height: 132px;
    padding: 14px;
    background: var(--kertas);
    line-height: 1.35;
  }
  /* Petak terakhir menutup barisnya kalau jumlahnya ganjil. */
  nav button:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    min-height: 104px;
  }
  @media (hover: hover) {
    nav button:hover {
      background: var(--kertas-redup);
    }
  }
  nav button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font: 780 1.5rem / 1.05 var(--lebar);
    font-stretch: 84%;
  }
  .samping {
    display: grid;
    align-content: start;
    gap: var(--j5);
  }
  section {
    display: grid;
    gap: 4px;
    justify-items: start;
  }
  section:not(:has(*)) {
    display: none;
  }
  section :global(button) {
    margin-top: 8px;
  }
  h2 {
    font-size: var(--h-nama);
    font-weight: 650;
    line-height: 1.3;
  }
  section p {
    color: var(--tinta-redup);
  }
  .rawan {
    order: -1;
    padding: 16px;
    background: var(--kertas);
    border-radius: var(--sudut-luar);
  }
  .rawan h2 {
    color: var(--bahaya);
    font: 780 1.5rem / 1.1 var(--lebar);
    font-stretch: 88%;
  }
  .rawan p {
    margin-top: 6px;
    color: var(--tinta);
  }
  @media (max-width: 759px) {
    .samping:has(.rawan) {
      display: contents;
    }
  }
  @media (min-width: 760px) {
    .isi {
      grid-template-columns: minmax(0, 1fr) calc(var(--lempeng-lebar) - var(--tepi) * 2);
      gap: calc(var(--tepi) * 2);
    }
    nav button {
      min-height: 176px;
      padding: 18px;
    }
    nav button:last-child:nth-child(odd) {
      min-height: 140px;
    }
    b {
      font-size: 1.875rem;
    }
  }
  @media (min-width: 1100px) {
    nav button {
      min-height: 212px;
      padding: 22px;
    }
    b {
      font-size: 2.5rem;
    }
    nav span {
      font-size: var(--h-nama);
    }
  }
</style>
