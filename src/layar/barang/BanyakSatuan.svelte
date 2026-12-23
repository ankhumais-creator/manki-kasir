<script lang="ts">
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { rp } from '../../inti/uang.ts'
  import Barcode from './Barcode.svelte'
  import { satuanBaru, type IsianSatuan } from './rancangan.ts'

  /** Satuan jual yang lebih besar: dus, renceng, sak. */
  let { isi = $bindable(), satuan, harga, saran }: {
    isi: IsianSatuan[]
    /** Satuan dasar dan harganya. */
    satuan: string
    harga?: number
    saran: string[]
  } = $props()

  function perSatuan(s: IsianSatuan): string {
    if (!s.isi || !s.harga) return ''
    const satu = Math.round((s.harga * 1000) / s.isi)
    const selisih = harga ? harga - satu : 0
    return `${rp(satu)} per ${satuan}` + (selisih > 0 ? `, lebih murah ${rp(selisih)}` : selisih < 0 ? `, lebih mahal ${rp(-selisih)}` : '')
  }
</script>

{#each isi as s, i (s.id)}
  <div class="satu">
    <Isian label="Nama satuan" bind:nilai={isi[i].nama} contoh="Dus" maks={20} {saran} />
    <Isian label="Isinya" jenis="jumlah" bind:nilai={isi[i].isi} akhiran={satuan} />
    <Isian label="Harga jual" jenis="uang" bind:nilai={isi[i].harga} />
    <p class="angka">{perSatuan(s) || `Harga jual per ${s.nama.trim() || 'satuan ini'}, bukan per ${satuan}.`}</p>
    <div class="penuh"><Barcode bind:kode={isi[i].barcode} /></div>
    <Tombol ragam="bahaya" ikon="trash" onklik={() => isi.splice(i, 1)}>Hapus satuan ini</Tombol>
  </div>
{:else}
  <p class="redup">Untuk barang yang juga dijual per dus, renceng, atau karung. Stoknya tetap satu, dihitung per {satuan}.</p>
{/each}
<Tombol ikon="plus" onklik={() => isi.push(satuanBaru())}>Tambah satuan</Tombol>

<style>
  .satu {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px 10px;
    align-items: start;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--garis);
  }
  .satu > :global(button) {
    justify-self: start;
    margin-left: -10px;
    grid-column: 1 / -1;
  }
  .penuh {
    grid-column: 1 / -1;
  }
  .satu p {
    align-self: end;
    min-height: 48px;
    display: flex;
    align-items: center;
    font-size: var(--h-catatan);
    font-weight: 600;
  }
</style>
