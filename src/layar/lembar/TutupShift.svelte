<script lang="ts">
  import { cetakShift, tutupShift } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { boleh } from '../../inti/izin.ts'
  import type { Shift } from '../../inti/jenis.ts'
  import { angka, PECAHAN, rp } from '../../inti/uang.ts'
  import Kata from '../../komponen/Kata.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Pas from '../../komponen/Pas.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Kerja } from './kerja.svelte.ts'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /** Kasir menghitung laci tanpa melihat angka menurut catatan; selisihnya baru muncul sesudah shift tertutup. */
  const melihat = boleh(data.saya!.peran, 'laci')
  const kerja = new Kerja()

  let cara = $state<'total' | 'lembar'>('total')
  const total = new Ketikan()
  const lembar = PECAHAN.map(() => new Ketikan('', 0, () => 99_999))
  let pilih = $state(0)
  const terhitung = $derived(PECAHAN.reduce((t, p, i) => t + p.nilai * lembar[i].nilai, 0))
  const hitung = $derived(cara === 'total' ? total.nilai : terhitung)
  const terisi = $derived(cara === 'total' ? !!total.teks : lembar.some((l) => l.teks))

  let shift = $state.raw<Shift | null>(null)
  const selisih = $derived(shift?.tutup ? shift.tutup.hitung - shift.tutup.sistem : 0)

  const tutup = () => (kasir.lembar = null)
  const selesai = () => {
    if (!terisi) return
    void kerja.jalankan(async () => {
      shift = await tutupShift(hitung)
    })
  }
  const ketik = (t: string) => {
    if (!shift) (cara === 'total' ? total : lembar[pilih]).ketik(t)
  }
  function enter() {
    if (shift) tutup()
    else if (cara === 'lembar' && pilih < PECAHAN.length - 1) pilih++
    else selesai()
  }
</script>

<Lembar judul={shift ? 'Shift ditutup' : 'Tutup shift'} {tutup} tekan={papanKetik(ketik, enter)}>
  {#if shift}
    <div class={{ cocok: melihat && !selisih, beda: melihat && selisih }}>
      <Hasil teks={!melihat ? rp(shift.tutup!.hitung) : !selisih ? 'Cocok' : `${selisih < 0 ? 'Kurang' : 'Lebih'} ${rp(Math.abs(selisih))}`}>
        {#if melihat}Dihitung {rp(shift.tutup!.hitung)}, seharusnya {rp(shift.tutup!.sistem)}.
        {:else}<span class="redup">Uang yang kamu hitung sudah dicatat. Pemilik bisa melihat hasilnya.</span>{/if}
      </Hasil>
    </div>
  {:else}
    <Kata
      pilihan={[
        { id: 'total', teks: 'Ketik jumlah' },
        { id: 'lembar', teks: 'Per lembar' },
      ]}
      nilai={cara}
      onpilih={(c) => (cara = c)}
      label="Cara menghitung"
      peran="pilihan"
    />
    <Hasil teks={rp(hitung)} samar={!hitung}>
      {#if cara === 'total'}<span class="redup">Hitung semua uang di laci, lalu ketik jumlahnya.</span>
      {:else if !terisi}<span class="redup">Ketuk uangnya, lalu ketik ada berapa.</span>{/if}
    </Hasil>
    {#if cara === 'lembar'}
      <div class="uang">
        {#each PECAHAN as p, i (p.nilai)}
          <button type="button" class="k-{p.warna}" aria-pressed={i === pilih} onclick={() => (pilih = i)}>
            <Pas teks={angka(p.nilai)} maks={0.3} />
            <span class="angka">{lembar[i].teks ? `${lembar[i].teks} ${p.koin ? 'keping' : 'lembar'}` : p.koin ? 'koin' : ''}</span>
          </button>
        {/each}
      </div>
    {/if}
    <PapanAngka onketik={ketik} />
    {#if kasir.ditahan.length}<p class="redup tahan">{kasir.ditahan.length} transaksi masih ditahan, dan tetap bisa dilanjutkan di shift berikutnya.</p>{/if}
  {/if}
  {#snippet kaki()}
    <div class="kaki">
      {#if !shift}
        <Tombol ragam="aksi" besar nonaktif={!terisi || kerja.sibuk} onklik={selesai}>Tutup shift</Tombol>
      {:else}
        {#if melihat}<Tombol ikon="printer" onklik={() => void kerja.jalankan(() => cetakShift(shift!))}>Cetak laporan shift</Tombol>{/if}
        <Tombol ragam="aksi" besar pintas="Enter" onklik={tutup}>Selesai</Tombol>
      {/if}
    </div>
  {/snippet}
</Lembar>

<style>
  .cocok :global(.pas) {
    color: var(--baik);
  }
  .beda :global(.pas) {
    color: var(--bahaya);
  }
  .uang {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--sela);
    margin-bottom: 10px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .uang button {
    display: grid;
    align-content: space-between;
    min-height: 48px;
    padding: 6px 9px 5px;
    background: var(--b);
    color: var(--t);
  }
  .uang button[aria-pressed='true'] {
    box-shadow: inset 0 0 0 4px var(--tinta);
  }
  .uang button:focus-visible {
    outline-offset: -4px;
    outline-color: currentColor;
  }
  .uang span {
    font-size: var(--h-catatan);
    font-weight: 650;
    line-height: 1.2;
    min-height: 1.2em;
  }
  .tahan {
    margin-top: var(--j3);
  }
  .kaki {
    display: grid;
    gap: 10px;
  }
</style>
