<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { hitungPesanan, pesananMeja } from '../../aplikasi/usaha.ts'
  import type { Meja } from '../../inti/jenis.ts'
  import { belumDibayar, keadaanDapur } from '../../inti/pesanan.ts'
  import { angka } from '../../inti/uang.ts'
  import Etiket from '../../komponen/Etiket.svelte'
  import { lamanya } from './janji.ts'

  /** Semua meja menurut ruangnya. Meja kosong polos; yang terisi berwarna, jadi terbaca sekali lihat. */
  let { onpilih, kini }: { onpilih: (m: Meja) => void; /** Meja pesanan yang sedang terbuka. */ kini?: string } = $props()

  const ruang = $derived.by(() => {
    const hasil: Record<string, Meja[]> = {}
    for (const m of data.setelan.meja) if (!m.cabang || m.cabang === data.lokal.cabang) (hasil[m.ruang ?? ''] ??= []).push(m)
    return Object.entries(hasil)
  })
  /** Warna menunggu, sedang makan, dan sudah lunas; tulisannya menyebut hal yang sama. */
  function keadaan(m: Meja) {
    const isi = pesananMeja(m.id)
    if (!isi.length) return null
    const dapur = isi.map(keadaanDapur)
    const menunggu = dapur.some((d) => d === 'belum' || d === 'dimasak')
    const lunas = isi.every((p) => !belumDibayar(p).length)
    return {
      warna: lunas ? 'batu' : menunggu ? 'kunyit' : 'toska',
      teks: lunas ? 'Lunas' : menunggu ? (dapur.includes('dimasak') ? 'Sebagian siap' : 'Menunggu dapur') : dapur.includes('siap') ? 'Sudah disajikan' : '',
      total: isi.reduce((t, p) => t + hitungPesanan(p).total, 0),
      lama: lamanya(Math.min(...isi.map((p) => p.dibuat)), data.waktu),
      banyak: isi.length,
    }
  }
</script>

{#each ruang as [nama, isi] (nama)}
  <section>
    {#if nama && ruang.length > 1}<h2>{nama}</h2>{/if}
    <div class="petak">
      {#each isi as m (m.id)}
        {const k = $derived(keadaan(m))}
        <button type="button" class={[k && `k-${k.warna}`, { kosong: !k, kini: m.id === kini }]} aria-pressed={m.id === kini} onclick={() => onpilih(m)}>
          <span class="hanya-pembaca">Meja</span>
          <span class="nama"><Etiket nama={m.nama} rasio={0.5} maks={0.42} /></span>
          <span class="ket angka">
            {#if k}
              <b>{k.total ? angka(k.total) : k.teks}</b>
              <span>{k.lama}{k.banyak > 1 ? `, ${k.banyak} pesanan` : k.total && k.teks ? `, ${k.teks.toLowerCase()}` : ''}</span>
            {:else}Kosong{/if}
          </span>
        </button>
      {/each}
    </div>
  </section>
{/each}

<style>
  section + section {
    margin-top: var(--j5);
  }
  h2 {
    margin-bottom: 8px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .petak {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  button {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    min-height: 118px;
    padding: 12px;
    background: var(--b);
    color: var(--t);
  }
  .kosong {
    --b: var(--kertas);
    --t: var(--tinta-redup);
  }
  .kini {
    box-shadow: inset 0 0 0 3px var(--tinta);
  }
  @media (hover: hover) {
    .kosong:hover {
      --t: var(--tinta);
    }
  }
  button:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  button:focus-visible {
    outline-offset: -4px;
    outline-color: currentColor;
  }
  .nama {
    --bidang: 100cqw;
  }
  .ket {
    display: grid;
    font-size: var(--h-catatan);
    line-height: 1.3;
  }
  .ket b {
    font-size: 1rem;
    font-weight: 650;
  }
  @media (min-width: 1100px) {
    .petak {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    }
    button {
      min-height: 142px;
      padding: 14px;
    }
  }
</style>
