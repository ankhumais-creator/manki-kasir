<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import * as db from '../../data/db.ts'
  import { acak } from '../../inti/jam.ts'
  import type { Meja } from '../../inti/jenis.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Formulir from './Formulir.svelte'

  const { meja, cabang } = $derived(data.setelan)
  const banyakCabang = $derived(cabang.length > 1)
  const PILIH_CABANG = $derived([{ id: '', teks: 'Semua cabang' }, ...cabang.map((c) => ({ id: c.id, teks: c.nama }))])

  /** Meja menurut ruang dan cabangnya, urut seperti yang dibuat. */
  const ruang = $derived.by(() => {
    const hasil = new Map<string, { kunci: string; ruang: string; cabang: string; isi: Meja[] }>()
    for (const m of meja) {
      const kunci = `${m.cabang ?? ''}|${m.ruang ?? ''}`
      if (!hasil.get(kunci)?.isi.push(m)) hasil.set(kunci, { kunci, ruang: m.ruang ?? '', cabang: m.cabang ?? '', isi: [m] })
    }
    return [...hasil.values()]
  })
  const saranRuang = $derived([...new Set(meja.flatMap((m) => m.ruang || []))])

  type Dalam = { jenis: 'tambah' } | { jenis: 'meja'; id: string } | { jenis: 'ruang'; kunci: string }
  let dalam = $state.raw<Dalam | null>(null)
  const kembali = () => (dalam = null)
  $effect(() => {
    if (dalam) return tahanMundur(() => (kembali(), true))
  })

  let nama = $state('')
  let isiRuang = $state('')
  let isiCabang = $state('')
  let cara = $state<'nomor' | 'nama'>('nomor')
  let dari = $state<number | undefined>()
  let sampai = $state<number | undefined>()

  function buka(d: Dalam) {
    dalam = d
    if (d.jenis === 'meja') {
      const m = meja.find((m) => m.id === d.id)!
      ;[nama, isiRuang, isiCabang] = [m.nama, m.ruang ?? '', m.cabang ?? '']
    } else if (d.jenis === 'ruang') isiRuang = ruang.find((r) => r.kunci === d.kunci)!.ruang
    else {
      const terakhir = meja.reduce((t, m) => Math.max(t, /^\d{1,4}$/.test(m.nama) ? Number(m.nama) : 0), 0)
      ;[nama, isiRuang, isiCabang] = ['', meja.at(-1)?.ruang ?? '', '']
      ;[dari, sampai] = [(terakhir + 1) * 1000, (terakhir + 4) * 1000]
    }
  }

  /** Nama meja tidak boleh kembar di tempat yang sama, karena tampil sebagai "Meja 4" di struk dan tiket. */
  const bentrok = (nama: string, cabang: string, kecuali?: string) =>
    meja.some((m) => m.id !== kecuali && m.nama.toLowerCase() === nama.toLowerCase() && (!m.cabang || !cabang || m.cabang === cabang))
  const calon = $derived.by(() => {
    if (cara === 'nama') return nama.trim() ? [nama.trim()] : []
    const a = Math.round((dari ?? 0) / 1000), z = Math.round((sampai ?? 0) / 1000)
    return a > 0 && z >= a && z - a < 200 ? Array.from({ length: z - a + 1 }, (_, i) => String(a + i)) : []
  })
  const baru = $derived(calon.filter((n) => !bentrok(n, isiCabang)))
  const ringkas = (n: string[]) => (n.length > 4 ? `${n[0]} sampai ${n.at(-1)}` : n.join(', '))

  const rapi = (m: Meja): Meja => ({ id: m.id, nama: m.nama, ...(m.ruang?.trim() && { ruang: m.ruang.trim() }), ...(m.cabang && { cabang: m.cabang }) })
  async function tambah() {
    if (!calon.length) throw new Error(cara === 'nama' ? 'Isi nama mejanya.' : 'Isi nomor meja pertama dan terakhirnya.')
    if (!baru.length) throw new Error(`Meja ${ringkas(calon)} sudah ada.`)
    const lama = meja, n = baru.length
    await aturSetelan({ meja: [...lama, ...baru.map((nama) => rapi({ id: `m${acak(6)}`, nama, ruang: isiRuang, cabang: isiCabang }))] })
    kasir.kabari(`${n} meja ditambahkan`, () => void aturSetelan({ meja: lama }))
    kembali()
  }
  async function simpanMeja() {
    const id = dalam?.jenis === 'meja' ? dalam.id : ''
    if (!nama.trim()) throw new Error('Isi nama mejanya.')
    if (bentrok(nama.trim(), isiCabang, id)) throw new Error(`Meja ${nama.trim()} sudah ada.`)
    await aturSetelan({ meja: meja.map((m) => (m.id === id ? rapi({ id, nama: nama.trim(), ruang: isiRuang, cabang: isiCabang }) : m)) })
    kasir.kabari('Tersimpan')
    kembali()
  }
  async function simpanRuang() {
    const isi = new Set(dalam?.jenis === 'ruang' ? ruang.find((r) => r.kunci === (dalam as { kunci: string }).kunci)!.isi.map((m) => m.id) : [])
    await aturSetelan({ meja: meja.map((m) => (isi.has(m.id) ? rapi({ ...m, ruang: isiRuang }) : m)) })
    kasir.kabari('Tersimpan')
    kembali()
  }
  async function hapus(id: string) {
    const lama = meja, { nama } = meja.find((m) => m.id === id)!
    try {
      // Meja bisa dipakai bersama beberapa cabang, jadi yang dilihat pesanan di semua cabang.
      const dipakai = [...(await db.semuaIsi('pesanan')).values()].some((p) => p.buka && p.meja === id)
      if (dipakai) return kasir.kabari(`Meja ${nama} masih ada pesanannya. Selesaikan atau pindahkan dulu`)
      await aturSetelan({ meja: lama.filter((m) => m.id !== id) })
      kasir.kabari(`Meja ${nama} dihapus`, () => void aturSetelan({ meja: lama }))
      kembali()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

{#if dalam}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />Semua meja</button>
  {#if dalam.jenis === 'tambah'}
    <Formulir tombol={baru.length > 1 ? `Tambah ${baru.length} meja` : 'Tambah meja'} simpan={tambah}>
      <Segmen label="Cara menamai" pilihan={[{ id: 'nomor', teks: 'Bernomor' }, { id: 'nama', teks: 'Pakai nama' }]} terpilih={cara} onpilih={(c) => (cara = c)} />
      {#if cara === 'nomor'}
        <div class="dua">
          <Isian label="Dari nomor" jenis="jumlah" bind:nilai={dari} />
          <Isian label="Sampai nomor" jenis="jumlah" bind:nilai={sampai} />
        </div>
      {:else}
        <Isian label="Nama meja" bind:nilai={nama} maks={16} contoh="VIP" fokus />
      {/if}
      <Isian label="Ruang" bind:nilai={isiRuang} maks={24} saran={saranRuang} contoh="Teras" ket="Boleh dikosongkan kalau hanya satu ruang." />
      {#if banyakCabang}<Pilih label="Ada di" bind:nilai={isiCabang} pilihan={PILIH_CABANG} />{/if}
      {#if calon.length}
        <p class="redup" aria-live="polite">
          {baru.length ? `Meja ${ringkas(baru)}${isiRuang.trim() ? ` di ${isiRuang.trim()}` : ''}.` : ''}
          {baru.length < calon.length ? `${ringkas(calon.filter((n) => !baru.includes(n)))} sudah ada, jadi dilewati.` : ''}
        </p>
      {/if}
    </Formulir>
  {:else if dalam.jenis === 'meja'}
    {const id = $derived(dalam.id)}
    <Formulir tombol="Simpan" simpan={simpanMeja}>
      <Isian label="Nama atau nomor" bind:nilai={nama} maks={16} />
      <Isian label="Ruang" bind:nilai={isiRuang} maks={24} saran={saranRuang} contoh="Teras" />
      {#if banyakCabang}<Pilih label="Ada di" bind:nilai={isiCabang} pilihan={PILIH_CABANG} />{/if}
    </Formulir>
    <div class="akhir"><Tombol ragam="bahaya" onklik={() => hapus(id)}>Hapus meja ini</Tombol></div>
  {:else}
    <Formulir tombol="Simpan" simpan={simpanRuang}>
      <Isian label="Nama ruang" bind:nilai={isiRuang} maks={24} contoh="Teras" fokus />
    </Formulir>
  {/if}
{:else}
  {#each ruang as r (r.kunci)}
    <section>
      <header>
        <h3>{r.ruang || (ruang.length > 1 ? 'Tanpa ruang' : 'Semua meja')}</h3>
        <span class="redup">{r.isi.length} meja{banyakCabang && r.cabang ? `, ${cabang.find((c) => c.id === r.cabang)?.nama ?? ''}` : ''}</span>
        <button type="button" onclick={() => buka({ jenis: 'ruang', kunci: r.kunci })}>{r.ruang ? 'Ganti nama' : 'Beri nama'}</button>
      </header>
      <ul>
        {#each r.isi as m (m.id)}
          <li><button type="button" aria-label="Meja {m.nama}" onclick={() => buka({ jenis: 'meja', id: m.id })}><span class="potong">{m.nama}</span></button></li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="redup">Belum ada meja. Pesanan dicatat per meja, dan bayarnya belakangan.</p>
  {/each}
  <Tombol ikon="plus" onklik={() => buka({ jenis: 'tambah' })}>Tambah meja</Tombol>
{/if}

<style>
  section {
    margin-bottom: 24px;
  }
  header {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-height: 44px;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  header button {
    min-height: 44px;
    margin-left: auto;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--garis);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(66px, 1fr));
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li button {
    display: grid;
    place-items: center;
    width: 100%;
    height: 56px;
    padding: 0 6px;
    background: var(--kertas);
    font: 780 1.25rem / 1.1 var(--lebar);
    font-stretch: 84%;
  }
  li span {
    max-width: 100%;
  }
  @media (hover: hover) {
    li button:hover {
      background: var(--latar);
    }
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  .dua {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
  }
  p {
    margin-bottom: 14px;
    line-height: 1.45;
  }
  .akhir {
    margin: 20px 0 0 -10px;
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-bottom: 8px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
</style>
