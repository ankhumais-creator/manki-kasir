<script lang="ts">
  import { onMount } from 'svelte'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import { antreDapur, semuaStasiun, tandaiSiap, type TiketDapur } from '../aplikasi/usaha.ts'
  import { t } from '../inti/bahasa.ts'
  import { jumlah } from '../inti/uang.ts'
  import Ikon from '../komponen/Ikon.svelte'
  import Kata from '../komponen/Kata.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import { asli, diAndroid } from '../perangkat/asli.ts'
  import { bunyi } from '../perangkat/pindai.ts'
  import { Kerja } from './lembar/kerja.svelte.ts'
  import { lamanya } from './pesanan/janji.ts'

  /** Dibaca dari dua meter: satu kartu per pesanan, yang paling lama menunggu di depan. */
  const kerja = new Kerja()
  const KUNCI = 'manki.stasiun'
  let stasiun = $state(localStorage.getItem(KUNCI) ?? '')
  const tempat = $derived(semuaStasiun())
  const antre = $derived(antreDapur(tempat.includes(stasiun) ? stasiun : undefined))
  const menunggu = $derived(antre.reduce((t, x) => t + x.baris.filter((b) => !b.dapur!.siap).length, 0))

  function pilih(s: string) {
    stasiun = s
    localStorage.setItem(KUNCI, s)
  }

  // Pesanan baru berbunyi, supaya tidak perlu terus dilihat.
  let kenal: Set<string> | null = null
  $effect(() => {
    const kini = new Set(antre.flatMap((x) => [...x.baris.filter((b) => !b.dapur!.siap).map((b) => b.kunci), ...x.batal.map((b) => `x${b.kunci}`)]))
    if (kenal && [...kini].some((k) => !kenal!.has(k))) bunyi(true)
    kenal = kini
  })

  // Layarnya tidak boleh mati sendiri selama dipakai dapur.
  onMount(() => {
    if (diAndroid) {
      void asli('nyala', { nyala: true }).catch(() => {})
      return () => void asli('nyala', { nyala: false }).catch(() => {})
    }
    let kunci: WakeLockSentinel | undefined, pergi = false
    const jaga = () =>
      void navigator.wakeLock?.request('screen').then((k) => void (pergi ? k.release() : (kunci = k)), () => {})
    const lagi = () => document.visibilityState === 'visible' && jaga()
    jaga()
    document.addEventListener('visibilitychange', lagi)
    return () => {
      pergi = true
      document.removeEventListener('visibilitychange', lagi)
      void kunci?.release()
    }
  })

  const menit = (sejak: number) => (data.waktu - sejak) / 60_000
  const warna = (sejak: number) => (menit(sejak) >= 20 ? 'saga' : menit(sejak) >= 10 ? 'kunyit' : 'melon')

  const tandai = (x: TiketDapur, kunci: string[], siap: boolean) =>
    void kerja.jalankan(() => tandaiSiap(x.pesanan, kunci, siap))
  function semuaSiap(x: TiketDapur) {
    const kunci = [...x.baris.filter((b) => !b.dapur!.siap), ...x.batal].map((b) => b.kunci)
    void kerja.jalankan(async () => {
      await tandaiSiap(x.pesanan, kunci)
      kasir.kabari(t(`${x.judul} siap`, `${x.judul} is ready`), () => void kerja.jalankan(() => tandaiSiap(data.pesanan.get(x.pesanan.id) ?? x.pesanan, kunci, false)))
    })
  }
</script>

<div class="dapur">
  <Kepala />
  {#if tempat.length > 1}
    <div class="tempat"><Kata pilihan={[{ id: '', teks: t('Semua', 'All') }, ...tempat.map((t) => ({ id: t, teks: t }))]} nilai={tempat.includes(stasiun) ? stasiun : ''} onpilih={pilih} label={t('Tempat', 'Station')} peran="pilihan" rapat /></div>
  {/if}
  <div class="isi gulir">
    {#if antre.length}
      <p class="ringkas redup angka">{t(`${antre.length} pesanan, ${menunggu} harus dibuat`, `${antre.length} ${antre.length === 1 ? 'order' : 'orders'}, ${menunggu} to make`)}</p>
      <div class="antre">
        {#each antre as x (x.pesanan.id)}
          <article>
            <header class="k-{warna(x.sejak)}">
              <b class="potong">{x.judul}</b>
              <span class="angka">{lamanya(x.sejak, data.waktu)}</span>
            </header>
            <ul>
              {#each x.batal as b (b.kunci)}
                <li><button type="button" class="batal" onclick={() => tandai(x, [b.kunci], true)}><span>{t(`Batal: ${b.ket ?? 'pesanan ini'}`, `Canceled: ${b.ket ?? 'this order'}`)}</span><small>{t('Ketuk kalau sudah dilihat', 'Tap once seen')}</small></button></li>
              {/each}
              {#each x.baris as b (b.kunci)}
                {const siap = $derived(!!b.dapur!.siap)}
                <li>
                  <button type="button" class={{ siap }} aria-pressed={siap} onclick={() => tandai(x, [b.kunci], !siap)}>
                    <b class="banyak angka">{jumlah(b.jumlah)}</b>
                    <span class="nama">
                      <b>{b.nama}</b>
                      {#if b.dapur!.semula && b.dapur!.semula !== b.jumlah}<small class="ubah">{t(`tadinya ${jumlah(b.dapur!.semula)}`, `was ${jumlah(b.dapur!.semula)}`)}</small>{/if}
                      {#if b.pilihan.length}<span>{b.pilihan.join(', ')}</span>{/if}
                      {#if b.catatan}<span class="catatan">{b.catatan}</span>{/if}
                    </span>
                    {#if siap}<Ikon nama="check" ukuran={26} />{/if}
                  </button>
                </li>
              {/each}
            </ul>
            {#if x.pesanan.catatan}<p class="catatan pesan">{x.pesanan.catatan}</p>{/if}
            <button type="button" class="semua" disabled={kerja.sibuk} onclick={() => semuaSiap(x)}>{t('Semua siap', 'All ready')}</button>
          </article>
        {/each}
      </div>
    {:else}
      <Kosong judul={t('Nggak ada yang harus dibuat', 'Nothing to make')} ket={t('Pesanan baru muncul di sini dan langsung bunyi. Layarnya tetap menyala.', 'New orders show up here with a sound. The screen stays on.')} />
    {/if}
  </div>
</div>

<style>
  .dapur {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .tempat {
    padding: 0 var(--tepi);
    flex: none;
  }
  .isi {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--j6);
  }
  .ringkas {
    padding: 4px 0 12px;
    font-weight: 600;
  }
  .antre {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
    align-items: start;
    gap: 14px;
  }
  article {
    border-radius: var(--sudut-luar);
    background: var(--kertas);
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    background: var(--b);
    color: var(--t);
    font-size: 1.125rem;
    font-weight: 600;
  }
  header b {
    font: 780 1.625rem / 1.1 var(--lebar);
    font-stretch: 94%;
  }
  header span {
    flex: none;
  }
  li + li {
    border-top: 1px solid var(--garis);
  }
  li button {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    width: 100%;
    min-height: 60px;
    padding: 12px 16px;
    font-size: 1.125rem;
    line-height: 1.35;
  }
  li button:active {
    background: var(--kertas-redup);
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  .banyak {
    min-width: 30px;
    font: 780 1.625rem / 1.05 var(--lebar);
  }
  .nama {
    display: grid;
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .nama b {
    font-size: 1.3125rem;
    font-weight: 650;
    line-height: 1.25;
  }
  .catatan {
    width: fit-content;
    margin-top: 4px;
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--tinta);
    color: var(--latar);
    font-weight: 600;
  }
  .pesan {
    margin: 0 16px 12px;
    font-size: 1.125rem;
  }
  small {
    font-size: var(--h-catatan);
  }
  .ubah {
    font-weight: 650;
    color: var(--bahaya);
  }
  .siap {
    color: var(--tinta-redup);
  }
  .siap .nama {
    text-decoration: line-through;
  }
  li .batal {
    flex-direction: column;
    gap: 0;
    color: var(--bahaya);
    font-weight: 650;
  }
  .batal small {
    color: var(--tinta-redup);
    font-weight: 500;
  }
  .semua {
    width: 100%;
    min-height: 60px;
    border-top: 1px solid var(--garis);
    font: 780 1.25rem / 1 var(--lebar);
    text-align: center;
  }
  @media (hover: hover) {
    .semua:hover {
      background: var(--kertas-redup);
    }
  }
  .semua:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
</style>
