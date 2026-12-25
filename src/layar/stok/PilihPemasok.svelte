<script lang="ts">
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { simpanPemasok } from '../../aplikasi/usaha.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { rp } from '../../inti/uang.ts'

  /** Pemasok dari daftar, atau yang baru dibuat di tempat. */
  let { id = $bindable() }: { id: string | undefined } = $props()

  const BARU = '+'
  let baru = $state<{ nama: string; telepon: string } | null>(null)
  let sibuk = $state(false)
  const daftar = $derived(data.pemasok.filter((p) => !p.nonaktif || p.id === id).sort((a, b) => a.nama.localeCompare(b.nama, 'id')))
  const utang = $derived(id ? (data.saldo.get(id)?.utang ?? 0) : 0)

  async function simpan() {
    const nama = baru?.nama.trim()
    if (!baru || !nama || sibuk) return
    sibuk = true
    try {
      const ada = daftar.find((p) => p.nama.toLowerCase() === nama.toLowerCase())
      if (!ada && !(await kasir.minta('stok', t(`Menambah pemasok ${nama}`, `Add supplier ${nama}`)))) return
      id = ada?.id ?? (await simpanPemasok(null, { nama, telepon: baru.telepon.trim() || undefined }))
      baru = null
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    } finally {
      sibuk = false
    }
  }
  const tekan = (e: KeyboardEvent) => (e.preventDefault(), void simpan())
</script>

{#if baru}
  <Isian label={t('Nama pemasok baru', 'New supplier name')} bind:nilai={baru.nama} maks={60} fokus onenter={tekan} />
  <Isian label={t('Nomor WhatsApp', 'WhatsApp number')} jenis="telepon" bind:nilai={baru.telepon} contoh={t('boleh kosong', 'optional')} maks={20} onenter={tekan} />
  <div>
    <Tombol nonaktif={!baru.nama.trim() || sibuk} onklik={simpan}>{t('Simpan pemasok', 'Save supplier')}</Tombol>
    <Tombol ragam="polos" onklik={() => (baru = null)}>{t('Batal', 'Cancel')}</Tombol>
  </div>
{:else}
  <Pilih
    label={t('Pemasok', 'Supplier')}
    bind:nilai={() => id ?? '', (v) => (v === BARU ? (baru = { nama: '', telepon: '' }) : (id = v || undefined))}
    pilihan={[{ id: '', teks: t('Tanpa pemasok', 'No supplier') }, ...daftar.map((p) => ({ id: p.id, teks: p.nama })), { id: BARU, teks: t('Pemasok baru...', 'New supplier...') }]}
  />
  {#if utang}<p class="redup angka">{t(`Utangmu ke pemasok ini sekarang ${rp(utang)}.`, `You currently owe this supplier ${rp(utang)}.`)}</p>{/if}
{/if}

<style>
  div {
    display: flex;
    gap: 8px;
  }
</style>
