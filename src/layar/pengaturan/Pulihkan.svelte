<script lang="ts">
  import { untrack } from 'svelte'
  import { pulihkanToko } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Cadangan } from '../../data/cadangan.ts'
  import { pukul, tanggal, tulisTanggal } from '../../inti/jam.ts'
  import { angka } from '../../inti/uang.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { perangkat } from './perangkat.svelte.ts'

  let { cadangan, tutup }: { cadangan: Cadangan; tutup: () => void } = $props()

  const transaksi = $derived(cadangan.dokumen.reduce((n, d) => n + (d.jenis === 'jual' ? 1 : 0), 0))
  /** Keadaan sebelum dipulihkan; dipegang di sini karena isi perangkatnya berganti di tengah jalan. */
  const sama = untrack(() => cadangan.usaha === data.setelan.usaha)
  const lama = data.setelan.nama
  const banyakLama = perangkat.transaksi

  let yakin = $state(false)
  let kemajuan = $state<number | null>(null)
  let salah = $state('')

  async function jalankan() {
    salah = ''
    kemajuan = 0
    try {
      const baru = await pulihkanToko(cadangan, !sama, (n) => (kemajuan = n))
      await perangkat.muat()
      kasir.kabari(!sama ? `${cadangan.toko} sudah terpasang di perangkat ini` : baru ? `${angka(baru)} catatan ditambahkan` : 'Tidak ada yang baru, semua catatannya sudah ada')
      tutup()
    } catch (e) {
      salah = pesanSalah(e)
      kemajuan = null
    }
  }
</script>

<Lembar judul={sama ? 'Gabungkan cadangan' : 'Ganti isi perangkat ini?'} tutup={() => kemajuan === null && tutup()}>
  <dl class="angka">
    <div><dt>Isi berkas</dt><dd>{cadangan.toko}</dd></div>
    <div><dt>Dibuat</dt><dd>{tulisTanggal(tanggal(cadangan.dibuat), true)}, {pukul(cadangan.dibuat)}</dd></div>
    <div><dt>Transaksi</dt><dd>{angka(transaksi)}</dd></div>
  </dl>
  {#if sama}
    <p>Catatan yang belum ada di perangkat ini ditambahkan. Yang sudah ada tidak berubah dan tidak dihitung dua kali.</p>
  {:else}
    <p class="awas">
      {lama} dengan {angka(banyakLama)} transaksi akan dihapus dari perangkat ini, lalu diganti {cadangan.toko}. Ini tidak bisa
      dibatalkan.
    </p>
    <Tombol ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null || kemajuan !== null} onklik={perangkat.cadangkan}>Cadangkan {lama} dulu</Tombol>
    <div class="yakin"><Sakelar nama="Ya, hapus {lama} dari perangkat ini" nyala={yakin} nonaktif={kemajuan !== null} onubah={(y) => (yakin = y)} /></div>
  {/if}
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}

  {#snippet kaki()}
    {#if sama}
      <Tombol ragam="aksi" besar nonaktif={kemajuan !== null} onklik={jalankan}>
        {kemajuan === null ? 'Gabungkan' : `Menggabungkan, ${Math.round(kemajuan * 100)}%`}
      </Tombol>
    {:else}
      <button type="button" class="hapus" disabled={!yakin || kemajuan !== null} onclick={jalankan}>
        {kemajuan === null ? `Hapus dan pakai ${cadangan.toko}` : `Memasang, ${Math.round(kemajuan * 100)}%`}
      </button>
    {/if}
  {/snippet}
</Lembar>

<style>
  dl {
    display: grid;
    gap: 6px;
    margin-bottom: 18px;
    padding: 14px 16px;
    background: var(--kertas);
    border-radius: var(--sudut);
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 600;
    text-align: right;
    overflow-wrap: anywhere;
  }
  .awas {
    margin-bottom: 14px;
    font-size: var(--h-nama);
    font-weight: 600;
    line-height: 1.4;
  }
  .yakin {
    margin-top: 10px;
  }
  .salah {
    margin-top: 12px;
    color: var(--bahaya);
    font-weight: 600;
  }
  .hapus {
    width: 100%;
    min-height: 60px;
    padding: 8px 16px;
    background: var(--bahaya);
    color: var(--latar);
    border-radius: var(--sudut);
    font: 780 1.1875rem / 1.15 var(--lebar);
    font-stretch: 100%;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .hapus:disabled {
    background: var(--mati);
    color: var(--mati-tinta);
  }
</style>
