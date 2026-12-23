<script lang="ts">
  import { tick } from 'svelte'
  import { data } from '../../aplikasi/data.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import { rp } from '../../inti/uang.ts'
  import BarisSku from '../stok/BarisSku.svelte'
  import { cariSku, modalSku, skunya, type Sku } from '../stok/sku.ts'
  import { perSatu, type IsianResep } from './rancangan.ts'
  import { memerlukan, modalBahan } from './resep.ts'

  /** Bahan satu barang, atau isi paketnya. Takarannya boleh ditulis untuk satu adonan sekaligus. */
  let { isi = $bindable(), idBarang, satuan, harga, lacak, lihatModal }: {
    isi: IsianResep
    idBarang?: string
    satuan: string
    harga?: number
    lacak: boolean
    lihatModal: boolean
  } = $props()

  let akar: HTMLElement
  let cari = $state('')
  let pesan = $state('')
  const resepnya = (s: Sku) => s.varian?.resep ?? s.barang.resep
  const hasil = $derived(
    cari.trim() ? cariSku(cari, data.urut, 20).filter((s) => s.barang.id !== idBarang && (s.barang.lacak || resepnya(s)?.length)).slice(0, 5) : [],
  )
  const modal = $derived(Math.round(modalBahan(perSatu(isi))))
  const untung = $derived((harga ?? 0) - modal)
  const tanpaModal = $derived(isi.bahan.filter((b) => !modalSku(b.sku)).map((b) => skunya(b.sku)?.nama ?? 'bahan yang sudah dihapus'))

  function tambah(s: Sku) {
    if (idBarang && memerlukan(s.barang, idBarang)) return void (pesan = `${s.nama} sendiri memakai barang ini, jadi tidak bisa jadi bahannya.`)
    // Yang dibuat saat dijual tidak punya stok, jadi bahannya yang dimasukkan.
    const baru: IsianResep['bahan'] = s.barang.lacak ? [{ sku: s.sku }] : resepnya(s)!.map((r) => ({ sku: r.sku, jumlah: Math.round((r.jumlah * (isi.untuk || 1000)) / 1000) }))
    for (const b of baru) {
      const ada = isi.bahan.find((x) => x.sku === b.sku)
      if (!ada) isi.bahan.push(b)
      else if (b.jumlah) ada.jumlah = (ada.jumlah ?? 0) + b.jumlah
    }
    pesan = s.barang.lacak ? '' : `${s.nama} dibuat saat dijual, jadi bahannya yang dimasukkan.`
    cari = ''
    void tick().then(() => akar.querySelector<HTMLInputElement>(`[data-bahan="${baru[0].sku}"] input`)?.focus())
  }
</script>

<div class="resep" bind:this={akar}>
  <p class="redup">
    {lacak
      ? 'Stok barang ini dihitung, jadi bahannya berkurang waktu barangnya dibuat, lewat Stok lalu Buat.'
      : 'Stok barang ini tidak dihitung, jadi bahannya berkurang sendiri tiap kali terjual.'}
  </p>

  {#if isi.bahan.length}
    <div class="baris">
      <span>Takaran untuk</span>
      <Isian label="Takaran ini untuk berapa {satuan}" tanpaLabel jenis="jumlah" bind:nilai={isi.untuk} akhiran={satuan} contoh="1" />
    </div>
    <ul>
      {#each isi.bahan as b, i (b.sku)}
        {const s = $derived(skunya(b.sku))}
        <li class="baris" data-bahan={b.sku}>
          <span class="nama">
            <b>{s?.nama ?? 'Bahan sudah dihapus'}</b>
            {#if lihatModal && b.jumlah && modalSku(b.sku)}<span class="redup angka">{rp((modalSku(b.sku) * b.jumlah) / 1000)}</span>{/if}
          </span>
          <Isian label="Banyaknya {s?.nama ?? 'bahan'}" tanpaLabel jenis="jumlah" bind:nilai={isi.bahan[i].jumlah} akhiran={s?.barang.satuan} contoh="0" />
          <button type="button" aria-label="Hapus {s?.nama ?? 'bahan'} dari resep" onclick={() => isi.bahan.splice(i, 1)}><Ikon nama="x" ukuran={18} /></button>
        </li>
      {/each}
    </ul>
  {/if}

  <Isian
    label={isi.bahan.length ? 'Tambah bahan' : 'Bahan atau isi paketnya'}
    ikon="magnifying-glass"
    bind:nilai={cari}
    contoh="Cari namanya"
    onubah={() => (pesan = '')}
    onenter={(e) => {
      if (!cari.trim()) return
      e.preventDefault()
      if (hasil[0]) tambah(hasil[0])
    }}
  />
  {#if hasil.length}
    <div class="hasil">{#each hasil as s (s.sku)}<BarisSku {s} onpilih={() => tambah(s)} />{/each}</div>
  {:else if cari.trim()}
    <p>Tidak ada “{cari.trim()}” yang stoknya dihitung. Simpan barang ini dulu, lalu tambahkan bahannya sebagai barang biasa tanpa harga jual.</p>
  {/if}
  {#if pesan}<p class="pesan" role="status">{pesan}</p>{/if}

  {#if lihatModal && modal}
    <p class={['angka jumlah', { rugi: harga && untung < 0 }]}>
      Modal bahan {rp(modal)} per {satuan}.
      {#if harga}{untung < 0 ? `Rugi ${rp(-untung)}.` : `Untung ${rp(untung)}, ${Math.round((untung / harga) * 100)}% dari harga jual.`}{/if}
    </p>
  {/if}
  {#if lihatModal && tanpaModal.length}<p class="redup">Modal {tanpaModal.join(', ')} belum diisi, jadi belum ikut dihitung.</p>{/if}
</div>

<style>
  .resep,
  ul {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  ul {
    gap: 8px;
  }
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 136px 44px;
    align-items: center;
    gap: 0 6px;
  }
  .baris > span:first-child {
    font-weight: 600;
  }
  .nama {
    display: grid;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .nama span {
    font-size: var(--h-catatan);
    font-weight: 500;
  }
  button {
    display: grid;
    place-items: center;
    height: 48px;
  }
  .hasil {
    margin: -6px -8px 0;
  }
  .pesan {
    font-weight: 600;
  }
  .jumlah {
    font-weight: 600;
    color: var(--baik);
  }
  .rugi {
    color: var(--bahaya);
  }
</style>
