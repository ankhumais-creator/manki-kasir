<script lang="ts">
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import { kodeDariAlamat, online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { kapan, tanggal, tulisTanggal } from '../../inti/jam.ts'
  import { angka } from '../../inti/uang.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Daftar from './Daftar.svelte'
  import Gabung, { type Jalan } from './Gabung.svelte'
  import GantiSandi from './GantiSandi.svelte'
  import { tulisSinkron } from './keadaan.ts'
  import Sandi from './Sandi.svelte'
  import TambahPerangkat from './TambahPerangkat.svelte'
  import UbahPerangkat from './UbahPerangkat.svelte'
  import Yakin from './Yakin.svelte'

  /** Bagian Online di Pengaturan: mendaftarkan toko, atau mengatur perangkat dan akunnya. */

  // `data.lokal` tidak reaktif, tapi isinya selalu berganti bersama keadaan sinkronnya.
  const terpasang = $derived((online.keadaan, !!data.lokal.online))
  const sinkron = $derived(tulisSinkron())

  let gabung = $state<Jalan | null>(null)
  if (location.hash.startsWith('#sambung=')) {
    // Dibuka dari QR "Tambah perangkat"; kodenya diambil lembar Gabung.
    if (!data.lokal.online) gabung = 'kode'
    else kodeDariAlamat(), kasir.kabari(`Perangkat ini sudah tersambung ke ${data.setelan.nama}`)
  }

  let semua = $state.raw<PerangkatToko[] | null>(null)
  let salah = $state('')
  async function muat() {
    try {
      semua = await online.daftarPerangkat()
      salah = ''
    } catch (e) {
      salah = pesanSalah(e)
    }
  }
  $effect(() => {
    if (online.utama && (online.keadaan === 'tersambung' || online.keadaan === 'berakhir')) void muat()
  })
  const batas = $derived(online.sampai === null ? '' : tulisTanggal(tanggal(online.sampai), true))
  const hampir = $derived.by(() => {
    const sisa = (online.sampai ?? 0) - data.kini()
    return sisa > 0 && sisa <= 7 * 86_400_000
  })
  const urut = $derived([...(semua ?? [])].sort((a, b) => Number(b.id === data.lokal.perangkat) - Number(a.id === data.lokal.perangkat) || b.terakhir - a.terakhir))
  const aktif = (p: PerangkatToko) => (p.tersambung ? 'aktif sekarang' : `terakhir aktif ${kapan(tanggal(p.terakhir), tanggal(data.kini()))}`)

  /** Yang sedang dibuka di dalam bagian ini: satu perangkat, atau isian password. */
  let dalam = $state.raw<PerangkatToko | 'sandi' | null>(null)
  const kembali = () => (dalam = null)
  $effect(() => {
    if (dalam) return tahanMundur(() => (kembali(), true))
  })

  let tanya = $state<'tambah' | 'keluar' | 'hapus' | null>(null)
  let sandi = $state('')
  const belum = $derived(online.menunggu ? ` ${angka(online.menunggu)} catatan di sini belum terkirim, jadi tidak akan muncul di sana.` : '')
  async function keluar() {
    await online.keluar()
    tanya = null
    kasir.kabari('Perangkat ini tidak lagi online')
  }
  async function hapus() {
    await online.hapusDariServer(sandi)
    tanya = null
    sandi = ''
    kasir.kabari('Toko sudah dihapus dari server')
  }
</script>

{#if !terpasang}
  <Daftar gabung={() => (gabung = 'kode')} />
{:else if dalam}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />Online</button>
  {#if dalam === 'sandi'}
    <GantiSandi selesai={kembali} />
  {:else}
    {#key dalam.id}<UbahPerangkat perangkat={dalam} selesai={(berubah) => (kembali(), berubah && void muat())} />{/key}
  {/if}
{:else}
  <section role="status">
    <p class="besar">{sinkron?.judul}</p>
    {#if sinkron?.ket}<p class="redup">{sinkron.ket}</p>{/if}
    {#if online.ditolak}
      <p class="salah">{angka(online.ditolak)} catatan tidak diterima server. Catatannya tetap aman di perangkat ini. Buat cadangan, lalu beri tahu pembuat Manki.</p>
    {/if}
  </section>

  {#if online.utama}
    <section>
      <h3>Perangkat</h3>
      {#if salah}<p class="redup">{semua ? 'Daftar ini mungkin sudah berubah.' : salah}</p>{/if}
      {#if urut.length}
        <ul>
          {#each urut as p (p.id)}
            <li>
              <button type="button" onclick={() => (dalam = p)}>
                <span>
                  <b class="potong">{p.nama}</b>
                  <span class="redup">
                    {[p.id === data.lokal.perangkat ? 'perangkat ini' : aktif(p), data.setelan.cabang.length > 1 && daftarCabang().find((c) => c.id === p.cabang)?.nama, p.tingkat === 'utama' && 'utama'].filter(Boolean).join(', ')}
                  </span>
                </span>
                <Ikon nama="caret-right" ukuran={16} />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <Tombol ikon="device-mobile" onklik={() => (tanya = 'tambah')}>Tambah perangkat</Tombol>
    </section>
    <section>
      <h3>Akun</h3>
      <p class="redup login">{data.lokal.online?.login}</p>
      {#if hampir}
        <p class="salah">Langganan berakhir {batas}. Perpanjang lewat support@kodokapp.com.</p>
      {:else if batas}
        <p class="redup">Langganan sampai {batas}.</p>
      {/if}
      <Tombol ikon="key" onklik={() => (dalam = 'sandi')}>Ganti password</Tombol>
      <div class="akhir">
        <Tombol ragam="bahaya" onklik={() => (tanya = 'keluar')}>Keluarkan perangkat ini</Tombol>
        <Tombol ragam="bahaya" onklik={() => (tanya = 'hapus')}>Hapus toko dari server</Tombol>
      </div>
    </section>
  {:else}
    <section>
      <p class="redup">Perangkat lain dan akun toko diatur dari perangkat utama pemilik.</p>
      <Tombol ikon="key" onklik={() => (gabung = 'masuk')}>Masuk sebagai pemilik</Tombol>
      <div class="akhir"><Tombol ragam="bahaya" onklik={() => (tanya = 'keluar')}>Keluarkan perangkat ini</Tombol></div>
    </section>
  {/if}
{/if}

{#if gabung}<Gabung jalan={gabung} tutup={() => (gabung = null)} />{/if}
{#if tanya === 'tambah'}
  <TambahPerangkat ada={semua ?? []} masuk={(d) => (semua = d)} tutup={() => (tanya = null)} />
{:else if tanya === 'keluar'}
  <Yakin judul="Keluarkan perangkat ini?" tombol="Keluarkan" jalankan={keluar} tutup={() => (tanya = null)}>
    <p>Isi toko di sini tetap ada dan tetap bisa dipakai, tapi jalan sendiri: penjualan di sini tidak muncul di perangkat lain, dan sebaliknya.{belum}</p>
  </Yakin>
{:else if tanya === 'hapus'}
  <Yakin judul="Hapus toko dari server?" tombol="Hapus dari server" nonaktif={!sandi} jalankan={hapus} tutup={() => ((tanya = null), (sandi = ''))}>
    <p>Akun dan semua catatan {data.setelan.nama} di server dihapus. Isi toko di tiap perangkat tetap ada, tapi masing-masing jalan sendiri dan tidak lagi punya salinan di luar.</p>
    <Sandi bind:nilai={sandi} ket="Password akun toko ini." />
  </Yakin>
{/if}

<style>
  section {
    display: grid;
    gap: 6px;
  }
  section + section {
    margin-top: 28px;
  }
  section > :global(button) {
    justify-self: start;
    margin-top: 6px;
  }
  .besar {
    font: 780 1.5rem / 1.1 var(--lebar);
    font-stretch: 88%;
  }
  p {
    line-height: 1.45;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  .login {
    overflow-wrap: anywhere;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 8px 14px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    li button:hover {
      background: var(--latar);
    }
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  li button > span {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .akhir {
    display: grid;
    justify-items: start;
    margin: 10px 0 0 -10px;
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-bottom: 8px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
</style>
