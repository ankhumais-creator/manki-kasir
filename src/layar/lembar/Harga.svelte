<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { angka, kali, rp, denganSatuan } from '../../inti/uang.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /** Barang tanpa harga tetap: servis, cetak, pulsa, ikan yang harganya ganti tiap hari. */
  let { id, varian, jumlah: banyak = 1000, pilihan = [], tambah = 0 }: {
    id: string
    varian?: string
    jumlah?: Seribu
    pilihan?: string[]
    tambah?: number
  } = $props()
  // svelte-ignore state_referenced_locally
  const barang = data.barangnya(id)!
  const isian = new Ketikan()

  const tutup = () => (kasir.lembar = null)
  function simpan() {
    if (!isian.nilai) return
    kasir.masukkan({ id, varian, jumlah: banyak, harga: isian.nilai, pilihan, tambah })
    kasir.cari = ''
    tutup()
  }
</script>

<Lembar judul={barang.nama} {tutup} tekan={papanKetik(isian.ketik, simpan)}>
  <Hasil teks={rp(isian.nilai)} samar={!isian.nilai}>
    {#if banyak === 1000}<span class="redup">{t(`Harga buat 1 ${barang.satuan}${tambah ? `, belum termasuk pilihan ${rp(tambah)}` : ''}`, `Price for 1 ${barang.satuan}${tambah ? `, not counting ${rp(tambah)} in options` : ''}`)}</span>
    {:else}<span class="redup">{t(`Harga per ${barang.satuan}.`, `Price per ${barang.satuan}.`)}</span> {t(`${denganSatuan(banyak, barang.satuan)} jadi ${rp(kali(isian.nilai + tambah, banyak))}`, `${denganSatuan(banyak, barang.satuan)} = ${rp(kali(isian.nilai + tambah, banyak))}`)}{/if}
  </Hasil>
  <div class="cepat">
    <Segmen
      label={t('Harga yang sering dipakai', 'Common prices')}
      pilihan={[5000, 10_000, 20_000, 50_000].map((n) => ({ id: n, teks: angka(n) }))}
      terpilih={isian.nilai}
      onpilih={(n) => isian.isi(String(n))}
    />
    <PapanAngka onketik={isian.ketik} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!isian.nilai} onklik={simpan}>{t('Masukkan', 'Add')}</Tombol>
  {/snippet}
</Lembar>

<style>
  .cepat {
    display: grid;
    gap: 10px;
  }
</style>
