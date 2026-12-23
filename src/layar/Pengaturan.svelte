<script lang="ts">
  import { onDestroy, untrack, type Component } from 'svelte'
  import '../komponen/ikon-kelola.ts'
  import { version } from '../../package.json'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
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
      pajak.cara === 'tanpa' ? 'Tanpa pajak' : `${pajak.nama} ${persen(pajak.persen)} ${pajak.cara === 'tambah' ? 'ditambahkan' : 'sudah termasuk'}`,
      layanan ? `layanan ${persen(layanan)}` : '',
      bulat.kelipatan ? `tunai dibulatkan ke ${rp(bulat.kelipatan)}` : '',
    ].filter(Boolean).join(', ')
  })

  const semua = $derived<Bagian[]>([
    { id: 'toko', nama: 'Toko', izin: 'pengaturan', isi: Toko, kini: [data.setelan.nama, data.setelan.alamat].filter(Boolean).join(', ') },
    { id: 'online', nama: 'Online', izin: 'pengaturan', isi: Online, kini: tulisSinkron()?.judul ?? 'Hanya di perangkat ini' },
    { id: 'cabang', nama: 'Cabang', izin: 'pengaturan', isi: Cabang, kini: data.setelan.cabang.length > 1 ? data.setelan.cabang.filter((c) => !c.nonaktif).map((c) => c.nama).join(', ') : 'Satu tempat' },
    { id: 'jualan', nama: 'Cara jualan', izin: 'pengaturan', isi: Modul, kini: `${data.setelan.modul.length} dari ${Object.keys(MODUL).length} fitur dipakai` },
    { id: 'harga', nama: 'Harga dan pajak', izin: 'pengaturan', isi: Harga, kini: ringkasHarga },
    { id: 'bayar', nama: 'Cara bayar', izin: 'pengaturan', isi: Bayar, kini: kasir.caraTersedia.map((m) => NAMA_METODE[m]).join(', ') },
    { id: 'promo', nama: 'Promo', modul: 'promo', izin: 'pengaturan', isi: Promo, kini: data.setelan.promo.filter((p) => !p.nonaktif).map((p) => p.nama).join(', ') || 'Belum ada' },
    { id: 'poin', nama: 'Poin', modul: 'poin', izin: 'pengaturan', isi: Poin, kini: data.setelan.poin.per ? `Satu poin tiap ${rp(data.setelan.poin.per)}` : 'Belum diatur' },
    { id: 'meja', nama: 'Meja', modul: 'meja', izin: 'pengaturan', isi: Meja, kini: data.setelan.meja.length ? `${data.setelan.meja.length} meja` : 'Belum ada' },
    { id: 'dapur', nama: 'Dapur', modul: 'dapur', izin: 'pengaturan', isi: Dapur, kini: [...new Set(data.setelan.kategori.flatMap((k) => k.stasiun || []))].join(', ') || 'Belum diatur' },
    { id: 'tahap', nama: 'Tahap titipan', modul: 'pesanan', izin: 'pengaturan', isi: Tahap, kini: data.setelan.tahap.map((t) => t.nama).join(', ') },
    { id: 'komisi', nama: 'Komisi', modul: 'komisi', izin: 'pengaturan', isi: Komisi, kini: !data.setelan.komisi.nilai ? 'Belum diatur' : data.setelan.komisi.jenis === 'persen' ? `${persen(data.setelan.komisi.nilai)} dari harga jasa` : `${rp(data.setelan.komisi.nilai)} per jasa` },
    { id: 'timbangan', nama: 'Label timbangan', modul: 'timbang', izin: 'pengaturan', isi: Timbangan, kini: `Diawali ${data.setelan.timbangan.awalan}, berisi ${data.setelan.timbangan.isi}` },
    { id: 'struk', nama: 'Struk dan printer', isi: Struk, kini: `${perangkat.printer.jalur === 'browser' ? 'Jendela cetak' : perangkat.printer.nama}, kertas ${perangkat.printer.lebar} mm` },
    { id: 'pengguna', nama: 'Pengguna', izin: 'pengguna', isi: Pengguna, kini: data.pengguna.filter((p) => !p.nonaktif).map((p) => p.nama).join(', ') },
    { id: 'data', nama: 'Data toko', izin: 'cadangan', isi: Data, kini: perangkat.tulisan },
    { id: 'tampilan', nama: 'Tampilan', isi: Tampilan, kini: { ikut: 'Ikut perangkat', terang: 'Terang', gelap: 'Gelap' }[tampilan.tema] },
    { id: 'tentang', nama: 'Tentang', isi: Tentang, kini: pasang.versiBaru ? 'Versi baru siap dipakai' : `Manki ${version}` },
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
    <nav class="gulir" aria-label="Bagian pengaturan">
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
