<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Metode } from '../../inti/jenis.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Kerja } from './kerja.svelte.ts'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /** Uang yang berpindah di luar jualan: bayar kasbon, uang muka, bayar utang ke pemasok. */
  let { judul, maks, awal, sesudah, tombol, simpan, tutup }: {
    judul: string
    /** Paling banyak segini, dan ditawarkan sebagai "Lunas". */
    maks: number
    /** Petunjuk selama angkanya kosong. */
    awal: string
    sesudah: (sisa: number) => string
    tombol: string
    simpan: (nilai: number, metode: Metode) => Promise<void>
    tutup: () => void
  } = $props()

  const isian = new Ketikan('', 0, () => maks)
  const kerja = new Kerja()
  let metode = $state<Metode>(data.setelan.metode[0] ?? 'tunai')
  const cepat = $derived([...[20_000, 50_000, 100_000, 200_000, 500_000].filter((n) => n < maks).slice(-3), maks])

  function kirim() {
    const { nilai } = isian
    if (!nilai) return
    if (metode === 'tunai' && data.punya('shift') && !data.shift) {
      kasir.lembar = { jenis: 'bukashift' }
      return kasir.kabari(t('Buka shift dulu, biar uangnya tercatat di laci', 'Open a shift first so the money is tracked in the drawer'))
    }
    void kerja.jalankan(() => simpan(nilai, metode))
  }
</script>

<Lembar {judul} {tutup} tekan={papanKetik(isian.ketik, kirim)}>
  <Hasil teks={rp(isian.nilai)} samar={!isian.nilai}>
    {#if isian.nilai}{sesudah(maks - isian.nilai)}{:else}<span class="redup">{awal}</span>{/if}
  </Hasil>
  <div class="isi">
    <Segmen
      label={t('Jumlah uangnya', 'Amount')}
      pilihan={cepat.map((n) => (n === maks ? { id: n, teks: t('Lunas', 'In full'), ket: rp(n) } : { id: n, teks: angka(n) }))}
      terpilih={isian.nilai}
      onpilih={(n) => isian.isi(String(n))}
    />
    <PapanAngka onketik={isian.ketik} />
    {#if data.setelan.metode.length > 1}
      <Segmen label={t('Cara bayar', 'Payment method')} pilihan={data.setelan.metode.map((m) => ({ id: m, teks: NAMA_METODE[m] }))} terpilih={metode} onpilih={(m) => (metode = m)} />
    {/if}
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!isian.nilai || kerja.sibuk} onklik={kirim}>
      {isian.nilai ? `${tombol} ${rp(isian.nilai)}` : t('Isi jumlahnya', 'Enter an amount')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  .isi {
    display: grid;
    gap: 10px;
  }
</style>
