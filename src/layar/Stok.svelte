<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import Kata from '../komponen/Kata.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { t } from '../inti/bahasa.ts'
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
        { id: 'menipis', teks: t('Menipis', 'Low') },
        { id: 'terima', teks: t('Terima', 'Receive') },
        data.punya('resep') && { id: 'buat', teks: t('Buat', 'Make') },
        { id: 'opname', teks: t('Opname', 'Count') },
        { id: 'sesuaikan', teks: t('Sesuaikan', 'Adjust') },
        data.punya('kedaluwarsa') && { id: 'kedaluwarsa', teks: t('Kedaluwarsa', 'Expiry') },
        data.setelan.cabang.filter((c) => !c.nonaktif).length > 1 && { id: 'kirim', teks: t('Kirim', 'Transfer') },
        { id: 'riwayat', teks: t('Riwayat', 'History') },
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
  <div class="bagian"><Kata {pilihan} nilai={bagian} onpilih={(b) => (stok.bagian = b)} label={t('Bagian stok', 'Stock sections')} rapat /></div>
{/snippet}

{#if data.punya('stok')}
  <Isi {atas} />
{:else}
  <Kepala />
  <div class="mati">
    <Kosong
      judul={t('Stok nggak dihitung di toko ini', "This shop doesn't track stock")}
      ket={t('Nyalakan bagian Stok di Pengaturan kalau barangnya mau dihitung. Catatan lamanya nggak hilang.', 'Turn on Stock in Settings to track items. Old records stay.')}
    >
      {#if data.saya && boleh(data.saya.peran, 'pengaturan')}<Tombol onklik={() => kasir.pindah('pengaturan')}>{t('Buka Pengaturan', 'Open Settings')}</Tombol>{/if}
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
