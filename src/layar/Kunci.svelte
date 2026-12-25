<script lang="ts">
  import { cubicInOut } from 'svelte/easing'
  import { masuk } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  import { NAMA_PERAN } from '../inti/izin.ts'
  import { namaHari, pukul, tanggal, tulisTanggal } from '../inti/jam.ts'
  import type { Pengguna } from '../inti/jenis.ts'
  import { warnaOtomatis } from '../inti/warna.ts'
  import Etiket from '../komponen/Etiket.svelte'
  import Pin from '../komponen/Pin.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { tenang } from '../rupa/gerak.ts'
  import { KetikanPin, papanKetik } from './lembar/ketikan.svelte.ts'

  /** Pintu toko: papan namanya, siapa yang jaga, lalu PIN. Terbuka ke atas seperti rolling door. */
  const orang = $derived(data.pengguna.filter((p) => !p.nonaktif && p.peran !== 'petugas'))
  let id = $state(data.lokal.pengguna ?? '')
  const siapa = $derived(orang.find((p) => p.id === id) ?? orang[0])
  let salah = $state('')
  let kali = 0
  let sibuk = $state(false)
  const pin = new KetikanPin()

  let kini = $state(data.kini())
  $effect(() => {
    const jam = setInterval(() => (kini = data.kini()), 5000)
    return () => clearInterval(jam)
  })
  const tgl = $derived(tanggal(kini))

  // Yang masuk berikutnya bisa orang lain, jadi layar yang tadi terbuka tidak diteruskan.
  if (kasir.layar !== 'bayar') kasir.pindah('jual')

  function pilih(p: Pengguna) {
    id = p.id
    salah = ''
    pin.isi('')
    if (!p.pin) void buka()
  }
  const ketik = (t: string) => {
    salah = ''
    pin.ketik(t)
  }
  async function buka() {
    if (sibuk || !siapa || (siapa.pin && pin.teks.length < 4)) return
    sibuk = true
    try {
      if (!(await masuk(siapa.id, pin.teks)))
        salah = ++kali < 2 ? t('PIN salah. Coba lagi.', 'Wrong PIN. Try again.') : t('PIN salah. Kalau lupa, minta pemilik ganti di Pengaturan.', 'Wrong PIN. Forgot it? Ask the owner to change it in Settings.')
    } catch (e) {
      salah = pesanSalah(e)
    }
    pin.isi('')
    sibuk = false
  }

  const pintu = (_: Element) => ({
    duration: tenang() ? 0 : 280,
    easing: cubicInOut,
    css: (_t: number, u: number) => `transform:translateY(${u * -100}%)`,
  })
</script>

<svelte:window onkeydown={papanKetik(ketik, () => void buka())} />

<div class="kunci" out:pintu|global>
  <div class="papan k-{data.setelan.warna}">
    <p class="waktu angka"><b>{pukul(kini)}</b><span>{namaHari(tgl)}, {tulisTanggal(tgl, true)}</span></p>
    <h1><Etiket nama={data.setelan.nama} rasio={0.62} maks={0.3} /></h1>
  </div>

  <div class="lempeng">
    <div class="isi gulir">
      <h2>{t('Siapa yang jaga?', "Who's on duty?")}</h2>
      <div class="orang" role="group" aria-label={t('Pengguna', 'Users')} style:--kolom={Math.min(3, Math.max(2, orang.length))}>
        {#each orang as p (p.id)}
          <button type="button" class="k-{warnaOtomatis(p.nama)}" aria-pressed={p === siapa} onclick={() => pilih(p)}>
            <b class="potong">{p.nama}</b>
            <span>{NAMA_PERAN[p.peran].nama}</span>
          </button>
        {/each}
      </div>
      {#if siapa?.pin}<div class="pin"><Pin teks={pin.teks} {ketik} {salah} ket={t(`PIN ${siapa.nama}`, `${siapa.nama}'s PIN`)} /></div>{/if}
    </div>
    <div class="utama">
      <Tombol ragam="aksi" besar pintas="Enter" nonaktif={sibuk || (!!siapa?.pin && pin.teks.length < 4)} onklik={() => void buka()}>{t('Masuk', 'Sign in')}</Tombol>
    </div>
  </div>
</div>

<style>
  .kunci {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
  }
  .papan {
    container-type: inline-size;
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    padding: 14px var(--tepi) 18px;
    background: var(--b);
    color: var(--t);
  }
  .waktu {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-weight: 600;
  }
  .waktu b {
    font: 780 1.3125rem / 1 var(--lebar);
    font-stretch: 100%;
  }
  h1 {
    --bidang: 78cqw;
  }
  .lempeng {
    --kertas: var(--lempeng-naik);
    --tinta-redup: var(--lempeng-redup);
    --bahaya: var(--bahaya-lempeng);
    --mati: var(--lempeng-naik);
    --mati-tinta: var(--lempeng-redup);
    --fokus: var(--aksi);
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
  }
  .isi {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px var(--tepi) 6px;
  }
  h2 {
    font-weight: 600;
    color: var(--lempeng-redup);
  }
  .orang {
    display: grid;
    grid-template-columns: repeat(var(--kolom), minmax(0, 1fr));
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
    flex: none;
  }
  .orang button {
    display: grid;
    align-content: center;
    min-height: 58px;
    padding: 8px 10px;
    background: var(--lempeng-naik);
    line-height: 1.25;
  }
  .orang button span {
    font-size: var(--h-catatan);
    font-weight: 500;
  }
  .orang button b {
    font-weight: 700;
  }
  .orang button[aria-pressed='true'] {
    background: var(--b);
    color: var(--t);
  }
  .orang button:focus-visible {
    outline-offset: -4px;
  }
  .pin {
    margin-top: auto;
    padding-top: 10px;
  }
  .utama {
    flex: none;
    padding: 12px var(--tepi) max(12px, env(safe-area-inset-bottom));
  }

  @media (min-width: 760px) {
    .kunci {
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
    }
    .papan {
      padding: 28px 32px 36px;
    }
    .waktu {
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      font-size: var(--h-nama);
    }
    .waktu b {
      font-size: 3.25rem;
    }
    h1 {
      --bidang: 100cqw;
    }
    .isi {
      padding-top: 26px;
      gap: 14px;
    }
    .orang {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .orang button {
      min-height: 68px;
      padding: 10px 14px;
    }
    .utama {
      padding-bottom: 18px;
    }
  }
  @media (min-width: 1100px) {
    .utama {
      padding-bottom: 24px;
    }
  }
</style>
