<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { online, SANDI_TERPENDEK } from '../../aplikasi/online.svelte.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Formulir from '../pengaturan/Formulir.svelte'
  import { tampilkanKode } from './pulih.ts'
  import Sandi from './Sandi.svelte'
  import { t } from '../../inti/bahasa.ts'

  /** Toko yang masih hanya ada di perangkat ini: untungnya kalau online, lalu akunnya. */
  let { gabung }: { gabung: () => void } = $props()

  const UNTUNG = [
    [t('Pakai beberapa HP', 'Use multiple phones'), t('Kamu dan kasirmu pakai barang, stok, dan catatan yang sama.', 'You and your cashiers share the same items, stock, and records.')],
    [t('Lihat penjualan dari rumah', 'Check sales from home'), t('Buka Manki di HP-mu, angkanya ikut jalan.', 'Open Manki on your phone and watch the numbers update.')],
    [t('Data aman', 'Your data stays safe'), t('HP hilang atau rusak? Masuk dari perangkat lain, tokomu kembali utuh.', 'Lost or broken phone? Sign in on another device and your whole shop is back.')],
  ]
  let isi = $state({ login: '', sandi: '', langganan: '' })
  async function daftar() {
    if (!isi.langganan.trim()) throw new Error(t('Isi kode langganannya.', 'Enter the subscription code.'))
    tampilkanKode(await online.daftar(isi))
  }
</script>

<h3>{t(`${data.setelan.nama} baru ada di perangkat ini`, `${data.setelan.nama} is only on this device`)}</h3>
<dl>
  {#each UNTUNG as [nama, ket] (nama)}<div><dt>{nama}</dt><dd class="redup">{ket}</dd></div>{/each}
</dl>
<p class="redup">{t('Tanpa internet tetap bisa jualan. Catatannya menyusul begitu tersambung.', "You can keep selling offline. Records catch up once you're connected.")}</p>
<p class="langganan">
  {t('Mode online langganan karena pakai server. Tanya harga dan minta kodenya ke', 'Online mode is a subscription because it runs on a server. Ask for the price and a code at')}
  <b>support@kodokapp.com</b>. {t('Dipakai di satu perangkat aja, Manki tetap gratis.', 'On just one device, Manki stays free.')}
</p>

<div class="akun">
  <Formulir tombol={t('Jadikan online', 'Go online')} menunggu={t('Bikin akun', 'Creating account')} simpan={daftar}>
    <Isian label={t('Nomor HP atau email', 'Phone number or email')} bind:nilai={isi.login} maks={200} contoh="0812 3456 7890" ket={t('Buat masuk dari perangkat lain.', 'For signing in from other devices.')} />
    <Sandi bind:nilai={isi.sandi} ket={t(`Paling sedikit ${SANDI_TERPENDEK} huruf atau angka.`, `At least ${SANDI_TERPENDEK} letters or numbers.`)} />
    <Isian label={t('Kode langganan', 'Subscription code')} bind:nilai={isi.langganan} maks={40} ket={t('Satu kode buat satu toko. Dikirim lewat email setelah kamu langganan.', 'One code per shop. Emailed to you after you subscribe.')} />
  </Formulir>
</div>

<div class="punya">
  <p>{t('Tokomu sudah online di perangkat lain?', 'Is your shop already online on another device?')}</p>
  <Tombol ikon="device-mobile" onklik={gabung}>{t('Sambungkan perangkat ini', 'Connect this device')}</Tombol>
</div>

<style>
  h3 {
    font: 780 1.5rem / 1.1 var(--lebar);
    font-stretch: 88%;
    overflow-wrap: anywhere;
  }
  dl {
    display: grid;
    gap: 12px;
    margin: 16px 0 14px;
  }
  dt {
    font-size: 1rem;
    font-weight: 650;
  }
  dd,
  p {
    line-height: 1.4;
  }
  .langganan {
    margin-top: 12px;
    user-select: text;
  }
  .akun {
    margin-top: 24px;
  }
  .punya {
    display: grid;
    gap: 8px;
    justify-items: start;
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--garis);
  }
</style>
