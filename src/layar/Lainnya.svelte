<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { kunciLayar } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, type Layar } from '../aplikasi/kasir.svelte.ts'
  import { t } from '../inti/bahasa.ts'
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
    return !dihitung.length
      ? t('Belum ada barang yang dilacak stoknya', 'No tracked items yet')
      : tipis ? t(`${angka(tipis)} barang menipis`, `${angka(tipis)} ${tipis === 1 ? 'item' : 'items'} low`) : t('Semua cukup sampai besok', 'Enough to last past today')
  }
  const berutang = $derived([...data.saldo.values()].filter((s) => s.utang > 0))
  const pelanggan = () => {
    const total = rp(berutang.reduce((n, s) => n + s.utang, 0))
    if (berutang.length) return t(`Kasbon ${total} dari ${angka(berutang.length)} orang`, `${total} on tab, ${angka(berutang.length)} ${berutang.length === 1 ? 'person' : 'people'}`)
    const n = data.pelanggan.filter((p) => !p.nonaktif).length
    return n ? t(`${angka(n)} orang, nggak ada kasbon`, `${angka(n)} ${n === 1 ? 'customer' : 'customers'}, no tabs`) : t('Belum ada yang dicatat', 'None added yet')
  }

  const pemasok = () => {
    const utang = data.pemasok.reduce((t, p) => t + Math.max(0, data.saldo.get(p.id)?.utang ?? 0), 0)
    const n = data.pemasok.filter((p) => !p.nonaktif).length
    return utang ? t(`Utang ${rp(utang)}`, `You owe ${rp(utang)}`) : n ? t(`${angka(n)} pemasok, nggak ada utang`, `${angka(n)} ${n === 1 ? 'supplier' : 'suppliers'}, nothing owed`) : t('Belum ada yang dicatat', 'None added yet')
  }

  /** Tujuan yang dipakai toko ini dan boleh dibuka orang ini, masing-masing dengan keadaannya sekarang. */
  const tujuan = $derived(
    ([
      ...menuSisa().map((m) => [m.id, m.teks, m.ket] as [Layar, string, string]),
      !bisa('laporan') && ['hariini', t('Penjualanku', 'My sales'), saya ? t(`${angka(saya.jual - saya.batal)} transaksi hari ini`, `${angka(saya.jual - saya.batal)} ${saya.jual - saya.batal === 1 ? 'transaction' : 'transactions'} today`) : t('Belum ada hari ini', 'None today')],
      data.punya('stok') && bisa('stok') && ['stok', t('Stok', 'Stock'), stok()],
      (data.punya('pelanggan') || data.punya('kasbon') || data.punya('member') || berutang.length) && bisa('pelanggan') && ['pelanggan', t('Pelanggan', 'Customers'), pelanggan()],
      data.punya('pemasok') && bisa('stok') && ['pemasok', t('Pemasok', 'Suppliers'), pemasok()],
      data.punya('shift') && ['shift', 'Shift', data.shift ? t(`Buka sejak ${pukul(data.shift.buka)}`, `Open since ${pukul(data.shift.buka)}`) : t('Belum dibuka', 'Not open')],
      ['pengaturan', t('Pengaturan', 'Settings'), pasang.versiBaru ? t('Versi baru siap dipakai', 'New version ready') : perangkat.printer.jalur === 'browser' ? t('Printer struk belum dipilih', 'No receipt printer set') : `Printer ${perangkat.printer.nama}`],
    ] as (false | [Layar, string, string])[]).filter((t): t is [Layar, string, string] => !!t),
  )
</script>

<div class="lainnya gulir">
  <Kepala />
  <div class="isi">
    <nav aria-label={t('Lainnya', 'More')}>
      {#each tujuan as [id, nama, ket] (id)}
        <button type="button" onclick={() => kasir.pindah(id)}>
          <b>{nama}</b>
          <span class="redup angka">{ket}</span>
        </button>
      {/each}
      {#if !data.punya('shift')}
        <button type="button" onclick={() => (kasir.lembar = { jenis: 'kas' })}><b>{t('Catat pengeluaran', 'Log an expense')}</b><span class="redup">{t('Listrik, plastik, gaji harian', 'Electricity, bags, daily wages')}</span></button>
      {/if}
      {#if data.punya('seri')}
        <button type="button" onclick={() => (kasir.lembar = { jenis: 'garansi', kode: '' })}><b>{t('Cek nomor seri', 'Check serial number')}</b><span class="redup">{t('Garansi dan riwayat satu unit', "Warranty and history for a unit")}</span></button>
      {/if}
    </nav>

    <div class="samping">
      {#if sinkron || bisa('pengaturan')}
        <section>
          <h2>{sinkron?.judul ?? t('Cuma di perangkat ini', 'Only on this device')}</h2>
          <p>{sinkron?.ket ?? t('Jadikan online biar jualan bisa dipantau dari HP lain. Data toko tetap aman kalau perangkat ini hilang.', 'Go online to check sales from another phone. Your data stays safe if this device is lost.')}</p>
          {#if bisa('pengaturan')}<Tombol ikon="cloud-check" onklik={() => bukaPengaturan('online')}>{sinkron ? t('Atur perangkat', 'Manage devices') : t('Jadikan online', 'Go online')}</Tombol>{/if}
        </section>
      {/if}
      <section class={['cadangan', { rawan: perangkat.rawan }]}>
        <h2>{perangkat.tulisan}</h2>
        {#if bisa('cadangan')}
          <p>
            {perangkat.rawan
              ? t(`Kalau perangkat ini hilang atau rusak, catatan ${angka(perangkat.transaksi)} transaksi ikut hilang.`, `If this device is lost or breaks, ${angka(perangkat.transaksi)} ${perangkat.transaksi === 1 ? 'transaction goes' : 'transactions go'} with it.`)
              : t('Berkas cadangan bisa balikin data toko kalau perangkat ini hilang.', 'A backup file saves your shop data if this device is lost.')}
          </p>
          <Tombol ragam={perangkat.rawan ? 'aksi' : 'biasa'} ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null} onklik={perangkat.cadangkan}>
            {perangkat.kemajuan === null ? t('Cadangkan sekarang', 'Back up now') : t(`Menyusun berkas, ${Math.round(perangkat.kemajuan * 100)}%`, `Building file, ${Math.round(perangkat.kemajuan * 100)}%`)}
          </Tombol>
        {:else if perangkat.rawan}
          <p>{t('Minta pemilik toko cadangkan datanya.', 'Ask the shop owner to back up the data.')}</p>
        {/if}
      </section>

      {#if data.saya}
        <section>
          <h2>{data.saya.nama}</h2>
          <p>{NAMA_PERAN[data.saya.peran].nama}</p>
          {#if data.saya.pin}
            <Tombol ikon="lock" onklik={kunciLayar}>{pemakai > 1 ? t('Ganti pengguna', 'Switch user') : t('Kunci layar', 'Lock screen')}</Tombol>
          {:else if bisa('pengguna')}
            <Tombol ikon="user-plus" onklik={() => bukaPengaturan('pengguna')}>{t('Tambah kasir atau PIN', 'Add cashier or PIN')}</Tombol>
          {/if}
        </section>
      {/if}

      <section>
        <h2>{t('Layar pelanggan', 'Customer display')}</h2>
        <p>{t('Pembeli bisa lihat belanjaan, total, dan kode QRIS di layar kedua.', 'Buyers see their items, total, and QRIS code on a second screen.')}</p>
        <Tombol ikon="monitor" onklik={layarPelanggan}>{t('Buka layar pelanggan', 'Open customer display')}</Tombol>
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
