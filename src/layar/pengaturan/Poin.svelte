<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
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
    return `Belanja ${rp(belanja)} dapat ${angka(dapat)} poin, senilai ${rp(dapat * nilai)}. Itu seperti potongan ${jumlah(Math.round((nilai / per) * 100_000))}%.`
  })
  async function simpan() {
    if (!isi.per || !isi.nilai) throw new Error('Isi keduanya, misalnya Rp10.000 dan Rp100.')
    if (isi.nilai * 2 > isi.per) throw new Error('Nilai satu poinnya terlalu besar: lebih dari setengah belanjanya.')
    await aturSetelan({ poin: { per: isi.per, nilai: isi.nilai } })
  }
</script>

<Isi bagian="poin" {isi} {asal} {simpan}>
  <p class="redup">Hanya untuk pelanggan yang ditandai Member. Poinnya terkumpul sendiri dan bisa dipakai saat membayar.</p>
  <Isian label="Satu poin untuk tiap belanja" jenis="uang" bind:nilai={isi.per} contoh="10.000" />
  <Isian label="Nilai satu poin" jenis="uang" bind:nilai={isi.nilai} contoh="100" />
  {#if contoh}<p class="angka" aria-live="polite">{contoh}</p>{/if}
</Isi>
