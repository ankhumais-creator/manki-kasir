<script module lang="ts">
  import type { Pelanggan } from '../../inti/jenis.ts'
  export type IsianPelanggan = Omit<Pelanggan, 'id'>
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { simpanPelanggan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { boleh } from '../../inti/izin.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from '../pengaturan/Isi.svelte'

  let { id, awal, pulang, selesai }: {
    /** null untuk pelanggan baru. */
    id: string | null
    awal?: IsianPelanggan
    /** Membuka isian ini lagi dengan isi yang tadi ditinggal. */
    pulang: (id: string | null, sisa: IsianPelanggan) => void
    selesai: (id: string) => void
  } = $props()

  /** Sesudah ditinggal, `id` sudah menunjuk pelanggan lain. */
  const milik = untrack(() => id)
  const lama = $derived(data.pelanggannya(id ?? undefined))
  const asal = $derived.by((): IsianPelanggan => {
    const { id: _, ...isi } = lama ?? { id: '', nama: '' }
    return { nama: isi.nama, telepon: isi.telepon ?? '', alamat: isi.alamat ?? '', catatan: isi.catatan ?? '', member: !!isi.member, batasUtang: isi.batasUtang }
  })
  let isi = $state<IsianPelanggan>(untrack(() => awal ?? { ...asal }))
  const aturBatas = $derived(data.punya('kasbon') && !!data.saya && boleh(data.saya.peran, 'kasbon.lebih'))

  /** Kolom kosong tidak disimpan. */
  const rapi = (x: IsianPelanggan): IsianPelanggan => ({
    nama: x.nama,
    telepon: x.telepon?.trim() || undefined,
    alamat: x.alamat?.trim() || undefined,
    catatan: x.catatan?.trim() || undefined,
    member: x.member || undefined,
    batasUtang: x.batasUtang,
    nonaktif: lama?.nonaktif,
  })
  const simpan = async () => selesai(await simpanPelanggan(id, rapi(isi)))

  async function aturAktif(aktif: boolean) {
    const semula = rapi(asal)
    try {
      await simpanPelanggan(milik, { ...semula, nonaktif: !aktif || undefined })
      kasir.kabari(aktif ? `${semula.nama} aktif lagi` : `${semula.nama} disembunyikan dari daftar`, () => void simpanPelanggan(milik, semula))
      selesai(milik!)
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<Isi bagian={(sisa) => pulang(milik, sisa)} {isi} {asal} {simpan}>
  <Isian label="Nama" bind:nilai={isi.nama} maks={60} fokus={!id} />
  <Isian label="Nomor HP" jenis="telepon" bind:nilai={isi.telepon} ket="Untuk mengirim struk dan tagihan lewat WhatsApp." />
  <Isian label="Alamat" bind:nilai={isi.alamat} maks={160} baris={2} />
  <Isian label="Catatan" bind:nilai={isi.catatan} maks={200} baris={2} contoh="Istri Pak RT, biasa ambil gas" />
  {#if data.punya('member') || data.punya('poin') || isi.member}
    <Sakelar nama="Member" ket={data.punya('member') ? 'Mendapat harga member' : undefined} nyala={!!isi.member} onubah={(n) => (isi.member = n)} />
  {/if}
  {#if aturBatas}
    <Isian label="Batas kasbon" jenis="uang" bind:nilai={isi.batasUtang} contoh="Tanpa batas" ket="Di atas ini kasir perlu PIN atasan." />
  {/if}
  {#if lama}
    <div class="akhir">
      {#if lama.nonaktif}
        <Tombol onklik={() => aturAktif(true)}>Aktifkan lagi</Tombol>
      {:else}
        <Tombol ragam="bahaya" onklik={() => aturAktif(false)}>Nonaktifkan pelanggan ini</Tombol>
        <p class="redup">Tidak muncul lagi di daftar. Riwayat dan kasbonnya tetap tersimpan.</p>
      {/if}
    </div>
  {/if}
</Isi>

<style>
  /* Tombol berupa kata: hurufnya sejajar dengan kalimat di bawahnya. */
  .akhir > :global(.bahaya) {
    margin-left: -10px;
  }
</style>
