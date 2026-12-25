<script lang="ts">
  import { retur } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { bagiKembali, hitungRetur } from '../../inti/hitung.ts'
  import type { Dokumen, Metode, StatusJual } from '../../inti/jenis.ts'
  import { jumlah, rp, denganSatuan } from '../../inti/uang.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { Kerja } from './kerja.svelte.ts'

  /** Retur sebagian, atau membatalkan seluruh sisa struk kalau `batal`. Uangnya terlihat sebelum disimpan. */
  let { d, status, lalu, batal, tutup }: {
    d: Dokumen<'jual'>
    status?: StatusJual
    lalu: Dokumen<'retur'>[]
    batal: boolean
    tutup: () => void
  } = $props()

  const kerja = new Kerja()
  const LAINNYA = t('Lainnya', 'Other')
  const ALASAN = $derived(
    batal
      ? [t('Salah ketik', 'Typo'), t('Pembeli batal', 'Buyer canceled'), t('Salah cara bayar', 'Wrong payment method'), LAINNYA]
      : [t('Rusak', 'Damaged'), t('Salah barang', 'Wrong item'), t('Nggak jadi', 'Changed mind'), LAINNYA],
  )
  let alasan = $state('')
  let lain = $state('')
  let metode = $state<Metode>(data.setelan.metode[0] ?? 'tunai')
  const tulisan = $derived(alasan === LAINNYA ? lain.trim() : alasan)

  const sisa = (i: number) => d.isi.baris[i].jumlah - (status?.retur[i] ?? 0)
  // svelte-ignore state_referenced_locally
  let ambil = $state(d.isi.baris.map((b, i) => ({ i, jumlah: 0, masukStok: b.lacak || !!b.bahan, ...(b.seri && { seri: [] as string[] }) })))
  /** Barang bernomor seri: unit mana yang kembali. Yang sudah pernah diretur tidak ditawarkan lagi. */
  const kembaliDulu = $derived(new Set(lalu.flatMap((r) => r.isi.baris.flatMap((b) => b.seri ?? []))))
  function unit(i: number, kode: string) {
    const a = ambil[i], ada = a.seri!.includes(kode)
    a.seri = ada ? a.seri!.filter((s) => s !== kode) : [...a.seri!, kode]
    a.jumlah = a.seri.length * 1000
  }
  /** Barang timbang boleh dikembalikan sebagian. */
  const langkah = (i: number) => (sisa(i) % 1000 ? 250 : 1000)
  const geser = (i: number, n: number) => (ambil[i].jumlah = Math.max(0, Math.min(sisa(i), ambil[i].jumlah + n)))

  const h = $derived(
    hitungRetur(d.isi, status, batal ? d.isi.baris.map((b, i) => ({ i, jumlah: sisa(i), masukStok: b.lacak || !!b.bahan })) : ambil, batal),
  )
  const kembali = $derived(
    batal && !status?.kali ? d.isi.bayar : bagiKembali(d.isi, lalu.flatMap((r) => r.isi.kembali), h.total, metode),
  )
  const uang = $derived(kembali.filter((k) => k.metode !== 'kasbon' && k.metode !== 'poin').reduce((t, k) => t + k.nilai, 0))
  const siap = $derived(!!h.baris.length && !!tulisan)

  const simpan = () => {
    if (!siap) return
    void kerja.jalankan(async () => {
      const r = await retur(d, { ambil: $state.snapshot(ambil).filter((a) => a.jumlah), alasan: tulisan, metode, batal })
      if (!r) return
      tutup()
      kasir.kabari(batal ? t(`Struk ${d.isi.nomor} dibatalkan`, `Receipt ${d.isi.nomor} voided`) : t(`Retur ${r.isi.nomor} dicatat`, `Return ${r.isi.nomor} saved`))
    })
  }
</script>

<Lembar judul={t(`${batal ? 'Batalkan' : 'Retur'} ${d.isi.nomor}`, `${batal ? 'Void' : 'Return'} ${d.isi.nomor}`)} {tutup}>
  {#if !batal}
    <ul>
      {#each d.isi.baris as b, i (i)}
        {const n = $derived(ambil[i].jumlah)}
        <li class={{ habis: !sisa(i) }}>
          <button type="button" class="pokok" disabled={!sisa(i) || !!b.seri} onclick={() => (ambil[i].jumlah = n ? 0 : sisa(i))}>
            <b>{b.nama}</b>
            <span class="redup angka">{sisa(i) ? `${denganSatuan(sisa(i), b.satuan)}, ${rp(b.total)}` : t('Sudah diretur semua', 'All returned')}</span>
          </button>
          {#if b.seri}
            <div class="nasib">
              <Segmen
                label={t('Unit yang diretur', 'Units to return')}
                kolom={2}
                pilihan={b.seri.filter((s) => !kembaliDulu.has(s)).map((s) => ({ id: s, teks: s }))}
                terpilih={ambil[i].seri!}
                onpilih={(s) => unit(i, s)}
              />
            </div>
          {:else if sisa(i)}
            <span class="ambil">
              <button type="button" aria-label={t(`Kurangi ${b.nama}`, `Decrease ${b.nama}`)} disabled={!n} onclick={() => geser(i, -langkah(i))}><Ikon nama="minus" /></button>
              <output class={{ redup: !n }}>{jumlah(n)}</output>
              <button type="button" aria-label={t(`Tambah ${b.nama}`, `Increase ${b.nama}`)} disabled={n === sisa(i)} onclick={() => geser(i, langkah(i))}><Ikon nama="plus" /></button>
            </span>
          {/if}
          {#if n && (b.lacak || b.bahan)}
            <div class="nasib">
              <Segmen
                label={t('Barangnya ke mana', 'Where the item goes')}
                pilihan={[{ id: 'rak', teks: t('Kembali ke rak', 'Back to shelf') }, { id: 'rusak', teks: t('Rusak, dibuang', 'Damaged, discard') }]}
                terpilih={ambil[i].masukStok ? 'rak' : 'rusak'}
                onpilih={(x) => (ambil[i].masukStok = x === 'rak')}
              />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p>{t('Semua barangnya kembali ke stok, dan penjualan ini nggak dihitung lagi. Struknya tetap tersimpan dengan tanda batal.', 'All items go back to stock and the sale no longer counts. The receipt stays, marked as void.')}</p>
  {/if}
  <section>
    <h3>{t('Alasannya', 'Reason')}</h3>
    <Segmen label={t('Alasan', 'Reason')} kolom={2} pilihan={ALASAN.map((t) => ({ id: t, teks: t }))} terpilih={alasan} onpilih={(t) => (alasan = t)} />
    {#if alasan === LAINNYA}<Isian label={t('Alasan', 'Reason')} tanpaLabel bind:nilai={lain} contoh={t('Tulis alasannya', 'Enter a reason')} maks={60} fokus onenter={simpan} />{/if}
  </section>
  {#if uang && !(batal && !status?.kali) && data.setelan.metode.length > 1}
    <section>
      <h3>{t('Uangnya dikembalikan lewat', 'Refund with')}</h3>
      <Segmen label={t('Cara balikin uang', 'Refund method')} pilihan={data.setelan.metode.map((m) => ({ id: m, teks: NAMA_METODE[m] }))} terpilih={metode} onpilih={(m) => (metode = m)} />
    </section>
  {/if}
  {#snippet kaki()}
    {#if h.baris.length}
      <dl class="angka">
        {#each kembali as k (k.metode)}
          <div>
            <dt>
              {k.metode === 'kasbon'
                ? t('Utang berkurang', 'Off tab')
                : k.metode === 'poin'
                  ? t('Poin kembali', 'Points returned')
                  : t(`Kembalikan ${NAMA_METODE[k.metode].toLowerCase().replace('qris', 'QRIS')}`, `${NAMA_METODE[k.metode]} refund`)}
            </dt>
            <dd>{rp(k.nilai)}</dd>
          </div>
        {/each}
      </dl>
    {/if}
    <Tombol ragam="aksi" besar nonaktif={!siap || kerja.sibuk} onklik={simpan}>
      {!h.baris.length
        ? t('Pilih barangnya', 'Pick items')
        : !tulisan
          ? t('Pilih alasannya', 'Pick a reason')
          : batal ? t('Batalkan struk', 'Void receipt') : uang ? t(`Kembalikan ${rp(uang)}`, `Refund ${rp(uang)}`) : t('Simpan retur', 'Save return')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    background: var(--kertas);
  }
  .habis {
    background: var(--kertas-redup);
    color: var(--tinta-redup);
  }
  .pokok {
    display: grid;
    min-height: 60px;
    align-content: center;
    padding: 8px 4px 8px 14px;
    line-height: 1.35;
  }
  b {
    font-weight: 600;
  }
  .ambil {
    display: flex;
    align-items: center;
    padding-right: 4px;
  }
  .ambil button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 52px;
  }
  .ambil button:disabled {
    opacity: 0.35;
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  output {
    min-width: 30px;
    font: 780 1.25rem / 1 var(--lebar);
    text-align: center;
  }
  .nasib {
    grid-column: 1 / -1;
    padding: 0 10px 10px;
    --kertas: var(--latar);
  }
  section {
    display: grid;
    gap: 10px;
    margin-top: var(--j5);
  }
  h3 {
    font-weight: 650;
  }
  dl {
    display: grid;
    gap: 4px;
    margin-bottom: 12px;
    font-size: var(--h-nama);
    font-weight: 600;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
</style>
