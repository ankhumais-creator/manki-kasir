<script lang="ts">
  import { data } from '../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir } from '../aplikasi/kasir.svelte.ts'
  import { hitungPesanan, ketBayar, pesananMeja, sisaTagihan, tandaiSiap } from '../aplikasi/usaha.ts'
  import { t } from '../inti/bahasa.ts'
  import type { Meja, Pesanan } from '../inti/jenis.ts'
  import { barisPesanan, belumDibayar, keadaanDapur } from '../inti/pesanan.ts'
  import { angka, rp } from '../inti/uang.ts'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Lembar from '../komponen/Lembar.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { Kerja } from './lembar/kerja.svelte.ts'
  import DaftarMeja from './pesanan/DaftarMeja.svelte'
  import { lamanya } from './pesanan/janji.ts'

  const kerja = new Kerja()
  const semua = $derived([...data.pesanan.values()].filter((p) => !p.tahap).sort((a, b) => a.dibuat - b.dibuat))
  const tanpaMeja = $derived(semua.filter((p) => !data.mejanya(p.meja)))
  const terisi = $derived(new Set(semua.flatMap((p) => (data.mejanya(p.meja) ? [p.meja] : []))).size)
  const banyakMeja = $derived(data.setelan.meja.filter((m) => !m.cabang || m.cabang === data.lokal.cabang).length)
  const berjalan = $derived(semua.reduce((t, p) => t + sisaTagihan(p), 0))

  /** Meja yang isinya tidak bisa langsung dibuka: beberapa pesanan, atau sudah lunas dan tinggal dikosongkan. */
  let lihat = $state.raw<Meja | null>(null)
  const isinya = $derived(lihat ? pesananMeja(lihat.id) : [])
  $effect(() => {
    if (lihat && !isinya.length) lihat = null
  })

  function buka(m: Meja) {
    const isi = pesananMeja(m.id)
    if (!isi.length) void kasir.mulaiMeja(m.id)
    else if (isi.length === 1 && belumDibayar(isi[0]).length) void kasir.bukaPesanan(isi[0].id)
    else lihat = m
  }
  const kosongkan = (p: Pesanan) => void kerja.jalankan(() => tandaiSiap(p, barisPesanan(p).flatMap((b) => (b.dapur ? [b.kunci] : []))))

  const DAPUR = { belum: t('menunggu dapur', 'waiting on kitchen'), dimasak: t('sebagian siap', 'partly ready'), siap: t('sudah siap', 'ready') }
  const ket = (p: Pesanan) => {
    const dapur = keadaanDapur(p)
    return [ketBayar(p), dapur && DAPUR[dapur], lamanya(p.dibuat, data.waktu)].filter(Boolean).join(', ')
  }
  const isi = (p: Pesanan) => hitungPesanan(p, true).baris.map((b) => b.nama).join(', ')
</script>

{#snippet daftar(pesanan: Pesanan[])}
  <ul>
    {#each pesanan as p (p.id)}
      <li>
        <button type="button" class="satu" onclick={() => void kasir.bukaPesanan(p.id)}>
          <b class="potong">{judulPesanan(p)}</b>
          <span class="potong">{isi(p)}</span>
          <span class="redup angka">{ket(p)}</span>
        </button>
        {#if !belumDibayar(p).length}<Tombol nonaktif={kerja.sibuk} onklik={() => kosongkan(p)}>{p.meja ? t('Kosongkan', 'Clear table') : t('Sudah diambil', 'Picked up')}</Tombol>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="meja">
  <Kepala />
  <div class="isi gulir">
    {#if banyakMeja}
      <p class="ringkas angka redup">{t(`${angka(terisi)} dari ${angka(banyakMeja)} meja terisi`, `${angka(terisi)} of ${angka(banyakMeja)} tables taken`)}{berjalan ? t(`, belum dibayar ${rp(berjalan)}`, `, ${rp(berjalan)} unpaid`) : ''}</p>
      <DaftarMeja onpilih={buka} />
    {:else}
      <Kosong judul={t('Belum ada meja', 'No tables yet')} ket={t('Tulis meja tokomu sekali aja, lalu tiap pesanan bisa ditaruh di mejanya.', 'List your tables once, then put each order on its table.')}>
        <Tombol onklik={() => void import('./pengaturan/buka.svelte.ts').then((b) => b.bukaPengaturan('meja'))}>{t('Tambah meja', 'Add table')}</Tombol>
      </Kosong>
    {/if}
    {#if tanpaMeja.length}
      <section>
        <h2>{t('Dibawa pulang', 'Takeout')}</h2>
        {@render daftar(tanpaMeja)}
      </section>
    {/if}
  </div>
</div>

{#if lihat && isinya.length}
  {const m = $derived(lihat)}
  <Lembar judul={t(`Meja ${m.nama}`, `Table ${m.nama}`)} tutup={() => (lihat = null)}>
    {@render daftar(isinya)}
    {#snippet kaki()}<Tombol besar ikon="plus" onklik={() => void kasir.mulaiMeja(m.id)}>{t('Pesanan baru di meja ini', 'New order at this table')}</Tombol>{/snippet}
  </Lembar>
{/if}

<style>
  .meja {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .isi {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--j6);
  }
  .ringkas {
    padding: 4px 0 12px;
    font-weight: 600;
  }
  section {
    margin-top: var(--j6);
  }
  h2 {
    margin-bottom: 8px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr));
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-right: 10px;
    background: var(--kertas);
  }
  .satu {
    display: grid;
    flex: 1;
    min-width: 0;
    min-height: 74px;
    align-content: center;
    padding: 10px 0 10px 16px;
    line-height: 1.38;
  }
  .satu:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-size: 1rem;
    font-weight: 650;
  }
</style>
