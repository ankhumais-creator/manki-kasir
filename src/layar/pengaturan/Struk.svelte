<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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
    const barang: Barang[] = ada.length ? ada : [{ id: '', nama: t('Barang contoh', 'Sample item'), harga: 12_500, satuan: 'pcs', kategori: '', warna: 'batu', lacak: false }]
    const { pajak, layanan, bulat } = data.setelan
    const { subtotal: _, potonganStruk: __, ...h } = hitung(
      barang.map((b, i) => ({ kunci: b.id, barang: b, jumlah: b.timbang ? 1250 : 1000 * (i + 1), pilihan: [], tambah: 0 })),
      { pajak, layanan, bulat, member: false, tunai: true, modal: () => 0 },
    )
    const kini = data.kini()
    return buat(
      'jual',
      { nomor: t('CONTOH', 'SAMPLE'), ...h, ...(pajak.cara === 'termasuk' && { pajakTermasuk: true }), bayar: [{ metode: 'tunai', nilai: h.total }], diterima: Math.ceil(h.total / 50_000) * 50_000 },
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

<Printer judul={t('Printer di perangkat ini', 'Printer on this device')} printer={perangkat.printer} atur={(p) => perangkat.aturPrinter(p!)} {baris} />

{#if data.saya && boleh(data.saya.peran, 'pengaturan')}
  <section>
    <h3>{t('Tulisan di struk', 'Receipt text')}</h3>
    <Isi bagian="struk" {isi} {asal} {simpan}>
      <Isian label={t('Di bawah nama toko', 'Under the shop name')} bind:nilai={isi.kepala} baris={2} maks={160} contoh={t('Buka tiap hari, 07.00 sampai 21.00', 'Open daily, 7:00 AM to 9:00 PM')} />
      <Isian label={t('Di akhir struk', 'At the bottom')} bind:nilai={isi.kaki} baris={2} maks={200} contoh={t('Terima kasih', 'Thank you')} />
      <div class="kertas"><Struk {baris} label={t('Contoh struk', 'Sample receipt')} /></div>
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
