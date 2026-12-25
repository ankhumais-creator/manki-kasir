<script lang="ts">
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import { kodeDariAlamat, online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { t } from '../../inti/bahasa.ts'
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
    else kodeDariAlamat(), kasir.kabari(t(`Perangkat ini sudah tersambung ke ${data.setelan.nama}`, `This device is already connected to ${data.setelan.nama}`))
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
  const aktif = (p: PerangkatToko) => {
    if (p.tersambung) return t('aktif sekarang', 'active now')
    const lalu = kapan(tanggal(p.terakhir), tanggal(data.kini()))
    return t(`terakhir aktif ${lalu}`, `last active ${lalu}`)
  }

  /** Yang sedang dibuka di dalam bagian ini: satu perangkat, atau isian password. */
  let dalam = $state.raw<PerangkatToko | 'sandi' | null>(null)
  const kembali = () => (dalam = null)
  $effect(() => {
    if (dalam) return tahanMundur(() => (kembali(), true))
  })

  let tanya = $state<'tambah' | 'keluar' | 'hapus' | null>(null)
  let sandi = $state('')
  const belum = $derived(
    online.menunggu
      ? t(` ${angka(online.menunggu)} catatan di sini belum dikirim, jadi nggak muncul di sana.`, ` ${angka(online.menunggu)} ${online.menunggu === 1 ? "record here hasn't been sent yet, so it won't" : "records here haven't been sent yet, so they won't"} show up there.`)
      : '',
  )
  async function keluar() {
    await online.keluar()
    tanya = null
    kasir.kabari(t('Perangkat ini nggak online lagi', 'This device is no longer online'))
  }
  async function hapus() {
    await online.hapusDariServer(sandi)
    tanya = null
    sandi = ''
    kasir.kabari(t('Toko sudah dihapus dari server', 'Shop deleted from the server'))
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
      <p class="salah">
        {t(
          `${angka(online.ditolak)} catatan nggak diterima server. Catatannya tetap aman di perangkat ini. Buat cadangan, lalu kabari pembuat Manki.`,
          online.ditolak === 1
            ? "The server didn't accept 1 record. It's still safe on this device. Make a backup, then let Manki's developer know."
            : `The server didn't accept ${angka(online.ditolak)} records. They're still safe on this device. Make a backup, then let Manki's developer know.`,
        )}
      </p>
    {/if}
  </section>

  {#if online.utama}
    <section>
      <h3>{t('Perangkat', 'Devices')}</h3>
      {#if salah}<p class="redup">{semua ? t('Daftar ini mungkin sudah berubah.', 'This list may be out of date.') : salah}</p>{/if}
      {#if urut.length}
        <ul>
          {#each urut as p (p.id)}
            <li>
              <button type="button" onclick={() => (dalam = p)}>
                <span>
                  <b class="potong">{p.nama}</b>
                  <span class="redup">
                    {[p.id === data.lokal.perangkat ? t('perangkat ini', 'this device') : aktif(p), data.setelan.cabang.length > 1 && daftarCabang().find((c) => c.id === p.cabang)?.nama, p.tingkat === 'utama' && t('utama', 'main')].filter(Boolean).join(', ')}
                  </span>
                </span>
                <Ikon nama="caret-right" ukuran={16} />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <Tombol ikon="device-mobile" onklik={() => (tanya = 'tambah')}>{t('Tambah perangkat', 'Add device')}</Tombol>
    </section>
    <section>
      <h3>{t('Akun', 'Account')}</h3>
      <p class="redup login">{data.lokal.online?.login}</p>
      {#if hampir}
        <p class="salah">{t(`Langganan berakhir ${batas}. Perpanjang lewat support@kodokapp.com.`, `Subscription ends ${batas}. Renew at support@kodokapp.com.`)}</p>
      {:else if batas}
        <p class="redup">{t(`Langganan sampai ${batas}.`, `Subscribed until ${batas}.`)}</p>
      {/if}
      <Tombol ikon="key" onklik={() => (dalam = 'sandi')}>{t('Ganti kata sandi', 'Change password')}</Tombol>
      <div class="akhir">
        <Tombol ragam="bahaya" onklik={() => (tanya = 'keluar')}>{t('Keluarkan perangkat ini', 'Remove this device')}</Tombol>
        <Tombol ragam="bahaya" onklik={() => (tanya = 'hapus')}>{t('Hapus toko dari server', 'Delete shop from server')}</Tombol>
      </div>
    </section>
  {:else}
    <section>
      <p class="redup">{t('Perangkat lain dan akun toko diatur dari perangkat utama pemilik.', "Other devices and the shop account are managed from the owner's main device.")}</p>
      <Tombol ikon="key" onklik={() => (gabung = 'masuk')}>{t('Masuk sebagai pemilik', 'Sign in as owner')}</Tombol>
      <div class="akhir"><Tombol ragam="bahaya" onklik={() => (tanya = 'keluar')}>{t('Keluarkan perangkat ini', 'Remove this device')}</Tombol></div>
    </section>
  {/if}
{/if}

{#if gabung}<Gabung jalan={gabung} tutup={() => (gabung = null)} />{/if}
{#if tanya === 'tambah'}
  <TambahPerangkat ada={semua ?? []} masuk={(d) => (semua = d)} tutup={() => (tanya = null)} />
{:else if tanya === 'keluar'}
  <Yakin judul={t('Keluarkan perangkat ini?', 'Remove this device?')} tombol={t('Keluarkan', 'Remove')} jalankan={keluar} tutup={() => (tanya = null)}>
    <p>{t('Isi toko di sini tetap ada dan bisa dipakai, tapi jalan sendiri: penjualan di sini nggak muncul di perangkat lain, dan sebaliknya.', "The shop stays here and still works, but on its own: sales here won't show on other devices, and theirs won't show here.")}{belum}</p>
  </Yakin>
{:else if tanya === 'hapus'}
  <Yakin judul={t('Hapus toko dari server?', 'Delete shop from server?')} tombol={t('Hapus dari server', 'Delete from server')} nonaktif={!sandi} jalankan={hapus} tutup={() => ((tanya = null), (sandi = ''))}>
    <p>{t(`Akun dan semua catatan ${data.setelan.nama} di server dihapus. Isi toko di tiap perangkat tetap ada, tapi jalan sendiri-sendiri dan nggak punya salinan di luar lagi.`, `The account and all records for ${data.setelan.nama} will be deleted from the server. Each device keeps its own copy, but they'll run separately with no copy elsewhere.`)}</p>
    <Sandi bind:nilai={sandi} ket={t('Kata sandi akun toko ini.', "This shop account's password.")} />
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
