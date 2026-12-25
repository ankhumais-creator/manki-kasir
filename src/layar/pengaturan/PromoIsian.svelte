<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Promo } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from './Isi.svelte'
  import PilihBarang from './PilihBarang.svelte'
  import { contohPromo, dariIsian, HARI, kalimatPromo, keIsian, kurangnya, tulisJam, type IsianPromo } from './promo.ts'

  let { id, awal, selesai }: { id: string | null; awal?: IsianPromo; selesai: () => void } = $props()

  const JENIS: { id: Promo['jenis']; teks: string }[] = [
    { id: 'harga', teks: t('Harga khusus', 'Special price') },
    { id: 'persen', teks: t('Potongan persen', 'Percent off') },
    { id: 'rupiah', teks: t('Potongan rupiah', 'Rupiah off') },
    { id: 'gratis', teks: t('Beli sekian, gratis sekian', 'Buy X, get Y free') },
    { id: 'struk', teks: t('Potongan total belanja', 'Whole purchase discount') },
  ]
  const JAM = Array.from({ length: 48 }, (_, i) => ({ id: i * 30, teks: tulisJam(i * 30) }))

  const lama = $derived(data.setelan.promo.find((p) => p.id === id))
  const asal = $derived(keIsian(lama))
  let isi = $state<IsianPromo>(untrack(() => (awal && (awal.id ?? null) === id ? awal : keIsian(lama))))
  const promo = $derived(dariIsian(isi))
  const contoh = $derived(promo.nilai && (promo.jenis !== 'gratis' || promo.beli) ? contohPromo(promo) : null)

  let memilih = $state(false)
  const kena = $derived([
    ...isi.kategori.map((id) => ({ id, nama: t(`Semua ${data.kategorinya(id).toLowerCase()}`, `All ${data.kategorinya(id).toLowerCase()}`), daftar: 'kategori' as const })),
    ...isi.barang.map((id) => ({ id, nama: data.barangnya(id)?.nama ?? t('Barang yang sudah dihapus', 'Deleted item'), daftar: 'barang' as const })),
  ])

  async function simpan() {
    const salah = kurangnya(promo)
    if (salah) throw new Error(salah)
    const semua = data.setelan.promo
    const baru = { ...promo, ...(lama?.nonaktif && { nonaktif: true }) }
    await aturSetelan({ promo: lama ? semua.map((p) => (p.id === lama.id ? baru : p)) : [...semua, baru] })
    selesai()
  }
  async function hapus() {
    const semua = data.setelan.promo, { nama } = lama!
    try {
      await aturSetelan({ promo: semua.filter((p) => p.id !== id) })
      kasir.kabari(t(`${nama} dihapus`, `${nama} deleted`), () => void aturSetelan({ promo: semua }))
      selesai()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<Isi bagian="promo" {isi} {asal} {simpan}>
  <section class="contoh" aria-live="polite">
    {#if promo.nilai}
      <p><b>{kalimatPromo(promo)}</b></p>
      {#if contoh}
        {#if contoh.jadi < contoh.semula}
          <p class="angka">{contoh.apa}: <s>{rp(contoh.semula)}</s> {t('jadi', 'now')} <b>{rp(contoh.jadi)}</b></p>
          {#if contoh.modal}<p class="awas angka">{t(`Di bawah modalnya, ${rp(contoh.modal)}.`, `Below cost, which is ${rp(contoh.modal)}.`)}</p>{/if}
        {:else}
          <p class="awas angka">{t(`${contoh.apa} harganya ${rp(contoh.semula)}, jadi nggak ada potongan.`, `${contoh.apa} costs ${rp(contoh.semula)}, so this promo takes nothing off.`)}</p>
        {/if}
      {/if}
    {:else}
      <p class="redup">{t('Contoh hitungannya muncul di sini.', 'A sample calculation shows up here.')}</p>
    {/if}
  </section>

  <Isian label={t('Nama promo', 'Promo name')} bind:nilai={isi.nama} maks={30} contoh={t('Promo sore', 'Afternoon deal')} ket={t('Tertulis di struk.', 'Shown on receipts.')} />
  <Pilih label={t('Jenisnya', 'Type')} bind:nilai={isi.jenis} pilihan={JENIS} />
  {#if isi.jenis === 'harga'}
    <Isian label={t('Harga khusus', 'Special price')} jenis="uang" bind:nilai={isi.harga} ket={t('Per satuan. Tambahan topping tetap dihitung.', 'Per unit. Toppings still cost extra.')} />
  {:else if isi.jenis === 'rupiah'}
    <Isian label={t('Potongan per satuan', 'Discount per unit')} jenis="uang" bind:nilai={isi.rupiah} />
  {:else if isi.jenis === 'gratis'}
    <div class="dua">
      <Isian label={t('Beli', 'Buy')} jenis="jumlah" bind:nilai={isi.beli} contoh="2" />
      <Isian label={t('Gratis', 'Free')} jenis="jumlah" bind:nilai={isi.gratis} contoh="1" />
    </div>
    <p class="redup catatan">{t('Barang yang sama. Kalau harganya berbeda, yang termurah yang gratis.', 'Same item. If prices differ, the cheapest one is free.')}</p>
  {:else}
    <Isian label={t('Besar potongan', 'Discount')} jenis="jumlah" bind:nilai={isi.persen} akhiran="%" />
    {#if isi.jenis === 'struk'}
      <Isian label={t('Minimal belanja', 'Minimum purchase')} jenis="uang" bind:nilai={isi.belanja} contoh={t('Berapa aja', 'Any amount')} />
    {/if}
  {/if}

  {#if isi.jenis !== 'struk'}
    <section>
      <h3>{t('Berlaku buat', 'Applies to')}</h3>
      {#if kena.length}
        <ul>
          {#each kena as k (k.daftar + k.id)}
            <li>
              <span class="potong">{k.nama}</span>
              <button type="button" aria-label={t(`Lepas ${k.nama}`, `Remove ${k.nama}`)} onclick={() => (isi[k.daftar] = isi[k.daftar].filter((x) => x !== k.id))}><Ikon nama="x" ukuran={16} /></button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="redup">{t('Semua barang.', 'All items.')}</p>
      {/if}
      <div><Tombol ikon="magnifying-glass" onklik={() => (memilih = true)}>{t('Pilih barang atau kategori', 'Choose items or categories')}</Tombol></div>
    </section>
    {#if isi.jenis !== 'gratis'}
      <Isian label={t('Minimal beli', 'Minimum quantity')} jenis="jumlah" bind:nilai={isi.minimal} contoh={t('Berapa aja', 'Any')} />
    {/if}
  {/if}

  <section>
    <h3>{t('Harinya', 'Days')}</h3>
    <Segmen
      label={t('Hari berlaku', 'Valid days')} kolom={4}
      pilihan={[...HARI.map(([id, teks]) => ({ id, teks: t(teks, teks.slice(0, 3)) })), { id: 7, teks: t('Semua', 'All') }]}
      terpilih={isi.hari.length ? isi.hari : 7}
      onpilih={(h) => (isi.hari = h === 7 ? [] : isi.hari.includes(h) ? isi.hari.filter((x) => x !== h) : [...isi.hari, h])}
    />
  </section>
  <div>
    <Sakelar nama={t('Cuma jam tertentu', 'Only at certain hours')} nyala={!!isi.jam} onubah={(n) => (isi.jam = n ? [14 * 60, 17 * 60] : null)} />
    {#if isi.jam}
      <div class="dua">
        <Pilih label={t('Dari jam', 'From')} bind:nilai={isi.jam[0]} pilihan={JAM} />
        <Pilih label={t('Sampai jam', 'To')} bind:nilai={isi.jam[1]} pilihan={JAM} />
      </div>
      {#if isi.jam[1] < isi.jam[0]}<p class="redup catatan">{t('Lewat tengah malam, sampai keesokan harinya.', 'Runs past midnight into the next day.')}</p>{/if}
    {/if}
  </div>
  <div class="dua">
    <Isian label={t('Mulai tanggal', 'Start date')} jenis="tanggal" bind:nilai={isi.mulai} />
    <Isian label={t('Sampai tanggal', 'End date')} jenis="tanggal" bind:nilai={isi.sampai} />
  </div>
  {#if data.punya('pelanggan') || isi.member}
    <Sakelar nama={t('Khusus member', 'Members only')} ket={t('Cuma kalau pembelinya dipilih dan ditandai member', 'Only when the customer is picked and marked as a member')} nyala={isi.member} onubah={(n) => (isi.member = n)} />
  {/if}
  {#if lama}
    <div class="akhir"><Tombol ragam="bahaya" onklik={hapus}>{t('Hapus promo ini', 'Delete promo')}</Tombol></div>
  {/if}
</Isi>

{#if memilih}<PilihBarang bind:barang={isi.barang} bind:kategori={isi.kategori} tutup={() => (memilih = false)} />{/if}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  h3 {
    font-weight: 600;
  }
  /* Tetap terlihat selama isiannya diubah-ubah. */
  .contoh {
    position: sticky;
    top: 0;
    z-index: 1;
    gap: 4px;
    margin: 0 calc(-1 * var(--tepi));
    padding: 12px var(--tepi);
    background: var(--kertas);
    line-height: 1.4;
  }
  b {
    font-weight: 650;
  }
  s {
    color: var(--tinta-redup);
  }
  .awas {
    color: var(--bahaya);
    font-weight: 600;
  }
  .dua {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
  }
  .dua + .catatan {
    margin-top: -12px;
  }
  div > .dua + .catatan {
    margin-top: 6px;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    padding-left: 14px;
    background: var(--kertas);
    font-weight: 600;
  }
  li button {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  .akhir {
    margin-left: -10px;
  }
</style>
