<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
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
    if (!/^\d{13}$/.test(kode)) return 'Label timbangan selalu 13 angka.'
    if (!kode.startsWith(isi.awalan)) return `Label ini diawali ${kode.slice(0, 2)}. Ganti angka awalnya di atas.`
    const l = data.indeks.timbangan(kode, isi)
    if (!l) return `Kode barangnya ${kode.slice(2, 7)}. Tulis angka itu sebagai barcode di barangnya.`
    return `${l.barang.nama}, ${l.berat ? `${jumlah(l.berat)} ${l.barang.satuan}` : rp(l.harga!)}`
  })
  async function simpan() {
    if (!/^2\d$/.test(isi.awalan)) throw new Error('Angka awalnya dua angka dan mulai dari 2, misalnya 20.')
    await aturSetelan({ timbangan: { ...isi } })
  }
</script>

<Isi bagian="timbangan" {isi} {asal} {simpan}>
  <p class="redup">Hanya untuk timbangan yang mencetak label barcode sendiri. Labelnya cukup discan di kasir, berat dan harganya terisi.</p>
  <Isian label="Dua angka awal labelnya" bind:nilai={isi.awalan} maks={2} contoh="20" ket="Terlihat di bawah garis barcodenya." />
  <Segmen
    label="Isi labelnya"
    pilihan={[{ id: 'berat' as const, teks: 'Berat' }, { id: 'harga' as const, teks: 'Harga' }]}
    terpilih={isi.isi}
    onpilih={(i) => (isi.isi = i)}
  />
  <Isian label="Coba satu label" bind:nilai={coba} maks={13} contoh="Scan atau ketik angkanya" ket={hasil || undefined} />
</Isi>
