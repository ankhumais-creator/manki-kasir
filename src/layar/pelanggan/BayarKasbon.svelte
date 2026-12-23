<script lang="ts">
  import { bayarKasbon } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Metode, Pelanggan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import IsiUang from '../lembar/IsiUang.svelte'

  let { pelanggan, tutup }: { pelanggan: Pelanggan; tutup: () => void } = $props()
  const utang = $derived(data.saldo.get(pelanggan.id)?.utang ?? 0)

  async function simpan(nilai: number, metode: Metode) {
    const { id, nama } = pelanggan
    await bayarKasbon(id, nilai, metode)
    const kini = data.saldo.get(id)?.utang ?? 0
    tutup()
    kasir.kabari(kini > 0 ? `${rp(nilai)} diterima, sisa kasbon ${nama} ${rp(kini)}` : `Kasbon ${nama} lunas`)
  }
</script>

<IsiUang
  judul="Bayar kasbon {pelanggan.nama}"
  maks={utang}
  awal="Kasbonnya {rp(utang)}. Boleh dibayar sebagian."
  sesudah={(sisa) => (sisa ? `Sisa kasbon ${rp(sisa)}` : 'Kasbonnya lunas')}
  tombol="Terima"
  {simpan}
  {tutup}
/>
