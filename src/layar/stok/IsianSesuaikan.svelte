<script lang="ts">
  import { sesuaikanStok } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { unitAda } from '../../aplikasi/usaha.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { dasar } from '../../inti/hitung.ts'
  import { boleh } from '../../inti/izin.ts'
  import { jumlah, rp, denganSatuan } from '../../inti/uang.ts'
  import NomorSeri from './NomorSeri.svelte'
  import PilihUnit from './PilihUnit.svelte'
  import { bernomor } from './seri.ts'
  import { modalSku, stokSku, type Sku } from './sku.ts'

  /** Mengubah stok satu barang di luar jual beli: rusak, hilang, dipakai sendiri, atau salah catat. */
  let { pilihan, unit = $bindable([]), selesai }: {
    /** Satu barang, atau semua varian dari satu barang. */
    pilihan: Sku[]
    /** Nomor seri unit yang berkurang, untuk barang yang dicatat per unit. */
    unit?: string[]
    selesai: () => void
  } = $props()

  type Alasan = 'rusak' | 'hilang' | 'dipakai' | 'koreksi'
  let sku = $state('')
  let alasan = $state<Alasan>('rusak')
  let banyak = $state<Seribu | undefined>()
  let satuan = $state('')
  let catatan = $state('')
  let sibuk = $state(false)

  const s = $derived(pilihan.find((p) => p.sku === sku) ?? pilihan[0])
  const lain = $derived(s.barang.satuanLain?.find((x) => x.id === satuan))
  const kini = $derived(stokSku(s.sku))
  const diisi = $derived(banyak === undefined ? undefined : dasar(banyak, lain?.isi ?? 1000))

  // Barang bernomor seri: yang berkurang dipilih unitnya, yang dibetulkan ditambah nomornya.
  const seri = $derived(bernomor(s.barang))
  let nomor = $state.raw<string[]>([])
  let bermasalah = $state(0)
  let tercatat = $state(0)
  $effect(() => {
    void data.denyut
    if (seri) void unitAda(s.sku).then((u) => (tercatat = u.length))
  })
  /** Unit di stok yang belum punya nomor; nomor baru dipasang ke situ dulu, sisanya menambah stok. */
  const polos = $derived(Math.max(0, Math.floor(kini / 1000) - tercatat))
  const dipasang = $derived(Math.min(polos, nomor.length))

  const ubah = $derived(
    seri ? (alasan === 'koreksi' ? nomor.length - dipasang : -unit.length) * 1000
    : diisi === undefined ? 0
    : alasan === 'koreksi' ? diisi - kini
    : -diisi,
  )
  const siap = $derived(seri && alasan === 'koreksi' ? nomor.length > 0 && !bermasalah : ubah !== 0)
  const baris = $derived(
    !seri ? [{ sku: s.sku, ubah }]
    : alasan !== 'koreksi' ? [{ sku: s.sku, ubah, seri: unit }]
    : [{ sku: s.sku, ubah: -dipasang * 1000 }, { sku: s.sku, ubah: nomor.length * 1000, seri: nomor }],
  )
  const rugi = $derived(data.saya && boleh(data.saya.peran, 'modal') && ubah < 0 ? Math.round((modalSku(s.sku) * -ubah) / 1000) : 0)
  const LABEL: Record<Alasan, string> = {
    rusak: t('Berapa yang rusak', 'How many are damaged'), hilang: t('Berapa yang hilang', 'How many are lost'),
    dipakai: t('Berapa yang dipakai', 'How many were used'), koreksi: t('Stok yang benar', 'Correct stock'),
  }

  async function simpan() {
    if (!siap || sibuk) return
    sibuk = true
    try {
      const izin = await kasir.minta('stok', t(`Menyesuaikan stok ${s.nama}`, `Adjust stock of ${s.nama}`))
      if (!izin) return
      await sesuaikanStok(alasan, $state.snapshot(baris), catatan.trim() || undefined, { disetujui: izin.oleh })
      kasir.kabari(t(`Stok ${s.nama} jadi ${denganSatuan(stokSku(s.sku), s.barang.satuan)}`, `${s.nama} stock is now ${denganSatuan(stokSku(s.sku), s.barang.satuan)}`))
      banyak = undefined
      unit = nomor = []
      catatan = ''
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
  {#if pilihan.length > 1}
    <Pilih label={t('Varian', 'Variant')} bind:nilai={() => s.sku, (v) => ((sku = v ?? ''), (unit = nomor = []))} pilihan={pilihan.map((p) => ({ id: p.sku, teks: t(`${p.varian?.nama}, stok ${jumlah(stokSku(p.sku))}`, `${p.varian?.nama}, stock ${jumlah(stokSku(p.sku))}`) }))} />
  {/if}
  <Segmen
    label={t('Sebab', 'Reason')}
    pilihan={[
      { id: 'rusak', teks: t('Rusak', 'Damaged') }, { id: 'hilang', teks: t('Hilang', 'Lost') },
      { id: 'dipakai', teks: t('Dipakai', 'Used') }, { id: 'koreksi', teks: t('Betulkan', 'Correct') },
    ]}
    terpilih={alasan}
    onpilih={(a) => (alasan = a as Alasan)}
  />
  {#if seri && alasan === 'koreksi'}
    <NomorSeri bind:nomor bind:bermasalah selesai={simpan} />
    <p class="redup">
      {polos
        ? t(
            `${polos} unit di stok belum punya nomor. Nomor yang kamu isi dipasang ke situ dulu, selebihnya menambah stok.`,
            `${polos} ${polos === 1 ? 'unit' : 'units'} in stock ${polos === 1 ? 'has' : 'have'} no serial yet. New serials fill those first, and the rest add to stock.`,
          )
        : t('Tiap nomor yang kamu isi menambah satu unit ke stok.', 'Each serial you enter adds one unit to stock.')}
    </p>
  {:else if seri}
    <PilihUnit sku={s.sku} bind:terpilih={unit} />
    {#if polos}<p class="redup">{t(`${polos} unit belum punya nomor. Isi nomornya dulu lewat Betulkan.`, `${polos} ${polos === 1 ? 'unit has' : 'units have'} no serial yet. Add serials under Correct first.`)}</p>{/if}
  {:else}
    <div class="jumlah">
      <Isian label={LABEL[alasan]} jenis="jumlah" bind:nilai={banyak} akhiran={s.barang.satuanLain?.length ? undefined : s.barang.satuan} contoh={alasan === 'koreksi' ? jumlah(kini) : '0'} fokus />
      {#if s.barang.satuanLain?.length}
        <Pilih label={t('Satuan', 'Unit')} bind:nilai={satuan} pilihan={[{ id: '', teks: s.barang.satuan }, ...s.barang.satuanLain.map((x) => ({ id: x.id, teks: x.nama }))]} />
      {/if}
    </div>
  {/if}
  <Isian label={t('Catatan', 'Note')} bind:nilai={catatan} contoh={t('boleh kosong', 'optional')} maks={80} />
  <p class="angka">
    {t(`Stok ${denganSatuan(kini, s.barang.satuan)}`, `Stock is ${denganSatuan(kini, s.barang.satuan)}`)}{#if ubah}{' '}{t('jadi', 'and becomes')} <b>{denganSatuan(kini + ubah, s.barang.satuan)}</b>{/if}.
    {#if rugi && alasan !== 'koreksi'}<span class="redup">{t(`Nilai modalnya ${rp(rugi)}.`, `Cost value ${rp(rugi)}.`)}</span>{/if}
  </p>
  <Tombol ragam="aksi" besar nonaktif={!siap || sibuk} onklik={simpan}>
    {alasan !== 'koreksi' ? t('Kurangi stok', 'Remove stock') : seri ? t('Simpan nomornya', 'Save serials') : t('Betulkan stok', 'Correct stock')}
  </Tombol>
</form>

<style>
  form {
    display: grid;
    gap: 16px;
  }
  .jumlah {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 10px;
  }
  b {
    font-weight: 700;
  }
</style>
