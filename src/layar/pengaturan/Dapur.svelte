<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import { semuaStasiun } from '../../aplikasi/usaha.ts'
  import { boleh } from '../../inti/izin.ts'
  import { susunTiket } from '../../inti/nota.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { perangkat } from './perangkat.svelte.ts'
  import Printer from './Printer.svelte'

  const bolehAtur = $derived(!!data.saya && boleh(data.saya.peran, 'pengaturan'))
  /** Tempat yang baru ditulis dan belum dipakai kategori mana pun. */
  let tambahan = $state<string[]>([])
  let baru = $state('')
  const dipakai = $derived(semuaStasiun())
  const tempat = $derived([...new Set(['Dapur', 'Bar', ...dipakai, ...tambahan])])
  const PILIHAN = $derived([{ id: '', teks: 'Nggak perlu' }, ...tempat.map((t) => ({ id: t, teks: t }))])

  function tambah() {
    const nama = baru.trim()
    if (!nama) return
    if (!tempat.some((t) => t.toLowerCase() === nama.toLowerCase())) tambahan.push(nama)
    kasir.kabari(`${nama} bisa dipilih di kategorinya`)
    baru = ''
  }
  async function atur(id: string, stasiun: string) {
    try {
      await aturSetelan({ kategori: data.setelan.kategori.map((k) => (k.id === id ? { id, nama: k.nama, ...(stasiun && { stasiun }) } : k)) })
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }

  /** Tempat yang printernya sedang dipilih. */
  let pilih = $state<string | null>(null)
  $effect(() => {
    if (pilih !== null) return tahanMundur(() => ((pilih = null), true))
  })
  const contoh = $derived(
    susunTiket({
      stasiun: pilih ?? '', judul: 'Percobaan', waktu: data.kini(), oleh: data.saya?.nama ?? '',
      baris: data.dijual.filter((b) => data.stasiun(b) === pilih).slice(0, 2).map((b) => ({ nama: b.nama, jumlah: 1000 })),
    }),
  )
</script>

{#if pilih !== null}
  {const kini = $derived(pilih ?? '')}
  <button type="button" class="kembali" onclick={() => (pilih = null)}><Ikon nama="arrow-left" ukuran={18} />Dapur</button>
  <Printer tiket judul="Printer tiket {kini}" printer={perangkat.stasiun[kini]} atur={(p) => perangkat.aturStasiun(kini, p)} baris={contoh} />
{:else}
  {#if bolehAtur}
    <section>
      <h3>Dibuat di mana</h3>
      <p class="redup">Pesanan dari kategori ini masuk ke layar Dapur, dan tiketnya dicetak di printer tempatnya.</p>
      {#if data.setelan.kategori.length}
        <ul>
          {#each data.setelan.kategori as k (k.id)}
            <li>
              <span class="potong">{k.nama}</span>
              <Pilih label="{k.nama} dibuat di" tanpaLabel bind:nilai={() => k.stasiun ?? '', (s) => void atur(k.id, s)} pilihan={PILIHAN} />
            </li>
          {/each}
        </ul>
        <div class="baru">
          <Isian label="Tempat lain" bind:nilai={baru} maks={20} contoh="Panggangan" onenter={tambah} />
          <Tombol nonaktif={!baru.trim()} onklik={tambah}>Tambah</Tombol>
        </div>
      {:else}
        <p>Belum ada kategori. Buat dulu di layar Barang.</p>
      {/if}
    </section>
  {/if}
  {#if dipakai.length}
    <section>
      <h3>Printer tiket di perangkat ini</h3>
      <div class="printer">
        {#each dipakai as t (t)}
          <button type="button" onclick={() => (pilih = t)}>
            <span><b>{t}</b><span class="redup potong">{perangkat.stasiun[t]?.nama ?? 'Tanpa printer, cukup di layar Dapur'}</span></span>
            <Ikon nama="caret-right" ukuran={16} />
          </button>
        {/each}
      </div>
    </section>
  {:else if !bolehAtur}
    <p class="redup">Belum ada kategori yang dibuat di dapur. Minta pemilik mengaturnya.</p>
  {/if}
{/if}

<style>
  section {
    display: grid;
    gap: 6px;
  }
  section + section {
    margin-top: 28px;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  p {
    line-height: 1.45;
  }
  ul {
    margin-top: 6px;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 156px);
    align-items: center;
    gap: 12px;
    padding: 5px 0;
    font-weight: 600;
  }
  .baru {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 8px;
    margin-top: 10px;
  }
  .baru > :global(button) {
    min-height: 48px;
  }
  .printer {
    display: grid;
    gap: var(--sela);
    margin-top: 6px;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .printer button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 60px;
    padding: 8px 14px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .printer button:hover {
      background: var(--latar);
    }
  }
  .printer button:focus-visible {
    outline-offset: -4px;
  }
  .printer button > span {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-bottom: 8px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
</style>
