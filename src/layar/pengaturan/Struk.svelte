<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { buat } from '../../inti/dokumen.ts'
  import { hitung } from '../../inti/hitung.ts'
  import { boleh } from '../../inti/izin.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { susunStruk } from '../../inti/struk.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Struk from '../../komponen/Struk.svelte'
  import Isi from './Isi.svelte'
  import { perangkat } from './perangkat.svelte.ts'
  import Printer from './Printer.svelte'

  let { awal }: { awal?: typeof asal } = $props()

  const asal = $derived({ ...data.setelan.struk })
  let isi = $state(untrack(() => awal ?? { ...asal }))

  /** Struk percobaan dari barang tokonya sendiri. Tidak pernah disimpan. */
  const contoh = $derived.by(() => {
    const ada = data.urut.filter((b) => b.harga > 0).slice(0, 2)
    const barang: Barang[] = ada.length ? ada : [{ id: '', nama: 'Barang contoh', harga: 12_500, satuan: 'pcs', kategori: '', warna: 'batu', lacak: false }]
    const { pajak, layanan, bulat } = data.setelan
    const { subtotal: _, potonganStruk: __, ...h } = hitung(
      barang.map((b, i) => ({ kunci: b.id, barang: b, jumlah: b.timbang ? 1250 : 1000 * (i + 1), pilihan: [], tambah: 0 })),
      { pajak, layanan, bulat, member: false, tunai: true, modal: () => 0 },
    )
    const kini = data.kini()
    return buat(
      'jual',
      { nomor: 'CONTOH', ...h, ...(pajak.cara === 'termasuk' && { pajakTermasuk: true }), bayar: [{ metode: 'tunai', nilai: h.total }], diterima: Math.ceil(h.total / 50_000) * 50_000 },
      { capTerakhir: '', kini, hariMulai: 0, perangkat: '', pengguna: '', cabang: '' },
    )
  })
  const baris = $derived(susunStruk(contoh, { setelan: { ...data.setelan, struk: isi }, kasir: data.saya?.nama ?? '' }))

  const simpan = () => {
    isi.kepala = isi.kepala.trim()
    isi.kaki = isi.kaki.trim()
    return aturSetelan({ struk: $state.snapshot(isi) })
  }
</script>

<Printer judul="Printer di perangkat ini" printer={perangkat.printer} atur={(p) => perangkat.aturPrinter(p!)} {baris} />

{#if data.saya && boleh(data.saya.peran, 'pengaturan')}
  <section>
    <h3>Tulisan di struk</h3>
    <Isi bagian="struk" {isi} {asal} {simpan}>
      <Isian label="Di bawah nama toko" bind:nilai={isi.kepala} baris={2} maks={160} contoh="Buka tiap hari, 07.00 sampai 21.00" />
      <Isian label="Di akhir struk" bind:nilai={isi.kaki} baris={2} maks={200} contoh="Terima kasih" />
      <div class="kertas"><Struk {baris} label="Contoh struk" /></div>
    </Isi>
  </section>
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 28px;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  /* Selebar kertas struk, seperti yang akan diterima pembeli. */
  .kertas {
    width: min(100%, 304px);
    margin-inline: auto;
  }
</style>
