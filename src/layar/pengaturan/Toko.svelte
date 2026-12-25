<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { labelWarna, WARNA } from '../../inti/warna.ts'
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

  const JAM = Array.from({ length: 11 }, (_, i) => ({ id: i, teks: i ? t(`Jam ${i} pagi`, `${i} AM`) : t('Tengah malam', 'Midnight') }))

  async function simpan() {
    isi.nama = isi.nama.trim()
    if (!isi.nama) throw new Error(t('Isi nama tokonya.', 'Enter the shop name.'))
    await aturSetelan($state.snapshot(isi))
    await data.gantiHari()
  }
</script>

<Isi bagian="toko" {isi} {asal} {simpan}>
  <div>
    <div class="kemasan k-{isi.warna}">
      <Etiket nama={isi.nama || t('Nama toko', 'Shop name')} rasio={0.4} maks={0.2} />
      <span class="potong">{isi.alamat || t('Alamat belum diisi', 'No address yet')}</span>
    </div>
    <div class="warna" role="group" aria-label={t('Warna toko', 'Shop color')}>
      {#each WARNA as w (w)}
        <button type="button" class="k-{w}" aria-label={labelWarna(w)} aria-pressed={isi.warna === w} onclick={() => (isi.warna = w)}>
          {#if isi.warna === w}<Ikon nama="check" ukuran={16} />{/if}
        </button>
      {/each}
    </div>
  </div>

  <Isian label={t('Nama toko', 'Shop name')} bind:nilai={isi.nama} maks={60} />
  <Isian label={t('Alamat', 'Address')} bind:nilai={isi.alamat} baris={2} maks={160} contoh={t('Jl. Melati No. 12, Sleman', '12 Melati Street, Sleman')} ket={t('Alamat dan nomor telepon dicetak di bagian atas struk.', 'Address and phone are printed at the top of receipts.')} />
  <Isian label={t('Nomor telepon', 'Phone number')} jenis="telepon" bind:nilai={isi.telepon} maks={24} contoh="0812..." />
  <div class="jam">
    <Pilih label={t('Awal hari penjualan', 'Business day starts')} bind:nilai={isi.hariMulai} pilihan={JAM} />
    <p class="redup catatan">
      {isi.hariMulai
        ? t(`Penjualan sebelum jam ${isi.hariMulai} pagi masih dihitung hari sebelumnya.`, `Sales before ${isi.hariMulai} AM count toward the previous day.`)
        : t('Kalau tokomu tutup lewat tengah malam, pilih jam sesudah tutup.', 'If you close after midnight, pick an hour after closing time.')}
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
