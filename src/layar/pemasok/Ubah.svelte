<script module lang="ts">
  import type { Pemasok } from '../../inti/jenis.ts'
  export type IsianPemasok = Omit<Pemasok, 'id'>
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { simpanPemasok } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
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
      kasir.kabari(aktif ? t(`${semula.nama} aktif lagi`, `${semula.nama} is active again`) : t(`${semula.nama} disembunyikan dari daftar`, `${semula.nama} hidden from the list`), () => void simpanPemasok(milik, semula))
      selesai(milik!)
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<Isi bagian={(sisa) => pulang(milik, sisa)} {isi} {asal} {simpan}>
  <Isian label={t('Nama', 'Name')} bind:nilai={isi.nama} maks={60} fokus={!id} />
  <Isian label={t('Nomor WhatsApp', 'WhatsApp number')} jenis="telepon" bind:nilai={isi.telepon} ket={t('Buat kirim daftar belanja.', 'For sending order lists.')} />
  <Isian label={t('Alamat', 'Address')} bind:nilai={isi.alamat} maks={160} baris={2} />
  <Isian label={t('Catatan', 'Notes')} bind:nilai={isi.catatan} maks={200} baris={2} contoh={t('Kirim tiap Selasa, minimal 5 dus', 'Delivers Tuesdays, 5 box minimum')} />
  {#if lama}
    <div class="akhir">
      {#if lama.nonaktif}<Tombol onklik={() => aturAktif(true)}>{t('Aktifkan lagi', 'Reactivate')}</Tombol>
      {:else}
        <Tombol ragam="bahaya" onklik={() => aturAktif(false)}>{t('Nonaktifkan pemasok ini', 'Deactivate supplier')}</Tombol>
        <p class="redup">{t('Nggak muncul lagi di daftar. Riwayat dan utangnya tetap tersimpan.', 'Removes them from the list. History and debts are kept.')}</p>
      {/if}
    </div>
  {/if}
</Isi>

<style>
  .akhir > :global(.bahaya) {
    margin-left: -10px;
  }
</style>
