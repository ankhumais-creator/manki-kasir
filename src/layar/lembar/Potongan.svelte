<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { boleh } from '../../inti/izin.ts'
  import type { Potongan } from '../../inti/jenis.ts'
  import { angka, jumlah, nilaiPotongan, persen, rp } from '../../inti/uang.ts'
  import Kata from '../../komponen/Kata.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /** Satu baris kalau `kunci` diisi, selain itu seluruh struk. */
  let { kunci }: { kunci?: string } = $props()
  // svelte-ignore state_referenced_locally
  const baris = kunci ? kasir.barisnya(kunci) : undefined
  const h = baris && kasir.hitungan.baris[kasir.keranjang.indexOf(baris)]
  const dari = h ? h.kotor : kasir.hitungan.subtotal
  const ada = baris ? baris.potongan : kasir.potongan

  let jenis = $state<Potongan['jenis']>(ada?.jenis ?? 'persen')
  const isian = {
    persen: new Ketikan(ada?.jenis === 'persen' ? jumlah(ada.nilai * 10) : '', 2, () => 100),
    rupiah: new Ketikan(ada?.jenis === 'rupiah' ? String(ada.nilai) : '', 0, () => dari),
  }
  const ketikan = $derived(isian[jenis])
  const potongan = $derived<Potongan>({ jenis, nilai: jenis === 'persen' ? Math.round(ketikan.nilai * 100) : ketikan.nilai })
  const nilai = $derived(nilaiPotongan(dari, potongan))
  const batas = data.setelan.batasPotongan
  const lewat = $derived(nilai > persen(dari, batas) && !boleh(data.saya!.peran, 'potongan'))

  const tutup = () => (kasir.lembar = null)
  async function pasang(p?: Potongan) {
    if (await kasir.potong(kunci, p)) tutup()
  }
  const ketik = (t: string) => ketikan.ketik(t)
</script>

<Lembar
  judul={h ? `Diskon ${h.nama}` : 'Diskon struk'}
  {tutup}
  tekan={papanKetik(ketik, () => void (potongan.nilai ? pasang(potongan) : ada && pasang()))}
>
  <Kata
    pilihan={[
      { id: 'persen', teks: 'Persen' },
      { id: 'rupiah', teks: 'Rupiah' },
    ]}
    nilai={jenis}
    onpilih={(j) => (jenis = j)}
    label="Jenis diskon"
    peran="pilihan"
  />
  <Hasil teks={jenis === 'persen' ? `${ketikan.teks || 0}%` : rp(ketikan.nilai)} samar={!potongan.nilai}>
    {rp(dari)} jadi {rp(dari - nilai)}
    {#if lewat}<br /><span class="redup">Di atas {jumlah(batas * 10)}% perlu PIN atasan.</span>{/if}
  </Hasil>
  <div class="cepat">
    <Segmen
      label="Diskon yang sering"
      pilihan={(jenis === 'persen' ? [5, 10, 15, 20, 50] : [500, 1000, 2000, 5000]).map((n) => ({
        id: n,
        teks: jenis === 'persen' ? `${n}%` : angka(n),
      }))}
      terpilih={ketikan.nilai}
      onpilih={(n) => ketikan.isi(String(jenis === 'persen' ? n : Math.min(n, dari)))}
    />
    <PapanAngka onketik={ketik} koma={jenis === 'persen'} />
  </div>
  {#snippet kaki()}
    <div class="kaki">
      {#if ada}<Tombol onklik={() => void pasang()}>Hapus diskon</Tombol>{/if}
      <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!potongan.nilai} onklik={() => void pasang(potongan)}>Pasang diskon</Tombol>
    </div>
  {/snippet}
</Lembar>

<style>
  .cepat,
  .kaki {
    display: grid;
    gap: 10px;
  }
</style>
