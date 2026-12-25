<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { hitung } from '../../inti/hitung.ts'
  import type { Setelan } from '../../inti/jenis.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()

  /** Persen tersimpan per seratus, sedangkan isian angka per seribu. Kosong berarti nol. */
  const keIsian = (p: number) => (p ? p * 10 : undefined)
  const dariIsian = (n: number | undefined) => Math.round((n ?? 0) / 10)

  const asal = $derived.by(() => {
    const { pajak, layanan, bulat, batasPotongan } = data.setelan
    return {
      cara: pajak.cara, namaPajak: pajak.nama, pajak: keIsian(pajak.persen), layanan: keIsian(layanan),
      kelipatan: bulat.kelipatan, arah: bulat.arah, batas: keIsian(batasPotongan),
    }
  })
  let isi = $state(untrack(() => awal ?? { ...asal }))

  const ubahan = $derived({
    pajak: { cara: isi.cara, nama: isi.namaPajak.trim() || t('PPN', 'Tax'), persen: dariIsian(isi.pajak) },
    layanan: dariIsian(isi.layanan),
    bulat: { kelipatan: isi.kelipatan, arah: isi.arah },
    batasPotongan: dariIsian(isi.batas),
  } satisfies Partial<Setelan>)

  /** Belanja yang tidak bulat, supaya pembulatannya kelihatan. */
  const contoh = $derived(
    hitung(
      [{ kunci: '', barang: { id: '', nama: '', harga: 23_870, satuan: '', kategori: '', warna: 'batu', lacak: false }, jumlah: 1000, pilihan: [], tambah: 0 }],
      { ...ubahan, member: false, tunai: true, modal: () => 0 },
    ),
  )
  const tulisPersen = (p: number) => `${jumlah(p * 10)}%`

  const PAJAK: { id: Setelan['pajak']['cara']; teks: string }[] = [
    { id: 'tanpa', teks: t('Nggak ada', 'None') },
    { id: 'tambah', teks: t('Ditambah', 'Added') },
    { id: 'termasuk', teks: t('Termasuk', 'Included') },
  ]
  const KELIPATAN = [0, 100, 500, 1000].map((n) => ({ id: n, teks: n ? rp(n) : t('Tidak', 'Off') }))
  const ARAH: { id: Setelan['bulat']['arah']; teks: string }[] = [
    { id: 'dekat', teks: t('Terdekat', 'Nearest') },
    { id: 'atas', teks: t('Ke atas', 'Up') },
    { id: 'bawah', teks: t('Ke bawah', 'Down') },
  ]

  async function simpan() {
    if (isi.cara !== 'tanpa' && !ubahan.pajak.persen) throw new Error(t('Isi besar pajaknya, misalnya 11.', 'Enter the tax rate, like 11.'))
    if ([ubahan.pajak.persen, ubahan.layanan, ubahan.batasPotongan].some((p) => p > 10_000)) throw new Error(t('Nggak bisa lebih dari 100%.', 'Can’t be more than 100%.'))
    isi.namaPajak = ubahan.pajak.nama
    await aturSetelan(ubahan)
  }
</script>

<Isi bagian="harga" {isi} {asal} {simpan}>
  <section class="contoh angka" aria-label={t('Contoh hitungan', 'Sample calculation')} aria-live="polite">
    <p><span>{t('Contoh belanja', 'Sample purchase')}</span><span>{rp(contoh.subtotal)}</span></p>
    {#if contoh.layanan}<p><span>{t('Layanan', 'Service')} {tulisPersen(ubahan.layanan)}</span><span>{rp(contoh.layanan)}</span></p>{/if}
    {#if contoh.pajak && isi.cara === 'tambah'}
      <p><span>{ubahan.pajak.nama} {tulisPersen(ubahan.pajak.persen)}</span><span>{rp(contoh.pajak)}</span></p>
    {/if}
    {#if contoh.bulat}<p><span>{t('Pembulatan', 'Rounding')}</span><span>{rp(contoh.bulat)}</span></p>{/if}
    <p class="total"><span>{t('Dibayar tunai', 'Paid in cash')}</span><span>{rp(contoh.total)}</span></p>
    {#if contoh.pajak && isi.cara === 'termasuk'}
      <p class="redup"><span>{t(`Termasuk ${ubahan.pajak.nama}`, `Includes ${ubahan.pajak.nama}`)}</span><span>{rp(contoh.pajak)}</span></p>
    {/if}
  </section>

  <section>
    <h3>{t('Pajak', 'Tax')}</h3>
    <Segmen label={t('Pajak', 'Tax')} pilihan={PAJAK} terpilih={isi.cara} onpilih={(c) => (isi.cara = c)} />
    {#if isi.cara !== 'tanpa'}
      <div class="dua">
        <Isian label={t('Nama pajak', 'Tax name')} bind:nilai={isi.namaPajak} maks={12} contoh={t('PPN', 'Tax')} />
        <Isian label={t('Besarnya', 'Rate')} jenis="jumlah" bind:nilai={isi.pajak} akhiran="%" />
      </div>
      <p class="redup catatan">
        {isi.cara === 'tambah' ? t('Ditambahkan ke harga barang waktu bayar.', 'Added on top of item prices at checkout.') : t('Harga di rak sudah termasuk pajak. Totalnya nggak berubah, pajaknya ditulis di struk.', "Shelf prices already include tax. Totals don't change. The tax is listed on the receipt.")}
        {t('Barang yang bebas pajak ditandai di layar Barang.', 'Mark tax-free items on the Items screen.')}
      </p>
    {/if}
  </section>

  <section>
    <Isian label={t('Biaya layanan', 'Service charge')} jenis="jumlah" bind:nilai={isi.layanan} akhiran="%" contoh={t('Nggak ada', 'None')} ket={t('Ditambahkan ke setiap transaksi, sebelum pajak.', 'Added to every sale, before tax.')} />
  </section>

  <section>
    <h3>{t('Pembulatan bayar tunai', 'Cash rounding')}</h3>
    <Segmen label={t('Pembulatan', 'Rounding')} pilihan={KELIPATAN} terpilih={isi.kelipatan} onpilih={(k) => (isi.kelipatan = k)} />
    {#if isi.kelipatan}
      <Segmen label={t('Arah pembulatan', 'Rounding direction')} pilihan={ARAH} terpilih={isi.arah} onpilih={(a) => (isi.arah = a)} />
    {/if}
    <p class="redup catatan">{t('Cuma buat yang dibayar tunai penuh. QRIS dan transfer tetap sesuai angkanya.', 'Only for sales paid fully in cash. QRIS and transfers stay exact.')}</p>
  </section>

  {#if data.punya('potongan')}
    <section>
      <Isian label={t('Batas potongan kasir', 'Max cashier discount')} jenis="jumlah" bind:nilai={isi.batas} akhiran="%" contoh="0" ket={t('Di atas ini kasir perlu PIN atasan.', 'Above this, the cashier needs a manager PIN.')} />
    </section>
  {/if}
</Isi>

<style>
  section {
    display: grid;
    gap: 8px;
  }
  h3 {
    font-weight: 600;
  }
  /* Tetap terlihat selama pilihannya diubah-ubah. */
  .contoh {
    position: sticky;
    top: 0;
    z-index: 1;
    gap: 2px;
    margin: 0 calc(-1 * var(--tepi));
    padding: 14px var(--tepi);
    background: var(--kertas);
  }
  .contoh p {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .total {
    padding-top: 4px;
    font-size: var(--h-kelompok);
    font-weight: 650;
    letter-spacing: -0.01em;
  }
  .dua {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
  }
</style>
