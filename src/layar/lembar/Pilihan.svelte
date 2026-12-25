<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { dasar, hargaSatuan } from '../../inti/hitung.ts'
  import { rp } from '../../inti/uang.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  let { id, varian, satuan }: { id: string; varian?: string; satuan?: string } = $props()
  // svelte-ignore state_referenced_locally
  const awal = { id, varian, satuan }
  const barang = data.barangnya(awal.id)!
  const grup = barang.pilihan ?? []
  const isiVarian = barang.varian?.find((v) => v.id === awal.varian)
  const isiSatuan = barang.satuanLain?.find((s) => s.id === awal.satuan)

  // Pilihan tunggal langsung terisi yang pertama, jadi pesanan biasa cukup satu ketukan lagi.
  let dipilih = $state<string[][]>(grup.map((g) => (g.banyak || !g.isi.length ? [] : [g.isi[0].nama])))
  let banyak = $state(1)

  const diambil = $derived(grup.flatMap((g, i) => g.isi.filter((p) => dipilih[i].includes(p.nama))))
  const tambah = $derived(diambil.reduce((t, p) => t + p.tambah, 0))
  const pokok = $derived(
    hargaSatuan(
      { kunci: '', barang, varian: isiVarian, satuan: isiSatuan, jumlah: 0, pilihan: [], tambah: 0 },
      (kasir.diKeranjang[barang.id] ?? 0) + dasar(banyak * 1000, isiSatuan?.isi ?? 1000),
      !!kasir.pelanggan?.member,
    ),
  )
  const ditimbang = !!barang.timbang && !isiSatuan

  function ketuk(i: number, nama: string) {
    const kini = dipilih[i]
    dipilih[i] = !grup[i].banyak ? [nama] : kini.includes(nama) ? kini.filter((n) => n !== nama) : [...kini, nama]
  }
  const tutup = () => (kasir.lembar = null)
  function simpan() {
    const isi = { id, varian, pilihan: diambil.map((p) => p.nama), tambah }
    if (ditimbang) return void (kasir.lembar = { jenis: 'timbang', ...isi })
    if (!pokok) return void (kasir.lembar = { jenis: 'harga', ...isi, jumlah: banyak * 1000 })
    kasir.masukkan({ ...isi, satuan, jumlah: banyak * 1000 })
    kasir.cari = ''
    tutup()
  }
  function tekan(e: KeyboardEvent) {
    if (e.key === '+') banyak++
    else if (e.key === '-') banyak = Math.max(1, banyak - 1)
    // Di atas tombol, Enter menekan tombol itu.
    else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) simpan()
    else return
    e.preventDefault()
  }
</script>

<Lembar judul={[barang.nama, isiVarian?.nama, isiSatuan?.nama].filter(Boolean).join(' ')} {tutup} {tekan}>
  {#each grup as g, i (g.id)}
    <section>
      <h3>{g.nama}{#if g.banyak}<span class="redup">{t('boleh lebih dari satu', 'pick more than one')}</span>{/if}</h3>
      <Segmen
        label={g.nama}
        kolom={g.isi.length > 3 ? 2 : g.isi.length}
        pilihan={g.isi.map((p) => ({ id: p.nama, teks: p.nama, ket: p.tambah ? `+${rp(p.tambah)}` : undefined }))}
        terpilih={dipilih[i]}
        onpilih={(n) => ketuk(i, n)}
      />
    </section>
  {/each}
  {#if !ditimbang}
    <section class="banyak">
      <h3>{t('Jumlah', 'Quantity')}</h3>
      <button type="button" aria-label={t('Kurangi', 'Decrease')} disabled={banyak === 1} onclick={() => banyak--}><Ikon nama="minus" /></button>
      <output>{banyak}</output>
      <button type="button" aria-label={t('Tambah', 'Increase')} onclick={() => banyak++}><Ikon nama="plus" /></button>
    </section>
  {/if}
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" onklik={simpan}>
      {ditimbang
        ? t('Lanjut isi jumlah', 'Next: amount')
        : !pokok ? t('Lanjut isi harga', 'Next: price') : t(`Masukkan ${rp((pokok + tambah) * banyak)}`, `Add ${rp((pokok + tambah) * banyak)}`)}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  section {
    margin-top: var(--j4);
  }
  section:first-child {
    margin-top: 0;
  }
  h3 {
    margin-bottom: 8px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  h3 span {
    margin-left: 6px;
    font-size: var(--h-catatan);
    font-weight: 500;
  }
  .banyak {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .banyak h3 {
    margin: 0 auto 0 0;
  }
  .banyak button {
    display: grid;
    place-items: center;
    width: 52px;
    height: 48px;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
  .banyak button:disabled {
    opacity: 0.45;
  }
  output {
    min-width: 56px;
    font: 780 1.5rem / 1 var(--lebar);
    text-align: center;
  }
</style>
