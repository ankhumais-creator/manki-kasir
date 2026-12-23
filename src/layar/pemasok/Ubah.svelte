<script module lang="ts">
  import type { Pemasok } from '../../inti/jenis.ts'
  export type IsianPemasok = Omit<Pemasok, 'id'>
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { simpanPemasok } from '../../aplikasi/usaha.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from '../pengaturan/Isi.svelte'

  let { id, awal, pulang, selesai }: {
    /** null untuk pemasok baru. */
    id: string | null
    awal?: IsianPemasok
    pulang: (id: string | null, sisa: IsianPemasok) => void
    selesai: (id: string) => void
  } = $props()

  /** Sesudah ditinggal, `id` sudah menunjuk pemasok lain. */
  const milik = untrack(() => id)
  const lama = $derived(data.pemasoknya(id ?? undefined))
  const asal = $derived<IsianPemasok>({ nama: lama?.nama ?? '', telepon: lama?.telepon ?? '', alamat: lama?.alamat ?? '', catatan: lama?.catatan ?? '' })
  let isi = $state<IsianPemasok>(untrack(() => awal ?? { ...asal }))

  /** Kolom kosong tidak disimpan. */
  const rapi = (x: IsianPemasok, nonaktif = lama?.nonaktif): IsianPemasok => ({
    nama: x.nama, telepon: x.telepon?.trim() || undefined, alamat: x.alamat?.trim() || undefined, catatan: x.catatan?.trim() || undefined, nonaktif,
  })
  const simpan = async () => selesai(await simpanPemasok(id, rapi(isi)))

  async function aturAktif(aktif: boolean) {
    const semula = rapi(asal)
    try {
      await simpanPemasok(milik, rapi(asal, !aktif || undefined))
      kasir.kabari(aktif ? `${semula.nama} aktif lagi` : `${semula.nama} disembunyikan dari daftar`, () => void simpanPemasok(milik, semula))
      selesai(milik!)
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<Isi bagian={(sisa) => pulang(milik, sisa)} {isi} {asal} {simpan}>
  <Isian label="Nama" bind:nilai={isi.nama} maks={60} fokus={!id} />
  <Isian label="Nomor WhatsApp" jenis="telepon" bind:nilai={isi.telepon} ket="Untuk mengirim daftar belanja." />
  <Isian label="Alamat" bind:nilai={isi.alamat} maks={160} baris={2} />
  <Isian label="Catatan" bind:nilai={isi.catatan} maks={200} baris={2} contoh="Kirim tiap Selasa, minimal 5 dus" />
  {#if lama}
    <div class="akhir">
      {#if lama.nonaktif}<Tombol onklik={() => aturAktif(true)}>Aktifkan lagi</Tombol>
      {:else}
        <Tombol ragam="bahaya" onklik={() => aturAktif(false)}>Nonaktifkan pemasok ini</Tombol>
        <p class="redup">Tidak muncul lagi di daftar. Riwayat dan utangnya tetap tersimpan.</p>
      {/if}
    </div>
  {/if}
</Isi>

<style>
  .akhir > :global(.bahaya) {
    margin-left: -10px;
  }
</style>
