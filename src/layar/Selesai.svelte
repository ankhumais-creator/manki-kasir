<script lang="ts">
  import { cetakStruk, kirimStruk } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  import type { Dokumen } from '../inti/jenis.ts'
  import { kembalian } from '../inti/struk.ts'
  import { angka, rincianKembalian, rp } from '../inti/uang.ts'
  import Pas from '../komponen/Pas.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { geser, naik } from '../rupa/gerak.ts'

  let { d }: { d: Dokumen<'jual'> } = $props()
  const kembali = $derived(kembalian(d))
  const rincian = $derived(rincianKembalian(kembali))
  const macam = $derived(rincian.isi.length)
  /** Bidang sempit: baris berisi dua, lalu tiga, supaya tidak ada lembar yang sendirian di baris terakhir. */
  const berdua = $derived([0, 4, 2][macam % 3])
  const berutang = $derived(d.isi.bayar.some((b) => b.metode === 'kasbon'))
  const pelanggan = $derived(data.pelanggannya(d.isi.pelanggan))
  const judul = $derived(kembali ? rp(kembali) : berutang ? t('Masuk kasbon', 'On tab') : t('Lunas', 'Paid'))
  const lewat = $derived(d.isi.bayar.map((b) => `${NAMA_METODE[b.metode]} ${rp(b.nilai)}`).join(', '))

  /** Yang dipanggil atau dicari pembeli nanti. */
  const { antrean, nota, meja } = $derived(d.isi)

  let mencetak = $state(false)
  async function cetak(apa: () => Promise<unknown>) {
    mencetak = true
    try {
      await apa()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
    mencetak = false
  }
  const usaha = () => import('../aplikasi/usaha.ts')
</script>

<!-- Satu-satunya saat warna aksi memenuhi layar: transaksi berhasil, terlihat dari jauh. -->
<section class="selesai" in:naik>
  <div class="isi" in:geser={{ y: 40, duration: 300 }}>
    {#if antrean || nota || meja}
      <p class="tanda angka">{antrean ? t('Antrean', 'Queue') : nota ? t('Nota', 'Invoice') : t('Meja', 'Table')} <b>{antrean ?? nota ?? meja}</b></p>
    {/if}
    <p class="label">{kembali ? t('Kembalian', 'Change') : berutang ? t(pelanggan ? `Utang ${pelanggan.nama}` : 'Utang', pelanggan ? `${pelanggan.nama}'s tab` : 'Tab') : t('Pembayaran diterima', 'Payment received')}</p>
    <div class="judul"><Pas teks={judul} maks={0.23} /></div>
    <p class="ket angka">
      {#if kembali}
        {const tunai = $derived(d.isi.diterima! - kembali)}
        {t(
          `dari uang ${rp(d.isi.diterima!)}, ${tunai === d.isi.total ? 'belanja' : 'sisa tagihan'} ${rp(tunai)}`,
          `from ${rp(d.isi.diterima!)}, ${tunai === d.isi.total ? 'purchase' : 'balance due'} ${rp(tunai)}`,
        )}
      {:else}{lewat}{berutang && pelanggan ? t(`. Total utangnya ${rp(data.saldo.get(pelanggan.id)?.utang ?? 0)}`, `. Total tab ${rp(data.saldo.get(pelanggan.id)?.utang ?? 0)}`) : ''}{/if}
    </p>

    {#if macam}
      <ul class="uang" style:--macam={macam} aria-label={t('Rincian uang kembalian', 'Change breakdown')}>
        {#each rincian.isi as p, i (p.nilai)}
          <li class="k-{p.warna}" style:--rentang={macam === 1 ? 6 : i < berdua ? 3 : 2}>
            <span>{t(`${p.banyak} ${p.koin ? 'keping' : 'lembar'}`, `${p.banyak} ${p.koin ? 'coin' : 'bill'}${p.banyak === 1 ? '' : 's'}`)}</span>
            <Pas teks={angka(p.nilai)} maks={0.3} />
          </li>
        {/each}
      </ul>
    {/if}
    {#if rincian.sisa}<p class="sisa angka">{t(`Sisa ${rp(rincian.sisa)} nggak ada pecahannya, bulatkan seperti biasa.`, `No coin or bill covers the last ${rp(rincian.sisa)}. Round it as usual.`)}</p>{/if}
    {#if kasir.kembaliDp}<p class="sisa angka">{t(`Uang mukanya lebih. Balikin juga ${rp(kasir.kembaliDp)} tunai.`, `The deposit is more than the bill. Also give back ${rp(kasir.kembaliDp)} in cash.`)}</p>{/if}
  </div>

  <div class="kirim">
    <Tombol ragam="lempeng" ikon="whatsapp-logo" onklik={() => kirimStruk(d)}>{t('Kirim WhatsApp', 'Send on WhatsApp')}</Tombol>
    <Tombol ragam="lempeng" ikon="printer" nonaktif={mencetak} onklik={() => cetak(() => cetakStruk(d))}>{mencetak ? t('Mencetak', 'Printing') : t('Cetak struk', 'Print receipt')}</Tombol>
    {#if data.punya('suratjalan')}
      <Tombol ragam="lempeng" nonaktif={mencetak} onklik={() => cetak(async () => (await usaha()).cetakFaktur(d))}>{t('Faktur', 'Invoice')}</Tombol>
      <Tombol ragam="lempeng" nonaktif={mencetak} onklik={() => cetak(async () => (await usaha()).cetakSuratJalan(d))}>{t('Surat jalan', 'Delivery note')}</Tombol>
    {/if}
  </div>
</section>

<style>
  .selesai {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: var(--j5);
    padding: var(--j5) var(--tepi) var(--j4);
    background: var(--lunas);
    color: var(--lunas-tinta);
    overflow-y: auto;
  }
  .isi {
    margin: auto 0;
  }
  .tanda {
    width: fit-content;
    margin-bottom: var(--j4);
    padding: 8px 14px 9px;
    border-radius: var(--sudut);
    background: var(--lunas-tinta);
    color: var(--lunas);
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .tanda b {
    margin-left: 6px;
    font: 780 1.75rem / 1 var(--lebar);
  }
  .label {
    font-size: var(--h-kelompok);
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  .judul {
    margin: 4px 0 10px;
  }
  .ket {
    font-size: var(--h-nama);
  }
  .uang {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--sela);
    width: calc(100% * min(var(--macam), 2) / 2);
    margin-top: var(--j5);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .uang li {
    grid-column: span var(--rentang);
    display: grid;
    align-content: space-between;
    gap: 16px;
    padding: 11px 12px;
    background: var(--b);
    color: var(--t);
    font-weight: 600;
  }
  .sisa {
    margin-top: var(--j3);
    font-weight: 600;
  }
  .kirim {
    display: flex;
    flex-wrap: wrap;
    gap: var(--j2);
    flex: none;
  }
  .kirim :global(button) {
    flex: 1 1 auto;
    min-height: 50px;
    border: 1px solid var(--lempeng-garis);
  }
  @media (min-width: 1100px) {
    .selesai {
      padding: var(--j7) var(--j7) var(--j6);
    }
    .ket {
      font-size: var(--h-kelompok);
    }
    /* Bidang lebar: satu baris, selembar paling lebar seperempat bidang. */
    .uang {
      grid-template-columns: repeat(var(--macam), 1fr);
      width: calc(100% * min(var(--macam), 4) / 4);
      margin-top: var(--j6);
    }
    .uang li {
      grid-column: auto;
      gap: 44px;
      padding: 16px 18px 18px;
      font-size: var(--h-nama);
    }
    .kirim :global(button) {
      flex: 0 0 auto;
      padding: 0 22px;
    }
  }
</style>
