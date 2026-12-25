<script lang="ts">
  import { untrack } from 'svelte'
  import '../../komponen/ikon-kelola.ts'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { acak } from '../../inti/jam.ts'
  import type { Tahap } from '../../inti/jenis.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: Tahap[] } = $props()

  const asal = $derived(data.setelan.tahap)
  let isi = $state<Tahap[]>(untrack(() => awal ?? asal.map((x) => ({ ...x }))))

  function geser(i: number, arah: number) {
    const [x] = isi.splice(i, 1)
    isi.splice(i + arah, 0, x)
  }
  /** Tahap baru masuk sebelum "siap diambil", karena dua yang terakhir punya arti sendiri. */
  const tambah = () => isi.splice(Math.max(0, isi.length - 2), 0, { id: `t${acak(6)}`, nama: '' })
  const arti = (i: number) => (i === isi.length - 1 ? t('Sudah diambil: pesanannya selesai.', 'Picked up: the order is done.') : i === isi.length - 2 ? t('Siap diambil: pembelinya bisa dikabari.', 'Ready for pickup: you can let the customer know.') : '')

  async function simpan() {
    for (const x of isi) x.nama = x.nama.trim()
    if (isi.some((x) => !x.nama)) throw new Error(t('Beri nama setiap tahapnya.', 'Name every stage.'))
    const pesanan = [...data.pesanan.values()].filter((p) => p.tahap)
    for (const a of asal) {
      const n = pesanan.filter((p) => p.tahap === a.id).length
      const masih = n === 1 ? '1 order is' : `${n} orders are`
      if (n && !isi.some((x) => x.id === a.id))
        throw new Error(t(`Masih ada ${n} pesanan di tahap ${a.nama}. Pindahkan dulu, baru tahapnya dihapus.`, `${masih} still at the ${a.nama} stage. Move ${n === 1 ? 'it' : 'them'} before deleting the stage.`))
      if (n && isi.at(-1)!.id === a.id && asal.at(-1)!.id !== a.id)
        throw new Error(t(`Masih ada ${n} pesanan di tahap ${a.nama}, jadi belum bisa dijadikan tahap terakhir.`, `${masih} still at the ${a.nama} stage, so that stage can't be last yet.`))
    }
    await aturSetelan({ tahap: $state.snapshot(isi) })
  }
</script>

<Isi bagian="tahap" {isi} {asal} {simpan}>
  <p class="redup">{t('Urutan pengerjaan dari barang diterima sampai diambil. Dua yang terakhir punya arti sendiri.', 'The steps from drop-off to pickup. The last two have a special meaning.')}</p>
  <ol>
    {#each isi as x, i (x.id)}
      <li>
        <Isian label={t(`Nama tahap ${i + 1}`, `Stage ${i + 1} name`)} tanpaLabel bind:nilai={x.nama} maks={30} contoh={t('Nama tahap', 'Stage name')} ket={arti(i)} />
        <span class="alat">
          <button type="button" aria-label={t(`Naikkan ${x.nama}`, `Move ${x.nama} up`)} disabled={!i} onclick={() => geser(i, -1)}><Ikon nama="arrow-up" ukuran={18} /></button>
          <button type="button" aria-label={t(`Turunkan ${x.nama}`, `Move ${x.nama} down`)} disabled={i === isi.length - 1} onclick={() => geser(i, 1)}><Ikon nama="arrow-down" ukuran={18} /></button>
          <button type="button" aria-label={t(`Hapus ${x.nama}`, `Delete ${x.nama}`)} disabled={isi.length < 3} onclick={() => isi.splice(i, 1)}><Ikon nama="trash" ukuran={18} /></button>
        </span>
      </li>
    {/each}
  </ol>
  <div><Tombol ikon="plus" onklik={tambah}>{t('Tambah tahap', 'Add stage')}</Tombol></div>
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
