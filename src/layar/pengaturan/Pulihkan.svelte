<script lang="ts">
  import { untrack } from 'svelte'
  import { pulihkanToko } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Cadangan } from '../../data/cadangan.ts'
  import { t } from '../../inti/bahasa.ts'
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
      kasir.kabari(
        !sama
          ? t(`${cadangan.toko} sudah terpasang di perangkat ini`, `${cadangan.toko} is now on this device`)
          : baru
            ? t(`${angka(baru)} catatan ditambahkan`, `${angka(baru)} ${baru === 1 ? 'record' : 'records'} added`)
            : t('Nggak ada yang baru, semua catatannya sudah ada', 'Nothing new, every record is already here'),
      )
      tutup()
    } catch (e) {
      salah = pesanSalah(e)
      kemajuan = null
    }
  }
</script>

<Lembar judul={sama ? t('Gabungkan cadangan', 'Merge backup') : t('Ganti isi perangkat ini?', "Replace this device's data?")} tutup={() => kemajuan === null && tutup()}>
  <dl class="angka">
    <div><dt>{t('Toko di berkas', 'Shop in file')}</dt><dd>{cadangan.toko}</dd></div>
    <div><dt>{t('Dibuat', 'Created')}</dt><dd>{tulisTanggal(tanggal(cadangan.dibuat), true)}, {pukul(cadangan.dibuat)}</dd></div>
    <div><dt>{t('Transaksi', 'Sales')}</dt><dd>{angka(transaksi)}</dd></div>
  </dl>
  {#if sama}
    <p>{t('Catatan yang belum ada di perangkat ini ditambahkan. Yang sudah ada nggak berubah dan nggak dihitung dua kali.', "Records this device doesn't have get added. Existing ones don't change and aren't counted twice.")}</p>
  {:else}
    <p class="awas">
      {t(
        `${lama} dengan ${angka(banyakLama)} transaksi akan dihapus dari perangkat ini, lalu diganti ${cadangan.toko}. Ini nggak bisa dibatalkan.`,
        `${lama} and its ${angka(banyakLama)} ${banyakLama === 1 ? 'sale' : 'sales'} will be deleted from this device and replaced with ${cadangan.toko}. This can't be undone.`,
      )}
    </p>
    <Tombol ikon="cloud-arrow-up" nonaktif={perangkat.kemajuan !== null || kemajuan !== null} onklik={perangkat.cadangkan}>{t(`Cadangkan ${lama} dulu`, `Back up ${lama} first`)}</Tombol>
    <div class="yakin"><Sakelar nama={t(`Ya, hapus ${lama} dari perangkat ini`, `Yes, delete ${lama} from this device`)} nyala={yakin} nonaktif={kemajuan !== null} onubah={(y) => (yakin = y)} /></div>
  {/if}
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}

  {#snippet kaki()}
    {#if sama}
      <Tombol ragam="aksi" besar nonaktif={kemajuan !== null} onklik={jalankan}>
        {kemajuan === null ? t('Gabungkan', 'Merge') : t(`Menggabungkan, ${Math.round(kemajuan * 100)}%`, `Merging, ${Math.round(kemajuan * 100)}%`)}
      </Tombol>
    {:else}
      <button type="button" class="hapus" disabled={!yakin || kemajuan !== null} onclick={jalankan}>
        {kemajuan === null ? t(`Hapus dan pakai ${cadangan.toko}`, `Delete and use ${cadangan.toko}`) : t(`Memulihkan, ${Math.round(kemajuan * 100)}%`, `Restoring, ${Math.round(kemajuan * 100)}%`)}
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
