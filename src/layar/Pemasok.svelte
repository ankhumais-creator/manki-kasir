<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { bukaWa } from '../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../aplikasi/data.svelte.ts'
  import { kasir, namaItem, NAMA_METODE } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import { bayarUtang, jatuhTempo, riwayatPemasok, type Tagihan } from '../aplikasi/usaha.ts'
  import { pukul, selisihHari, tulisTanggal } from '../inti/jam.ts'
  import type { Dokumen, Pemasok } from '../inti/jenis.ts'
  import { rp } from '../inti/uang.ts'
  import Cari from '../komponen/Cari.svelte'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Pas from '../komponen/Pas.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import IsiUang from './lembar/IsiUang.svelte'
  import Ubah, { type IsianPemasok } from './pemasok/Ubah.svelte'

  /** Dari siapa barang dibeli, dan berapa yang belum dibayar. */
  let cari = $state('')
  let dibuka = $state.raw<{ id: string | null; ubah?: boolean; sisa?: IsianPemasok } | null>(null)
  let membayar = $state(false)

  const utangnya = (p: Pemasok) => data.saldo.get(p.id)?.utang ?? 0
  const kata = $derived(cari.trim().toLowerCase())
  const daftar = $derived(
    data.pemasok
      .filter((p) => (!p.nonaktif || utangnya(p) > 0) && (!kata || [p.nama, p.telepon, p.alamat, p.catatan].some((t) => t?.toLowerCase().includes(kata))))
      .sort((a, b) => utangnya(b) - utangnya(a) || a.nama.localeCompare(b.nama, 'id')),
  )
  const kini = $derived(dibuka?.id ? data.pemasoknya(dibuka.id) : undefined)
  const mengubah = $derived(!!dibuka && (dibuka.ubah || !dibuka.id))
  const utang = $derived(kini ? utangnya(kini) : 0)

  let tempo = $state.raw<(Tagihan & { pemasok: Pemasok })[]>([])
  let riwayat = $state.raw<{ beli: Dokumen<'terima'>[]; bayar: Dokumen<'utang'>[]; tagihan: Tagihan[] } | null>(null)
  $effect(() => {
    void data.denyut
    let basi = false
    const gagal = (e: unknown) => kasir.kabari(pesanSalah(e))
    void jatuhTempo().then((t) => !basi && (tempo = t.filter((x) => x.tempo)), gagal)
    const id = kini?.id
    if (id) void riwayatPemasok(id).then((r) => !basi && (riwayat = r), gagal)
    else riwayat = null
    return () => (basi = true)
  })
  const kapanTempo = (tgl: string) => {
    const n = selisihHari(data.tgl, tgl)
    return { lewat: n < 0, teks: n < 0 ? `lewat ${-n} hari` : n ? `${n} hari lagi` : 'hari ini' }
  }
  /** Yang paling mendesak per pemasok, untuk ditulis di daftarnya. */
  const terdekat = $derived(new Map([...tempo].reverse().map((t) => [t.pemasok.id, t.tempo!])))

  const kejadian = $derived(
    riwayat
      ? [
          ...riwayat.beli.map((d) => ({
            id: d.id, waktu: d.waktu, nama: d.isi.baris.map((b) => namaItem({ id: b.sku.split(':')[0], varian: b.sku.split(':')[1], jumlah: 0, pilihan: [], tambah: 0 })).join(', '),
            ket: `Beli ${tulisTanggal(d.tgl)}${d.isi.utang ? `, utang ${rp(d.isi.utang)}` : ''}`, nilai: d.isi.total,
          })),
          ...riwayat.bayar.map((d) => ({ id: d.id, waktu: d.waktu, nama: 'Bayar utang', ket: `${tulisTanggal(d.tgl)}, ${pukul(d.waktu)}, ${NAMA_METODE[d.isi.metode]}`, nilai: -d.isi.nilai })),
        ].sort((a, b) => b.waktu - a.waktu)
      : [],
  )
  const rincian = $derived(
    kini ? ([['Telepon', kini.telepon], ['Alamat', kini.alamat], ['Catatan', kini.catatan]].filter((x) => x[1]) as [string, string][]) : [],
  )

  const tutup = () => (dibuka = mengubah && dibuka?.id ? { id: dibuka.id } : null)
  $effect(() => {
    if (dibuka) return tahanMundur(() => (tutup(), true))
  })
</script>

<DuaBidang judul={kini?.nama ?? 'Pemasok baru'} terbuka={!!dibuka} {tutup}>
  {#snippet kiri()}
    <Kepala />
    <div class="alat">
      <Cari bind:nilai={cari} label="Cari pemasok" onenter={() => daftar[0] && (dibuka = { id: daftar[0].id })} />
      <Tombol ikon="plus" onklik={() => (dibuka = { id: null })}>Pemasok</Tombol>
    </div>
    <div class="daftar gulir">
      {#if tempo.length && !kata}
        <section class="tempo">
          <h2>Harus dibayar</h2>
          <ul>
            {#each tempo.slice(0, 5) as t (t.dok.id)}
              {const k = $derived(kapanTempo(t.tempo!))}
              <li><button type="button" onclick={() => (dibuka = { id: t.pemasok.id })}>
                <span><b class="potong">{t.pemasok.nama}</b><span class={k.lewat ? 'lewat' : 'redup'}>{tulisTanggal(t.tempo!)}, {k.teks}</span></span>
                <b class="angka">{rp(t.sisa)}</b>
              </button></li>
            {/each}
          </ul>
        </section>
      {/if}
      {#if daftar.length}
        {#if tempo.length && !kata}<h2>Semua pemasok</h2>{/if}
        <ul>
          {#each daftar as p (p.id)}
            {const n = $derived(utangnya(p))}
            <li><button type="button" class={{ pilih: p.id === dibuka?.id }} aria-pressed={p.id === dibuka?.id} onclick={() => (dibuka = { id: p.id })}>
              <span><b class="potong">{p.nama}</b><span class="redup potong angka">{p.telepon || p.alamat || 'belum ada nomornya'}</span></span>
              {#if n > 0}<span class="kanan"><b class="angka">{rp(n)}</b>{#if terdekat.has(p.id)}<span class="redup">{kapanTempo(terdekat.get(p.id)!).teks}</span>{/if}</span>{/if}
            </button></li>
          {/each}
        </ul>
      {:else if kata}
        <Kosong judul="Tidak ada yang cocok"><Tombol ikon="plus" onklik={() => (dibuka = { id: null, sisa: { nama: cari.trim() } })}>Tambah "{cari.trim()}"</Tombol></Kosong>
      {:else}
        <Kosong judul="Belum ada pemasok" ket="Catat tempat belanja barang tokomu. Pembelian yang belum dibayar dan jatuh temponya terkumpul di sini.">
          <Tombol ragam="lempeng" ikon="plus" onklik={() => (dibuka = { id: null })}>Pemasok pertama</Tombol>
        </Kosong>
      {/if}
    </div>
  {/snippet}

  {#snippet alat()}
    {#if kini && !mengubah}<button type="button" class="ubah" onclick={() => (dibuka = { id: kini.id, ubah: true })}><Ikon nama="pencil-simple" /> Ubah</button>{/if}
  {/snippet}

  {#snippet panel()}
    {#if dibuka && mengubah}
      {#key dibuka}<Ubah id={dibuka.id} awal={dibuka.sisa} pulang={(id, sisa) => (dibuka = { id, ubah: true, sisa })} selesai={(id) => (dibuka = { id })} />{/key}
    {:else if kini}
      {#if utang > 0}
        <p class="redup">Belum dibayar</p>
        <Pas teks={rp(utang)} maks={0.2} />
        <ul class="tagihan angka">
          {#each riwayat?.tagihan ?? [] as t (t.dok.id)}
            {const k = $derived(t.tempo ? kapanTempo(t.tempo) : null)}
            <li><span>Beli {tulisTanggal(t.dok.tgl)}{#if k}<span class={k.lewat ? 'lewat' : 'redup'}>Jatuh tempo {tulisTanggal(t.tempo!)}, {k.teks}</span>{/if}</span><b>{rp(t.sisa)}</b></li>
          {/each}
        </ul>
      {/if}
      <dl class="angka">{#each rincian as [nama, isi] (nama)}<div><dt>{nama}</dt><dd>{isi}</dd></div>{/each}</dl>
      {#if kejadian.length}
        <h3>Riwayat</h3>
        <ul class="tagihan angka">
          {#each kejadian.slice(0, 60) as k (k.id)}<li><span><b class="potong">{k.nama}</b><span class="redup">{k.ket}</span></span><b>{rp(k.nilai)}</b></li>{/each}
        </ul>
      {:else if riwayat}<p class="redup">Belum ada pembelian. Pilih pemasok ini saat mencatat barang masuk di Stok.</p>{/if}
    {/if}
  {/snippet}

  {#snippet kaki()}
    {#if kini && !mengubah}
      {#if kini.telepon}<Tombol ikon="whatsapp-logo" onklik={() => bukaWa(kini.telepon, `Halo ${kini.nama}, saya dari ${data.setelan.nama}.`)}>WhatsApp</Tombol>{/if}
      {#if utang > 0}<Tombol ragam="aksi" besar onklik={() => (membayar = true)}>Bayar utang</Tombol>{/if}
    {/if}
  {/snippet}
</DuaBidang>

{#if membayar && kini}
  {const { id, nama } = $derived(kini)}
  <IsiUang
    judul="Bayar ke {nama}" maks={utang} tombol="Bayar" tutup={() => (membayar = false)}
    awal="Utangnya {rp(utang)}. Boleh dibayar sebagian."
    sesudah={(sisa) => (sisa ? `Sisa utang ${rp(sisa)}` : 'Utangnya lunas')}
    simpan={async (nilai, metode) => {
      await bayarUtang(id, nilai, metode)
      membayar = false
      kasir.kabari(`${rp(nilai)} dibayar ke ${nama}`)
    }}
  />
{/if}

<style>
  .alat {
    display: flex;
    gap: 10px;
    padding: 4px var(--tepi) 10px;
    flex: none;
  }
  .alat :global(button) {
    min-height: 48px;
  }
  .daftar {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--j6);
  }
  h2,
  h3 {
    margin: 8px 0;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  h3 {
    margin-top: 22px;
  }
  .tempo {
    margin-bottom: 18px;
  }
  .daftar ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .daftar li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: 100%;
    min-height: 62px;
    padding: 8px 16px;
    background: var(--kertas);
    line-height: 1.38;
  }
  .daftar button:focus-visible {
    outline-offset: -4px;
  }
  .daftar .pilih {
    box-shadow: inset 0 0 0 3px var(--tinta);
  }
  li span:first-child {
    display: grid;
    min-width: 0;
  }
  .kanan {
    display: grid;
    text-align: right;
    flex: none;
  }
  .lewat {
    color: var(--bahaya);
    font-weight: 600;
  }
  b {
    font-size: 1rem;
    font-weight: 650;
  }
  .tagihan {
    margin-top: 10px;
  }
  .tagihan li {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--garis);
    line-height: 1.38;
  }
  .tagihan b {
    font-weight: 600;
  }
  dl {
    margin-top: 14px;
  }
  dl div {
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    gap: 12px;
    padding: 6px 0;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  .ubah {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 10px;
    border-radius: var(--sudut);
    font-weight: 600;
  }
</style>
