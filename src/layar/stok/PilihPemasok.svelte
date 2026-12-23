<script lang="ts">
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { simpanPemasok } from '../../aplikasi/usaha.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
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
      if (!ada && !(await kasir.minta('stok', `Menambah pemasok ${nama}`))) return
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
  <Isian label="Nama pemasok baru" bind:nilai={baru.nama} maks={60} fokus onenter={tekan} />
  <Isian label="Nomor WhatsApp" jenis="telepon" bind:nilai={baru.telepon} contoh="boleh kosong" maks={20} onenter={tekan} />
  <div>
    <Tombol nonaktif={!baru.nama.trim() || sibuk} onklik={simpan}>Simpan pemasok</Tombol>
    <Tombol ragam="polos" onklik={() => (baru = null)}>Batal</Tombol>
  </div>
{:else}
  <Pilih
    label="Pemasok"
    bind:nilai={() => id ?? '', (v) => (v === BARU ? (baru = { nama: '', telepon: '' }) : (id = v || undefined))}
    pilihan={[{ id: '', teks: 'Tanpa nama pemasok' }, ...daftar.map((p) => ({ id: p.id, teks: p.nama })), { id: BARU, teks: 'Pemasok baru...' }]}
  />
  {#if utang}<p class="redup angka">Utangmu ke pemasok ini sekarang {rp(utang)}.</p>{/if}
{/if}

<style>
  div {
    display: flex;
    gap: 8px;
  }
</style>
