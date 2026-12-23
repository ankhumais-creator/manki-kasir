<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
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
    return `${tgl === data.tgl ? 'jam' : `${tulisTanggal(tgl)},`} ${pukul(waktu)}`
  }
</script>

{#snippet simpan()}<Tombol ragam="aksi" besar nonaktif={!nama.trim()} onklik={() => void beriNama()}>Simpan nama</Tombol>{/snippet}

<Lembar judul={namai ? 'Ditahan untuk siapa?' : 'Transaksi ditahan'} {tutup} kaki={namai ? simpan : undefined}>
  {#if namai}
    <Isian label="Nama atau ciri pembelinya" bind:nilai={nama} contoh="Bapak jaket merah" maks={40} fokus onenter={() => void beriNama()} />
  {:else}
  <ul>
    {#each kasir.ditahan as t, i (t)}
      <li>
        <button class="satu" type="button" onclick={() => void kasir.lanjutkan(i)}>
          <span class="atas"><b class="potong">{t.nama ?? data.pelanggannya(t.pelanggan)?.nama ?? 'Pembeli umum'}</b><b class="angka">{rp(t.total)}</b></span>
          <span class="redup">Ditahan {kapan(t.waktu)}, {t.isi.length} macam barang</span>
          <span class="cip">
            {#each t.isi.slice(0, 6) as b (b.kunci)}
              {const barang = $derived(data.barangnya(b.id))}
              {#if barang}<Cip {barang} sisi={40} />{/if}
            {/each}
          </span>
        </button>
        <button class="hapus" type="button" aria-label="Hapus transaksi {rp(t.total)}" onclick={() => void hapus(i)}><Ikon nama="trash" /></button>
      </li>
    {/each}
  </ul>
  <p class="redup">Ketuk untuk melanjutkan. {kasir.keranjang.length ? 'Isi keranjang sekarang ikut ditahan.' : ''}</p>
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
