<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah, type Kejadian, type Opsi } from '../../aplikasi/data.svelte.ts'
  import { kategoriBernama } from '../../aplikasi/impor.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Kategori } from '../../inti/jenis.ts'

  /** Tambah, ganti nama, urutkan, dan hapus kategori. Tiap perubahan langsung tersimpan. */
  let { opsi }: { opsi?: Opsi } = $props()

  const daftar = $derived(data.setelan.kategori)
  const banyak = $derived.by(() => {
    const n: Record<string, number> = {}
    for (const b of data.barang) n[b.kategori] = (n[b.kategori] ?? 0) + 1
    return n
  })
  let terbuka = $state('')
  let nama = $state('')
  let baru = $state('')
  let pindahKe = $state('')
  let sibuk = $state(false)

  async function lakukan(kerja: () => Promise<unknown>) {
    if (sibuk) return
    sibuk = true
    try {
      await kerja()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
  const tulis = (kategori: Kategori[]) => aturSetelan({ kategori }, opsi)
  const kembar = (n: string, id = '') => daftar.some((k) => k.id !== id && k.nama.toLowerCase() === n.trim().toLowerCase())

  function buka(k: Kategori) {
    terbuka = terbuka === k.id ? '' : k.id
    nama = k.nama
    pindahKe = daftar.find((x) => x.id !== k.id)?.id ?? ''
  }
  const tambah = () =>
    baru.trim() && !kembar(baru) && lakukan(async () => {
      await kategoriBernama(baru, opsi)
      baru = ''
    })
  const ganti = (k: Kategori) =>
    nama.trim() && !kembar(nama, k.id) && lakukan(async () => {
      await tulis(daftar.map((x) => (x.id === k.id ? { ...x, nama: nama.trim() } : x)))
      terbuka = ''
    })
  function geser(i: number, arah: 1 | -1) {
    const isi = [...daftar]
    ;[isi[i], isi[i + arah]] = [isi[i + arah], isi[i]]
    void lakukan(() => tulis(isi))
  }
  const hapus = (k: Kategori) =>
    lakukan(async () => {
      const pindah = data.barang.filter((b) => b.kategori === k.id)
      const dok: Kejadian[] = []
      for (let i = 0; i < pindah.length; i += 200)
        dok.push(['barang', { barang: pindah.slice(i, i + 200).map((b) => ({ id: b.id, ubah: { kategori: pindahKe } })) }])
      await data.catatSemua([...dok, ['setelan', { ubah: { kategori: daftar.filter((x) => x.id !== k.id) } }]], opsi)
      terbuka = ''
      kasir.kabari(
        pindah.length
          ? t(`${k.nama} dihapus, ${pindah.length} barangnya pindah ke ${data.kategorinya(pindahKe)}`, `${k.nama} deleted, ${pindah.length} ${pindah.length === 1 ? 'item' : 'items'} moved to ${data.kategorinya(pindahKe)}`)
          : t(`${k.nama} dihapus`, `${k.nama} deleted`),
      )
    })
</script>

{#if daftar.length}
  <ul>
    {#each daftar as k, i (k.id)}
      {const isi = $derived(banyak[k.id] ?? 0)}
      <li>
        <div class="satu">
          <button type="button" class="pokok" aria-expanded={terbuka === k.id} onclick={() => buka(k)}>
            <b class="potong">{k.nama}</b>
            <span class="redup">{isi ? t(`${isi} barang`, `${isi} ${isi === 1 ? 'item' : 'items'}`) : t('kosong', 'empty')}</span>
          </button>
          <button type="button" class="geser" aria-label={t(`Naikkan ${k.nama}`, `Move ${k.nama} up`)} disabled={!i || sibuk} onclick={() => geser(i, -1)}><Ikon nama="arrow-up" ukuran={18} /></button>
          <button type="button" class="geser" aria-label={t(`Turunkan ${k.nama}`, `Move ${k.nama} down`)} disabled={i === daftar.length - 1 || sibuk} onclick={() => geser(i, 1)}><Ikon nama="arrow-down" ukuran={18} /></button>
        </div>
        {#if terbuka === k.id}
          <form class="rinci" onsubmit={(e) => (e.preventDefault(), ganti(k))}>
            <Isian label={t('Nama kategori', 'Category name')} bind:nilai={nama} maks={30} fokus salah={kembar(nama, k.id) ? t('Nama ini sudah dipakai kategori lain.', 'Another category has this name.') : undefined} />
            <Tombol ragam="lempeng" nonaktif={!nama.trim() || nama.trim() === k.nama || kembar(nama, k.id)} onklik={() => ganti(k)}>{t('Ganti nama', 'Rename')}</Tombol>
            {#if isi && daftar.length > 1}
              <Pilih label={t(`Kalau dihapus, ${isi} barangnya pindah ke`, isi === 1 ? 'If deleted, its 1 item moves to' : `If deleted, its ${isi} items move to`)} bind:nilai={pindahKe} pilihan={daftar.filter((x) => x.id !== k.id).map((x) => ({ id: x.id, teks: x.nama }))} />
            {/if}
            {#if !isi || daftar.length > 1}
              <Tombol ragam="bahaya" ikon="trash" onklik={() => hapus(k)}>{isi ? t('Pindahkan barangnya, lalu hapus', 'Move items and delete') : t('Hapus kategori', 'Delete category')}</Tombol>
            {:else}
              <p class="redup">{t('Satu-satunya kategori yang berisi barang belum bisa dihapus. Bikin kategori lain dulu.', "You can't delete the only category with items. Add another one first.")}</p>
            {/if}
          </form>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <Kosong judul={t('Belum ada kategori', 'No categories yet')} ket={t('Kategori bikin barang lebih cepat ketemu di layar jual.', 'Categories help you find items faster on the Sell screen.')} />
{/if}

<form class="tambah" onsubmit={(e) => (e.preventDefault(), void tambah())}>
  <Isian label={t('Kategori baru', 'New category')} bind:nilai={baru} maks={30} contoh={t('misalnya Alat tulis', 'e.g. Stationery')} salah={kembar(baru) ? t('Kategori ini sudah ada.', 'This category already exists.') : undefined} />
  <Tombol ikon="plus" nonaktif={!baru.trim() || kembar(baru) || sibuk} onklik={() => void tambah()}>{t('Tambah kategori', 'Add category')}</Tombol>
</form>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li {
    background: var(--kertas);
  }
  .satu {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }
  .pokok {
    flex: 1;
    min-width: 0;
    display: grid;
    align-content: center;
    min-height: 60px;
    padding: 6px 14px;
    line-height: 1.32;
  }
  .pokok:focus-visible {
    outline-offset: -3px;
  }
  .pokok b {
    font-weight: 600;
    font-size: 1rem;
  }
  .pokok span {
    font-size: var(--h-catatan);
  }
  .geser {
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
  }
  .geser:disabled {
    opacity: 0.3;
  }
  .rinci {
    display: grid;
    gap: 12px;
    justify-items: start;
    padding: 4px 14px 14px;
  }
  .rinci > :global(.isian),
  .rinci > :global(.pilih) {
    width: 100%;
  }
  .rinci > :global(button.bahaya) {
    margin-left: -10px;
    white-space: normal;
    text-align: left;
  }
  .tambah {
    display: grid;
    gap: 10px;
    justify-items: start;
    margin-top: 20px;
  }
  .tambah > :global(.isian) {
    width: 100%;
  }
</style>
