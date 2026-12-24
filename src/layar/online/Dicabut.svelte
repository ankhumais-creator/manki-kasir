<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { online } from '../../aplikasi/online.svelte.ts'
  import * as db from '../../data/db.ts'
  import { angka } from '../../inti/uang.ts'
  import Tombol from '../../komponen/Tombol.svelte'
  import Gabung from './Gabung.svelte'
  import Yakin from './Yakin.svelte'

  /** Pemilik mengeluarkan perangkat ini: tokonya tertutup sampai disambungkan lagi. */
  const { nama } = data.setelan
  let menunggu = $state(0)
  void db.banyakSesudah(data.lokal.dorong ?? 0).then((n) => (menunggu = n))
  let buka = $state<'gabung' | 'buang' | null>(location.hash.startsWith('#sambung=') ? 'gabung' : null)
</script>

<main>
  <h1>Perangkat ini sudah dikeluarkan dari toko</h1>
  <p>Pemilik {nama} mencabut perangkat ini, jadi tokonya nggak bisa dibuka dari sini. Kalau ini keliru, minta kode baru ke pemiliknya.</p>
  {#if menunggu}
    <p class="tunggu">{angka(menunggu)} catatan di sini belum sempat terkirim. Kalau disambungkan lagi, catatannya menyusul.</p>
  {/if}
  <div class="tombol">
    <Tombol ragam="aksi" besar onklik={() => (buka = 'gabung')}>Sambungkan lagi</Tombol>
    <Tombol ragam="bahaya" onklik={() => (buka = 'buang')}>Hapus isi toko dari perangkat ini</Tombol>
  </div>
</main>

{#if buka === 'gabung'}<Gabung tutup={() => (buka = null)} />{/if}
{#if buka === 'buang'}
  <Yakin judul="Hapus isi toko dari sini?" tombol="Hapus dari perangkat ini" jalankan={() => online.buangIsi()} tutup={() => (buka = null)}>
    <p>
      Semua catatan {nama} dihapus dari perangkat ini. Toko di perangkat lain nggak berubah.{menunggu
        ? ` ${angka(menunggu)} catatan yang belum terkirim ikut hilang.`
        : ''}
    </p>
  </Yakin>
{/if}

<style>
  main {
    display: grid;
    align-content: center;
    gap: 14px;
    height: 100%;
    max-width: 480px;
    margin: 0 auto;
    padding: var(--tepi);
    overflow-y: auto;
  }
  h1 {
    font: 780 2.25rem / 1.05 var(--lebar);
    font-stretch: 92%;
    text-wrap: balance;
  }
  p {
    font-size: 1rem;
    line-height: 1.45;
  }
  .tunggu {
    font-weight: 600;
  }
  .tombol {
    display: grid;
    gap: 10px;
    margin-top: 10px;
  }
</style>
