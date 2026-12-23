<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { daftarPetugas } from '../../aplikasi/kasir.svelte.ts'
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
    if (isi.jenis === 'persen' && nilai > 10_000) throw new Error('Persen paling besar 100.')
    await aturSetelan({ komisi: { jenis: isi.jenis, nilai } })
  }
</script>

<Isi bagian="komisi" {isi} {asal} {simpan}>
  <p class="redup">Dipakai untuk semua jasa. Jasa atau barang tertentu bisa punya komisi sendiri di isiannya masing-masing.</p>
  <Segmen
    label="Cara menghitung"
    pilihan={[{ id: 'persen' as const, teks: 'Persen harga' }, { id: 'rupiah' as const, teks: 'Rupiah per jasa' }]}
    terpilih={isi.jenis}
    onpilih={(j) => ((isi.jenis = j), (isi.nilai = undefined))}
  />
  {#if isi.jenis === 'persen'}<Isian label="Komisi" jenis="jumlah" akhiran="%" bind:nilai={isi.nilai} contoh="30" />
  {:else}<Isian label="Komisi" jenis="uang" bind:nilai={isi.nilai} contoh="10.000" />{/if}
  <p class="angka">{nilai ? `Jasa seharga ${rp(50_000)} memberi petugasnya ${rp(isi.jenis === 'persen' ? (50_000 * nilai) / 10_000 : nilai)}.` : 'Kosong berarti tanpa komisi.'}</p>
  <div>
    <p class="redup">{petugas.length ? `Yang bisa dipilih: ${petugas.map((p) => p.nama).join(', ')}.` : 'Belum ada karyawan yang bisa dipilih.'}</p>
    <Tombol ikon="user-plus" onklik={() => bukaPengaturan('pengguna')}>Atur karyawan</Tombol>
  </div>
</Isi>
