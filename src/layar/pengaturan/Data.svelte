<script lang="ts">
  import { periksaData } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { bacaCadangan, type Cadangan } from '../../data/cadangan.ts'
  import * as db from '../../data/db.ts'
  import { t } from '../../inti/bahasa.ts'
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
      hasil = beda
        ? t(`${angka(beda)} angka nggak cocok dan sudah dihitung ulang dari catatannya.`, beda === 1 ? "1 number didn't match and was recalculated from the records." : `${angka(beda)} numbers didn't match and were recalculated from the records.`)
        : t(`Semuanya cocok. ${angka(semua)} catatan diperiksa.`, `Everything matches. ${angka(semua)} ${semua === 1 ? 'record' : 'records'} checked.`)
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
    if (e?.quota) terpakai = t(`${ukuran(e.usage ?? 0)} terpakai, masih muat ${ukuran(e.quota - (e.usage ?? 0))}`, `${ukuran(e.usage ?? 0)} used, ${ukuran(e.quota - (e.usage ?? 0))} free`)
  }
  void lihatPenyimpanan()
  async function mintaPermanen() {
    ditolak = !(await navigator.storage.persist())
    await lihatPenyimpanan()
  }
</script>

<section>
  <h3>{t('Cadangan', 'Backup')}</h3>
  <p class={perangkat.rawan ? 'rawan' : ''}>{perangkat.tulisan}.</p>
  <p class="redup">
    {t(
      `Kalau perangkat ini hilang atau rusak, cuma berkas cadangan yang bisa balikin data ${data.setelan.nama}. Simpan di luar perangkat ini: Google Drive, WhatsApp, atau flashdisk.`,
      `If this device is lost or broken, only a backup file can bring back the data for ${data.setelan.nama}. Keep it off this device: Google Drive, WhatsApp, or a USB drive.`,
    )}
  </p>
  <Tombol ragam={perangkat.rawan ? 'aksi' : 'biasa'} ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null} onklik={perangkat.cadangkan}>
    {perangkat.kemajuan === null ? t('Cadangkan sekarang', 'Back up now') : t(`Menyusun berkas, ${persen(perangkat.kemajuan)}`, `Building file, ${persen(perangkat.kemajuan)}`)}
  </Tombol>
</section>

<section>
  <h3>{t('Pulihkan', 'Restore')}</h3>
  <p class="redup">{t('Buka berkas cadangan Manki (.manki). Isinya diperiksa dulu, dan belum ada yang berubah sebelum kamu setujui.', 'Open a Manki backup file (.manki). It gets checked first, and nothing changes until you confirm.')}</p>
  <label class={{ sibuk: membaca }}>
    <Ikon nama="cloud-arrow-down" />
    {membaca ? t('Memeriksa berkas', 'Checking file') : t('Pilih berkas cadangan', 'Choose backup file')}
    <input type="file" accept=".manki,application/gzip,application/octet-stream" disabled={membaca} onchange={pilihBerkas} />
  </label>
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
</section>

<section>
  <h3>{t('Periksa data', 'Check data')}</h3>
  <p class="redup">{t('Hitung ulang stok, utang, dan laporan dari semua catatan, lalu bandingkan dengan yang tampil.', "Recalculates stock, debts, and reports from all records, then compares them with what's shown.")}</p>
  <Tombol ikon="arrows-clockwise" nonaktif={periksa !== null} onklik={jalankanPeriksa}>
    {periksa === null ? t('Periksa sekarang', 'Check now') : t(`Memeriksa, ${persen(periksa)}`, `Checking, ${persen(periksa)}`)}
  </Tombol>
  {#if hasil}<p role="status">{hasil}</p>{/if}
</section>

{#if permanen !== null}
  <section>
    <h3>{t('Penyimpanan', 'Storage')}</h3>
    <p>{permanen ? t('Data toko disimpan permanen di perangkat ini.', 'Shop data is kept permanently on this device.') : t('Browser masih boleh menghapus data ini kalau penyimpanan penuh.', 'The browser can still delete this data if storage fills up.')}</p>
    {#if terpakai}<p class="redup angka">{terpakai}.</p>{/if}
    {#if !permanen}
      <Tombol onklik={mintaPermanen}>{t('Simpan permanen', 'Keep permanently')}</Tombol>
      {#if ditolak}<p class="salah" role="alert">{t('Browser belum mengizinkan. Pasang Manki di layar utama dulu, lalu coba lagi.', "The browser didn't allow it. Add Manki to your home screen first, then try again.")}</p>{/if}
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
