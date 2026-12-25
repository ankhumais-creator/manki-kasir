<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()
  const asal = $derived({ ...data.setelan.timbangan })
  let isi = $state(untrack(() => awal ?? { ...asal }))
  /** Label dari timbangannya discan di sini, supaya setelannya terbukti cocok. */
  let coba = $state('')
  const hasil = $derived.by(() => {
    const kode = coba.trim()
    if (!kode) return ''
    if (!/^\d{13}$/.test(kode)) return t('Label timbangan selalu 13 angka.', 'Scale labels always have 13 digits.')
    if (!kode.startsWith(isi.awalan)) return t(`Label ini diawali ${kode.slice(0, 2)}. Ganti angka awalnya di atas.`, `This label starts with ${kode.slice(0, 2)}. Change the leading digits above.`)
    const l = data.indeks.timbangan(kode, isi)
    if (!l) return t(`Kode barangnya ${kode.slice(2, 7)}. Isi angka itu di kolom barcode barangnya.`, `The item code is ${kode.slice(2, 7)}. Enter that number as the item's barcode.`)
    return `${l.barang.nama}, ${l.berat ? `${jumlah(l.berat)} ${l.barang.satuan}` : rp(l.harga!)}`
  })
  async function simpan() {
    if (!/^2\d$/.test(isi.awalan)) throw new Error(t('Pakai dua angka yang depannya 2, misalnya 20.', 'Use two digits starting with 2, like 20.'))
    await aturSetelan({ timbangan: { ...isi } })
  }
</script>

<Isi bagian="timbangan" {isi} {asal} {simpan}>
  <p class="redup">{t('Cuma buat timbangan yang cetak label barcode sendiri. Scan aja labelnya di kasir, berat dan harganya langsung terisi.', 'Only for scales that print their own barcode labels. Scan the label at checkout and the weight and price fill in.')}</p>
  <Isian label={t('Dua angka awal labelnya', 'First two digits of the label')} bind:nilai={isi.awalan} maks={2} contoh="20" ket={t('Terlihat di bawah garis barcodenya.', 'Printed under the barcode lines.')} />
  <Segmen
    label={t('Isi labelnya', 'What the label holds')}
    pilihan={[{ id: 'berat' as const, teks: t('Berat', 'Weight') }, { id: 'harga' as const, teks: t('Harga', 'Price') }]}
    terpilih={isi.isi}
    onpilih={(i) => (isi.isi = i)}
  />
  <Isian label={t('Coba satu label', 'Try a label')} bind:nilai={coba} maks={13} contoh={t('Scan atau ketik angkanya', 'Scan or type the number')} ket={hasil || undefined} />
</Isi>
