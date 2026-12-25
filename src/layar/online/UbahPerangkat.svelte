<script lang="ts">
  import { untrack } from 'svelte'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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
    if (!nama.trim()) throw new Error(t('Beri nama perangkatnya.', 'Name this device.'))
    await online.ubahPerangkat(p.id, nama, p.cabang)
    kasir.kabari(t('Tersimpan', 'Saved'))
    selesai(true)
  }
  async function cabut() {
    const { id, nama } = p
    await online.cabut(id)
    kasir.kabari(t(`${nama} sudah dikeluarkan`, `${nama} was removed`))
    mencabut = false
    selesai(true)
  }
</script>

<div class="isi">
  <dl>
    {#if cabang}<div><dt>{t('Cabang', 'Branch')}</dt><dd>{cabang}</dd></div>{/if}
    <div><dt>{t('Nomor struk', 'Receipt no.')}</dt><dd>{t(`berawalan ${p.huruf}`, `starts with ${p.huruf}`)}</dd></div>
    <div><dt>{t('Disambungkan', 'Connected')}</dt><dd>{tulisTanggal(tanggal(p.dibuat), true)}</dd></div>
    <div><dt>{t('Terakhir aktif', 'Last active')}</dt><dd>{p.tersambung ? t('sekarang', 'now') : kapan(tanggal(p.terakhir), tanggal(data.kini()))}</dd></div>
  </dl>
  {#if cabang}
    <p class="redup catatan">
      {sini ? t('Cabangnya diganti di Pengaturan, Cabang.', 'Change the branch in Settings, Branches.') : t('Cabangnya diganti di perangkat itu sendiri, di Pengaturan, Cabang.', 'Change the branch on that device, in Settings, Branches.')}
    </p>
  {/if}
  <Formulir tombol={t('Simpan nama', 'Save name')} nonaktif={nama.trim() === p.nama} {simpan}>
    <Isian label={t('Nama perangkat', 'Device name')} bind:nilai={nama} maks={40} />
  </Formulir>
  {#if !sini}
    <div class="akhir">
      <Tombol ragam="bahaya" onklik={() => (mencabut = true)}>{t('Keluarkan perangkat ini', 'Remove this device')}</Tombol>
      <p class="redup">{t('Buat HP yang hilang, rusak, atau nggak dipakai lagi.', "For phones that are lost, broken, or no longer used.")}</p>
    </div>
  {/if}
</div>

{#if mencabut}
  <Yakin judul={t(`Keluarkan ${p.nama}?`, `Remove ${p.nama}?`)} tombol={t('Keluarkan', 'Remove')} jalankan={cabut} tutup={() => (mencabut = false)}>
    <p>{t(`${p.nama} langsung terputus dan nggak bisa buka toko ini lagi, kecuali kamu sambungkan ulang.`, `${p.nama} loses access right away and can't open this shop again unless you reconnect it.`)}</p>
    {#if !p.tersambung}<p>{t('Perangkat ini lagi nggak tersambung. Transaksi di sana yang belum dikirim nggak akan masuk.', "This device isn't connected right now. Unsent sales on it won't sync.")}</p>{/if}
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
