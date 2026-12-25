<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { daftarPetugas } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Potongan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { bukaPengaturan } from './buka.svelte.ts'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()
  /** Persen tersimpan per seratus, sedangkan isian angka per seribu. */
  const asal = $derived.by((): { jenis: Potongan['jenis']; nilai?: number } => {
    const { jenis, nilai } = data.setelan.komisi
    return { jenis, nilai: nilai ? (jenis === 'persen' ? nilai * 10 : nilai) : undefined }
  })
  let isi = $state(untrack(() => awal ?? { ...asal }))
  const nilai = $derived(isi.jenis === 'persen' ? Math.round((isi.nilai ?? 0) / 10) : (isi.nilai ?? 0))
  const petugas = $derived(daftarPetugas())

  async function simpan() {
    if (isi.jenis === 'persen' && nilai > 10_000) throw new Error(t('Nggak bisa lebih dari 100%.', 'Can’t be more than 100%.'))
    await aturSetelan({ komisi: { jenis: isi.jenis, nilai } })
  }
</script>

<Isi bagian="komisi" {isi} {asal} {simpan}>
  <p class="redup">{t('Dipakai buat semua jasa. Jasa atau barang tertentu bisa diatur komisinya sendiri.', 'Used for all services. Any service or item can have its own commission.')}</p>
  <Segmen
    label={t('Cara menghitung', 'How to count')}
    pilihan={[{ id: 'persen' as const, teks: t('Persen dari harga', 'Percent of price') }, { id: 'rupiah' as const, teks: t('Rupiah per jasa', 'Rupiah per service') }]}
    terpilih={isi.jenis}
    onpilih={(j) => ((isi.jenis = j), (isi.nilai = undefined))}
  />
  {#if isi.jenis === 'persen'}<Isian label={t('Komisi', 'Commission')} jenis="jumlah" akhiran="%" bind:nilai={isi.nilai} contoh="30" />
  {:else}<Isian label={t('Komisi', 'Commission')} jenis="uang" bind:nilai={isi.nilai} contoh="10.000" />{/if}
  {const bagian = $derived(isi.jenis === 'persen' ? (50_000 * nilai) / 10_000 : nilai)}
  <p class="angka">{nilai ? t(`Dari jasa ${rp(50_000)}, petugasnya dapat ${rp(bagian)}.`, `A ${rp(50_000)} service pays the staff member ${rp(bagian)}.`) : t('Kosong berarti tanpa komisi.', 'Empty means no commission.')}</p>
  <div>
    <p class="redup">{petugas.length ? t(`Yang bisa dipilih: ${petugas.map((p) => p.nama).join(', ')}.`, `You can pick: ${petugas.map((p) => p.nama).join(', ')}.`) : t('Belum ada karyawan yang bisa dipilih.', 'No staff to pick yet.')}</p>
    <Tombol ikon="user-plus" onklik={() => bukaPengaturan('pengguna')}>{t('Atur karyawan', 'Manage staff')}</Tombol>
  </div>
</Isi>
