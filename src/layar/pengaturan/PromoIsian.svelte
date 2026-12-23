<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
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
    { id: 'harga', teks: 'Harga khusus' },
    { id: 'persen', teks: 'Potongan persen' },
    { id: 'rupiah', teks: 'Potongan rupiah' },
    { id: 'gratis', teks: 'Beli sekian, gratis sekian' },
    { id: 'struk', teks: 'Potongan seluruh belanja' },
  ]
  const JAM = Array.from({ length: 48 }, (_, i) => ({ id: i * 30, teks: tulisJam(i * 30) }))

  const lama = $derived(data.setelan.promo.find((p) => p.id === id))
  const asal = $derived(keIsian(lama))
  let isi = $state<IsianPromo>(untrack(() => (awal && (awal.id ?? null) === id ? awal : keIsian(lama))))
  const promo = $derived(dariIsian(isi))
  const contoh = $derived(promo.nilai && (promo.jenis !== 'gratis' || promo.beli) ? contohPromo(promo) : null)

  let memilih = $state(false)
  const kena = $derived([
    ...isi.kategori.map((id) => ({ id, nama: `Semua ${data.kategorinya(id).toLowerCase()}`, daftar: 'kategori' as const })),
    ...isi.barang.map((id) => ({ id, nama: data.barangnya(id)?.nama ?? 'Barang yang sudah tidak ada', daftar: 'barang' as const })),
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
      kasir.kabari(`${nama} dihapus`, () => void aturSetelan({ promo: semua }))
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
          <p class="angka">{contoh.apa}: <s>{rp(contoh.semula)}</s> jadi <b>{rp(contoh.jadi)}</b></p>
          {#if contoh.modal}<p class="awas angka">Di bawah modalnya, {rp(contoh.modal)}.</p>{/if}
        {:else}
          <p class="awas angka">{contoh.apa} harganya {rp(contoh.semula)}, jadi promo ini tidak memotong apa pun.</p>
        {/if}
      {/if}
    {:else}
      <p class="redup">Contoh hitungannya muncul di sini.</p>
    {/if}
  </section>

  <Isian label="Nama promo" bind:nilai={isi.nama} maks={30} contoh="Promo sore" ket="Tertulis di struk." />
  <Pilih label="Jenisnya" bind:nilai={isi.jenis} pilihan={JENIS} />
  {#if isi.jenis === 'harga'}
    <Isian label="Harga khusus" jenis="uang" bind:nilai={isi.harga} ket="Per satuan. Tambahan topping tetap dihitung." />
  {:else if isi.jenis === 'rupiah'}
    <Isian label="Potongan per satuan" jenis="uang" bind:nilai={isi.rupiah} />
  {:else if isi.jenis === 'gratis'}
    <div class="dua">
      <Isian label="Beli" jenis="jumlah" bind:nilai={isi.beli} contoh="2" />
      <Isian label="Gratis" jenis="jumlah" bind:nilai={isi.gratis} contoh="1" />
    </div>
    <p class="redup catatan">Barang yang sama. Kalau harganya berbeda, yang termurah yang gratis.</p>
  {:else}
    <Isian label="Besar potongan" jenis="jumlah" bind:nilai={isi.persen} akhiran="%" />
    {#if isi.jenis === 'struk'}
      <Isian label="Kalau belanjanya mulai" jenis="uang" bind:nilai={isi.belanja} contoh="Berapa saja" />
    {/if}
  {/if}

  {#if isi.jenis !== 'struk'}
    <section>
      <h3>Untuk barang</h3>
      {#if kena.length}
        <ul>
          {#each kena as k (k.daftar + k.id)}
            <li>
              <span class="potong">{k.nama}</span>
              <button type="button" aria-label="Lepas {k.nama}" onclick={() => (isi[k.daftar] = isi[k.daftar].filter((x) => x !== k.id))}><Ikon nama="x" ukuran={16} /></button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="redup">Semua barang.</p>
      {/if}
      <div><Tombol ikon="magnifying-glass" onklik={() => (memilih = true)}>Pilih barang atau kategori</Tombol></div>
    </section>
    {#if isi.jenis !== 'gratis'}
      <Isian label="Paling sedikit beli" jenis="jumlah" bind:nilai={isi.minimal} contoh="Berapa saja" />
    {/if}
  {/if}

  <section>
    <h3>Harinya</h3>
    <Segmen
      label="Hari berlaku" kolom={4}
      pilihan={[...HARI.map(([id, teks]) => ({ id, teks })), { id: 7, teks: 'Semua' }]}
      terpilih={isi.hari.length ? isi.hari : 7}
      onpilih={(h) => (isi.hari = h === 7 ? [] : isi.hari.includes(h) ? isi.hari.filter((x) => x !== h) : [...isi.hari, h])}
    />
  </section>
  <div>
    <Sakelar nama="Hanya jam tertentu" nyala={!!isi.jam} onubah={(n) => (isi.jam = n ? [14 * 60, 17 * 60] : null)} />
    {#if isi.jam}
      <div class="dua">
        <Pilih label="Dari jam" bind:nilai={isi.jam[0]} pilihan={JAM} />
        <Pilih label="Sampai jam" bind:nilai={isi.jam[1]} pilihan={JAM} />
      </div>
      {#if isi.jam[1] < isi.jam[0]}<p class="redup catatan">Lewat tengah malam, sampai keesokan harinya.</p>{/if}
    {/if}
  </div>
  <div class="dua">
    <Isian label="Mulai tanggal" jenis="tanggal" bind:nilai={isi.mulai} />
    <Isian label="Sampai tanggal" jenis="tanggal" bind:nilai={isi.sampai} />
  </div>
  {#if data.punya('pelanggan') || isi.member}
    <Sakelar nama="Khusus member" ket="Hanya kalau pembelinya dipilih dan ditandai member" nyala={isi.member} onubah={(n) => (isi.member = n)} />
  {/if}
  {#if lama}
    <div class="akhir"><Tombol ragam="bahaya" onklik={hapus}>Hapus promo ini</Tombol></div>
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
