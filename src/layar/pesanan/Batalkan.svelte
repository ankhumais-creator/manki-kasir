<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { batalkanPesanan } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Metode, Pesanan } from '../../inti/jenis.ts'
  import { keadaanDapur } from '../../inti/pesanan.ts'
  import { rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { Kerja } from '../lembar/kerja.svelte.ts'

  let { p, tutup, selesai }: { p: Pesanan; tutup: () => void; selesai: () => void } = $props()
  const LAINNYA = t('Lainnya', 'Other')
  const ALASAN = [t('Pembeli batal', 'Buyer canceled'), t('Salah catat', 'Entry mistake'), t('Barang habis', 'Out of stock'), LAINNYA]
  const kerja = new Kerja()
  let alasan = $state('')
  let lain = $state('')
  let metode = $state<Metode>(data.setelan.metode[0] ?? 'tunai')
  const tulisan = $derived(alasan === LAINNYA ? lain.trim() : alasan)

  const simpan = () =>
    tulisan &&
    void kerja.jalankan(async () => {
      const judul = judulPesanan(p)
      if (!(await batalkanPesanan(p, tulisan, metode))) return
      selesai()
      kasir.kabari(t(`${judul} dibatalkan`, `${judul} canceled`))
    })
</script>

<Lembar judul={t(`Batalkan ${judulPesanan(p)}`, `Cancel ${judulPesanan(p)}`)} {tutup}>
  <p>
    {keadaanDapur(p)
      ? t('Dapur ikut dikabari biar nggak dibuat lagi.', 'Also tells the kitchen to stop making it.')
      : t('Pesanannya hilang dari daftar dan nggak dihitung sebagai penjualan.', "The order is removed from the list and doesn't count as a sale.")}
  </p>
  <section>
    <h3>{t('Alasannya', 'Reason')}</h3>
    <Segmen label={t('Alasan', 'Reason')} kolom={2} pilihan={ALASAN.map((t) => ({ id: t, teks: t }))} terpilih={alasan} onpilih={(t) => (alasan = t)} />
    {#if alasan === LAINNYA}<Isian label={t('Alasan', 'Reason')} tanpaLabel bind:nilai={lain} contoh={t('Tulis alasannya', 'Enter a reason')} maks={60} fokus onenter={simpan} />{/if}
  </section>
  {#if p.dp > 0}
    <section>
      <h3>{t(`Uang muka ${rp(p.dp)} dikembalikan lewat`, `Return the ${rp(p.dp)} deposit with`)}</h3>
      <Segmen label={t('Cara balikin', 'Refund method')} pilihan={data.setelan.metode.map((m) => ({ id: m, teks: NAMA_METODE[m] }))} terpilih={metode} onpilih={(m) => (metode = m)} />
    </section>
  {/if}
  {#snippet kaki()}
    <Tombol ragam="aksi" besar nonaktif={!tulisan || kerja.sibuk} onklik={simpan}>
      {!tulisan ? t('Pilih alasannya', 'Pick a reason') : p.dp > 0 ? t(`Batalkan, kembalikan ${rp(p.dp)}`, `Cancel, refund ${rp(p.dp)}`) : t('Batalkan pesanan', 'Cancel order')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  section {
    display: grid;
    gap: 10px;
    margin-top: var(--j5);
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
</style>
