<script lang="ts">
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { sisaTagihan, terimaDp } from '../../aplikasi/usaha.ts'
  import type { Pesanan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import IsiUang from '../lembar/IsiUang.svelte'

  let { p, tutup }: { p: Pesanan; tutup: () => void } = $props()
  const sisa = $derived(sisaTagihan(p))
</script>

<IsiUang
  judul="Tambah uang muka"
  maks={sisa}
  awal="Tagihannya tinggal {rp(sisa)}."
  sesudah={(n) => (n ? `Sisa tagihan ${rp(n)}` : 'Tagihannya tertutup semua')}
  tombol="Terima"
  simpan={async (nilai, metode) => {
    await terimaDp(p, { metode, nilai })
    tutup()
    kasir.kabari(`Uang muka ${rp(nilai)} diterima`)
  }}
  {tutup}
/>
