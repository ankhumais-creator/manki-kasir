<script lang="ts">
  import { daftarPetugas, kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'

  /** Siapa yang mengerjakan, untuk komisinya. Satu ketukan lalu lanjut. */
  let { kunci, lanjut }: { kunci?: string; lanjut?: boolean } = $props()
  // svelte-ignore state_referenced_locally
  const baris = kunci ? kasir.barisnya(kunci) : undefined
  const kini = $derived(baris ? (baris.petugas ?? kasir.petugas) : kasir.petugas)
  const petugas = daftarPetugas()

  async function pilih(id: string | null) {
    if (kunci) await kasir.ubahBaris(kunci, { petugas: id ?? undefined })
    // Pilihan pertama berlaku untuk seluruh struk; baris tertentu bisa diganti sendiri.
    if (!kunci || (kasir.petugas === undefined && kasir.keranjang.length === 1)) kasir.petugas = id
    kasir.lembar = null
    if (lanjut) kasir.bukaBayar()
  }
</script>

<Lembar judul={t('Siapa yang mengerjakan?', 'Who did the work?')} tutup={() => (kasir.lembar = null)}>
  <ul>
    {#each petugas as p (p.id)}
      <li><button type="button" aria-pressed={kini === p.id} onclick={() => void pilih(p.id)}><b class="potong">{p.nama}</b>{#if kini === p.id}<Ikon nama="check" />{/if}</button></li>
    {/each}
    <li><button type="button" class="redup" aria-pressed={kini === null} onclick={() => void pilih(null)}>{t('Tanpa petugas', 'No staff')}</button></li>
  </ul>
  {#if !petugas.length}<p class="redup">{t('Tambah karyawannya di Pengaturan, Pengguna.', 'Add your staff in Settings, under Users.')}</p>{/if}
</Lembar>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 76px;
    padding: 12px 16px;
    background: var(--kertas);
    font-size: var(--h-nama);
  }
  [aria-pressed='true'] {
    background: var(--tinta);
    color: var(--latar);
  }
  button:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-weight: 650;
  }
  p {
    margin-top: 12px;
  }
</style>
