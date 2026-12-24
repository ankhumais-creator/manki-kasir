<script lang="ts">
  import { untrack } from 'svelte'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { sudahDonasi, tandaiSudahDonasi, TAUTAN_DUKUNG, TEKS_DONASI } from '../../aplikasi/donasi.ts'
  import Lembar, { adaLembar } from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  let buka = $state(false)
  /** Sekali per pembukaan aplikasi. Sesi yang berawal dari layar Mulai tidak ditawari. */
  let selesai = sudahDonasi()

  /** Layar jual yang sedang menganggur: tidak ada transaksi, pencarian, atau lembar. */
  const senggang = $derived(
    data.tahap === 'siap' && kasir.layar === 'jual' && !kasir.keranjang.length && !kasir.pesanan && !kasir.cari &&
    !kasir.lembar && !kasir.persetujuan && !kasir.kamera && !kasir.sibuk,
  )

  $effect(() => {
    if (data.tahap === 'mulai') selesai = true
  })
  $effect(() => {
    if (buka) {
      // Barang masuk dari scan, atau ada yang lebih penting: popupnya mengalah.
      if (!senggang) buka = false
      return
    }
    // `adaLembar` ikut dilacak, jadi menutup lembar lain memicu giliran popup ini.
    if (selesai || !senggang || adaLembar()) return
    const tunda = setTimeout(() => untrack(() => ((selesai = true), (buka = true))), 800)
    return () => clearTimeout(tunda)
  })

  const tutup = () => (buka = false)
</script>

{#if buka}
  <Lembar judul={TEKS_DONASI.judul} {tutup}>
    <div class="isi">
      <p>{TEKS_DONASI.isi}</p>
      <!-- Ditutup sesudah klik diproses, supaya tautannya sempat dibuka. -->
      <a href={TAUTAN_DUKUNG} target="_blank" rel="noopener noreferrer" onclick={() => setTimeout(tutup)}>{TEKS_DONASI.qris}</a>
      <Tombol onklik={tutup}>{TEKS_DONASI.nanti}</Tombol>
      <Tombol ragam="polos" onklik={() => (tandaiSudahDonasi(), tutup())}>{TEKS_DONASI.sudah}</Tombol>
    </div>
  </Lembar>
{/if}

<style>
  .isi {
    display: grid;
    gap: 10px;
  }
  p {
    margin-bottom: 6px;
  }
  a {
    display: grid;
    place-items: center;
    min-height: 60px;
    border-radius: var(--sudut);
    background: var(--aksi);
    color: var(--aksi-tinta);
    font-weight: 650;
    text-decoration: none;
  }
</style>
