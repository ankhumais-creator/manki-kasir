<script module lang="ts">
  export type Jalan = 'kode' | 'masuk' | 'lupa'
</script>

<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import '../../komponen/ikon-kelola.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { kodeDariAlamat, namaPerangkat, online, type Gabungan } from '../../aplikasi/online.svelte.ts'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
  import { angka } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { perangkat } from '../pengaturan/perangkat.svelte.ts'
  import { tampilkanKode } from './pulih.ts'
  import Sandi from './Sandi.svelte'

  /**
   * Menyambungkan perangkat ini ke toko yang sudah online. Kode dari QR langsung dijalankan.
   * Perangkat yang masih berisi toko lain ditanya dulu, dan unduhan pertamanya diikuti sampai selesai.
   */
  let { jalan: awal = 'kode', tutup }: { jalan?: Jalan; tutup: () => void } = $props()

  const PILIHAN: { id: Jalan; teks: string }[] = [
    { id: 'kode', teks: t('Pakai kode', 'Use code') },
    { id: 'masuk', teks: 'Password' },
    { id: 'lupa', teks: t('Lupa kata sandi', 'Forgot password') },
  ]
  const TOMBOL: Record<Jalan, string> = { kode: t('Sambungkan', 'Connect'), masuk: t('Masuk', 'Sign in'), lupa: t('Ganti kata sandi dan masuk', 'Reset and sign in') }

  const dariQr = kodeDariAlamat()
  let jalan = $state<Jalan>(dariQr ? 'kode' : untrack(() => awal))
  let isi = $state({ kode: dariQr, login: '', sandi: '', pulih: '', nama: namaPerangkat() })
  let sibuk = $state(false)
  let salah = $state('')
  /** Isi toko sedang diunduh untuk pertama kali. */
  let mengunduh = $state(!!data.lokal.online?.belum)
  let formulir = $state<HTMLFormElement>()

  /** "abcdefgh" menjadi "ABCD-EFGH" selagi diketik. */
  function rapikan() {
    const k = isi.kode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
    isi.kode = k.length > 4 ? `${k.slice(0, 4)}-${k.slice(4)}` : k
  }

  // ---------- perangkat yang masih berisi toko lain ----------

  /** Toko yang sekarang ada di sini, sebelum diganti. */
  const lama = data.setelan.nama
  let tanya = $state.raw<Gabungan['tokoLain']>()
  let transaksi = $state(0)
  let yakin = $state(false)

  async function jalankan(e?: Event) {
    e?.preventDefault()
    if (sibuk) return
    salah = ''
    if (jalan === 'kode' && isi.kode.length < 9) return void (salah = t('Kodenya 8 huruf dan angka.', 'The code is 8 letters and numbers.'))
    sibuk = true
    try {
      const { login, sandi, pulih, nama } = isi
      const h = await (jalan === 'kode' ? online.pasangkan(isi.kode, nama) : jalan === 'masuk' ? online.masuk({ login, sandi, nama }) : online.pulihkan({ login, pulih, sandi, nama }))
      if (h.pulih) tampilkanKode(h.pulih)
      if (h.tokoLain) {
        transaksi = await db.banyakJual()
        tanya = h.tokoLain
      } else beres()
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      sibuk = false
    }
  }
  function beres() {
    mengunduh = !!data.lokal.online?.belum
    if (mengunduh) return
    kasir.kabari(t(`Perangkat ini tersambung ke ${data.setelan.nama}`, `This device is connected to ${data.setelan.nama}`))
    tutup()
  }
  async function ganti() {
    sibuk = true
    try {
      await tanya!.ganti()
      beres()
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      sibuk = false
    }
  }
  function mundur() {
    if (sibuk || mengunduh) return
    // Perangkat yang batal bergabung tidak ditinggal di daftar perangkat toko itu.
    void tanya?.batal()
    tutup()
  }
  async function batalUnduh() {
    sibuk = true
    await online.keluar().catch(() => {})
    await online.buangIsi()
  }

  // Unduhannya selesai: layarnya sudah berganti ke toko itu.
  onDestroy(() => {
    if (mengunduh && data.tahap !== 'mulai') kasir.kabari(t(`${data.setelan.nama} siap dipakai di perangkat ini`, `${data.setelan.nama} is ready on this device`))
  })
  if (dariQr) void jalankan()
</script>

<Lembar judul={mengunduh ? t('Mengambil isi toko', 'Downloading shop data') : tanya ? t('Ganti isi perangkat ini?', "Replace this device's data?") : t('Sambungkan perangkat ini', 'Connect this device')} tutup={mundur}>
  {#if mengunduh}
    <div class="unduh" role="status">
      <p class="persen angka">{Math.round((online.kemajuan ?? 0) * 100)}%</p>
      <i><s style:transform="scaleX({online.kemajuan ?? 0})"></s></i>
      <p class="redup">
        {online.keadaan === 'luring'
          ? t('Internetnya terputus. Lanjut sendiri begitu tersambung lagi.', "The internet dropped. It'll continue on its own once you're back online.")
          : t('Barang, stok, pelanggan, dan semua transaksinya lagi diambil. Jangan ditutup dulu.', 'Getting items, stock, customers, and all sales. Keep this open.')}
      </p>
    </div>
  {:else if tanya}
    <div class="isi">
      <p class="awas">
        {t(
          `${lama} dengan ${angka(transaksi)} transaksi akan dihapus dari perangkat ini, lalu diganti toko yang baru disambungkan. Ini nggak bisa dibatalkan.`,
          `${lama} and its ${angka(transaksi)} ${transaksi === 1 ? 'sale' : 'sales'} will be deleted from this device and replaced with the shop you're connecting. This can't be undone.`,
        )}
      </p>
      <Tombol ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null || sibuk} onklik={perangkat.cadangkan}>{t(`Cadangkan ${lama} dulu`, `Back up ${lama} first`)}</Tombol>
      <Sakelar nama={t(`Ya, hapus ${lama} dari perangkat ini`, `Yes, delete ${lama} from this device`)} nyala={yakin} nonaktif={sibuk} onubah={(y) => (yakin = y)} />
      {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
    </div>
  {:else}
    <form class="isi" bind:this={formulir} onsubmit={jalankan} novalidate>
      <Segmen label={t('Cara menyambungkan', 'How to connect')} pilihan={PILIHAN} terpilih={jalan} onpilih={(j) => ((jalan = j), (salah = ''))} />
      {#if jalan === 'kode'}
        <p class="redup">{t('Di perangkat utama: Pengaturan, Online, Tambah perangkat. Ketik kodenya di sini.', 'On the main device: Settings, Online, Add device. Type the code here.')}</p>
        <div class="kode"><Isian label={t('Kode', 'Code')} bind:nilai={isi.kode} contoh="ABCD-EFGH" maks={9} onubah={rapikan} fokus /></div>
      {:else}
        <p class="redup">
          {jalan === 'masuk'
            ? t('Buat pemilik. Perangkat ini bisa menambah dan mengeluarkan perangkat lain.', 'For the owner. This device can add and remove other devices.')
            : t('Pakai kode pemulihan yang kamu simpan waktu bikin toko ini online.', 'Use the recovery code you saved when you put this shop online.')}
        </p>
        <Isian label={t('Nomor HP atau email', 'Phone number or email')} bind:nilai={isi.login} maks={200} />
        {#if jalan === 'lupa'}<Isian label={t('Kode pemulihan', 'Recovery code')} bind:nilai={isi.pulih} maks={24} contoh="ABCD-EFGH-JKMN-PQRS" />{/if}
        <Sandi label={jalan === 'lupa' ? t('Kata sandi baru', 'New password') : 'Password'} bind:nilai={isi.sandi} />
      {/if}
      <Isian label={t('Nama perangkat ini', "This device's name")} bind:nilai={isi.nama} maks={40} ket={t('Biar mudah dikenali di daftar perangkat.', 'So you can spot it in the device list.')} />
      {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
      <button type="submit" hidden>{t('Sambungkan', 'Connect')}</button>
    </form>
  {/if}

  {#snippet kaki()}
    {#if mengunduh}
      <Tombol nonaktif={sibuk} onklik={batalUnduh}>{t('Batalkan', 'Cancel')}</Tombol>
    {:else if tanya}
      <button type="button" class="hapus" disabled={!yakin || sibuk} onclick={ganti}>{sibuk ? t('Mengganti', 'Replacing') : t('Hapus dan sambungkan', 'Delete and connect')}</button>
    {:else}
      <Tombol ragam="aksi" besar nonaktif={sibuk} onklik={() => formulir?.requestSubmit()}>{sibuk ? t('Menyambungkan', 'Connecting') : TOMBOL[jalan]}</Tombol>
    {/if}
  {/snippet}
</Lembar>

<style>
  .isi {
    display: grid;
    gap: 16px;
  }
  .isi > :global(button) {
    justify-self: start;
  }
  p {
    line-height: 1.45;
  }
  .kode :global(input) {
    font: 780 1.5rem / 1 var(--lebar);
    font-stretch: 100%;
    letter-spacing: 0.08em;
  }
  .awas {
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  .persen {
    font: 780 3.5rem / 1 var(--lebar);
    font-stretch: 90%;
  }
  .unduh {
    display: grid;
    gap: 14px;
    padding-top: 12px;
  }
  i {
    height: 8px;
    border-radius: 4px;
    background: var(--garis);
    overflow: hidden;
  }
  s {
    display: block;
    height: 100%;
    background: var(--tinta);
    transform-origin: 0 0;
    transition: transform var(--sedang);
  }
  .hapus {
    width: 100%;
    min-height: 60px;
    padding: 8px 16px;
    background: var(--bahaya);
    color: var(--latar);
    border-radius: var(--sudut);
    font: 780 1.1875rem / 1.15 var(--lebar);
    font-stretch: 100%;
  }
  .hapus:disabled {
    background: var(--mati);
    color: var(--mati-tinta);
  }
</style>
