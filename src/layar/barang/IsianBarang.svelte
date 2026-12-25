<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { simpanBarang } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah, type Opsi } from '../../aplikasi/data.svelte.ts'
  import { kategoriBernama, satuanUkur } from '../../aplikasi/impor.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Etiket from '../../komponen/Etiket.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Barang } from '../../inti/jenis.ts'
  import { boleh } from '../../inti/izin.ts'
  import { jenisToko } from '../../inti/jenis-toko.ts'
  import { jumlah, rp, denganSatuan } from '../../inti/uang.ts'
  import { labelWarna, WARNA, warnaOtomatis } from '../../inti/warna.ts'
  import { bunyi } from '../../perangkat/pindai.ts'
  import BanyakSatuan from './BanyakSatuan.svelte'
  import BanyakVarian from './BanyakVarian.svelte'
  import Barcode from './Barcode.svelte'
  import Bertingkat from './Bertingkat.svelte'
  import KaitanBarang from './KaitanBarang.svelte'
  import Lipat from './Lipat.svelte'
  import Pilihan from './Pilihan.svelte'
  import Resep from './Resep.svelte'
  import { kecilkan } from './foto.ts'
  import { pasangPemakaiKode } from './kode.ts'
  import { BARU, GARANSI, IsianSalah, perSatu, rancangan, semuaKode, susun, tulisGaransi, type Bagian, type Rancangan } from './rancangan.ts'
  import { modalBahan } from './resep.ts'

  /** Isian satu barang. Dipasang ulang tiap ganti barang, jadi `barang` dan `awal` hanya dibaca saat dipasang. */
  let { barang, awal, opsi, sesudah, aksi }: {
    /** Barang yang diubah; kosong untuk barang baru. */
    barang?: Barang
    awal: Rancangan
    opsi?: Opsi
    sesudah: (id: string, lagi: boolean) => void
    aksi: { gerak: () => void; sesuaikan: () => void; gandakan: (r: Rancangan) => void; label: () => void; aktif: (nyala: boolean) => void }
  } = $props()

  let akar: HTMLElement
  let utama = $state<Barcode>()
  let r = $state(untrack(() => awal))
  /** undefined: tidak diubah. null: dihapus. */
  let foto = $state<string | null | undefined>()
  let sibuk = $state(false)
  let salah = $state<{ bagian?: Bagian; teks: string } | null>(null)
  let buka = $state({ stok: false, satuan: false, grosir: false, member: false, varian: false, pilihan: false, resep: false, seri: false, komisi: false, lain: false })
  let satuanDiketik = $state(false)

  const salinan = () => $state.snapshot(r) as Rancangan
  let dulu = $state.raw(untrack(salinan))
  export const berubah = () => foto !== undefined || JSON.stringify(r) !== JSON.stringify(dulu)
  export const sedangSimpan = () => sibuk

  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  const lama = $derived(barang && data.barangnya(barang.id))
  const gambar = $derived(foto === undefined ? data.foto(lama?.foto) : foto)
  const satuan = $derived(r.satuan.trim() || t('satuan', 'unit'))
  /** Yang dibuat saat dijual: modalnya dari bahannya, bukan dari isian. */
  const dariBahan = $derived(!r.lacak && r.resep.bahan.length ? Math.round(modalBahan(perSatu(r.resep))) : undefined)
  const modal = $derived(dariBahan ?? r.modal)
  const untung = $derived((r.harga ?? 0) - (modal ?? 0))
  const isiStok = $derived(r.lacak && !r.seri && (r.varian.length ? r.varian.some((v) => !v.lama && v.stok) : !lama?.lacak && !!r.stokAwal))
  /** Varian yang resepnya sedang dibuka; kosong untuk resep barangnya. */
  let varianResep = $state('')
  const vResep = $derived(r.varian.find((v) => v.id === varianResep))
  const tulisKomisi = (k?: { jenis: string; nilai?: number }) => (!k?.nilai ? t('tanpa komisi', 'no commission') : k.jenis === 'persen' ? `${jumlah(k.nilai * 10)}%` : rp(k.nilai))
  const kembar = $derived.by(() => {
    const n = r.nama.trim().toLowerCase(), isi = r.isi.trim().toLowerCase()
    return !!n && data.barang.some((b) => b.id !== barang?.id && !b.nonaktif && b.nama.toLowerCase() === n && (b.isi ?? '').toLowerCase() === isi)
  })

  const bawaan = jenisToko(data.setelan.jenis).satuan
  const terpakai = [...new Set(data.barang.map((b) => b.satuan))]
  const pilihanSatuan = $derived([...new Set([...bawaan, ...terpakai, ...(satuanDiketik ? [] : [r.satuan])])].map((s) => ({ id: s, teks: s })))
  const saranSatuan = [...new Set([t('Dus', 'Box'), t('Pak', 'Pack'), t('Renceng', 'Strip'), t('Lusin', 'Dozen'), t('Karung', 'Sack'), ...data.barang.flatMap((b) => b.satuanLain?.map((s) => s.nama) ?? [])])]
  const pilihanKategori = $derived([
    ...(r.kategori ? [] : [{ id: '', teks: t('Tanpa kategori', 'No category') }]),
    ...data.setelan.kategori.map((k) => ({ id: k.id, teks: k.nama })),
    { id: BARU, teks: t('Kategori baru...', 'New category...') },
  ])

  /** Bagian yang modulnya mati tetap tampil selama barangnya masih punya isinya. */
  const tampil = $derived({
    stok: data.punya('stok') || !!barang?.lacak,
    satuan: data.punya('satuan') || !!barang?.satuanLain?.length,
    grosir: data.punya('grosir') || !!barang?.grosir?.length,
    member: data.punya('member') || !!barang?.hargaMember,
    varian: data.punya('varian') || !!barang?.varian?.length,
    pilihan: data.punya('pilihan') || !!barang?.pilihan?.length,
    timbang: data.punya('timbang') || !!barang?.timbang,
    pajak: data.setelan.pajak.cara !== 'tanpa' || !!barang?.bebasPajak,
    resep: data.punya('resep') || !!barang?.resep || !!barang?.varian?.some((v) => v.resep),
    seri: data.punya('seri') || !!barang?.seri || !!barang?.garansi,
    kedaluwarsa: data.punya('kedaluwarsa') || !!barang?.kedaluwarsa,
    komisi: data.punya('komisi') || !!barang?.komisi,
  })

  // ---------- barcode ----------

  let tujuan: ((kode: string) => boolean) | null = null
  pasangPemakaiKode({
    periksa(kode) {
      const milik = data.indeks.kodenya(kode)?.barang
      if (milik && milik.id !== barang?.id) return t(`Barcode ini sudah dipakai ${milik.nama}.`, `${milik.nama} already uses this barcode.`)
      return semuaKode(r).includes(kode) ? t('Barcode ini sudah ada di barang ini.', 'This item already has this barcode.') : null
    },
    arahkan: (tambah) => (tujuan = tambah),
  })
  export const isianKodeAktif = () => !!tujuan
  /** Hasil alat scan masuk ke isian barcode yang terakhir disentuh. */
  export function terimaKode(kode: string) {
    bunyi((tujuan ?? utama!.tambah)(kode))
  }

  // ---------- perubahan ----------

  onMount(() => akar.closest('.gulir')?.scrollTo(0, 0))

  function gantiNama() {
    if (!r.warnaDipilih) r.warna = warnaOtomatis(r.nama)
    if (salah?.bagian === 'pokok') salah = null
  }
  function gantiSatuan() {
    if (r.satuan === BARU) (satuanDiketik = true), (r.satuan = '')
    else if (!barang && data.punya('timbang')) r.timbang = satuanUkur(r.satuan)
  }
  async function ambilFoto(e: Event & { currentTarget: HTMLInputElement }) {
    const berkas = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!berkas) return
    try {
      foto = await kecilkan(berkas)
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }

  export async function simpan(lagi = false): Promise<boolean> {
    if (sibuk) return false
    salah = null
    sibuk = true
    try {
      const isi = susun(salinan(), barang && dulu, lama, r.kategori)
      if (r.kategori === BARU) {
        if (r.kategoriBaru.trim()) isi.barang.kategori = await kategoriBernama(r.kategoriBaru, opsi)
        else if (data.setelan.kategori.length) throw new IsianSalah('pokok', t('Isi nama kategori barunya.', 'Enter the new category name.'))
        else isi.barang.kategori = ''
      }
      const id = await simpanBarang(barang?.id ?? null, { ...isi, foto: foto ?? (foto === null ? null : undefined) }, opsi)
      kasir.kabari(t(`${isi.barang.nama} disimpan`, `${isi.barang.nama} saved`))
      if (barang) (r = rancangan(data.barangnya(id))), (satuanDiketik = false)
      foto = undefined
      dulu = salinan()
      sesudah(id, lagi)
      return true
    } catch (e) {
      const teks = pesanSalah(e)
      const bagian = e instanceof IsianSalah ? e.bagian : teks.startsWith('Barcode') ? 'barcode' : undefined
      salah = { bagian, teks }
      if (bagian && bagian in buka) buka[bagian as keyof typeof buka] = true
      if (!bagian) kasir.kabari(teks)
      await tick()
      const galat = akar.querySelector('[role=alert]')
      galat?.scrollIntoView({ block: 'center' })
      if (!r.nama.trim()) akar.querySelector<HTMLInputElement>('[data-nama] input')?.focus()
      return false
    } finally {
      sibuk = false
    }
  }
</script>

{#snippet galat(bagian: Bagian)}
  {#if salah && (salah.bagian ?? 'pokok') === bagian}<p class="galat" role="alert">{salah.teks}</p>{/if}
{/snippet}

<form bind:this={akar} onsubmit={(e) => (e.preventDefault(), void simpan())} autocomplete="off">
  <!-- Supaya Enter di isian mana pun menyimpan; tombol yang terlihat ada di kaki panel. -->
  <button hidden aria-hidden="true" tabindex="-1">{t('Simpan', 'Save')}</button>

  {#if lama?.nonaktif}
    <div class="nonaktif">
      <p><b>{t('Barang ini nonaktif.', 'This item is inactive.')}</b> {t('Nggak muncul di layar jual, riwayatnya tetap ada.', "It's off the Sell screen. Its history stays.")}</p>
      <Tombol onklik={() => aksi.aktif(true)}>{t('Aktifkan lagi', 'Reactivate')}</Tombol>
    </div>
  {/if}

  <div class="kemasan">
    <div class={['pratinjau', `k-${r.warna}`, { berfoto: gambar }]}>
      {#if gambar}<img src={gambar} alt={t(`Foto ${r.nama || 'barang'}`, `Photo of ${r.nama || 'item'}`)} />{/if}
      <div class="tulis">
        <Etiket nama={r.nama.trim() || t('Nama barang', 'Item name')} rasio={gambar ? 0.9 : 0.42} maks={gambar ? 0.3 : 0.2} />
        <span class="angka">{r.harga ? rp(r.harga) : 'Rp0'} <em>{r.isi.trim() || `/${satuan}`}</em></span>
      </div>
      <div class="foto">
        <label>
          <input type="file" accept="image/*" class="hanya-pembaca" onchange={ambilFoto} data-foto />
          <Ikon nama="camera" ukuran={18} /><span class={{ 'hanya-pembaca': gambar }}>{gambar ? t('Ganti foto', 'Change photo') : t('Foto', 'Photo')}</span>
        </label>
        {#if gambar}<button type="button" aria-label={t('Hapus foto', 'Remove photo')} onclick={() => (foto = lama?.foto ? null : undefined)}><Ikon nama="trash" ukuran={18} /></button>{/if}
      </div>
    </div>
    <div class="warna" role="group" aria-label={t('Warna kemasan', 'Package color')}>
      {#each WARNA as w (w)}
        <button type="button" class="k-{w}" aria-label={labelWarna(w)} aria-pressed={r.warna === w} onclick={() => ((r.warna = w), (r.warnaDipilih = true))}>
          {#if r.warna === w}<Ikon nama="check" ukuran={16} />{/if}
        </button>
      {/each}
    </div>
  </div>

  <div class="isian">
    {@render galat('pokok')}
    <div class="penuh" data-nama>
      <Isian label={t('Nama', 'Name')} bind:nilai={r.nama} maks={80} onubah={gantiNama} fokus={!barang} ket={kembar ? t('Sudah ada barang dengan nama ini.', 'Another item has this name.') : undefined} />
    </div>
    <div class={{ penuh: !lihatModal }}><Isian label={t('Harga jual', 'Price')} jenis="uang" bind:nilai={r.harga} contoh="0" /></div>
    {#if lihatModal && dariBahan !== undefined}
      <div class="tetap"><span>{t('Harga modal', 'Cost')}</span><p class="angka">{rp(dariBahan)} <span class="redup">{t('dari bahannya', 'from ingredients')}</span></p></div>
    {:else if lihatModal}
      <Isian label={t('Harga modal', 'Cost')} jenis="uang" bind:nilai={r.modal} contoh={r.varian.some((v) => v.modal) ? t('beda tiap varian', 'varies by variant') : '0'} />
    {/if}
    <p class={['penuh hasil angka', { rugi: r.harga && modal && untung < 0, redup: !r.harga || !modal }]}>
      {#if !r.harga}{lama && data.hanyaBahan(lama)
          ? t('Bahan resep tanpa harga jual, jadi nggak tampil di layar jual.', "A recipe ingredient with no price, so it's not on the Sell screen.")
          : t('Kalau kosong, harganya diisi tiap kali dijual.', 'No price set. You enter it at each sale.')}
      {:else if !lihatModal}{rp(r.harga)} per {satuan}
      {:else if !modal}{r.varian.some((v) => v.modal) ? t('Modal tiap varian ada di bagian Varian.', 'Variant costs are under Variants.') : t('Isi modalnya kalau mau lihat untungnya.', 'Add the cost to see your margin.')}
      {:else if untung < 0}{t(`Rugi ${rp(-untung)} per ${satuan}. Harga jual di bawah modal.`, `Loss of ${rp(-untung)} per ${satuan}. The price is below cost.`)}
      {:else}{t(`Untung ${rp(untung)} per ${satuan}, ${Math.round((untung / r.harga) * 100)}% dari harga jual.`, `Margin ${rp(untung)} per ${satuan}, ${Math.round((untung / r.harga) * 100)}% of the price.`)}{/if}
    </p>

    {#if r.kategori === BARU}
      <div>
        <Isian label={t('Kategori baru', 'New category')} bind:nilai={r.kategoriBaru} maks={30} fokus={data.setelan.kategori.length > 0} />
        {#if data.setelan.kategori.length}
          <button type="button" class="tautan" onclick={() => (r.kategori = data.setelan.kategori[0].id)}>{t('Pilih yang sudah ada', 'Pick an existing one')}</button>
        {/if}
      </div>
    {:else}
      <Pilih label={t('Kategori', 'Category')} bind:nilai={r.kategori} pilihan={pilihanKategori} />
    {/if}
    {#if satuanDiketik}
      <div>
        <Isian label={t('Satuan', 'Unit')} bind:nilai={r.satuan} maks={16} contoh="pcs" fokus onubah={gantiSatuan} />
        <button type="button" class="tautan" onclick={() => ((satuanDiketik = false), (r.satuan = barang?.satuan ?? bawaan[0]), gantiSatuan())}>{t('Pilih dari daftar', 'Pick from the list')}</button>
      </div>
    {:else}
      <Pilih label={t('Satuan', 'Unit')} bind:nilai={r.satuan} pilihan={[...pilihanSatuan, { id: BARU, teks: t('Satuan lain...', 'Other unit...') }]} onubah={gantiSatuan} />
    {/if}

    <div class={{ penuh: !r.lacak || (!lama?.lacak && (r.varian.length || r.seri)) }}>
      <Isian label={t('Isi kemasan', 'Size')} bind:nilai={r.isi} contoh={t('misalnya 1 L', 'e.g. 1 L')} maks={24} />
    </div>
    {#if r.lacak && lama?.lacak}
      {const kini = $derived(data.jumlahStok(lama) ?? 0)}
      <div class="stok">
        <span>{t('Stok', 'Stock')}</span>
        <button type="button" onclick={aksi.sesuaikan} aria-label={t(`Sesuaikan stok, sekarang ${denganSatuan(kini, lama.satuan)}`, `Adjust stock, now ${denganSatuan(kini, lama.satuan)}`)}>
          <b class={['angka', { tipis: data.menipis(lama) }]}>{denganSatuan(kini, lama.satuan)}</b>
          <Ikon nama="pencil-simple" ukuran={18} />
        </button>
      </div>
    {:else if r.lacak && r.seri}
      <p class="penuh redup">{t('Stoknya diisi lewat Stok lalu Terima, biar nomor seri tiap unitnya tercatat.', "Add stock in Stock, then Receive, so each unit's serial number is recorded.")}</p>
    {:else if r.lacak && !r.varian.length}
      <Isian label={t('Stok awal', 'Opening stock')} jenis="jumlah" bind:nilai={r.stokAwal} contoh="0" akhiran={satuan} />
    {/if}
    {#if isiStok && r.kedaluwarsa}
      <div class="penuh"><Isian label={t('Kedaluwarsa stok awal', 'Opening stock expiry')} jenis="tanggal" bind:nilai={r.expAwal} /></div>
    {/if}

    <div class="penuh">
      {@render galat('barcode')}
      <Barcode bind:this={utama} bind:kode={r.barcode} />
    </div>
  </div>

  <div class="lipatan">
    {#if tampil.varian}
      <Lipat judul={t('Varian', 'Variants')} ringkas={r.varian.length ? t(`${r.varian.length} varian`, `${r.varian.length} ${r.varian.length === 1 ? 'variant' : 'variants'}`) : t('Ukuran, warna', 'Sizes, colors')} bind:buka={buka.varian}>
        {@render galat('varian')}
        <BanyakVarian bind:isi={r.varian} idBarang={barang?.id} {satuan} harga={r.harga} lacak={r.lacak} bernomor={r.seri} {lihatModal} />
      </Lipat>
    {/if}
    {#if tampil.satuan}
      <Lipat
        judul={t('Banyak satuan', 'Multiple units')}
        ringkas={r.satuanLain.map((s) => {
          const nama = s.nama || t('Satuan baru', 'New unit')
          return s.isi ? t(`${nama} isi ${jumlah(s.isi)}`, `${nama} of ${jumlah(s.isi)}`) : nama
        }).join(', ') || t('Dus, renceng', 'Box, strip')}
        bind:buka={buka.satuan}
      >
        {@render galat('satuan')}
        <BanyakSatuan bind:isi={r.satuanLain} {satuan} harga={r.harga} saran={saranSatuan} />
      </Lipat>
    {/if}
    {#if tampil.grosir}
      <Lipat
        judul={t('Harga bertingkat', 'Wholesale price')}
        ringkas={r.grosir.length === 1 && r.grosir[0].mulai
          ? t(`Mulai ${jumlah(r.grosir[0].mulai)}, ${rp(r.grosir[0].harga ?? 0)}`, `${jumlah(r.grosir[0].mulai)}+, ${rp(r.grosir[0].harga ?? 0)}`)
          : r.grosir.length
            ? t(`${r.grosir.length} tingkat`, `${r.grosir.length} ${r.grosir.length === 1 ? 'tier' : 'tiers'}`)
            : t('Beli banyak lebih murah', 'Buy more, pay less')}
        bind:buka={buka.grosir}
      >
        {@render galat('grosir')}
        <Bertingkat bind:isi={r.grosir} {satuan} harga={r.harga} />
      </Lipat>
    {/if}
    {#if tampil.member}
      <Lipat judul={t('Harga member', 'Member price')} ringkas={r.hargaMember ? rp(r.hargaMember) : t('Sama dengan umum', 'Same as regular')} bind:buka={buka.member}>
        <Isian
          label={t('Harga buat member', 'Price for members')}
          jenis="uang"
          bind:nilai={r.hargaMember}
          contoh={t('sama', 'same')}
          salah={r.hargaMember && r.harga && r.hargaMember >= r.harga ? t('Belum lebih murah dari harga biasa.', "It isn't below the regular price yet.") : undefined}
          ket={t('Otomatis kepake kalau pembelinya member. Kosongkan kalau harganya sama.', 'Applies automatically for members. Leave empty if the price is the same.')}
        />
      </Lipat>
    {/if}
    {#if tampil.pilihan}
      <Lipat judul={t('Pilihan dan topping', 'Options and toppings')} ringkas={r.pilihan.map((g) => g.nama || t('Kelompok baru', 'New group')).join(', ') || t('Ukuran gelas, tambahan', 'Cup size, extras')} bind:buka={buka.pilihan}>
        {@render galat('pilihan')}
        <Pilihan bind:isi={r.pilihan} />
      </Lipat>
    {/if}
    {#if tampil.resep}
      <Lipat judul={t('Resep dan paket', 'Recipes and bundles')} ringkas={r.resep.bahan.length ? t(`${r.resep.bahan.length} bahan`, `${r.resep.bahan.length} ${r.resep.bahan.length === 1 ? 'ingredient' : 'ingredients'}`) : t('Bahan berkurang sendiri', 'Auto-deduct ingredients')} bind:buka={buka.resep}>
        {@render galat('resep')}
        {#if r.varian.length}
          <Pilih label={t('Resep buat', 'Recipe for')} bind:nilai={varianResep} pilihan={[{ id: '', teks: t('Semua varian', 'All variants') }, ...r.varian.map((v) => ({ id: v.id, teks: v.resep ? t(`${v.nama}, resep sendiri`, `${v.nama}, custom recipe`) : v.nama }))]} />
        {/if}
        {#if !vResep}
          <Resep bind:isi={r.resep} idBarang={barang?.id} {satuan} harga={r.harga} lacak={r.lacak} {lihatModal} />
        {:else if vResep.resep}
          {#key vResep}<Resep bind:isi={vResep.resep} idBarang={barang?.id} {satuan} harga={vResep.harga ?? r.harga} lacak={r.lacak} {lihatModal} />{/key}
          <Tombol onklik={() => (vResep.resep = undefined)}>{t('Pakai resep semua varian', 'Use the shared recipe')}</Tombol>
        {:else}
          <p class="redup">{t(`${vResep.nama} pakai resep semua varian.`, `${vResep.nama} uses the shared recipe.`)}</p>
          <Tombol onklik={() => (vResep.resep = $state.snapshot(r.resep))}>{t('Buat resep sendiri', 'Add custom recipe')}</Tombol>
        {/if}
      </Lipat>
    {/if}
    {#if tampil.stok}
      <Lipat
        judul={t('Hitung stok', 'Track stock')}
        ringkas={!r.lacak ? t('Nggak dihitung', 'Not tracked') : r.batasStok !== undefined ? t(`Menipis di bawah ${denganSatuan(r.batasStok, satuan)}`, `Low below ${denganSatuan(r.batasStok, satuan)}`) : t('Menipis otomatis', 'Auto low stock')}
        bind:buka={buka.stok}
      >
        <Sakelar nama={t('Hitung stok barang ini', 'Track stock for this item')} ket={t('Matikan buat jasa atau minuman racikan', 'Turn off for services or made-to-order drinks')} nyala={r.lacak} onubah={(n) => (r.lacak = n)} />
        {#if r.lacak}
          <Isian
            label={t('Dianggap menipis di bawah', 'Low when below')}
            jenis="jumlah"
            bind:nilai={r.batasStok}
            akhiran={satuan}
            contoh={t('otomatis', 'auto')}
            ket={t('Kosongkan biar dihitung otomatis dari penjualan sehari-hari.', 'Leave empty to auto-estimate from daily sales.')}
          />
        {/if}
      </Lipat>
    {/if}
    {#if tampil.kedaluwarsa && r.lacak}
      <div class="langsung">
        <Sakelar nama={t('Punya tanggal kedaluwarsa', 'Has an expiry date')} ket={t('Tanggalnya diisi tiap barang ini masuk', 'You enter the date each time it arrives')} nyala={r.kedaluwarsa} onubah={(n) => (r.kedaluwarsa = n)} />
      </div>
    {/if}
    {#if tampil.seri}
      <Lipat judul={t('Seri dan garansi', 'Serials and warranty')} ringkas={[r.seri && t('Bernomor seri', 'Has serials'), r.garansi && t(`garansi ${tulisGaransi(r.garansi)}`, `${tulisGaransi(r.garansi)} warranty`)].filter(Boolean).join(', ') || t('IMEI, masa garansi', 'IMEI, warranty period')} bind:buka={buka.seri}>
        <Sakelar nama={t('Tiap unit punya nomor seri', 'Each unit has a serial number')} ket={t('IMEI atau nomor mesin, dicatat waktu masuk dan terjual', 'IMEI or engine number, recorded when received and sold')} nyala={r.seri} onubah={(n) => ((r.seri = n), n && (r.lacak = true))} />
        <Segmen label={t('Lama garansi', 'Warranty length')} pilihan={GARANSI} terpilih={r.garansi ?? null} onpilih={(h) => (r.garansi = r.garansi === h ? undefined : h)} />
        <Isian
          label={t('Garansi sejak dibeli', 'Warranty from purchase')}
          jenis="jumlah"
          akhiran={t('hari', 'days')}
          contoh={t('tanpa garansi', 'no warranty')}
          bind:nilai={() => r.garansi && r.garansi * 1000, (n) => (r.garansi = Math.round(((n as number | undefined) ?? 0) / 1000) || undefined)}
        />
      </Lipat>
    {/if}
    {#if tampil.komisi}
      <Lipat judul={t('Komisi petugas', 'Staff commission')} ringkas={r.komisi ? tulisKomisi(r.komisi) : r.lacak ? t('Nggak ada', 'None') : t(`Ikut toko, ${tulisKomisi(data.setelan.komisi)}`, `Shop default, ${tulisKomisi(data.setelan.komisi)}`)} bind:buka={buka.komisi}>
        {@render galat('komisi')}
        <Segmen
          label={t('Komisi buat yang mengerjakan', 'Commission for whoever does the work')}
          pilihan={[{ id: '', teks: r.lacak ? t('Nggak ada', 'None') : t('Ikut toko', 'Shop default') }, { id: 'persen', teks: t('Persen', 'Percent') }, { id: 'rupiah', teks: 'Rupiah' }]}
          terpilih={r.komisi?.jenis ?? ''}
          onpilih={(j) => (r.komisi = j === 'persen' || j === 'rupiah' ? { jenis: j } : undefined)}
        />
        {#if r.komisi?.jenis === 'persen'}
          <Isian
            label={t('Persen dari harganya', 'Percent of the price')}
            jenis="jumlah"
            akhiran="%"
            contoh="0"
            bind:nilai={() => r.komisi?.nilai && r.komisi.nilai * 10, (n) => (r.komisi = { jenis: 'persen', nilai: n === undefined ? undefined : Math.min(10_000, Math.round((n as number) / 10)) })}
          />
        {:else if r.komisi}
          <Isian label="Rupiah per {satuan}" jenis="uang" contoh="0" bind:nilai={() => r.komisi?.nilai, (n) => (r.komisi = { jenis: 'rupiah', nilai: n as number | undefined })} />
        {:else}
          <p class="redup">{r.lacak ? t('Barang yang stoknya dihitung cuma dapat komisi kalau diisi di sini.', 'Stocked items only earn commission if set here.') : t('Ikut komisi jasa di Pengaturan.', 'Uses the service commission from Settings.')}</p>
        {/if}
      </Lipat>
    {/if}
    {#if tampil.timbang || tampil.pajak}
      <Lipat judul={t('Lainnya', 'More')} ringkas={[r.timbang && t('Ditimbang', 'Sold by weight'), r.bebasPajak && t('Bebas pajak', 'Tax-free')].filter(Boolean).join(', ') || t('Timbang, pajak', 'Weight, tax')} bind:buka={buka.lain}>
        {#if tampil.timbang}
          <Sakelar nama={t('Dijual dengan ditimbang atau diukur', 'Sold by weight or measure')} ket={t(`Jumlahnya boleh pecahan, misalnya 1,25 ${satuan}`, `Quantities can be decimals, like 1,25 ${satuan}`)} nyala={r.timbang} onubah={(n) => (r.timbang = n)} />
        {/if}
        {#if tampil.pajak}
          <Sakelar nama={t('Bebas pajak', 'Tax-free')} ket={t(`${data.setelan.pajak.nama} nggak dihitung buat barang ini`, `No ${data.setelan.pajak.nama} on this item`)} nyala={r.bebasPajak} onubah={(n) => (r.bebasPajak = n)} />
        {/if}
      </Lipat>
    {/if}
  </div>

  {#if lama}
    <KaitanBarang barang={lama} />
    <div class="tindakan">
      {#if lama.lacak}<Tombol ragam="polos" ikon="clock-counter-clockwise" onklik={aksi.gerak}>{t('Pergerakan stok', 'Stock history')}</Tombol>{/if}
      <Tombol ragam="polos" ikon="tag" onklik={aksi.label}>{t('Cetak label harga', 'Print price label')}</Tombol>
      <Tombol ragam="polos" ikon="copy" onklik={() => aksi.gandakan(salinan())}>{t('Gandakan barang', 'Duplicate item')}</Tombol>
      {#if !lama.nonaktif}<Tombol ragam="bahaya" ikon="archive" onklik={() => aksi.aktif(false)}>{t('Nonaktifkan', 'Deactivate')}</Tombol>{/if}
    </div>
  {/if}
</form>

<style>
  .nonaktif {
    display: grid;
    gap: 10px;
    justify-items: start;
    margin-bottom: 14px;
    padding: 14px;
    background: var(--garis);
    border-radius: var(--sudut-luar);
  }
  .kemasan {
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  /* Tujuh warna sebaris tetap selebar jari di panel yang sempit. */
  @container (max-width: 307px) {
    .kemasan {
      margin-inline: -10px;
    }
  }
  .pratinjau {
    --bidang: calc(100cqw - 32px);
    position: relative;
    display: grid;
    background: var(--b);
    color: var(--t);
  }
  .berfoto {
    --bidang: calc(50cqw - 32px);
    grid-template-columns: 1fr 1fr;
  }
  img {
    width: 100%;
    height: 100%;
    max-height: 176px;
    object-fit: cover;
  }
  .tulis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    min-width: 0;
    min-height: 150px;
    padding: 16px;
    font-weight: 600;
  }
  em {
    font-style: normal;
    font-weight: 500;
    margin-left: 4px;
  }
  .foto {
    position: absolute;
    right: 6px;
    bottom: 6px;
    display: flex;
    gap: 2px;
  }
  .berfoto .foto {
    right: auto;
    left: 6px;
  }
  .foto label,
  .foto button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-width: 44px;
    min-height: 44px;
    padding: 0 10px;
    font-weight: 600;
    border-radius: var(--sudut);
    cursor: pointer;
  }
  .berfoto .foto label,
  .berfoto .foto button {
    background: var(--b);
  }
  .foto label:focus-within {
    outline: 3px solid var(--t);
    outline-offset: -4px;
  }
  .warna {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    margin-top: var(--sela);
  }
  .warna button {
    display: grid;
    place-items: center;
    height: 44px;
    background: var(--b);
    color: var(--t);
  }
  .warna button:focus-visible {
    outline-color: var(--t);
    outline-offset: -4px;
  }

  .isian {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px 10px;
    align-items: start;
    margin-top: 18px;
  }
  .penuh {
    grid-column: 1 / -1;
    min-width: 0;
  }
  .hasil {
    margin-top: -4px;
    font-weight: 600;
    color: var(--baik);
  }
  .hasil.redup {
    font-weight: 500;
    color: var(--tinta-redup);
  }
  .rugi,
  .galat {
    color: var(--bahaya);
  }
  .galat {
    grid-column: 1 / -1;
    font-weight: 600;
  }
  .tautan {
    min-height: 44px;
    font-size: var(--h-catatan);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .tetap,
  .stok {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 5px;
    min-width: 0;
  }
  .tetap > span,
  .stok > span {
    font-weight: 600;
  }
  .tetap p {
    align-content: center;
    min-height: 48px;
    font-weight: 600;
    line-height: 1.25;
  }
  .langsung {
    padding: 0 14px;
    background: var(--kertas);
  }
  .stok button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    height: 48px;
    padding: 0 14px;
    border-radius: var(--sudut);
    background: var(--garis);
  }
  .stok b {
    min-width: 0;
    line-height: 1.2;
    text-align: left;
    font-weight: 600;
    font-size: 1rem;
  }
  .tipis {
    color: var(--bahaya);
  }

  .lipatan {
    display: grid;
    gap: var(--sela);
    margin-top: 20px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .tindakan {
    display: grid;
    justify-items: start;
    margin: 12px 0 0 -10px;
  }
</style>
