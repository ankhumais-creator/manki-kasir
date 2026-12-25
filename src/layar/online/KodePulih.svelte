<script lang="ts">
  import '../../komponen/ikon-kelola.ts'
  import { printer } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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

  const selesai = () => (tersimpan ? tutup() : kasir.kabari(t('Simpan kodenya dulu, lalu nyalakan "Sudah aku simpan"', 'Save the code first, then turn on "I saved it"')))
  async function salin() {
    try {
      await navigator.clipboard.writeText(bagian.join('-'))
      kasir.kabari(t('Kodenya sudah disalin', 'Code copied'))
    } catch {
      kasir.kabari(t('Nggak bisa disalin. Catat atau foto kodenya.', "Couldn't copy. Write the code down or take a photo."))
    }
  }
  async function cetakKode() {
    const garis = { garis: true } as const
    const baris: BarisCetak[] = [
      { teks: data.setelan.nama || 'Manki', tengah: true, tebal: true, besar: true },
      { teks: t('Kode pemulihan', 'Recovery code'), tengah: true },
      garis,
      { teks: bagian.slice(0, 2).join(' '), tengah: true, tebal: true, besar: true },
      { teks: bagian.slice(2).join(' '), tengah: true, tebal: true, besar: true },
      garis,
      ...(data.lokal.online?.login ? [{ teks: t(`Akun: ${data.lokal.online.login}`, `Account: ${data.lokal.online.login}`) }] : []),
      { teks: t(`Dibuat: ${tulisTanggal(tanggal(data.kini()), true)}`, `Created: ${tulisTanggal(tanggal(data.kini()), true)}`) },
      { teks: t('Dipakai kalau lupa kata sandi. Jangan kasih lihat orang lain.', "Use it if you forget your password. Don't show it to anyone.") },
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

<Lembar judul={t('Simpan kode pemulihan', 'Save your recovery code')} tutup={selesai}>
  <p>{t('Kalau lupa kata sandi, cuma kode ini yang bisa buka tokomu lagi. Munculnya sekali ini aja.', 'If you forget your password, only this code can open your shop again. You’ll only see it once.')}</p>
  <p class="kode" aria-label={t(`Kode pemulihan ${bagian.join(' ')}`, `Recovery code ${bagian.join(' ')}`)}>{#each bagian as b, i (i)}<span aria-hidden="true">{b}</span>{/each}</p>
  <div class="alat">
    <Tombol ikon="copy" onklik={salin}>{t('Salin', 'Copy')}</Tombol>
    <Tombol ikon="printer" nonaktif={mencetak} onklik={cetakKode}>{t('Cetak', 'Print')}</Tombol>
  </div>
  <p class="redup">{t('Simpan di tempat aman di luar perangkat ini: buku catatan toko, atau kirim ke dirimu sendiri di WhatsApp.', 'Keep it somewhere safe off this device: your shop notebook, or a WhatsApp message to yourself.')}</p>
  <Sakelar nama={t('Sudah aku simpan', 'I saved it')} nyala={tersimpan} onubah={(n) => (tersimpan = n)} />
  {#snippet kaki()}<Tombol ragam="aksi" besar nonaktif={!tersimpan} onklik={selesai}>{t('Selesai', 'Done')}</Tombol>{/snippet}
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
