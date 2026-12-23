<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { online, SANDI_TERPENDEK } from '../../aplikasi/online.svelte.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Formulir from '../pengaturan/Formulir.svelte'
  import { tampilkanKode } from './pulih.ts'
  import Sandi from './Sandi.svelte'

  /** Toko yang masih hanya ada di perangkat ini: untungnya kalau online, lalu akunnya. */
  let { gabung }: { gabung: () => void } = $props()

  const UNTUNG = [
    ['Pakai beberapa HP', 'Kamu dan kasirmu memakai barang, stok, dan catatan yang sama.'],
    ['Lihat penjualan dari rumah', 'Buka Manki di HP-mu, angkanya ikut berjalan.'],
    ['Data selamat', 'HP hilang atau rusak? Masuk dari perangkat lain, tokomu kembali utuh.'],
  ]
  let isi = $state({ login: '', sandi: '', langganan: '' })
  async function daftar() {
    if (!isi.langganan.trim()) throw new Error('Isi kode langganannya.')
    tampilkanKode(await online.daftar(isi))
  }
</script>

<h3>{data.setelan.nama} baru ada di perangkat ini</h3>
<dl>
  {#each UNTUNG as [nama, ket] (nama)}<div><dt>{nama}</dt><dd class="redup">{ket}</dd></div>{/each}
</dl>
<p class="redup">Tanpa internet tetap bisa jualan. Catatannya menyusul begitu tersambung.</p>
<p class="langganan">Mode online berlangganan karena memakai server. Tanya harga dan minta kodenya ke <b>support@kodokapp.com</b>. Dipakai di satu perangkat saja, Manki tetap gratis.</p>

<div class="akun">
  <Formulir tombol="Jadikan online" menunggu="Membuat akun" simpan={daftar}>
    <Isian label="Nomor HP atau email" bind:nilai={isi.login} maks={200} contoh="0812 3456 7890" ket="Untuk masuk dari perangkat lain." />
    <Sandi bind:nilai={isi.sandi} ket="Paling sedikit {SANDI_TERPENDEK} huruf atau angka." />
    <Isian label="Kode langganan" bind:nilai={isi.langganan} maks={40} ket="Satu kode untuk satu toko. Dikirim lewat email setelah kamu berlangganan." />
  </Formulir>
</div>

<div class="punya">
  <p>Tokomu sudah online di perangkat lain?</p>
  <Tombol ikon="device-mobile" onklik={gabung}>Sambungkan perangkat ini</Tombol>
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
