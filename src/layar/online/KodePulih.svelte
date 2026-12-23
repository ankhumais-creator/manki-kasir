<script lang="ts">
  import '../../komponen/ikon-kelola.ts'
  import { printer } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tanggal, tulisTanggal } from '../../inti/jam.ts'
  import type { BarisCetak } from '../../inti/struk.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { cetak } from '../../perangkat/cetak.ts'

  /** Kode pemulihan hanya tampil sekali, jadi lembarnya baru bisa ditutup sesudah dinyatakan tersimpan. */
  let { kode, tutup }: { kode: string; tutup: () => void } = $props()
  const bagian = $derived(kode.match(/.{1,4}/g) ?? [])
  let tersimpan = $state(false)
  let mencetak = $state(false)

  const selesai = () => (tersimpan ? tutup() : kasir.kabari('Simpan kodenya dulu, lalu nyalakan "Sudah saya simpan"'))
  async function salin() {
    try {
      await navigator.clipboard.writeText(bagian.join('-'))
      kasir.kabari('Kodenya sudah disalin')
    } catch {
      kasir.kabari('Belum bisa disalin. Catat atau foto kodenya.')
    }
  }
  async function cetakKode() {
    const garis = { garis: true } as const
    const baris: BarisCetak[] = [
      { teks: data.setelan.nama || 'Manki', tengah: true, tebal: true, besar: true },
      { teks: 'Kode pemulihan', tengah: true },
      garis,
      { teks: bagian.slice(0, 2).join(' '), tengah: true, tebal: true, besar: true },
      { teks: bagian.slice(2).join(' '), tengah: true, tebal: true, besar: true },
      garis,
      ...(data.lokal.online?.login ? [{ teks: `Akun: ${data.lokal.online.login}` }] : []),
      { teks: `Dibuat: ${tulisTanggal(tanggal(data.kini()), true)}` },
      { teks: 'Dipakai kalau lupa password. Jangan ditunjukkan ke orang lain.' },
    ]
    mencetak = true
    try {
      await cetak(printer(), baris)
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      mencetak = false
    }
  }
</script>

<Lembar judul="Simpan kode pemulihan" tutup={selesai}>
  <p>Kalau lupa password, hanya kode ini yang bisa membuka tokomu lagi. Tampilnya sekali ini saja.</p>
  <p class="kode" aria-label="Kode pemulihan {bagian.join(' ')}">{#each bagian as b, i (i)}<span aria-hidden="true">{b}</span>{/each}</p>
  <div class="alat">
    <Tombol ikon="copy" onklik={salin}>Salin</Tombol>
    <Tombol ikon="printer" nonaktif={mencetak} onklik={cetakKode}>Cetak</Tombol>
  </div>
  <p class="redup">Simpan di tempat yang aman, di luar perangkat ini: buku catatan toko, atau kirim ke dirimu sendiri di WhatsApp.</p>
  <Sakelar nama="Sudah saya simpan" nyala={tersimpan} onubah={(n) => (tersimpan = n)} />
  {#snippet kaki()}<Tombol ragam="aksi" besar nonaktif={!tersimpan} onklik={selesai}>Selesai</Tombol>{/snippet}
</Lembar>

<style>
  p {
    line-height: 1.45;
  }
  .kode {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--sela);
    margin: 16px 0 10px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
    user-select: all;
  }
  .kode span {
    padding: 18px 0 16px;
    background: var(--kertas);
    font: 780 2.25rem / 1 var(--lebar);
    font-stretch: 100%;
    letter-spacing: 0.06em;
    text-align: center;
  }
  .alat {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 16px;
  }
</style>
