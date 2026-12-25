<script lang="ts">
  import { untrack, type Component } from 'svelte'
  import { data } from './aplikasi/data.svelte.ts'
  import { kasir, type Layar } from './aplikasi/kasir.svelte.ts'
  import { pasangKembali } from './aplikasi/kembali.ts'
  import { t } from './inti/bahasa.ts'
  import { adaLembar, tutupTeratas } from './komponen/Lembar.svelte'
  import Pesan from './komponen/Pesan.svelte'
  import Tombol from './komponen/Tombol.svelte'
  import { ingatKetikan } from './layar/lembar/ketikan.svelte.ts'
  import { bunyi, pasangPemindai } from './perangkat/pindai.ts'
  import { tampilan } from './rupa/tampilan.svelte.ts'

  tampilan.pasang()
  void data.mulai(location.search === '?pakai')
  // Sinkron menyusul sesudah layar jual tampil; berkasnya tidak ikut unduhan pertama.
  void import('./aplikasi/online.svelte.ts')
  void import('./aplikasi/android.ts').then((a) => a.jaga())
  // Dari QR "Tambah perangkat": di toko yang sudah berjalan, kodenya diterima Pengaturan.
  const dariQr = location.hash.startsWith('#sambung=')
  if (location.search) history.replaceState(null, '', location.pathname)

  type Muatan = Promise<{ default: Component }>
  // Layar jual dan lembarnya diunduh bersamaan dengan data dibuka; yang lain baru saat dikunjungi.
  const jualan: Muatan = import('./layar/Jualan.svelte')
  const lembaran: Muatan = import('./layar/Lembaran.svelte')
  const LAYAR: Record<Exclude<Layar, 'jual' | 'bayar' | 'selesai'>, () => Muatan> = {
    riwayat: () => import('./layar/Riwayat.svelte'),
    shift: () => import('./layar/Shift.svelte'),
    hariini: () => import('./layar/Laporan.svelte'),
    barang: () => import('./layar/Barang.svelte'),
    stok: () => import('./layar/Stok.svelte'),
    pelanggan: () => import('./layar/Pelanggan.svelte'),
    pemasok: () => import('./layar/Pemasok.svelte'),
    meja: () => import('./layar/Meja.svelte'),
    pesanan: () => import('./layar/Pesanan.svelte'),
    dapur: () => import('./layar/Dapur.svelte'),
    pengaturan: () => import('./layar/Pengaturan.svelte'),
    lainnya: () => import('./layar/Lainnya.svelte'),
  }
  const berjualan = $derived(['jual', 'bayar', 'selesai'].includes(kasir.layar))
  const muatan = $derived(berjualan ? jualan : LAYAR[kasir.layar as keyof typeof LAYAR]())

  $effect(() => {
    if (data.tahap !== 'siap') return
    untrack(() => kasir.jaga())
    if (localStorage.getItem('manki.layarpelanggan')) void import('./aplikasi/pelanggan-lihat.svelte.ts').then((p) => p.lanjutkan())
    if (dariQr && location.hash) void import('./layar/pengaturan/buka.svelte.ts').then((b) => b.bukaPengaturan('online'))
  })
  $effect(() => {
    const jam = setInterval(() => data.tahap === 'siap' && void data.gantiHari(), 30_000)
    return () => clearInterval(jam)
  })

  // Layar Mulai punya halaman dalam sebelum tokonya ada.
  pasangKembali(() => tutupTeratas() || (data.tahap === 'siap' ? kasir.mundur() : !!kasir.mundurDalam?.()))
  pasangPemindai(
    (kode) => {
      if (data.tahap !== 'siap' || kasir.persetujuan) return
      if (kasir.terimaKode) return kasir.terimaKode(kode)
      // Lembar yang belum selesai diisi tidak ditutup oleh scan berikutnya.
      if (kasir.lembar && kasir.lembar.jenis !== 'takdikenal') return bunyi(false)
      kasir.lembar = null
      bunyi(kasir.pindai(kode) !== 'takdikenal')
    },
    () => {
      const { diterima, cari } = kasir
      const fokus = document.activeElement
      const pulihkan = ingatKetikan()
      return () => {
        kasir.diterima = diterima
        kasir.cari = cari
        // Angka pertamanya sempat memindahkan kursor ke pencarian.
        if (fokus === document.body) (document.activeElement as HTMLElement).blur()
        pulihkan()
      }
    },
  )

  function pintasan(e: KeyboardEvent) {
    if (data.tahap !== 'siap' || kasir.lembar || kasir.persetujuan || kasir.kamera || adaLembar()) return
    const diIsian = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement
    const { layar } = kasir

    if (e.key === 'F2') {
      if (layar === 'selesai') kasir.transaksiBaru()
      if (layar === 'bayar') kasir.pindah('jual')
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-cari]')?.focus())
    } else if (e.key === 'F4' && (layar === 'jual' || layar === 'bayar')) {
      if (data.punya('tahan')) void kasir.tahan()
    } else if (e.key === 'F6' && kasir.berpesanan) kasir.tunda()
    else if (e.key === 'F8' && (layar === 'jual' || layar === 'bayar')) {
      if (kasir.keranjang.length && data.punya('potongan')) kasir.lembar = { jenis: 'potongan' }
    } else if (e.key === 'F9') {
      if (berjualan) kasir.utama()
      else kasir.pindah('jual')
    } else if (e.key === 'Escape') {
      if (diIsian && !(layar === 'jual' && kasir.cari)) (e.target as HTMLElement).blur()
      else if (!kasir.mundur()) return
    } else if (diIsian) return
    else if (layar === 'bayar' && (kasir.cara === 'tunai' || kasir.cara === 'campuran') && /^\d$/.test(e.key)) kasir.ketikUang(e.key)
    else if (layar === 'bayar' && e.key === 'Backspace') kasir.ketikUang('hapus')
    else if (e.key === 'Enter' && (layar === 'bayar' || layar === 'selesai') && !(e.target instanceof HTMLButtonElement)) kasir.utama()
    else if (layar === 'jual' && (e.key === '+' || e.key === '-')) {
      const kunci = kasir.aktif ?? kasir.keranjang.at(-1)?.kunci
      if (kunci) kasir.geser(kunci, e.key === '+' ? 1 : -1)
    } else if (layar === 'jual' && /^[\p{L}\d]$/u.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Mengetik langsung mencari, tanpa menekan F2 dulu.
      document.querySelector<HTMLInputElement>('[data-cari]')?.focus()
      return
    } else return
    e.preventDefault()
  }
</script>

<svelte:window onkeydown={pintasan} />

{#snippet muat(isi: Muatan)}
  {#await isi then M}
    <M.default />
  {:catch}
    <div class="tengah">
      <p class="kelompok">{t('Bagian ini belum terunduh', "This part isn't downloaded yet")}</p>
      <p class="redup">{t('Sambungkan internet sebentar, lalu buka lagi. Data tokomu aman.', 'Connect to the internet, then open it again. Your shop data is safe.')}</p>
      <Tombol onklik={() => location.reload()}>{t('Muat ulang', 'Reload')}</Tombol>
    </div>
  {/await}
{/snippet}

{#if data.tahap === 'siap'}
  {@render muat(muatan)}
  {@render muat(lembaran)}
{:else if data.tahap === 'mulai'}
  {@render muat(import('./layar/Mulai.svelte'))}
{:else if data.tahap === 'dicabut'}
  {@render muat(import('./layar/online/Dicabut.svelte'))}
{:else if data.tahap === 'kunci'}
  {@render muat(import('./layar/Kunci.svelte'))}
{:else if data.tahap === 'tablain'}
  <div class="tengah">
    <p class="kelompok">{t('Manki sudah terbuka di tab lain', 'Manki is open in another tab')}</p>
    <p class="redup">{t('Satu perangkat pakai satu tab aja, biar keranjang dan nomor struk nggak tertukar.', "Use one tab per device so carts and receipt numbers don't get mixed up.")}</p>
    <Tombol ragam="aksi" besar onklik={() => location.assign('?pakai')}>{t('Pakai di sini', 'Use it here')}</Tombol>
  </div>
{:else if data.tahap === 'gagal'}
  <div class="tengah">
    <p class="kelompok">{t('Data toko belum bisa dibuka', "Can't open the shop data")}</p>
    <p class="redup">{data.salah}</p>
    <Tombol onklik={() => location.reload()}>{t('Coba lagi', 'Try again')}</Tombol>
  </div>
{:else if data.kemajuan}
  <div class="tengah">
    <p class="kelompok">{t(`Menyusun ulang data, ${Math.round(data.kemajuan * 100)}%`, `Rebuilding data, ${Math.round(data.kemajuan * 100)}%`)}</p>
    <p class="redup">{t('Sekali aja setelah update. Jangan ditutup dulu.', 'Just once after an update. Keep this open.')}</p>
  </div>
{/if}

{#if !adaLembar()}<div class="pesan"><Pesan /></div>{/if}

<style>
  .tengah {
    display: grid;
    gap: var(--j3);
    align-content: center;
    justify-items: start;
    height: 100%;
    max-width: 420px;
    margin: 0 auto;
    padding: var(--tepi);
  }
  .pesan {
    position: fixed;
    left: 0;
    right: var(--lempeng-lebar);
    bottom: 152px;
    z-index: 70;
    pointer-events: none;
  }
  @media (min-width: 760px) {
    .pesan {
      bottom: 28px;
    }
  }
</style>
