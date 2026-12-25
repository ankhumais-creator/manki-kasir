<script lang="ts">
  import { onDestroy, untrack, type Component } from 'svelte'
  import '../komponen/ikon-kelola.ts'
  import { version } from '../../package.json'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import { t } from '../inti/bahasa.ts'
  import { boleh, type Izin } from '../inti/izin.ts'
  import { MODUL, type IdModul } from '../inti/modul.ts'
  import { jumlah, rp } from '../inti/uang.ts'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import { pasang } from '../perangkat/pasang.svelte.ts'
  import { tampilan } from '../rupa/tampilan.svelte.ts'
  import { terbuka, type IdBagian } from './pengaturan/buka.svelte.ts'
  import { perangkat } from './pengaturan/perangkat.svelte.ts'
  import Online from './online/Online.svelte'
  import { tulisSinkron } from './online/keadaan.ts'
  import Bayar from './pengaturan/Bayar.svelte'
  import Cabang from './pengaturan/Cabang.svelte'
  import Dapur from './pengaturan/Dapur.svelte'
  import Data from './pengaturan/Data.svelte'
  import Harga from './pengaturan/Harga.svelte'
  import Komisi from './pengaturan/Komisi.svelte'
  import Meja from './pengaturan/Meja.svelte'
  import Modul from './pengaturan/Modul.svelte'
  import Pengguna from './pengaturan/Pengguna.svelte'
  import Poin from './pengaturan/Poin.svelte'
  import Promo from './pengaturan/Promo.svelte'
  import Struk from './pengaturan/Struk.svelte'
  import Tahap from './pengaturan/Tahap.svelte'
  import Tampilan from './pengaturan/Tampilan.svelte'
  import Tentang from './pengaturan/Tentang.svelte'
  import Timbangan from './pengaturan/Timbangan.svelte'
  import Toko from './pengaturan/Toko.svelte'

  interface Bagian {
    id: IdBagian
    /** Hanya tampil kalau modulnya dipakai. */
    modul?: IdModul
    nama: string
    /** Kosong: boleh dibuka siapa pun, karena hanya mengatur perangkat ini. */
    izin?: Izin
    /** Keadaannya sekarang, supaya semua setelan terbaca tanpa dibuka satu per satu. */
    kini: string
    isi: Component<any>
  }

  const persen = (p: number) => `${jumlah(p * 10)}%`
  const ringkasHarga = $derived.by(() => {
    const { pajak, layanan, bulat } = data.setelan
    return [
      pajak.cara === 'tanpa' ? t('Tanpa pajak', 'No tax') : `${pajak.nama} ${persen(pajak.persen)} ${pajak.cara === 'tambah' ? t('ditambahkan', 'added') : t('sudah termasuk', 'included')}`,
      layanan ? t(`layanan ${persen(layanan)}`, `service ${persen(layanan)}`) : '',
      bulat.kelipatan ? t(`tunai dibulatkan ke ${rp(bulat.kelipatan)}`, `cash rounded to ${rp(bulat.kelipatan)}`) : '',
    ].filter(Boolean).join(', ')
  })

  const semua = $derived<Bagian[]>([
    { id: 'toko', nama: t('Toko', 'Shop'), izin: 'pengaturan', isi: Toko, kini: [data.setelan.nama, data.setelan.alamat].filter(Boolean).join(', ') },
    { id: 'online', nama: 'Online', izin: 'pengaturan', isi: Online, kini: tulisSinkron()?.judul ?? t('Cuma di perangkat ini', 'Only on this device') },
    { id: 'cabang', nama: t('Cabang', 'Branches'), izin: 'pengaturan', isi: Cabang, kini: data.setelan.cabang.length > 1 ? data.setelan.cabang.filter((c) => !c.nonaktif).map((c) => c.nama).join(', ') : t('Satu tempat', 'One location') },
    { id: 'jualan', nama: t('Cara jualan', 'How you sell'), izin: 'pengaturan', isi: Modul, kini: t(`${data.setelan.modul.length} dari ${Object.keys(MODUL).length} fitur dipakai`, `${data.setelan.modul.length} of ${Object.keys(MODUL).length} features on`) },
    { id: 'harga', nama: t('Harga dan pajak', 'Prices and tax'), izin: 'pengaturan', isi: Harga, kini: ringkasHarga },
    { id: 'bayar', nama: t('Cara bayar', 'Payment methods'), izin: 'pengaturan', isi: Bayar, kini: kasir.caraTersedia.map((m) => NAMA_METODE[m]).join(', ') },
    { id: 'promo', nama: t('Promo', 'Promos'), modul: 'promo', izin: 'pengaturan', isi: Promo, kini: data.setelan.promo.filter((p) => !p.nonaktif).map((p) => p.nama).join(', ') || t('Belum ada', 'None yet') },
    { id: 'poin', nama: t('Poin', 'Points'), modul: 'poin', izin: 'pengaturan', isi: Poin, kini: data.setelan.poin.per ? t(`Satu poin tiap ${rp(data.setelan.poin.per)}`, `1 point per ${rp(data.setelan.poin.per)}`) : t('Belum diatur', 'Not set') },
    { id: 'meja', nama: t('Meja', 'Tables'), modul: 'meja', izin: 'pengaturan', isi: Meja, kini: data.setelan.meja.length ? t(`${data.setelan.meja.length} meja`, `${data.setelan.meja.length} ${data.setelan.meja.length === 1 ? 'table' : 'tables'}`) : t('Belum ada', 'None yet') },
    { id: 'dapur', nama: t('Dapur', 'Kitchen'), modul: 'dapur', izin: 'pengaturan', isi: Dapur, kini: [...new Set(data.setelan.kategori.flatMap((k) => k.stasiun || []))].join(', ') || t('Belum diatur', 'Not set') },
    { id: 'tahap', nama: t('Tahap titipan', 'Order stages'), modul: 'pesanan', izin: 'pengaturan', isi: Tahap, kini: data.setelan.tahap.map((t) => t.nama).join(', ') },
    { id: 'komisi', nama: t('Komisi', 'Commission'), modul: 'komisi', izin: 'pengaturan', isi: Komisi, kini: !data.setelan.komisi.nilai ? t('Belum diatur', 'Not set') : data.setelan.komisi.jenis === 'persen' ? t(`${persen(data.setelan.komisi.nilai)} dari harga jasa`, `${persen(data.setelan.komisi.nilai)} of service price`) : t(`${rp(data.setelan.komisi.nilai)} per jasa`, `${rp(data.setelan.komisi.nilai)} per service`) },
    { id: 'timbangan', nama: t('Label timbangan', 'Scale labels'), modul: 'timbang', izin: 'pengaturan', isi: Timbangan, kini: t(`Diawali ${data.setelan.timbangan.awalan}, isinya ${data.setelan.timbangan.isi}`, `Starts with ${data.setelan.timbangan.awalan}, uses ${data.setelan.timbangan.isi === 'berat' ? 'weight' : 'price'}`) },
    { id: 'struk', nama: t('Struk dan printer', 'Receipts and printer'), isi: Struk, kini: `${perangkat.printer.jalur === 'browser' ? t('Jendela cetak', 'Print dialog') : perangkat.printer.nama}, ${t(`kertas ${perangkat.printer.lebar} mm`, `${perangkat.printer.lebar} mm paper`)}` },
    { id: 'pengguna', nama: t('Pengguna', 'Users'), izin: 'pengguna', isi: Pengguna, kini: data.pengguna.filter((p) => !p.nonaktif).map((p) => p.nama).join(', ') },
    { id: 'data', nama: t('Data toko', 'Shop data'), izin: 'cadangan', isi: Data, kini: perangkat.tulisan },
    { id: 'tampilan', nama: t('Tampilan', 'Appearance'), isi: Tampilan, kini: { ikut: t('Ikut perangkat', 'System'), terang: t('Terang', 'Light'), gelap: t('Gelap', 'Dark') }[tampilan.tema] },
    { id: 'tentang', nama: t('Tentang', 'About'), isi: Tentang, kini: pasang.versiBaru ? t('Versi baru siap dipakai', 'New version ready') : `Manki ${version}` },
  ])
  const daftar = $derived(semua.filter((b) => (!b.modul || data.punya(b.modul)) && (!b.izin || (data.saya && boleh(data.saya.peran, b.izin)))))
  const kini = $derived(daftar.find((b) => b.id === terbuka.kini?.bagian))

  // Layar lebar punya tempat untuk panelnya, jadi langsung berisi, dan tombol kembali tidak perlu menutupnya dulu.
  const lebar = matchMedia('(min-width: 760px)')
  if (!terbuka.kini && lebar.matches) terbuka.kini = { bagian: untrack(() => daftar[0].id) }
  onDestroy(() => (terbuka.kini = null))

  $effect(() => {
    void data.denyut
    void perangkat.muat()
  })
  $effect.pre(() => tahanMundur(() => (terbuka.kini && !lebar.matches ? ((terbuka.kini = null), true) : false)))
</script>

<DuaBidang judul={kini?.nama ?? ''} terbuka={!!kini} tutup={() => (terbuka.kini = null)}>
  {#snippet kiri()}
    <Kepala />
    <nav class="gulir" aria-label={t('Bagian pengaturan', 'Settings sections')}>
      {#each daftar as b (b.id)}
        <button type="button" class={{ pilih: b.id === kini?.id }} aria-current={b.id === kini?.id ? 'true' : undefined} onclick={() => (terbuka.kini = { bagian: b.id })}>
          <b>{b.nama}</b>
          <span class={['redup', { rawan: b.id === 'data' && perangkat.rawan }]}>{b.kini}</span>
        </button>
      {/each}
    </nav>
  {/snippet}
  {#snippet panel()}
    {#if kini}
      {#key terbuka.kini}<kini.isi awal={terbuka.kini?.isi} />{/key}
    {/if}
  {/snippet}
</DuaBidang>

<style>
  nav {
    flex: 1;
    min-height: 0;
    display: grid;
    align-content: start;
    gap: 2px;
    padding: 4px calc(var(--tepi) - 12px) var(--tepi);
  }
  button {
    display: grid;
    align-content: center;
    gap: 2px;
    min-height: 66px;
    padding: 8px 12px;
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  .pilih,
  .pilih:hover {
    background: var(--kertas);
  }
  b {
    font: 780 1.1875rem / 1.1 var(--lebar);
    font-stretch: 80%;
  }
  .pilih b {
    font-stretch: 104%;
  }
  span {
    line-height: 1.35;
  }
  .rawan {
    color: var(--bahaya);
    font-weight: 650;
  }
  @media (min-width: 1100px) {
    button {
      grid-template-columns: 300px minmax(0, 1fr);
      align-items: center;
      min-height: 72px;
    }
    b {
      font-size: 1.4375rem;
    }
    span {
      font-size: 1rem;
    }
  }
</style>
