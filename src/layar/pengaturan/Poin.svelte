<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { angka, jumlah, rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()
  const asal = $derived({ per: data.setelan.poin.per || undefined, nilai: data.setelan.poin.nilai || undefined })
  let isi = $state<{ per?: number; nilai?: number }>(untrack(() => awal ?? { ...asal }))

  const contoh = $derived.by(() => {
    const { per, nilai } = isi
    if (!per || !nilai) return ''
    const belanja = Math.max(100_000, per), dapat = Math.floor(belanja / per)
    const persen = jumlah(Math.round((nilai / per) * 100_000))
    return t(
      `Belanja ${rp(belanja)} dapat ${angka(dapat)} poin, senilai ${rp(dapat * nilai)}. Sama seperti potongan ${persen}%.`,
      `Spending ${rp(belanja)} earns ${angka(dapat)} ${dapat === 1 ? 'point' : 'points'}, worth ${rp(dapat * nilai)}. That's like ${persen}% off.`,
    )
  })
  async function simpan() {
    if (!isi.per || !isi.nilai) throw new Error(t('Isi keduanya, misalnya Rp10.000 dan Rp100.', 'Fill in both, like Rp10.000 and Rp100.'))
    if (isi.nilai * 2 > isi.per) throw new Error(t('Nilai satu poinnya terlalu besar: lebih dari setengah belanjanya.', 'One point is worth too much: over half the purchase.'))
    await aturSetelan({ poin: { per: isi.per, nilai: isi.nilai } })
  }
</script>

<Isi bagian="poin" {isi} {asal} {simpan}>
  <p class="redup">{t('Cuma buat pelanggan yang ditandai Member. Poinnya terkumpul sendiri dan bisa dipakai waktu bayar.', 'Only for customers marked as members. Points add up on their own and can be used at checkout.')}</p>
  <Isian label={t('Satu poin buat tiap belanja', 'One point for every')} jenis="uang" bind:nilai={isi.per} contoh="10.000" />
  <Isian label={t('Nilai satu poin', 'One point is worth')} jenis="uang" bind:nilai={isi.nilai} contoh="100" />
  {#if contoh}<p class="angka" aria-live="polite">{contoh}</p>{/if}
</Isi>
