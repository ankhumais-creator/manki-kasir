<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { batalkanPesanan } from '../../aplikasi/usaha.ts'
  import type { Metode, Pesanan } from '../../inti/jenis.ts'
  import { keadaanDapur } from '../../inti/pesanan.ts'
  import { rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { Kerja } from '../lembar/kerja.svelte.ts'

  let { p, tutup, selesai }: { p: Pesanan; tutup: () => void; selesai: () => void } = $props()
  const ALASAN = ['Pembeli batal', 'Salah catat', 'Barang habis', 'Lainnya']
  const kerja = new Kerja()
  let alasan = $state('')
  let lain = $state('')
  let metode = $state<Metode>(data.setelan.metode[0] ?? 'tunai')
  const tulisan = $derived(alasan === 'Lainnya' ? lain.trim() : alasan)

  const simpan = () =>
    tulisan &&
    void kerja.jalankan(async () => {
      const judul = judulPesanan(p)
      if (!(await batalkanPesanan(p, tulisan, metode))) return
      selesai()
      kasir.kabari(`${judul} dibatalkan`)
    })
</script>

<Lembar judul="Batalkan {judulPesanan(p)}" {tutup}>
  <p>{keadaanDapur(p) ? 'Dapur ikut diberi tahu supaya tidak dibuat lagi.' : 'Pesanannya hilang dari daftar dan tidak dihitung sebagai penjualan.'}</p>
  <section>
    <h3>Alasannya</h3>
    <Segmen label="Alasan" kolom={2} pilihan={ALASAN.map((t) => ({ id: t, teks: t }))} terpilih={alasan} onpilih={(t) => (alasan = t)} />
    {#if alasan === 'Lainnya'}<Isian label="Alasan" tanpaLabel bind:nilai={lain} contoh="Tulis alasannya" maks={60} fokus onenter={simpan} />{/if}
  </section>
  {#if p.dp > 0}
    <section>
      <h3>Uang muka {rp(p.dp)} dikembalikan lewat</h3>
      <Segmen label="Cara mengembalikan" pilihan={data.setelan.metode.map((m) => ({ id: m, teks: NAMA_METODE[m] }))} terpilih={metode} onpilih={(m) => (metode = m)} />
    </section>
  {/if}
  {#snippet kaki()}
    <Tombol ragam="aksi" besar nonaktif={!tulisan || kerja.sibuk} onklik={simpan}>
      {!tulisan ? 'Pilih alasannya' : p.dp > 0 ? `Batalkan, kembalikan ${rp(p.dp)}` : 'Batalkan pesanan'}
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
