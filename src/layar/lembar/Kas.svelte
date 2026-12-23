<script lang="ts">
  import { catatKas } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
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
  const MASUK = { receh: 'Uang kembalian', modal: 'Tambah modal', pendapatan: 'Pendapatan lain' } satisfies Partial<Record<IdKas, string>>
  const KELUAR: Record<Exclude<IdKas, keyof typeof MASUK>, string> = {
    belanja: 'Belanja barang', keperluan: 'Keperluan toko', kirim: 'Bensin, kirim',
    prive: 'Diambil pemilik', setor: 'Setor ke bank', sewa: 'Sewa tempat',
    listrik: 'Listrik, air', gaji: 'Gaji', perbaikan: 'Perbaikan',
    lain: 'Lainnya',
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
      kasir.kabari(`Kas ${arah} ${rp(isian.nilai)}${lewatRekening ? ' lewat rekening' : ''} dicatat`)
    })
  }
</script>

<Lembar judul={lewatRekening ? 'Uang rekening' : 'Uang laci'} {tutup} tekan={papanKetik(isian.ketik, simpan)}>
  <div class="arah">
    <Kata
      pilihan={[
        { id: 'keluar', teks: 'Keluar' },
        { id: 'masuk', teks: 'Masuk' },
      ]}
      nilai={arah}
      onpilih={(a) => ((arah = a), (untuk = null))}
      label="Arah uang"
      peran="pilihan"
    />
    {#if punyaRekening}
      <button type="button" aria-pressed={lewatRekening} disabled={pastiLaci} onclick={() => (rekening = !rekening)}>Lewat rekening</button>
    {/if}
  </div>
  <Hasil teks={rp(isian.nilai)} samar={!isian.nilai} />
  <div class="cepat">
    <!-- Isian "Lainnya" menempati tempat tombolnya, supaya papan angka tidak terdorong keluar layar. -->
    <Segmen label="Untuk apa" kolom={3} pilihan={untuk === 'lain' ? pilihan.slice(0, -1) : pilihan} terpilih={untuk} onpilih={(u) => (untuk = u)} />
    {#if bebas}
      <Isian label="Untuk apa" tanpaLabel bind:nilai={lain} contoh="Tulis keperluannya" maks={60} fokus onenter={simpan} />
    {/if}
    <PapanAngka onketik={isian.ketik} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!isian.nilai || !tulisan || kerja.sibuk} onklik={simpan}>
      {isian.nilai && !tulisan ? `${bebas ? 'Tulis' : 'Pilih'} keperluannya` : `Catat uang ${arah}`}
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
