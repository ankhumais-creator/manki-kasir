<script lang="ts">
  import { bayarKasbon } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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
    kasir.kabari(
      kini > 0
        ? t(`${rp(nilai)} diterima, sisa kasbon ${nama} ${rp(kini)}`, `${rp(nilai)} received, ${nama} still owes ${rp(kini)}`)
        : t(`Kasbon ${nama} lunas`, `${nama}'s tab is paid off`),
    )
  }
</script>

<IsiUang
  judul={t(`Bayar kasbon ${pelanggan.nama}`, `Pay ${pelanggan.nama}'s tab`)}
  maks={utang}
  awal={t(`Kasbonnya ${rp(utang)}. Boleh dibayar sebagian.`, `The tab is ${rp(utang)}. Partial payment is fine.`)}
  sesudah={(sisa) => (sisa ? t(`Sisa kasbon ${rp(sisa)}`, `Balance due ${rp(sisa)}`) : t('Kasbonnya lunas', 'Tab paid off'))}
  tombol={t('Terima', 'Take')}
  {simpan}
  {tutup}
/>
