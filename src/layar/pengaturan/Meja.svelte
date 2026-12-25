<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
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
  const PILIH_CABANG = $derived([{ id: '', teks: t('Semua cabang', 'All branches') }, ...cabang.map((c) => ({ id: c.id, teks: c.nama }))])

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
  const ringkas = (n: string[]) => (n.length > 4 ? t(`${n[0]} sampai ${n.at(-1)}`, `${n[0]} to ${n.at(-1)}`) : n.join(', '))
  const sebutMeja = (n: string[]) => t(`Meja ${ringkas(n)}`, `${n.length === 1 ? 'Table' : 'Tables'} ${ringkas(n)}`)

  const rapi = (m: Meja): Meja => ({ id: m.id, nama: m.nama, ...(m.ruang?.trim() && { ruang: m.ruang.trim() }), ...(m.cabang && { cabang: m.cabang }) })
  async function tambah() {
    if (!calon.length) throw new Error(cara === 'nama' ? t('Isi nama mejanya.', 'Enter the table name.') : t('Isi nomor meja pertama dan terakhirnya.', 'Enter the first and last table numbers.'))
    if (!baru.length) throw new Error(t(`${sebutMeja(calon)} sudah ada.`, `${sebutMeja(calon)} already ${calon.length === 1 ? 'exists' : 'exist'}.`))
    const lama = meja, n = baru.length
    await aturSetelan({ meja: [...lama, ...baru.map((nama) => rapi({ id: `m${acak(6)}`, nama, ruang: isiRuang, cabang: isiCabang }))] })
    kasir.kabari(t(`${n} meja ditambahkan`, `${n} ${n === 1 ? 'table' : 'tables'} added`), () => void aturSetelan({ meja: lama }))
    kembali()
  }
  async function simpanMeja() {
    const id = dalam?.jenis === 'meja' ? dalam.id : ''
    if (!nama.trim()) throw new Error(t('Isi nama mejanya.', 'Enter the table name.'))
    if (bentrok(nama.trim(), isiCabang, id)) throw new Error(t(`Meja ${nama.trim()} sudah ada.`, `Table ${nama.trim()} already exists.`))
    await aturSetelan({ meja: meja.map((m) => (m.id === id ? rapi({ id, nama: nama.trim(), ruang: isiRuang, cabang: isiCabang }) : m)) })
    kasir.kabari(t('Tersimpan', 'Saved'))
    kembali()
  }
  async function simpanRuang() {
    const isi = new Set(dalam?.jenis === 'ruang' ? ruang.find((r) => r.kunci === (dalam as { kunci: string }).kunci)!.isi.map((m) => m.id) : [])
    await aturSetelan({ meja: meja.map((m) => (isi.has(m.id) ? rapi({ ...m, ruang: isiRuang }) : m)) })
    kasir.kabari(t('Tersimpan', 'Saved'))
    kembali()
  }
  async function hapus(id: string) {
    const lama = meja, { nama } = meja.find((m) => m.id === id)!
    try {
      // Meja bisa dipakai bersama beberapa cabang, jadi yang dilihat pesanan di semua cabang.
      const dipakai = [...(await db.semuaIsi('pesanan')).values()].some((p) => p.buka && p.meja === id)
      if (dipakai) return kasir.kabari(t(`Meja ${nama} masih ada pesanannya. Selesaikan atau pindahkan dulu`, `Table ${nama} still has an order. Finish or move it first`))
      await aturSetelan({ meja: lama.filter((m) => m.id !== id) })
      kasir.kabari(t(`Meja ${nama} dihapus`, `Table ${nama} deleted`), () => void aturSetelan({ meja: lama }))
      kembali()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

{#if dalam}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />{t('Semua meja', 'All tables')}</button>
  {#if dalam.jenis === 'tambah'}
    <Formulir tombol={baru.length > 1 ? t(`Tambah ${baru.length} meja`, `Add ${baru.length} tables`) : t('Tambah meja', 'Add table')} simpan={tambah}>
      <Segmen label={t('Cara menamai', 'Naming')} pilihan={[{ id: 'nomor', teks: t('Bernomor', 'Numbered') }, { id: 'nama', teks: t('Pakai nama', 'By name') }]} terpilih={cara} onpilih={(c) => (cara = c)} />
      {#if cara === 'nomor'}
        <div class="dua">
          <Isian label={t('Dari nomor', 'From number')} jenis="jumlah" bind:nilai={dari} />
          <Isian label={t('Sampai nomor', 'To number')} jenis="jumlah" bind:nilai={sampai} />
        </div>
      {:else}
        <Isian label={t('Nama meja', 'Table name')} bind:nilai={nama} maks={16} contoh="VIP" fokus />
      {/if}
      <Isian label={t('Ruang', 'Area')} bind:nilai={isiRuang} maks={24} saran={saranRuang} contoh={t('Teras', 'Patio')} ket={t('Boleh dikosongkan kalau cuma satu ruang.', 'Leave empty if you have just one area.')} />
      {#if banyakCabang}<Pilih label={t('Cabang', 'Branch')} bind:nilai={isiCabang} pilihan={PILIH_CABANG} />{/if}
      {#if calon.length}
        <p class="redup" aria-live="polite">
          {baru.length ? t(`${sebutMeja(baru)}${isiRuang.trim() ? ` di ${isiRuang.trim()}` : ''}.`, `${sebutMeja(baru)}${isiRuang.trim() ? ` in ${isiRuang.trim()}` : ''}.`) : ''}
          {baru.length < calon.length ? t(`${ringkas(calon.filter((n) => !baru.includes(n)))} sudah ada, jadi dilewati.`, `Skipping ${ringkas(calon.filter((n) => !baru.includes(n)))}, already added.`) : ''}
        </p>
      {/if}
    </Formulir>
  {:else if dalam.jenis === 'meja'}
    {const id = $derived(dalam.id)}
    <Formulir tombol={t('Simpan', 'Save')} simpan={simpanMeja}>
      <Isian label={t('Nama atau nomor', 'Name or number')} bind:nilai={nama} maks={16} />
      <Isian label={t('Ruang', 'Area')} bind:nilai={isiRuang} maks={24} saran={saranRuang} contoh={t('Teras', 'Patio')} />
      {#if banyakCabang}<Pilih label={t('Cabang', 'Branch')} bind:nilai={isiCabang} pilihan={PILIH_CABANG} />{/if}
    </Formulir>
    <div class="akhir"><Tombol ragam="bahaya" onklik={() => hapus(id)}>{t('Hapus meja ini', 'Delete table')}</Tombol></div>
  {:else}
    <Formulir tombol={t('Simpan', 'Save')} simpan={simpanRuang}>
      <Isian label={t('Nama ruang', 'Area name')} bind:nilai={isiRuang} maks={24} contoh={t('Teras', 'Patio')} fokus />
    </Formulir>
  {/if}
{:else}
  {#each ruang as r (r.kunci)}
    <section>
      <header>
        <h3>{r.ruang || (ruang.length > 1 ? t('Tanpa ruang', 'No area') : t('Semua meja', 'All tables'))}</h3>
        <span class="redup">{t(`${r.isi.length} meja`, `${r.isi.length} ${r.isi.length === 1 ? 'table' : 'tables'}`)}{banyakCabang && r.cabang ? `, ${cabang.find((c) => c.id === r.cabang)?.nama ?? ''}` : ''}</span>
        <button type="button" onclick={() => buka({ jenis: 'ruang', kunci: r.kunci })}>{r.ruang ? t('Ganti nama', 'Rename') : t('Beri nama', 'Name it')}</button>
      </header>
      <ul>
        {#each r.isi as m (m.id)}
          <li><button type="button" aria-label={t(`Meja ${m.nama}`, `Table ${m.nama}`)} onclick={() => buka({ jenis: 'meja', id: m.id })}><span class="potong">{m.nama}</span></button></li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="redup">{t('Belum ada meja. Pesanan dicatat per meja, dan bayarnya belakangan.', 'No tables yet. Orders are tracked per table and paid later.')}</p>
  {/each}
  <Tombol ikon="plus" onklik={() => buka({ jenis: 'tambah' })}>{t('Tambah meja', 'Add table')}</Tombol>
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
