<script lang="ts">
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { sisaTagihan, terimaDp } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Pesanan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import IsiUang from '../lembar/IsiUang.svelte'

  let { p, tutup }: { p: Pesanan; tutup: () => void } = $props()
  const sisa = $derived(sisaTagihan(p))
</script>

<IsiUang
  judul={t('Tambah uang muka', 'Add deposit')}
  maks={sisa}
  awal={t(`Tagihannya tinggal ${rp(sisa)}.`, `${rp(sisa)} left on the bill.`)}
  sesudah={(n) => (n ? t(`Sisa tagihan ${rp(n)}`, `Balance due ${rp(n)}`) : t('Tagihannya lunas', 'Bill fully covered'))}
  tombol={t('Terima', 'Take')}
  simpan={async (nilai, metode) => {
    await terimaDp(p, { metode, nilai })
    tutup()
    kasir.kabari(t(`Uang muka ${rp(nilai)} diterima`, `${rp(nilai)} deposit received`))
  }}
  {tutup}
/>
