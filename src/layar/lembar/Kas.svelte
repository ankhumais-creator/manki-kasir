<script lang="ts">
  import { catatKas } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { boleh } from '../../inti/izin.ts'
  import type { IdKas } from '../../inti/modul.ts'
  import { rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Kata from '../../komponen/Kata.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Kerja } from './kerja.svelte.ts'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /**
   * Uang di luar penjualan. Keperluannya wajib dan menentukan kategori kasnya: dari situ laporan tahu mana yang biaya,
   * dan mana yang hanya berpindah tempat (diambil pemilik, tambah modal) tanpa menyentuh laba.
   * Namanya dipendekkan dari KATEGORI_KAS supaya semua terlihat sekaligus di HP; yang tersering lebih dulu.
   */
  const MASUK = { receh: t('Uang kembalian', 'Change float'), modal: t('Tambah modal', 'Add capital'), pendapatan: t('Pendapatan lain', 'Other income') } satisfies Partial<Record<IdKas, string>>
  const KELUAR: Record<Exclude<IdKas, keyof typeof MASUK>, string> = {
    belanja: t('Belanja barang', 'Buy stock'), keperluan: t('Keperluan toko', 'Shop supplies'), kirim: t('Bensin, ongkir', 'Fuel, delivery'),
    prive: t('Diambil pemilik', 'Owner draw'), setor: t('Setor ke bank', 'Bank deposit'), sewa: t('Sewa tempat', 'Rent'),
    listrik: t('Listrik, air', 'Power, water'), gaji: t('Gaji', 'Wages'), perbaikan: t('Perbaikan', 'Repairs'),
    lain: t('Lainnya', 'Other'),
  }
  let arah = $state<'keluar' | 'masuk'>('keluar')
  let untuk = $state<IdKas | null>(null)
  let lain = $state('')
  /** Uang rekening tidak lewat laci. Hanya yang memegang rekening tokonya yang mencatatnya. */
  const punyaRekening = boleh(data.saya!.peran, 'laci')
  let rekening = $state(false)
  const pastiLaci = $derived(untuk === 'setor' || untuk === 'receh')
  const lewatRekening = $derived(rekening && !pastiLaci)
  const isian = new Ketikan()
  const kerja = new Kerja()
  const pilihan = $derived(Object.entries(arah === 'keluar' ? KELUAR : MASUK).map(([id, teks]) => ({ id: id as IdKas, teks })))
  /** Namanya belum menjelaskan apa-apa, jadi keperluannya ditulis sendiri. */
  const bebas = $derived(untuk === 'lain' || untuk === 'pendapatan')
  const tulisan = $derived(bebas ? lain.trim() : (pilihan.find((p) => p.id === untuk)?.teks ?? ''))

  const tutup = () => (kasir.lembar = null)
  const simpan = () => {
    if (!isian.nilai || !tulisan) return
    void kerja.jalankan(async () => {
      await catatKas(arah === 'keluar' ? -isian.nilai : isian.nilai, tulisan, untuk!, lewatRekening ? 'transfer' : undefined)
      tutup()
      kasir.kabari(t(`Kas ${arah} ${rp(isian.nilai)}${lewatRekening ? ' lewat rekening' : ''} dicatat`, `Cash ${arah === 'keluar' ? 'out' : 'in'} ${rp(isian.nilai)}${lewatRekening ? ' via bank' : ''} logged`))
    })
  }
</script>

<Lembar judul={lewatRekening ? t('Uang rekening', 'Bank account') : t('Uang laci', 'Cash drawer')} {tutup} tekan={papanKetik(isian.ketik, simpan)}>
  <div class="arah">
    <Kata
      pilihan={[
        { id: 'keluar', teks: t('Keluar', 'Out') },
        { id: 'masuk', teks: t('Masuk', 'In') },
      ]}
      nilai={arah}
      onpilih={(a) => ((arah = a), (untuk = null))}
      label={t('Arah uang', 'Direction')}
      peran="pilihan"
    />
    {#if punyaRekening}
      <button type="button" aria-pressed={lewatRekening} disabled={pastiLaci} onclick={() => (rekening = !rekening)}>{t('Lewat rekening', 'Via bank')}</button>
    {/if}
  </div>
  <Hasil teks={rp(isian.nilai)} samar={!isian.nilai} />
  <div class="cepat">
    <!-- Isian "Lainnya" menempati tempat tombolnya, supaya papan angka tidak terdorong keluar layar. -->
    <Segmen label={t('Buat apa', 'What for')} kolom={3} pilihan={untuk === 'lain' ? pilihan.slice(0, -1) : pilihan} terpilih={untuk} onpilih={(u) => (untuk = u)} />
    {#if bebas}
      <Isian label={t('Buat apa', 'What for')} tanpaLabel bind:nilai={lain} contoh={t('Tulis keperluannya', 'Enter what it’s for')} maks={60} fokus onenter={simpan} />
    {/if}
    <PapanAngka onketik={isian.ketik} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!isian.nilai || !tulisan || kerja.sibuk} onklik={simpan}>
      {isian.nilai && !tulisan
        ? bebas ? t('Tulis keperluannya', 'Enter what it’s for') : t('Pilih keperluannya', 'Pick what it’s for')
        : t(`Catat uang ${arah}`, `Log cash ${arah === 'keluar' ? 'out' : 'in'}`)}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  .arah {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .arah > button {
    flex: none;
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--sudut);
    background: var(--kertas);
    font-weight: 600;
  }
  .arah > button[aria-pressed='true'] {
    background: var(--tinta);
    color: var(--latar);
  }
  .arah > button:disabled {
    visibility: hidden;
  }
  .cepat {
    display: grid;
    gap: 10px;
  }
  .cepat :global(.segmen button:nth-child(3n + 1):last-child) {
    grid-column: span 3;
  }
  /* HP pendek: papan angka tetap terlihat utuh tanpa digulir. */
  @media (max-height: 780px) {
    .cepat {
      gap: 6px;
    }
    .cepat :global(button) {
      min-height: 44px;
    }
  }
</style>
