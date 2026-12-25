<script lang="ts">
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { produksi, resepnya } from '../../aplikasi/usaha.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { dasar } from '../../inti/hitung.ts'
  import { boleh } from '../../inti/izin.ts'
  import { rp, denganSatuan } from '../../inti/uang.ts'
  import { modalBahan } from '../barang/resep.ts'
  import Jangka from './Jangka.svelte'
  import { skunya, stokSku, type Sku } from './sku.ts'

  /** Berapa yang dibuat, dengan bahan yang akan terpakai. */
  let { s, selesai }: { s: Sku; selesai: () => void } = $props()

  let banyak = $state<Seribu | undefined>()
  let exp = $state<string | undefined>()
  let sibuk = $state(false)

  const satuan = $derived(s.barang.satuan)
  const resep = $derived(resepnya(s.barang, s.varian?.id) ?? [])
  const lihatModal = $derived(!!data.saya && boleh(data.saya.peran, 'modal'))
  const modal = $derived(lihatModal ? modalBahan(resep) : 0)
  const berkedaluwarsa = $derived(!!s.barang.kedaluwarsa && data.punya('kedaluwarsa'))
  const bahan = $derived(
    resep.flatMap((r) => {
      const b = skunya(r.sku)
      if (!b) return []
      const perlu = dasar(banyak || 1000, r.jumlah), ada = stokSku(r.sku)
      return [{ b, perlu, ada, kurang: b.barang.lacak ? Math.max(0, perlu - Math.max(0, ada)) : 0 }]
    }),
  )
  const kurang = $derived(banyak ? bahan.filter((x) => x.kurang).length : 0)

  async function simpan() {
    if (!banyak || sibuk) return
    if (berkedaluwarsa && !exp) return kasir.kabari(t('Isi tanggal kedaluwarsanya dulu', 'Enter the expiry date first'))
    sibuk = true
    try {
      const izin = await kasir.minta('stok', t(`Membuat ${s.nama}`, `Make ${s.nama}`))
      if (!izin) return
      await produksi(s.barang.id, s.varian?.id, banyak, berkedaluwarsa ? exp : undefined, { disetujui: izin.oleh })
      kasir.kabari(t(`${denganSatuan(banyak, satuan)} ${s.nama} masuk ke stok`, `${denganSatuan(banyak, satuan)} of ${s.nama} added to stock`))
      selesai()
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
</script>

<form onsubmit={(e) => (e.preventDefault(), void simpan())}>
  <button hidden aria-hidden="true" tabindex="-1">{t('Simpan', 'Save')}</button>
  <Isian label={t('Berapa yang dibuat', 'How many to make')} jenis="jumlah" bind:nilai={banyak} akhiran={satuan} contoh="0" ket={t(`Di stok sekarang ${denganSatuan(stokSku(s.sku), satuan)}`, `In stock now: ${denganSatuan(stokSku(s.sku), satuan)}`)} fokus />
  {#if berkedaluwarsa}<Jangka label={t('Tanggal kedaluwarsa', 'Expiry date')} bind:nilai={exp} hari={[1, 3, 7, 30]} />{/if}
  <div>
    <h3>{t(`Bahan buat ${denganSatuan(banyak || 1000, satuan)}`, `Ingredients for ${denganSatuan(banyak || 1000, satuan)}`)}</h3>
    <ul>
      {#each bahan as { b, perlu, ada, kurang } (b.sku)}
        <li>
          <span>{b.nama}</span>
          <b class="angka">{denganSatuan(perlu, b.barang.satuan)}</b>
          <span class={banyak && kurang ? 'kurang' : 'redup'}>
            {!b.barang.lacak
              ? t('stoknya nggak dihitung', 'not tracked')
              : banyak && kurang
                ? t(`kurang ${denganSatuan(kurang, b.barang.satuan)}`, `${denganSatuan(kurang, b.barang.satuan)} short`)
                : t(`ada ${denganSatuan(ada, b.barang.satuan)}`, `${denganSatuan(ada, b.barang.satuan)} in stock`)}
          </span>
        </li>
      {/each}
    </ul>
  </div>
  {#if modal}
    {const satu = $derived(rp(Math.round(modal)))}
    <p class="angka">
      {#if banyak && banyak !== 1000}
        {t(`Modal bahan ${satu} per ${satuan}, ${rp(Math.round((modal * banyak) / 1000))} semuanya.`, `Ingredient cost ${satu} per ${satuan}, ${rp(Math.round((modal * banyak) / 1000))} in total.`)}
      {:else}
        {t(`Modal bahan ${satu} per ${satuan}.`, `Ingredient cost ${satu} per ${satuan}.`)}
      {/if}
    </p>
  {/if}
  {#if kurang}<p class="ingat" role="status">{t('Menurut catatan, bahannya kurang. Tetap bisa disimpan, tapi stok bahan itu jadi minus sampai dibetulkan.', "Records show you're short on ingredients. You can still save, but that stock goes negative until you fix it.")}</p>{/if}
  <Tombol ragam="aksi" besar nonaktif={!banyak || sibuk} onklik={simpan}>{banyak ? t(`Buat ${denganSatuan(banyak, satuan)}`, `Make ${denganSatuan(banyak, satuan)}`) : t('Buat', 'Make')}</Tombol>
</form>

<style>
  form {
    display: grid;
    gap: 16px;
  }
  h3 {
    margin-bottom: 6px;
    font-weight: 600;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 14px;
    padding: 9px 14px;
    background: var(--kertas);
    line-height: 1.35;
  }
  li span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  li span:last-child {
    grid-column: 1 / -1;
    font-size: var(--h-catatan);
  }
  li b {
    font-weight: 650;
    white-space: nowrap;
  }
  .kurang {
    color: var(--bahaya);
    font-weight: 600;
  }
  .ingat {
    padding: 12px 14px;
    background: var(--garis);
    border-radius: var(--sudut);
  }
</style>
