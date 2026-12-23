<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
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
    pajak: { cara: isi.cara, nama: isi.namaPajak.trim() || 'PPN', persen: dariIsian(isi.pajak) },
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
    { id: 'tanpa', teks: 'Tanpa' },
    { id: 'tambah', teks: 'Ditambah' },
    { id: 'termasuk', teks: 'Termasuk' },
  ]
  const KELIPATAN = [0, 100, 500, 1000].map((n) => ({ id: n, teks: n ? rp(n) : 'Tidak' }))
  const ARAH: { id: Setelan['bulat']['arah']; teks: string }[] = [
    { id: 'dekat', teks: 'Terdekat' },
    { id: 'atas', teks: 'Ke atas' },
    { id: 'bawah', teks: 'Ke bawah' },
  ]

  async function simpan() {
    if (isi.cara !== 'tanpa' && !ubahan.pajak.persen) throw new Error('Isi besar pajaknya, misalnya 11.')
    if ([ubahan.pajak.persen, ubahan.layanan, ubahan.batasPotongan].some((p) => p > 10_000)) throw new Error('Persen paling besar 100.')
    isi.namaPajak = ubahan.pajak.nama
    await aturSetelan(ubahan)
  }
</script>

<Isi bagian="harga" {isi} {asal} {simpan}>
  <section class="contoh angka" aria-label="Contoh hitungan" aria-live="polite">
    <p><span>Contoh belanja</span><span>{rp(contoh.subtotal)}</span></p>
    {#if contoh.layanan}<p><span>Layanan {tulisPersen(ubahan.layanan)}</span><span>{rp(contoh.layanan)}</span></p>{/if}
    {#if contoh.pajak && isi.cara === 'tambah'}
      <p><span>{ubahan.pajak.nama} {tulisPersen(ubahan.pajak.persen)}</span><span>{rp(contoh.pajak)}</span></p>
    {/if}
    {#if contoh.bulat}<p><span>Pembulatan</span><span>{rp(contoh.bulat)}</span></p>{/if}
    <p class="total"><span>Dibayar tunai</span><span>{rp(contoh.total)}</span></p>
    {#if contoh.pajak && isi.cara === 'termasuk'}
      <p class="redup"><span>Di dalamnya {ubahan.pajak.nama}</span><span>{rp(contoh.pajak)}</span></p>
    {/if}
  </section>

  <section>
    <h3>Pajak</h3>
    <Segmen label="Pajak" pilihan={PAJAK} terpilih={isi.cara} onpilih={(c) => (isi.cara = c)} />
    {#if isi.cara !== 'tanpa'}
      <div class="dua">
        <Isian label="Nama pajak" bind:nilai={isi.namaPajak} maks={12} contoh="PPN" />
        <Isian label="Besarnya" jenis="jumlah" bind:nilai={isi.pajak} akhiran="%" />
      </div>
      <p class="redup catatan">
        {isi.cara === 'tambah' ? 'Ditambahkan di atas harga barang saat dibayar.' : 'Harga di rak sudah berisi pajak. Totalnya tidak berubah, pajaknya ditulis di struk.'}
        Barang yang bebas pajak ditandai di layar Barang.
      </p>
    {/if}
  </section>

  <section>
    <Isian label="Biaya layanan" jenis="jumlah" bind:nilai={isi.layanan} akhiran="%" contoh="Tidak ada" ket="Ditambahkan ke setiap transaksi, sebelum pajak." />
  </section>

  <section>
    <h3>Pembulatan bayar tunai</h3>
    <Segmen label="Pembulatan" pilihan={KELIPATAN} terpilih={isi.kelipatan} onpilih={(k) => (isi.kelipatan = k)} />
    {#if isi.kelipatan}
      <Segmen label="Arah pembulatan" pilihan={ARAH} terpilih={isi.arah} onpilih={(a) => (isi.arah = a)} />
    {/if}
    <p class="redup catatan">Hanya untuk yang dibayar tunai penuh. QRIS dan transfer tetap sesuai angkanya.</p>
  </section>

  {#if data.punya('potongan')}
    <section>
      <Isian label="Potongan terbesar oleh kasir" jenis="jumlah" bind:nilai={isi.batas} akhiran="%" contoh="0" ket="Di atas ini kasir perlu PIN atasan." />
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
