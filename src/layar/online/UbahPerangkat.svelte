<script lang="ts">
  import { untrack } from 'svelte'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import { kapan, tanggal, tulisTanggal } from '../../inti/jam.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Formulir from '../pengaturan/Formulir.svelte'
  import Yakin from './Yakin.svelte'

  /** Satu perangkat di toko ini: namanya, dan mengeluarkannya. */
  let { perangkat: p, selesai }: { perangkat: PerangkatToko; selesai: (berubah: boolean) => void } = $props()

  let nama = $state(untrack(() => p.nama))
  let mencabut = $state(false)
  const sini = untrack(() => p.id === data.lokal.perangkat)
  const cabang = $derived(data.setelan.cabang.length > 1 ? daftarCabang().find((c) => c.id === p.cabang)?.nama : undefined)

  async function simpan() {
    if (!nama.trim()) throw new Error('Beri nama perangkatnya.')
    await online.ubahPerangkat(p.id, nama, p.cabang)
    kasir.kabari('Tersimpan')
    selesai(true)
  }
  async function cabut() {
    const { id, nama } = p
    await online.cabut(id)
    kasir.kabari(`${nama} sudah dikeluarkan`)
    mencabut = false
    selesai(true)
  }
</script>

<div class="isi">
  <dl>
    {#if cabang}<div><dt>Cabang</dt><dd>{cabang}</dd></div>{/if}
    <div><dt>Nomor struk</dt><dd>berawalan {p.huruf}</dd></div>
    <div><dt>Disambungkan</dt><dd>{tulisTanggal(tanggal(p.dibuat), true)}</dd></div>
    <div><dt>Terakhir aktif</dt><dd>{p.tersambung ? 'sekarang' : kapan(tanggal(p.terakhir), tanggal(data.kini()))}</dd></div>
  </dl>
  {#if cabang}<p class="redup catatan">Cabangnya diganti di {sini ? '' : 'perangkat itu sendiri, di '}Pengaturan, Cabang.</p>{/if}
  <Formulir tombol="Simpan nama" nonaktif={nama.trim() === p.nama} {simpan}>
    <Isian label="Nama perangkat" bind:nilai={nama} maks={40} />
  </Formulir>
  {#if !sini}
    <div class="akhir">
      <Tombol ragam="bahaya" onklik={() => (mencabut = true)}>Keluarkan perangkat ini</Tombol>
      <p class="redup">Untuk HP yang hilang, rusak, atau tidak dipakai lagi.</p>
    </div>
  {/if}
</div>

{#if mencabut}
  <Yakin judul="Keluarkan {p.nama}?" tombol="Keluarkan" jalankan={cabut} tutup={() => (mencabut = false)}>
    <p>{p.nama} langsung tertutup dan tidak bisa membuka toko ini lagi, kecuali kamu sambungkan ulang.</p>
    {#if !p.tersambung}<p>Perangkat ini sedang tidak tersambung. Transaksi di sana yang belum terkirim tidak akan masuk.</p>{/if}
  </Yakin>
{/if}

<style>
  .isi {
    display: grid;
    gap: 18px;
  }
  dl div {
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    gap: 12px;
    padding: 5px 0;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  p {
    line-height: 1.45;
  }
  .akhir > :global(.bahaya) {
    margin-left: -10px;
  }
</style>
