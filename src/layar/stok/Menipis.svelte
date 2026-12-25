<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { bukaWa } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { saranSekarang, teksBelanja } from '../../aplikasi/usaha.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Kosong from '../../komponen/Kosong.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Saran } from '../../inti/belanja.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { dasar } from '../../inti/hitung.ts'
  import { boleh } from '../../inti/izin.ts'
  import { menipis, perkiraanHabis } from '../../inti/stok.ts'
  import { rp, denganSatuan } from '../../inti/uang.ts'
  import BidangKerja from '../barang/BidangKerja.svelte'
  import KakiKerja from '../barang/KakiKerja.svelte'
  import { stok } from './keadaan.svelte.ts'
  import { modalSku, namaLengkap, semuaSku, stokSku, type Sku } from './sku.ts'

  /** Yang habis dan hampir habis, sekaligus daftar belanjanya. */
  let { atas }: { atas: Snippet } = $props()

  const CUKUP = [3, 7, 14]
  /** Belanjanya mau cukup untuk berapa hari. */
  let hari = $state(7)
  /** Pemasok yang sedang dilihat; null berarti semuanya, '' yang belum diketahui pemasoknya. */
  let dari = $state<string | null>(null)

  interface Beli {
    jumlah?: Seribu
    /** Id satuan lain; kosong berarti satuan dasar. */
    satuan: string
  }
  interface Perlu {
    s: Sku
    sisa: Seribu
    laku: Seribu
    usul: Beli
    /** Berapa hari lagi habisnya. */
    cukup: number
    /** Harga beli satu satuan dasar. */
    harga: number
    /** Id pemasoknya, atau namanya dari sebelum daftar pemasok dipakai. */
    pemasok: string
  }

  const lebar = new MediaQuery('min-width: 760px')
  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  let wadah = $state<HTMLElement>()
  /** Jumlah yang diketik sendiri; selain itu memakai usulnya. */
  let diubah = $state<Record<string, Beli>>({})

  function usulkan(s: Sku, sisa: Seribu, saran: Seribu): Beli {
    // Sampai pas di batasnya masih terhitung menipis, jadi diisi sampai dua kalinya.
    // Batas stok barang bervarian berlaku untuk jumlah semua variannya.
    const perlu = Math.max(saran, s.varian ? 0 : (s.barang.batasStok ?? 0) * 2 - Math.max(0, sisa))
    if (perlu <= 0) return { satuan: '' }
    const besar = s.barang.satuanLain?.filter((x) => x.isi <= perlu * 1.5).sort((a, b) => b.isi - a.isi)[0]
    return { jumlah: Math.ceil(perlu / (besar?.isi ?? 1000)) * 1000, satuan: besar?.id ?? '' }
  }

  const dilacak = $derived(data.urut.some((b) => b.lacak))
  /** Yang paling cepat habis dulu; yang belum pernah laku di bawah. */
  const semuanya = $derived.by(() => {
    const saran = new Map(saranSekarang(hari).map((x) => [x.sku, x]))
    const hasil: Perlu[] = []
    for (const b of data.urut) {
      if (!b.lacak) continue
      const semua = semuaSku(b)
      const kena = semua.filter((s) => saran.has(s.sku) || (s.varian && menipis(stokSku(s.sku), undefined, data.lakuSku(s.sku))))
      for (const s of kena.length ? kena : data.menipis(b) ? semua : []) {
        const sisa = stokSku(s.sku), laku = data.lakuSku(s.sku), beli = data.stok.get(s.sku)?.beli
        hasil.push({
          s, sisa, laku, usul: usulkan(s, sisa, saran.get(s.sku)?.jumlah ?? 0), cukup: laku > 0 ? Math.max(0, sisa) / laku : Infinity,
          harga: beli?.harga ?? modalSku(s.sku), pemasok: beli?.pemasok ?? '',
        })
      }
    }
    return hasil.sort((a, b) => (a.cukup === b.cukup ? b.laku - a.laku : a.cukup - b.cukup))
  })

  const namaPemasok = (p: string) => (p ? (data.pemasoknya(p)?.nama ?? p) : t('Belum ada pemasoknya', 'Unknown supplier'))
  const pemasok = $derived(
    [...new Set(semuanya.map((x) => x.pemasok))].sort((a, b) => Number(!a) - Number(!b) || namaPemasok(a).localeCompare(namaPemasok(b), 'id')),
  )
  /** Satu-satunya pemasok di daftar yang sedang dilihat. */
  const satu = $derived(pemasok.length === 1 ? pemasok[0] : dari !== null && pemasok.includes(dari) ? dari : null)
  const daftar = $derived(satu === null ? semuanya : semuanya.filter((x) => x.pemasok === satu))
  type Baris = { judul: string; banyak: number } | { x: Perlu }
  const baris = $derived(
    satu !== null
      ? daftar.map((x): Baris => ({ x }))
      : pemasok.flatMap((p): Baris[] => {
          const isi = daftar.filter((x) => x.pemasok === p)
          return [{ judul: namaPemasok(p), banyak: isi.length }, ...isi.map((x) => ({ x }))]
        }),
  )

  const belanja = $derived(
    daftar.flatMap(({ s, sisa, laku, usul, harga }) => {
      const { jumlah: n, satuan } = diubah[s.sku] ?? usul
      if (!n) return []
      const kemasan = s.barang.satuanLain?.find((x) => x.id === satuan)
      const banyak = dasar(n, kemasan?.isi ?? 1000)
      const saran: Saran = { barang: s.barang, sku: s.sku, nama: namaLengkap(s), sisa, perHari: laku, jumlah: banyak, kemasan, biaya: (harga * banyak) / 1000 }
      return [{ s, n, satuan, saran, teks: denganSatuan(n, kemasan?.nama ?? s.barang.satuan) }]
    }),
  )
  const total = $derived(lihatModal ? Math.round(belanja.reduce((t, b) => t + b.saran.biaya, 0)) : 0)
  const teks = $derived(teksBelanja(belanja.map((b) => b.saran)).replaceAll('\u00a0', ' '))

  function keadaan(sisa: Seribu, laku: Seribu, satuan: string) {
    if (sisa <= 0) {
      const sehari = Math.max(1, Math.round(laku / 1000))
      return laku >= 500 ? t(`habis, laku ${sehari} ${satuan} sehari`, `out of stock, sells ${sehari} ${satuan} a day`) : t('habis', 'out of stock')
    }
    return [t(`sisa ${denganSatuan(sisa, satuan)}`, `${denganSatuan(sisa, satuan)} left`), perkiraanHabis(sisa, laku)].filter(Boolean).join(', ')
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks)
      kasir.kabari(t('Daftar belanja disalin', 'Shopping list copied'))
    } catch {
      kasir.kabari(t('Browser ini nggak ngizinin nyalin. Pakai tombol WhatsApp aja.', "This browser won't let you copy. Use the WhatsApp button."))
    }
  }

  /** Digabung ke isian terima barang yang mungkin sudah ada isinya. */
  async function keTerima() {
    const lama = data.lokal.draf?.terima ?? { pemasok: '', catatan: '', baris: [] }
    const baris = [...lama.baris]
    for (const { s, n, satuan } of belanja) {
      const i = baris.findIndex((x) => x.sku === s.sku && (x.satuan ?? '') === satuan)
      if (i < 0) baris.push({ sku: s.sku, satuan, jumlah: n })
      else baris[i] = { ...baris[i], jumlah: n }
    }
    try {
      const p = satu ? data.pemasoknya(satu) : undefined
      await data.aturLokal({
        draf: { ...data.lokal.draf, terima: { ...lama, ...(satu && { pemasok: namaPemasok(satu), ...(p && { idPemasok: p.id }) }), baris } },
      })
      stok.bagian = 'terima'
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

{#snippet kepala()}
  {@render atas()}
  {#if daftar.length}
    <div class="alat">
      <p class="redup">{t(`${daftar.length} perlu dibeli`, `${daftar.length} to buy`)}</p>
      <Tombol ikon="copy" nonaktif={!belanja.length} onklik={salin}>{t('Salin', 'Copy')}</Tombol>
      <Tombol ikon="whatsapp-logo" nonaktif={!belanja.length} onklik={() => bukaWa(satu ? data.pemasoknya(satu)?.telepon : undefined, teks)}>WhatsApp</Tombol>
    </div>
  {/if}
{/snippet}

{#snippet isi()}
  {#if dilacak}
    <div class="saring">
      <span class="redup">{t('Cukup buat', 'Stock for')}</span>
      <Segmen label={t('Belanja cukup buat', 'Buy enough for')} pilihan={CUKUP.map((h) => ({ id: h, teks: t(`${h} hari`, `${h} days`) }))} terpilih={hari} onpilih={(h) => (hari = h)} />
      {#if pemasok.length > 1}
        <Pilih
          label={t('Pemasok', 'Supplier')}
          tanpaLabel
          bind:nilai={() => satu ?? '*', (v) => (dari = v === '*' ? null : (v ?? null))}
          pilihan={[{ id: '*', teks: t('Semua pemasok', 'All suppliers') }, ...pemasok.map((p) => ({ id: p, teks: namaPemasok(p) }))]}
        />
      {/if}
    </div>
  {/if}
  {#if daftar.length}
    <Maya isi={baris} {wadah} tinggi={lebar.current ? 64 : 88} kunci={(b) => ('x' in b ? b.x.s.sku : `:${b.judul}`)}>
      {#snippet satu(b)}
        {#if 'x' in b}
          {const { s, sisa, laku, usul } = $derived(b.x)}
          {const beli = $derived(diubah[s.sku] ?? usul)}
          <div class="baris">
            <Cip barang={s.barang} sisi={44} />
            <span class="nama">
              <b>{namaLengkap(s)}</b>
              <span class={sisa <= 0 ? 'habis' : 'redup'}>{keadaan(sisa, laku, s.barang.satuan)}</span>
            </span>
            <Isian
              label={t(`Beli ${s.nama}`, `Buy ${s.nama}`)}
              tanpaLabel
              jenis="jumlah"
              contoh="0"
              bind:nilai={() => beli.jumlah, (n) => (diubah[s.sku] = { ...beli, jumlah: n as Seribu | undefined })}
            />
            {#if s.barang.satuanLain?.length}
              <Pilih
                label={t(`Satuan ${s.nama}`, `Unit for ${s.nama}`)}
                tanpaLabel
                bind:nilai={() => beli.satuan, (v) => (diubah[s.sku] = { ...beli, satuan: v ?? '' })}
                pilihan={[{ id: '', teks: s.barang.satuan }, ...s.barang.satuanLain.map((x) => ({ id: x.id, teks: x.nama }))]}
              />
            {:else}
              <span class="satuan redup potong">{s.barang.satuan}</span>
            {/if}
          </div>
        {:else}
          <h3 class="kelompok judul">{b.judul}<span class="redup">{t(`${b.banyak} barang`, `${b.banyak} ${b.banyak === 1 ? 'item' : 'items'}`)}</span></h3>
        {/if}
      {/snippet}
    </Maya>
  {:else if dilacak}
    <Kosong judul={t('Stoknya aman', 'Stock looks good')} ket={t('Belum ada yang perlu dibeli. Batasnya diperkirakan dari penjualan sehari-hari, atau diisi sendiri di tiap barang.', 'Nothing to buy yet. Low levels are estimated from daily sales, or you can set them per item.')}>
      <Tombol onklik={() => (stok.bagian = 'terima')}>{t('Terima barang', 'Receive items')}</Tombol>
    </Kosong>
  {:else}
    <Kosong judul={t('Belum ada stok yang dihitung', 'No tracked stock yet')} ket={t('Tambahkan barangnya dulu, lalu stoknya mulai dihitung dari sini.', 'Add items first, then their stock gets tracked here.')}>
      <Tombol onklik={() => kasir.pindah('barang')}>{t('Buka daftar barang', 'Open Items')}</Tombol>
    </Kosong>
  {/if}
{/snippet}

{#snippet rincian()}
  <h3 class="kelompok">{t('Daftar belanja', 'Shopping list')}</h3>
  <ul>
    {#each belanja as b (b.s.sku)}
      <li><span>{namaLengkap(b.s)}</span><b class="angka">{b.teks}</b></li>
    {:else}
      <li class="redup">{t('Isi jumlah yang mau dibeli, daftarnya tersusun di sini.', 'Enter what you want to buy. The list builds here.')}</li>
    {/each}
  </ul>
{/snippet}

{#snippet kaki()}
  <KakiKerja label={total ? t('Perkiraan belanja', 'Estimated total') : t('Mau dibeli', 'To buy')} nilai={total ? rp(total) : t(`${belanja.length} barang`, `${belanja.length} ${belanja.length === 1 ? 'item' : 'items'}`)} nonaktif={!belanja.length} onklik={keTerima}>
    {t('Terima barang', 'Receive items')}
  </KakiKerja>
{/snippet}

<BidangKerja judul={t('Daftar belanja', 'Shopping list')} atas={kepala} {isi} bind:wadah hanyaLebar rincian={daftar.length ? rincian : undefined} kaki={daftar.length ? kaki : undefined} />

<style>
  .alat {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px var(--tepi) 8px;
    flex: none;
  }
  .alat p {
    flex: 1;
    min-width: 0;
  }
  .saring {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 8px 12px;
    margin-bottom: 8px;
  }
  .saring > :global(.pilih) {
    grid-column: 1 / -1;
  }
  .judul {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 12px;
    height: 100%;
    margin: 0;
    padding-bottom: 8px;
  }
  .judul span {
    font-size: var(--h-catatan);
    font-weight: 500;
  }
  .baris {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 72px 84px;
    align-items: center;
    gap: 0 10px;
    height: 100%;
  }
  .nama {
    display: grid;
    line-height: 1.28;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .nama span {
    font-size: var(--h-catatan);
  }
  .habis {
    color: var(--bahaya);
    font-weight: 600;
  }
  h3 {
    margin-bottom: 10px;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--garis);
  }
  li span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  li b {
    display: block;
    font-size: inherit;
    white-space: nowrap;
  }
  @media (min-width: 760px) {
    .saring {
      grid-template-columns: auto minmax(0, 300px) minmax(0, 260px);
    }
    .saring > :global(.pilih) {
      grid-column: auto;
    }
    .baris {
      grid-template-columns: 44px minmax(0, 1fr) 92px 104px;
      gap: 0 12px;
    }
  }
</style>
