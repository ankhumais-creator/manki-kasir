<script lang="ts">
  import { periksaData } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { bacaCadangan, type Cadangan } from '../../data/cadangan.ts'
  import * as db from '../../data/db.ts'
  import { angka } from '../../inti/uang.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { perangkat } from './perangkat.svelte.ts'
  import Pulihkan from './Pulihkan.svelte'

  const persen = (n: number) => `${Math.round(n * 100)}%`

  // ---------- pulihkan ----------

  let calon = $state.raw<Cadangan | null>(null)
  let membaca = $state(false)
  let salah = $state('')
  async function pilihBerkas(e: Event & { currentTarget: HTMLInputElement }) {
    const berkas = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!berkas) return
    membaca = true
    salah = ''
    try {
      calon = await bacaCadangan(berkas)
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      membaca = false
    }
  }

  // ---------- periksa ----------

  let periksa = $state<number | null>(null)
  let hasil = $state('')
  async function jalankanPeriksa() {
    periksa = 0
    hasil = ''
    try {
      const [beda, semua] = [await periksaData((n) => (periksa = n)), await db.banyakDokumen()]
      hasil = beda ? `${angka(beda)} angka tidak cocok dan sudah dihitung ulang dari catatannya.` : `Semuanya cocok. ${angka(semua)} catatan diperiksa.`
    } catch (e) {
      hasil = pesanSalah(e)
    } finally {
      periksa = null
    }
  }

  // ---------- penyimpanan ----------

  let permanen = $state<boolean | null>(null)
  let terpakai = $state('')
  let ditolak = $state(false)
  const ukuran = (b: number) =>
    b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : b >= 1e6 ? `${angka(b / 1e6)} MB` : `${angka(Math.max(1, b / 1e3))} KB`
  async function lihatPenyimpanan() {
    permanen = (await navigator.storage?.persisted?.()) ?? null
    const e = await navigator.storage?.estimate?.()
    if (e?.quota) terpakai = `${ukuran(e.usage ?? 0)} terpakai, masih muat ${ukuran(e.quota - (e.usage ?? 0))}`
  }
  void lihatPenyimpanan()
  async function mintaPermanen() {
    ditolak = !(await navigator.storage.persist())
    await lihatPenyimpanan()
  }
</script>

<section>
  <h3>Cadangan</h3>
  <p class={perangkat.rawan ? 'rawan' : ''}>{perangkat.tulisan}.</p>
  <p class="redup">
    Kalau perangkat ini hilang atau rusak, hanya berkas cadangan yang bisa mengembalikan data {data.setelan.nama}. Simpan di
    luar perangkat ini: Google Drive, WhatsApp, atau flashdisk.
  </p>
  <Tombol ragam={perangkat.rawan ? 'aksi' : 'biasa'} ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null} onklik={perangkat.cadangkan}>
    {perangkat.kemajuan === null ? 'Cadangkan sekarang' : `Menyusun berkas, ${persen(perangkat.kemajuan)}`}
  </Tombol>
</section>

<section>
  <h3>Pulihkan</h3>
  <p class="redup">Buka berkas cadangan Manki (.manki). Isinya diperiksa dulu, dan belum ada yang berubah sebelum kamu setujui.</p>
  <label class={{ sibuk: membaca }}>
    <Ikon nama="cloud-arrow-down" />
    {membaca ? 'Memeriksa berkas' : 'Pilih berkas cadangan'}
    <input type="file" accept=".manki,application/gzip,application/octet-stream" disabled={membaca} onchange={pilihBerkas} />
  </label>
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
</section>

<section>
  <h3>Periksa data</h3>
  <p class="redup">Menghitung ulang stok, utang, dan laporan dari semua catatan, lalu membandingkannya dengan yang tampil.</p>
  <Tombol ikon="arrows-clockwise" nonaktif={periksa !== null} onklik={jalankanPeriksa}>
    {periksa === null ? 'Periksa sekarang' : `Memeriksa, ${persen(periksa)}`}
  </Tombol>
  {#if hasil}<p role="status">{hasil}</p>{/if}
</section>

{#if permanen !== null}
  <section>
    <h3>Penyimpanan</h3>
    <p>{permanen ? 'Data toko disimpan permanen di perangkat ini.' : 'Browser masih boleh menghapus data ini kalau penyimpanan penuh.'}</p>
    {#if terpakai}<p class="redup angka">{terpakai}.</p>{/if}
    {#if !permanen}
      <Tombol onklik={mintaPermanen}>Simpan permanen</Tombol>
      {#if ditolak}<p class="salah" role="alert">Browser belum mengizinkan. Pasang Manki ke layar depan dulu, lalu coba lagi.</p>{/if}
    {/if}
  </section>
{/if}

{#if calon}<Pulihkan cadangan={calon} tutup={() => (calon = null)} />{/if}

<style>
  section {
    display: grid;
    gap: 10px;
    justify-items: start;
    padding: 20px 0;
    border-top: 1px solid var(--garis);
  }
  section:first-child {
    padding-top: 0;
    border: 0;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .rawan {
    color: var(--bahaya);
    font-weight: 650;
  }
  label {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    padding: 0 16px;
    background: var(--kertas);
    border-radius: var(--sudut);
    font-weight: 600;
    cursor: pointer;
  }
  label:focus-within {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .sibuk {
    color: var(--mati-tinta);
    background: var(--mati);
  }
  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
</style>
