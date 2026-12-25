<script lang="ts">
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import Cip from './Cip.svelte'
  import Ikon from './Ikon.svelte'
  import Kata from './Kata.svelte'
  import { kataKepala } from './menu.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  /** Bayar dan Selesai masih bagian dari Jual. */
  const kini = $derived(kasir.layar === 'bayar' || kasir.layar === 'selesai' ? 'jual' : kasir.layar)
  const putus = $derived(data.sinkron.keadaan === 'luring' || data.sinkron.keadaan === 'berakhir')
</script>

<header class="kepala">
  <button class="logo" type="button" aria-label="Manki" onclick={() => kasir.pindah('jual')}>
    <img src="./ikon.svg" alt="" width="28" height="28" />
  </button>
  <Kata pilihan={kataKepala(kini)} nilai={kini} onpilih={(l) => kasir.pindah(l)} label={t('Layar', 'Screens')} rapat />
  <button
    class={['toko', { aktif: kasir.layar === 'lainnya' }]}
    type="button"
    aria-label={t(`Lainnya: semua layar dan pengaturan${putus ? '. Lagi nggak tersambung ke server' : ''}`, `More: all screens and settings${putus ? '. Not connected to the server' : ''}`)}
    aria-current={kasir.layar === 'lainnya' ? 'page' : undefined}
    onclick={() => kasir.pindah('lainnya')}
  >
    <!-- Yang perlu diketahui kasir hanya kalau sinkronnya putus; selama lancar cukup diam. -->
    {#if putus}<span class="putus"><Ikon nama="cloud-slash" /></span>{/if}
    <Cip barang={data.setelan} sisi={36} />
    <span class="nama">
      <b class="potong">{data.setelan.nama}</b>
      <span class="redup potong">{data.saya?.nama}</span>
    </span>
  </button>
</header>

<style>
  .kepala {
    display: flex;
    align-items: center;
    gap: var(--j2);
    height: 56px;
    padding: 0 8px 0 var(--tepi);
    background: var(--kertas);
    border-bottom: 1px solid var(--garis);
    flex: none;
  }
  .logo {
    flex: none;
    display: grid;
    place-items: center;
    min-width: 44px;
    min-height: 44px;
    margin-left: -8px;
  }
  .toko {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-left: auto;
    padding: 0 6px;
    border-radius: var(--sudut);
    /* Kata lebih penting: nama toko yang mengalah lebih dulu. */
    flex: 0 999 auto;
    min-width: 48px;
  }
  @media (hover: hover) {
    .toko:hover {
      background: var(--kertas);
    }
  }
  .putus {
    flex: none;
    color: var(--tinta-redup);
  }
  .aktif {
    background: var(--kertas);
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
  /* Yang tidak muat turun ke baris kedua, dan baris itu tidak terlihat. */
  .nama {
    display: none;
    flex-wrap: wrap;
    column-gap: 8px;
    height: 1.45em;
    line-height: 1.45;
    max-width: 300px;
    min-width: 0;
    overflow: hidden;
  }
  .nama::before {
    content: '';
    height: 100%;
    margin-right: -8px;
  }
  .nama b {
    flex: 1 1 72px;
    max-width: max-content;
    font-weight: 600;
  }
  @media (min-width: 760px) {
    .kepala {
      gap: var(--j4);
      height: 64px;
      padding-right: calc(var(--tepi) - 8px);
    }
  }
  @media (min-width: 1100px) {
    .kepala {
      height: 72px;
    }
    .toko {
      gap: 12px;
      padding: 0 10px;
    }
    .nama {
      display: flex;
    }
  }
</style>
