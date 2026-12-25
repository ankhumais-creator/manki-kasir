<script lang="ts">
  import { untrack } from 'svelte'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Qris from '../../komponen/Qris.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'

  /** Kode sekali pakai untuk satu perangkat baru. Lembarnya menutup sendiri begitu perangkatnya masuk. */
  let { ada, tutup, masuk }: {
    /** Perangkat yang sudah terdaftar sebelum lembar ini dibuka. */
    ada: PerangkatToko[]
    tutup: () => void
    masuk: (daftar: PerangkatToko[]) => void
  } = $props()

  const LAMA = 600_000
  const cabang = daftarCabang()
  let pilih = $state(untrack(() => data.lokal.cabang))
  let kode = $state.raw<{ kode: string; alamat: string; sampai: number } | null>(null)
  let salah = $state('')
  let kini = $state(Date.now())
  const sisa = $derived(kode ? Math.max(0, Math.ceil((kode.sampai - kini) / 1000)) : 0)

  async function buat() {
    const untuk = pilih
    kode = null
    salah = ''
    try {
      const k = await online.kodePasangan(untuk)
      if (untuk !== pilih) return
      kini = Date.now()
      // Jam perangkat yang meleset dari jam server jangan sampai membuat kodenya tampak habis.
      const lama = k.habis - kini
      kode = { kode: k.kode, alamat: k.alamat, sampai: kini + (lama > 0 && lama < LAMA ? lama : LAMA) }
    } catch (e) {
      if (untuk === pilih) salah = pesanSalah(e)
    }
  }
  void buat()

  const dulu = new Set(untrack(() => ada).map((p) => p.id))
  let selesai = false
  async function tengok() {
    const semua = await online.daftarPerangkat().catch(() => [])
    const baru = semua.find((p) => !dulu.has(p.id))
    if (!baru || selesai) return
    selesai = true
    kasir.kabari(t(`${baru.nama} sudah tersambung`, `${baru.nama} is connected`))
    masuk(semua)
    tutup()
  }
  $effect(() => {
    let detak = 0
    const jam = setInterval(() => {
      kini = Date.now()
      if (++detak % 3 === 0 && document.visibilityState === 'visible') void tengok()
    }, 1000)
    return () => {
      selesai = true
      clearInterval(jam)
    }
  })
</script>

<Lembar judul={t('Tambah perangkat', 'Add device')} {tutup}>
  <div class="isi">
    {#if cabang.length > 1}
      <Pilih label={t('Dipakai di cabang', 'Used at branch')} bind:nilai={pilih} pilihan={cabang.map((c) => ({ id: c.id, teks: c.nama }))} onubah={buat} />
    {/if}
    {#if salah}
      <p class="salah" role="alert">{salah}</p>
      <Tombol onklik={buat}>{t('Coba lagi', 'Try again')}</Tombol>
    {:else if kode && !sisa}
      <p class="kelompok">{t('Kodenya sudah nggak berlaku', 'The code expired')}</p>
      <Tombol onklik={buat}>{t('Buat kode baru', 'New code')}</Tombol>
    {:else}
      <div class="qr">{#if kode}<Qris isi={kode.alamat} label={t('Kode QR buat menyambungkan perangkat', 'QR code to connect a device')} />{/if}</div>
      <p class="kode">{kode?.kode ?? '····-····'}</p>
      {const jam = $derived(`${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`)}
      <p class="angka sisa">{kode ? t(`Berlaku ${jam} lagi, buat satu perangkat`, `Expires in ${jam}, one device only`) : t('Membuat kode', 'Making a code')}</p>
      <ol>
        <li>
          {t('Scan QR ini pakai kamera HP baru, atau buka', "Scan this QR code with the new phone's camera, or open")}
          <b>{kode ? new URL(kode.alamat).host : 'Manki'}</b> {t('di sana.', 'on it.')}
        </li>
        <li>{t('Kalau diminta, pilih', 'If asked, tap')} <b>{t('Sudah punya toko di Manki', 'I have a Manki shop')}</b>, {t('lalu ketik kodenya.', 'then type the code.')}</li>
      </ol>
    {/if}
  </div>
</Lembar>

<style>
  .isi {
    display: grid;
    gap: 12px;
  }
  .isi > :global(button) {
    justify-self: start;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  /* Latar putih di tema apa pun, supaya kamera bisa membacanya. */
  .qr {
    width: min(100%, 252px);
    aspect-ratio: 1;
    margin: 4px auto 0;
    padding: 22px;
    background: #fff;
    border-radius: var(--sudut-luar);
  }
  .kode {
    font: 780 2.5rem / 1 var(--lebar);
    font-stretch: 92%;
    letter-spacing: 0.03em;
    text-align: center;
    white-space: nowrap;
    user-select: all;
  }
  .sisa {
    color: var(--tinta-redup);
    text-align: center;
  }
  ol {
    display: grid;
    gap: 8px;
    margin-top: 6px;
    padding-left: 1.3em;
    list-style: decimal;
    line-height: 1.45;
  }
  b {
    font-weight: 650;
    overflow-wrap: anywhere;
  }
</style>
