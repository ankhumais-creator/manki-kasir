<script lang="ts">
  import type { IsiLayar } from '../aplikasi/pelanggan-lihat.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  import { qrisBernominal } from '../inti/qris.ts'
  import { rp } from '../inti/uang.ts'
  import Etiket from '../komponen/Etiket.svelte'
  import Pas from '../komponen/Pas.svelte'
  import Qris from '../komponen/Qris.svelte'

  /** Layar yang menghadap pembeli: belanjaannya, totalnya, dan kode QRIS-nya. Tidak ada yang bisa diketuk. */
  let isi = $state.raw<IsiLayar | null>(null)
  let daftar = $state<HTMLElement>()
  const saluran = new BroadcastChannel('manki.pelanggan')
  saluran.onmessage = (e: MessageEvent<IsiLayar | 'halo'>) => typeof e.data === 'object' && (isi = e.data)
  // Kasirnya bisa baru dibuka sesudah layar ini.
  saluran.postMessage('halo')
  const tanya = setInterval(() => (isi ? clearInterval(tanya) : saluran.postMessage('halo')), 2000)

  $effect(() => {
    if (isi?.baris.length) daftar?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  })
  const layarPenuh = () => void document.documentElement.requestFullscreen?.().catch(() => {})
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="layar" ondblclick={layarPenuh}>
  {#if !isi || isi.tahap === 'kosong'}
    <div class="sambut k-{isi?.warna ?? 'batu'}">
      <div class="nama"><Etiket nama={isi?.toko ?? 'Manki'} rasio={0.5} maks={0.24} /></div>
      <p>{isi ? t('Selamat datang', 'Welcome') : t('Menunggu kasir dibuka', 'Waiting for checkout to open')}</p>
    </div>
  {:else if isi.tahap === 'selesai'}
    <div class="lunas">
      <p>{isi.kembali ? t('Kembalian', 'Change') : t('Terima kasih', 'Thank you')}</p>
      <Pas teks={isi.kembali ? rp(isi.kembali) : t('Lunas', 'Paid')} maks={0.24} />
      {#if isi.antrean}<p>{t('Nomor antreanmu', 'Your queue number')} <b class="angka">{isi.antrean}</b></p>{:else if isi.kembali}<p>{t(`Terima kasih sudah belanja di ${isi.toko}`, `Thanks for shopping at ${isi.toko}`)}</p>{/if}
    </div>
  {:else}
    <div class="belanja">
      <ul class="angka" bind:this={daftar}>
        {#each isi.baris as b, i (i)}<li><span>{b.ket}</span><b>{b.nama}</b><b>{rp(b.nilai)}</b></li>{/each}
      </ul>
      {#if isi.rincian.length}<dl class="angka">{#each isi.rincian as [nama, n] (nama)}<div><dt>{nama}</dt><dd>{rp(n)}</dd></div>{/each}</dl>{/if}
    </div>
    <div class="total">
      {#if isi.qris}
        <div class="qr"><Qris isi={qrisBernominal(isi.qris, isi.total)} /></div>
        <p>{t('Pindai buat bayar', 'Scan to pay')}</p>
      {:else}<p>{isi.cara ? t(`Bayar ${isi.cara === 'QRIS' ? 'QRIS' : isi.cara.toLowerCase()}`, `Payment: ${isi.cara}`) : 'Total'}</p>{/if}
      <Pas teks={rp(isi.total)} maks={0.2} />
      {#if isi.diterima}<p class="angka">{t(`Diterima ${rp(isi.diterima)}${isi.kembali ? `, kembali ${rp(isi.kembali)}` : ''}`, `Received ${rp(isi.diterima)}${isi.kembali ? `, change ${rp(isi.kembali)}` : ''}`)}</p>{/if}
    </div>
  {/if}
</div>

<style>
  .layar {
    display: grid;
    height: 100%;
    font-size: 1.25rem;
    cursor: none;
    user-select: none;
  }
  .sambut,
  .lunas {
    display: grid;
    align-content: center;
    gap: 18px;
    padding: 6vw;
    background: var(--b);
    color: var(--t);
    font-weight: 600;
  }
  .nama {
    --bidang: 88vw;
  }
  .sambut p,
  .lunas p {
    font-size: clamp(1.25rem, 3vw, 2.25rem);
  }
  .lunas {
    background: var(--lunas);
    color: var(--lunas-tinta);
  }
  .belanja {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 28px 36px;
  }
  ul {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  li {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) auto;
    gap: 16px;
    padding: 14px 0;
    border-bottom: 1px solid var(--garis);
    font-size: 1.375rem;
    line-height: 1.3;
  }
  b {
    font-weight: 650;
  }
  dl {
    padding-top: 14px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
  }
  .total {
    display: grid;
    align-content: end;
    gap: 10px;
    padding: 36px;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
  }
  .total p {
    color: var(--lempeng-redup);
    font-weight: 600;
  }
  .qr {
    justify-self: center;
    width: min(100%, 52vh);
    padding: 18px;
    border-radius: var(--sudut-luar);
    background: #fff;
  }
  @media (min-width: 760px) {
    .layar {
      grid-template-columns: minmax(0, 1fr) minmax(320px, 40vw);
    }
    .sambut,
    .lunas {
      grid-column: 1 / -1;
    }
  }
</style>
