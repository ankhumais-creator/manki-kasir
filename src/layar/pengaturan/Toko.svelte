<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { WARNA } from '../../inti/warna.ts'
  import Etiket from '../../komponen/Etiket.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()

  const asal = $derived.by(() => {
    const { nama, alamat, telepon, warna, hariMulai } = data.setelan
    return { nama, alamat, telepon, warna, hariMulai }
  })
  let isi = $state(untrack(() => awal ?? { ...asal }))

  const JAM = Array.from({ length: 11 }, (_, i) => ({ id: i, teks: i ? `Jam ${i} pagi` : 'Tengah malam' }))

  async function simpan() {
    isi.nama = isi.nama.trim()
    if (!isi.nama) throw new Error('Isi nama tokonya.')
    await aturSetelan($state.snapshot(isi))
    await data.gantiHari()
  }
</script>

<Isi bagian="toko" {isi} {asal} {simpan}>
  <div>
    <div class="kemasan k-{isi.warna}">
      <Etiket nama={isi.nama || 'Nama toko'} rasio={0.4} maks={0.2} />
      <span class="potong">{isi.alamat || 'Alamat belum diisi'}</span>
    </div>
    <div class="warna" role="group" aria-label="Warna toko">
      {#each WARNA as w (w)}
        <button type="button" class="k-{w}" aria-label="Warna {w}" aria-pressed={isi.warna === w} onclick={() => (isi.warna = w)}>
          {#if isi.warna === w}<Ikon nama="check" ukuran={16} />{/if}
        </button>
      {/each}
    </div>
  </div>

  <Isian label="Nama toko" bind:nilai={isi.nama} maks={60} />
  <Isian label="Alamat" bind:nilai={isi.alamat} baris={2} maks={160} contoh="Jl. Melati No. 12, Sleman" ket="Alamat dan nomor telepon tercetak di kepala struk." />
  <Isian label="Nomor telepon" jenis="telepon" bind:nilai={isi.telepon} maks={24} contoh="0812..." />
  <div class="jam">
    <Pilih label="Hari usaha dimulai" bind:nilai={isi.hariMulai} pilihan={JAM} />
    <p class="redup catatan">
      {isi.hariMulai
        ? `Penjualan sebelum jam ${isi.hariMulai} pagi masih dihitung hari sebelumnya.`
        : 'Kalau tokomu tutup lewat tengah malam, pilih jam sesudah tutup.'}
    </p>
  </div>
</Isi>

<style>
  .kemasan {
    --bidang: calc(100cqw - 32px);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-height: 144px;
    padding: 16px;
    background: var(--b);
    color: var(--t);
    border-radius: var(--sudut-luar) var(--sudut-luar) 0 0;
    font-weight: 600;
  }
  .warna {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    margin-top: var(--sela);
    border-radius: 0 0 var(--sudut-luar) var(--sudut-luar);
    overflow: hidden;
  }
  .warna button {
    display: grid;
    place-items: center;
    height: 44px;
    background: var(--b);
    color: var(--t);
  }
  .warna button:focus-visible {
    outline-color: var(--t);
    outline-offset: -4px;
  }
  .jam {
    display: grid;
    gap: 5px;
  }
</style>
