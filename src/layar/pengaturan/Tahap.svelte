<script lang="ts">
  import { untrack } from 'svelte'
  import '../../komponen/ikon-kelola.ts'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { acak } from '../../inti/jam.ts'
  import type { Tahap } from '../../inti/jenis.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: Tahap[] } = $props()

  const asal = $derived(data.setelan.tahap)
  let isi = $state<Tahap[]>(untrack(() => awal ?? asal.map((t) => ({ ...t }))))

  function geser(i: number, arah: number) {
    const [t] = isi.splice(i, 1)
    isi.splice(i + arah, 0, t)
  }
  /** Tahap baru masuk sebelum "siap diambil", karena dua yang terakhir punya arti sendiri. */
  const tambah = () => isi.splice(Math.max(0, isi.length - 2), 0, { id: `t${acak(6)}`, nama: '' })
  const arti = (i: number) => (i === isi.length - 1 ? 'Sudah diambil: pesanannya selesai.' : i === isi.length - 2 ? 'Siap diambil: pembelinya bisa dikabari.' : '')

  async function simpan() {
    for (const t of isi) t.nama = t.nama.trim()
    if (isi.some((t) => !t.nama)) throw new Error('Beri nama setiap tahapnya.')
    const pesanan = [...data.pesanan.values()].filter((p) => p.tahap)
    for (const t of asal) {
      const n = pesanan.filter((p) => p.tahap === t.id).length
      if (n && !isi.some((x) => x.id === t.id)) throw new Error(`Masih ada ${n} pesanan di tahap ${t.nama}. Pindahkan dulu, baru tahapnya dihapus.`)
      if (n && isi.at(-1)!.id === t.id && asal.at(-1)!.id !== t.id) throw new Error(`Masih ada ${n} pesanan di tahap ${t.nama}, jadi belum bisa dijadikan tahap terakhir.`)
    }
    await aturSetelan({ tahap: $state.snapshot(isi) })
  }
</script>

<Isi bagian="tahap" {isi} {asal} {simpan}>
  <p class="redup">Urutan pengerjaan dari barang diterima sampai diambil. Dua yang terakhir punya arti sendiri.</p>
  <ol>
    {#each isi as t, i (t.id)}
      <li>
        <Isian label="Nama tahap {i + 1}" tanpaLabel bind:nilai={t.nama} maks={30} contoh="Nama tahap" ket={arti(i)} />
        <span class="alat">
          <button type="button" aria-label="Naikkan {t.nama}" disabled={!i} onclick={() => geser(i, -1)}><Ikon nama="arrow-up" ukuran={18} /></button>
          <button type="button" aria-label="Turunkan {t.nama}" disabled={i === isi.length - 1} onclick={() => geser(i, 1)}><Ikon nama="arrow-down" ukuran={18} /></button>
          <button type="button" aria-label="Hapus {t.nama}" disabled={isi.length < 3} onclick={() => isi.splice(i, 1)}><Ikon nama="trash" ukuran={18} /></button>
        </span>
      </li>
    {/each}
  </ol>
  <div><Tombol ikon="plus" onklik={tambah}>Tambah tahap</Tombol></div>
</Isi>

<style>
  p {
    line-height: 1.45;
  }
  ol {
    display: grid;
    gap: 10px;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .alat {
    display: flex;
    height: 48px;
  }
  .alat button {
    display: grid;
    place-items: center;
    width: 44px;
    border-radius: var(--sudut);
  }
  .alat button:first-child {
    margin-left: 4px;
  }
  .alat button:disabled {
    color: var(--mati);
  }
  @media (hover: hover) {
    .alat button:hover:not(:disabled) {
      background: var(--kertas);
    }
  }
</style>
