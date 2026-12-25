<script lang="ts">
  import { onMount } from 'svelte'
  import { bukaShift } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { semuaIsi } from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Kerja } from './kerja.svelte.ts'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  const isian = new Ketikan()
  const kerja = new Kerja()
  /** Uang yang dihitung saat shift terakhir ditutup, biasanya masih di laci yang sama. */
  let kemarin = $state(0)
  onMount(async () => {
    const tutup = [...(await semuaIsi('shift')).values()].filter((s) => s.cabang === data.lokal.cabang && s.tutup)
    kemarin = tutup.sort((a, b) => b.tutup!.waktu - a.tutup!.waktu)[0]?.tutup?.hitung ?? 0
  })

  const tutup = () => (kasir.lembar = null)
  const buka = () =>
    kerja.jalankan(async () => {
      await bukaShift(isian.nilai)
      tutup()
      // Shift diminta saat hendak menerima uang, jadi pembayarannya langsung dilanjutkan.
      if (kasir.layar === 'jual' && kasir.keranjang.length) kasir.bukaBayar()
      else kasir.kabari(t('Shift dibuka', 'Shift opened'))
    })
</script>

<Lembar judul={t('Buka shift', 'Open shift')} {tutup} tekan={papanKetik(isian.ketik, () => void buka())}>
  <p class="redup">{t('Hitung uang yang sudah ada di laci. Angka ini jadi patokan saat shift ditutup.', "Count the cash already in the drawer. Your closing count is checked against this.")}</p>
  <Hasil teks={rp(isian.nilai)} samar={!isian.nilai} />
  <div class="cepat">
    {#if kemarin}
      <Tombol onklik={() => isian.isi(String(kemarin))}>{t(`Sama seperti tutup shift terakhir, ${rp(kemarin)}`, `Same as last close, ${rp(kemarin)}`)}</Tombol>
    {/if}
    <Segmen
      label={t('Uang awal yang sering dipakai', 'Common starting amounts')}
      pilihan={[100_000, 200_000, 300_000, 500_000].map((n) => ({ id: n, teks: angka(n) }))}
      terpilih={isian.nilai}
      onpilih={(n) => isian.isi(String(n))}
    />
    <PapanAngka onketik={isian.ketik} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={kerja.sibuk} onklik={() => void buka()}>{isian.nilai ? t('Buka shift', 'Open shift') : t('Buka tanpa uang awal', 'Open with no cash')}</Tombol>
  {/snippet}
</Lembar>

<style>
  .cepat {
    display: grid;
    gap: 10px;
  }
</style>
