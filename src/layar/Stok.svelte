<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import Kata from '../komponen/Kata.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { boleh } from '../inti/izin.ts'
  import Buat from './stok/Buat.svelte'
  import Kedaluwarsa from './stok/Kedaluwarsa.svelte'
  import Kirim from './stok/Kirim.svelte'
  import Menipis from './stok/Menipis.svelte'
  import Opname from './stok/Opname.svelte'
  import Riwayat from './stok/Riwayat.svelte'
  import Sesuaikan from './stok/Sesuaikan.svelte'
  import Terima from './stok/Terima.svelte'
  import { stok, type Bagian } from './stok/keadaan.svelte.ts'

  const BAGIAN = {
    menipis: Menipis, terima: Terima, buat: Buat, opname: Opname, sesuaikan: Sesuaikan, kedaluwarsa: Kedaluwarsa, kirim: Kirim, riwayat: Riwayat,
  }
  const pilihan = $derived(
    (
      [
        { id: 'menipis', teks: 'Menipis' },
        { id: 'terima', teks: 'Terima' },
        data.punya('resep') && { id: 'buat', teks: 'Buat' },
        { id: 'opname', teks: 'Opname' },
        { id: 'sesuaikan', teks: 'Sesuaikan' },
        data.punya('kedaluwarsa') && { id: 'kedaluwarsa', teks: 'Kedaluwarsa' },
        data.setelan.cabang.filter((c) => !c.nonaktif).length > 1 && { id: 'kirim', teks: 'Kirim' },
        { id: 'riwayat', teks: 'Riwayat' },
      ] satisfies (false | { id: Bagian; teks: string })[]
    ).filter((x) => !!x),
  )
  // Pertama kali dibuka: langsung ke isian yang belum selesai, kalau ada.
  const { terima, opname, kirim } = data.lokal.draf ?? {}
  stok.bagian ??= terima?.baris.length ? 'terima' : Object.keys(opname?.isi ?? {}).length ? 'opname' : kirim?.baris.length ? 'kirim' : 'menipis'
  const bagian = $derived(pilihan.find((p) => p.id === stok.bagian)?.id ?? 'menipis')
  const Isi = $derived(BAGIAN[bagian])
</script>

{#snippet atas()}
  <Kepala />
  <div class="bagian"><Kata {pilihan} nilai={bagian} onpilih={(b) => (stok.bagian = b)} label="Bagian stok" rapat /></div>
{/snippet}

{#if data.punya('stok')}
  <Isi {atas} />
{:else}
  <Kepala />
  <div class="mati">
    <Kosong judul="Stok nggak dihitung di toko ini" ket="Nyalakan bagian Stok di Pengaturan kalau barangnya mau dihitung. Catatan lamanya nggak hilang.">
      {#if data.saya && boleh(data.saya.peran, 'pengaturan')}<Tombol onklik={() => kasir.pindah('pengaturan')}>Buka Pengaturan</Tombol>{/if}
    </Kosong>
  </div>
{/if}

<style>
  .bagian {
    flex: none;
    padding: 0 var(--tepi);
    margin-top: -4px;
  }
  .mati {
    padding: 0 var(--tepi);
  }
  @media (min-width: 1100px) {
    .bagian :global(button) {
      font-size: 1.1875rem;
    }
  }
</style>
