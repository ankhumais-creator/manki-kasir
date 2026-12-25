<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { online } from '../../aplikasi/online.svelte.ts'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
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
  <h1>{t('Perangkat ini sudah dikeluarkan dari toko', 'This device was removed from the shop')}</h1>
  <p>{t(`Pemilik ${nama} mengeluarkan perangkat ini, jadi tokonya nggak bisa dibuka dari sini. Kalau ini keliru, minta kode baru ke pemiliknya.`, `The owner of ${nama} removed this device, so you can't open the shop here. If that's a mistake, ask the owner for a new code.`)}</p>
  {#if menunggu}
    <p class="tunggu">
      {t(
        `${angka(menunggu)} catatan di sini belum sempat dikirim. Kalau disambungkan lagi, catatannya menyusul.`,
        `${angka(menunggu)} ${menunggu === 1 ? "record here hasn't been" : "records here haven't been"} sent yet. Reconnect and ${menunggu === 1 ? "it'll" : "they'll"} catch up.`,
      )}
    </p>
  {/if}
  <div class="tombol">
    <Tombol ragam="aksi" besar onklik={() => (buka = 'gabung')}>{t('Sambungkan lagi', 'Reconnect')}</Tombol>
    <Tombol ragam="bahaya" onklik={() => (buka = 'buang')}>{t('Hapus isi toko dari perangkat ini', 'Delete shop from this device')}</Tombol>
  </div>
</main>

{#if buka === 'gabung'}<Gabung tutup={() => (buka = null)} />{/if}
{#if buka === 'buang'}
  <Yakin judul={t('Hapus isi toko dari sini?', 'Delete the shop from here?')} tombol={t('Hapus dari perangkat ini', 'Delete from this device')} jalankan={() => online.buangIsi()} tutup={() => (buka = null)}>
    <p>
      {t(`Semua catatan ${nama} dihapus dari perangkat ini. Toko di perangkat lain nggak berubah.`, `All records for ${nama} will be deleted from this device. The shop on other devices won't change.`)}{menunggu
        ? t(` ${angka(menunggu)} catatan yang belum dikirim ikut hilang.`, ` ${angka(menunggu)} unsent ${menunggu === 1 ? 'record' : 'records'} will be lost too.`)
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
