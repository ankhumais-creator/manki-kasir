<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { simpanBerkas } from '../../aplikasi/aksi.ts'
  import { pesanSalah, type Opsi } from '../../aplikasi/data.svelte.ts'
  import { jalankanImpor, rencanakan, type Rencana } from '../../aplikasi/impor.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { bacaUang, susunImpor, tebakKolom, tulisCsv, uraiTabel, type KolomImpor } from '../../inti/csv.ts'
  import { angka } from '../../inti/uang.ts'
  import { pasang } from '../stok/keadaan.svelte.ts'
  import BidangKerja from './BidangKerja.svelte'
  import KakiKerja from './KakiKerja.svelte'
  import KepalaKerja from './KepalaKerja.svelte'
  import Lipat from './Lipat.svelte'

  /** Memasukkan banyak barang dari Excel: tempel atau pilih berkas, periksa, lalu simpan. */
  let { opsi, tutup }: { opsi?: Opsi; tutup: () => void } = $props()

  const KOLOM: { id: KolomImpor; nama: string }[] = [
    { id: 'nama', nama: t('Nama barang', 'Item name') }, { id: 'harga', nama: t('Harga jual', 'Price') }, { id: 'modal', nama: t('Harga modal', 'Cost') },
    { id: 'stok', nama: t('Stok', 'Stock') }, { id: 'barcode', nama: 'Barcode' }, { id: 'kategori', nama: t('Kategori', 'Category') },
    { id: 'satuan', nama: t('Satuan', 'Unit') }, { id: 'isi', nama: t('Isi kemasan', 'Size') }, { id: 'batasStok', nama: t('Batas stok', 'Low stock') },
  ]
  const lebar = new MediaQuery('min-width: 760px')

  let wadah = $state<HTMLElement>()
  let teks = $state('')
  let salah = $state('')
  let tabel = $state.raw<string[][] | null>(null)
  let berjudul = $state(true)
  let kolom = $state<Partial<Record<KolomImpor, number>>>({})
  let aturKolom = $state(false)
  let rencana = $state.raw<Rencana | null>(null)
  let lihat = $state<'baru' | 'ubah' | 'salah'>('baru')
  let kemajuan = $state<number | null>(null)
  export const sedangSimpan = () => kemajuan !== null

  // ---------- mengambil isi ----------

  function olah(mentah: string) {
    const isi = uraiTabel(mentah)
    if (!isi.length) return void (salah = t('Belum ada isinya. Salin tabelnya dari Excel, lalu tempel di sini.', 'Nothing here yet. Copy the table from Excel, then paste it here.'))
    salah = ''
    const tebakan = tebakKolom(isi[0])
    berjudul = Object.keys(tebakan).length > 0
    // Tanpa judul: kolom pertama biasanya nama, dan harga adalah kolom angka pertama sesudahnya.
    const uang = isi[0].findIndex((sel, i) => i > 0 && !!sel.trim() && bacaUang(sel) !== null)
    kolom = berjudul ? tebakan : { nama: 0, ...(uang > 0 && { harga: uang }) }
    aturKolom = !berjudul || kolom.nama === undefined || kolom.harga === undefined
    tabel = isi
    susunUlang()
    wadah?.scrollTo(0, 0)
  }
  function tempel(e: ClipboardEvent) {
    const isi = e.clipboardData?.getData('text/plain') ?? ''
    // Satu kata saja berarti masih mengetik; satu tabel langsung diolah tanpa lewat kotaknya.
    if (!/[\t\n]/.test(isi.trim())) return
    e.preventDefault()
    olah(isi)
  }

  function bacaTeks(isi: ArrayBuffer): string {
    const awal = [...new Uint8Array(isi.slice(0, 2))].join()
    if (awal === '80,75' || awal === '208,207')
      throw new Error(t('Ini berkas Excel. Di Excel pilih Simpan Sebagai, lalu CSV. Atau lebih cepat: blok tabelnya, salin, dan tempel di sini.', 'This is an Excel file. In Excel, pick Save As, then CSV. Or faster: select the table, copy it, and paste it here.'))
    if (awal === '255,254') return new TextDecoder('utf-16le').decode(isi)
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(isi)
    } catch {
      return new TextDecoder('windows-1252').decode(isi)
    }
  }
  async function ambilBerkas(e: Event & { currentTarget: HTMLInputElement }) {
    const berkas = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!berkas) return
    try {
      olah(bacaTeks(await berkas.arrayBuffer()))
    } catch (e) {
      salah = pesanSalah(e)
    }
  }
  const contoh = () =>
    simpanBerkas(
      new File(
        [
          tulisCsv([
            [t('Nama', 'Name'), t('Isi', 'Size'), t('Kategori', 'Category'), t('Satuan', 'Unit'), t('Harga', 'Price'), t('Modal', 'Cost'), t('Stok', 'Stock'), 'Barcode'],
            [t('Minyak goreng', 'Cooking oil'), '1 L', t('Sembako', 'Staples'), t('botol', 'bottle'), 18500, 16700, 24, '8991001201235|'],
            [t('Beras ramos', 'Ramos rice'), '', t('Sembako', 'Staples'), 'kg', 14500, 12800, '37,5', ''],
          ]),
        ],
        'contoh-barang.csv',
        { type: 'text/csv' },
      ),
    ).catch(() => {})

  // ---------- mencocokkan ----------

  const pilihanKolom = $derived.by(() => {
    if (!tabel) return []
    const [judul, isi] = berjudul ? [tabel[0], tabel[1]] : [[], tabel[0]]
    const banyak = tabel.slice(0, 50).reduce((n, b) => Math.max(n, b.length), 0)
    return Array.from({ length: banyak }, (_, i) => ({ id: i, teks: [judul[i]?.trim() || t(`Kolom ${i + 1}`, `Column ${i + 1}`), isi?.[i]?.trim().slice(0, 24)].filter(Boolean).join(': ') }))
  })
  const terpetakan = $derived(KOLOM.filter((k) => kolom[k.id] !== undefined).map((k) => k.nama.toLowerCase()))

  function susunUlang() {
    if (!tabel) return
    const { barang, salah } = kolom.nama === undefined ? { barang: [], salah: [] } : susunImpor(berjudul ? tabel : [[], ...tabel], $state.snapshot(kolom))
    const r = rencanakan(barang, salah, kolom.stok !== undefined)
    rencana = r
    lihat = r.baru.length || !(r.ubah.length || r.salah.length) ? 'baru' : r.ubah.length ? 'ubah' : 'salah'
  }

  const banyak = $derived(rencana ? rencana.baru.length + rencana.ubah.length : 0)
  const daftar = $derived.by(() => {
    if (!rencana) return []
    if (lihat === 'salah') return rencana.salah.map((x, i) => ({ kunci: String(i), baris: x.baris, nama: x.sebab, ket: '' }))
    return rencana[lihat].map((x) => ({ kunci: x.id + x.baris, baris: x.baris, nama: x.nama, ket: x.ket }))
  })

  // ---------- menyimpan ----------

  async function simpan() {
    if (!rencana || !banyak || kemajuan !== null) return
    kemajuan = 0
    try {
      await jalankanImpor(rencana, (n) => (kemajuan = n), opsi)
      kasir.kabari(
        [
          rencana.baru.length && t(`${angka(rencana.baru.length)} barang baru`, `${angka(rencana.baru.length)} new ${rencana.baru.length === 1 ? 'item' : 'items'}`),
          rencana.ubah.length && t(`${angka(rencana.ubah.length)} diperbarui`, `${angka(rencana.ubah.length)} updated`),
        ].filter(Boolean).join(', '),
      )
      kemajuan = null
      tutup()
    } catch (e) {
      kemajuan = null
      // Yang sudah masuk dikenali sebagai barang yang sama, jadi sisanya tinggal dilanjutkan.
      susunUlang()
      kasir.kabari(pesanSalah(e))
    }
  }

  function kembali() {
    if (kemajuan !== null) return
    if (tabel) (tabel = null), (rencana = null)
    else tutup()
  }
  pasang(() => (kembali(), true), () => {})
</script>

{#snippet kepala()}<KepalaKerja judul={tabel ? t('Cek isinya', 'Check the data') : t('Impor barang', 'Import items')} {kembali} nonaktif={kemajuan !== null} />{/snippet}

{#snippet cocokkan()}
  <div class="cocok">
    <Sakelar nama={t('Baris pertama judul kolom', 'First row is a header')} ket={t('Matikan kalau baris pertamanya sudah berisi barang', 'Turn off if the first row already has an item')} nyala={berjudul} onubah={(n) => ((berjudul = n), susunUlang())} />
    {#each KOLOM as k (k.id)}
      <Pilih
        label={k.nama}
        bind:nilai={() => kolom[k.id] ?? -1, (n) => ((kolom[k.id] = n === -1 ? undefined : n), susunUlang())}
        pilihan={[{ id: -1, teks: t('Nggak ada', 'None') }, ...pilihanKolom]}
      />
    {/each}
  </div>
{/snippet}

{#snippet isi()}
  {#if !tabel}
    <div class="ambil">
      <p>{t('Blok tabel barangnya di Excel atau Google Sheets beserta judul kolomnya, salin, lalu tempel di sini.', 'In Excel or Google Sheets, select your item table with its headers. Copy it, then paste it here.')}</p>
      <label class="tempel">
        <span class="hanya-pembaca">{t('Tempel tabel barang di sini', 'Paste your item table here')}</span>
        <textarea bind:value={teks} onpaste={tempel} placeholder={t('Nama\tHarga\tModal\tStok\nMinyak goreng\t18500\t16700\t24', 'Name\tPrice\tCost\tStock\nCooking oil\t18500\t16700\t24')} spellcheck="false"></textarea>
      </label>
      {#if salah}<p class="galat" role="alert">{salah}</p>{/if}
      <div class="tombol">
        {#if teks.trim()}<Tombol ragam="lempeng" onklik={() => olah(teks)}>{t('Cek isinya', 'Check data')}</Tombol>{/if}
        <label class="berkas">
          <input type="file" accept=".csv,.txt,.tsv,.xlsx,.xls,text/csv,text/plain" class="hanya-pembaca" onchange={ambilBerkas} data-berkas />
          <Ikon nama="file-csv" ukuran={20} />{t('Pilih berkas CSV', 'Choose CSV file')}
        </label>
        <Tombol ragam="polos" ikon="download-simple" onklik={contoh}>{t('Contoh berkas', 'Sample file')}</Tombol>
      </div>
      <p class="redup">
        {t(
          'Yang wajib cuma nama. Barang yang barcode atau namanya sudah ada diperbarui, sisanya jadi barang baru. Stok, modal, dan kategori ikut kalau kolomnya ada.',
          'Only the name is required. Items with a matching barcode or name get updated, and the rest are added. Stock, cost, and category are included if those columns exist.',
        )}
      </p>
    </div>
  {:else if rencana}
    {#if !lebar.current}
      <div class="lipatan">
        <Lipat judul={t('Kolom', 'Columns')} ringkas={terpetakan.join(', ') || t('belum dicocokkan', 'not matched yet')} bind:buka={aturKolom}>{@render cocokkan()}</Lipat>
      </div>
    {/if}
    {#if kolom.nama === undefined}
      <Kosong judul={t('Kolom mana yang berisi nama?', 'Which column has the name?')} ket={t('Pilih kolom nama barangnya dulu, habis itu isinya langsung terlihat di sini.', 'Pick the item name column, and your items show up here.')} />
    {:else}
      <Segmen
        label={t('Hasil pemeriksaan', 'Check results')}
        pilihan={[
          { id: 'baru', teks: t('Barang baru', 'New items'), ket: angka(rencana.baru.length) },
          { id: 'ubah', teks: t('Diperbarui', 'Updates'), ket: angka(rencana.ubah.length) },
          { id: 'salah', teks: t('Bermasalah', 'Problems'), ket: angka(rencana.salah.length) },
        ]}
        terpilih={lihat}
        onpilih={(x) => ((lihat = x as typeof lihat), wadah?.scrollTo(0, 0))}
      />
      <p class="ket redup">
        {#if lihat === 'salah' && rencana.salah.length}
          {t('Baris ini dilewati. Perbaiki di berkasnya lalu impor lagi. Yang sudah masuk nggak akan dobel.', "These rows will be skipped. Fix them in the file and import again. Rows already imported won't be duplicated.")}
        {:else}
          {[
            rencana.sama && t(`${angka(rencana.sama)} barang sudah sama persis.`, rencana.sama === 1 ? '1 item already matches exactly.' : `${angka(rencana.sama)} items already match exactly.`),
            rencana.kategori.length &&
              t(
                `${rencana.kategori.length} kategori baru dibuat: ${rencana.kategori.slice(0, 6).map((k) => k.nama).join(', ')}${rencana.kategori.length > 6 ? ', dan lainnya' : ''}.`,
                `${rencana.kategori.length} new ${rencana.kategori.length === 1 ? 'category' : 'categories'}: ${rencana.kategori.slice(0, 6).map((k) => k.nama).join(', ')}${rencana.kategori.length > 6 ? ', and more' : ''}.`,
              ),
            kolom.harga === undefined && t('Kolom harganya belum dipilih, jadi harganya akan kosong.', 'No price column picked, so prices stay empty.'),
          ].filter(Boolean).join(' ')}
        {/if}
      </p>
      {#if daftar.length}
        <Maya isi={daftar} {wadah} tinggi={lihat === 'salah' ? 56 : 60} sela={3} kunci={(x) => x.kunci}>
          {#snippet satu(x)}
            <div class="baris">
              <span class="redup angka">{x.baris}</span>
              <span class={['nama', { salah: lihat === 'salah' }]}><b title={x.nama}>{x.nama}</b>{#if x.ket}<span class="redup potong" title={x.ket}>{x.ket}</span>{/if}</span>
            </div>
          {/snippet}
        </Maya>
      {:else}
        <Kosong judul={{ baru: t('Nggak ada barang baru', 'No new items'), ubah: t('Nggak ada yang berubah', 'Nothing to update'), salah: t('Nggak ada yang bermasalah', 'No problems') }[lihat]} />
      {/if}
    {/if}
  {/if}
{/snippet}

{#snippet rincian()}
  <h3 class="kelompok">{t('Cocokkan kolomnya', 'Match the columns')}</h3>
  {@render cocokkan()}
{/snippet}

{#snippet kaki()}
  {#if kemajuan !== null}
    <div class="maju" role="progressbar" aria-label={t('Menyimpan', 'Saving')} aria-valuenow={Math.round(kemajuan * 100)}><span style:transform="scaleX({kemajuan})"></span></div>
  {/if}
  <KakiKerja
    label={kemajuan === null ? t('Siap disimpan', 'Ready to save') : t('Menyimpan, jangan ditutup', 'Saving, keep this open')}
    nilai={kemajuan === null ? t(`${angka(banyak)} barang`, `${angka(banyak)} ${banyak === 1 ? 'item' : 'items'}`) : `${Math.round(kemajuan * 100)}%`}
    nonaktif={!banyak || kemajuan !== null}
    onklik={simpan}
  >
    {kemajuan === null ? t('Simpan semua', 'Save all') : t('Tunggu sebentar', 'One moment')}
  </KakiKerja>
{/snippet}

<BidangKerja judul={t('Kolom dan simpan', 'Columns and save')} atas={kepala} {isi} bind:wadah hanyaLebar rincian={tabel ? rincian : undefined} kaki={tabel ? kaki : undefined} />

<style>
  .ambil {
    display: grid;
    gap: 14px;
    max-width: 720px;
  }
  textarea {
    display: block;
    width: 100%;
    height: 220px;
    padding: 14px;
    border: 0;
    border-radius: var(--sudut-luar);
    background: var(--kertas);
    font: 500 1rem / 1.6 var(--teks);
    color: inherit;
    resize: vertical;
    tab-size: 14;
  }
  textarea:focus {
    outline: 2px solid var(--tinta);
    outline-offset: -2px;
  }
  textarea::placeholder {
    color: var(--tinta-redup);
    opacity: 1;
  }
  .galat {
    color: var(--bahaya);
    font-weight: 600;
  }
  .tombol {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .berkas {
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
  .berkas:focus-within {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .lipatan {
    margin-bottom: 14px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .cocok {
    display: grid;
    gap: 14px;
  }
  h3 {
    margin-bottom: 12px;
  }
  .ket {
    min-height: 12px;
    margin: 10px 0 12px;
  }
  .baris {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    height: 100%;
    padding-right: 14px;
    background: var(--kertas-redup);
    border-radius: var(--sudut);
  }
  .baris > :first-child {
    text-align: right;
    font-size: var(--h-catatan);
  }
  .nama {
    display: grid;
    line-height: 1.32;
  }
  .nama b {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nama.salah b {
    color: var(--bahaya);
    white-space: normal;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .maju {
    height: 6px;
    margin-bottom: 12px;
    background: var(--lempeng-naik);
    border-radius: 3px;
    overflow: hidden;
  }
  .maju span {
    display: block;
    height: 100%;
    background: var(--aksi);
    transform-origin: left;
    transition: transform var(--cepat);
  }
</style>
