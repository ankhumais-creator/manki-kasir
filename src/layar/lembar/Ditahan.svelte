<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { pukul, tanggal } from '../../inti/jam.ts'
  import { tulisTanggal } from '../../inti/jam.ts'
  import { rp } from '../../inti/uang.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** `namai`: menulis nama untuk yang baru saja ditahan. */
  let { namai }: { namai?: boolean } = $props()
  let nama = $state('')
  async function beriNama() {
    await kasir.namaiDitahan(kasir.ditahan.length - 1, nama)
    tutup()
  }

  const tutup = () => (kasir.lembar = null)
  async function hapus(i: number) {
    await kasir.hapusDitahan(i)
    if (!kasir.ditahan.length) tutup()
  }
  const kapan = (waktu: number) => {
    const tgl = tanggal(waktu, data.setelan.hariMulai)
    return `${tgl === data.tgl ? t('jam', 'at') : `${tulisTanggal(tgl)},`} ${pukul(waktu)}`
  }
</script>

{#snippet simpan()}<Tombol ragam="aksi" besar nonaktif={!nama.trim()} onklik={() => void beriNama()}>{t('Simpan nama', 'Save name')}</Tombol>{/snippet}

<Lembar judul={namai ? t('Ditahan buat siapa?', 'Who’s this for?') : t('Transaksi ditahan', 'Held sales')} {tutup} kaki={namai ? simpan : undefined}>
  {#if namai}
    <Isian label={t('Nama atau ciri pembelinya', 'Customer name or description')} bind:nilai={nama} contoh={t('Bapak jaket merah', 'Man in red jacket')} maks={40} fokus onenter={() => void beriNama()} />
  {:else}
  <ul>
    {#each kasir.ditahan as x, i (x)}
      <li>
        <button class="satu" type="button" onclick={() => void kasir.lanjutkan(i)}>
          <span class="atas"><b class="potong">{x.nama ?? data.pelanggannya(x.pelanggan)?.nama ?? t('Pembeli umum', 'Walk-in customer')}</b><b class="angka">{rp(x.total)}</b></span>
          <span class="redup">{t(`Ditahan ${kapan(x.waktu)}, ${x.isi.length} macam barang`, `Held ${kapan(x.waktu)}, ${x.isi.length} ${x.isi.length === 1 ? 'item' : 'items'}`)}</span>
          <span class="cip">
            {#each x.isi.slice(0, 6) as b (b.kunci)}
              {const barang = $derived(data.barangnya(b.id))}
              {#if barang}<Cip {barang} sisi={40} />{/if}
            {/each}
          </span>
        </button>
        <button class="hapus" type="button" aria-label={t(`Hapus transaksi ${rp(x.total)}`, `Delete sale ${rp(x.total)}`)} onclick={() => void hapus(i)}><Ikon nama="trash" /></button>
      </li>
    {/each}
  </ul>
  <p class="redup">{t('Ketuk buat lanjut.', 'Tap to resume.')} {kasir.keranjang.length ? t('Isi keranjang sekarang ikut ditahan.', 'The current cart gets held too.') : ''}</p>
  {/if}
</Lembar>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: flex;
    background: var(--kertas);
  }
  .satu {
    display: grid;
    flex: 1;
    gap: 3px;
    min-width: 0;
    padding: 14px 0 16px 16px;
  }
  @media (hover: hover) {
    li:hover {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  .atas {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: var(--h-nama);
  }
  b {
    font-weight: 650;
  }
  .cip {
    display: flex;
    gap: var(--sela);
    margin-top: 8px;
  }
  .hapus {
    display: grid;
    place-items: center;
    flex: none;
    width: 52px;
    color: var(--tinta-redup);
  }
  p {
    margin-top: var(--j4);
  }
</style>
