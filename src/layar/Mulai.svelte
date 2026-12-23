<script lang="ts">
  import { tick } from 'svelte'
  import { mulaiToko, pulihkanToko } from '../aplikasi/aksi.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import { bacaCadangan, type Cadangan } from '../data/cadangan.ts'
  import { pukul, tanggal, tulisTanggal } from '../inti/jam.ts'
  import { JENIS_TOKO, type JenisToko } from '../inti/jenis-toko.ts'
  import { angka } from '../inti/uang.ts'
  import Etiket from '../komponen/Etiket.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Isian from '../komponen/Isian.svelte'
  import Sakelar from '../komponen/Sakelar.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { Kerja } from './lembar/kerja.svelte.ts'
  import SudahPunya from './online/SudahPunya.svelte'

  /** Dari perangkat kosong sampai bisa jualan: pilih jenis, tulis nama, selesai. */
  let jenis = $state.raw<JenisToko | null>(null)
  let nama = $state('')
  let pemilik = $state('')
  let contoh = $state(true)
  let cadangan = $state.raw<Cadangan | null>(null)
  let kemajuan = $state(0)
  const kerja = new Kerja()

  let panel: HTMLElement
  let berkas: HTMLInputElement
  const terbuka = $derived(!!jenis || !!cadangan)
  const kembali = () => {
    jenis = null
    cadangan = null
  }
  $effect(() => {
    if (terbuka) return tahanMundur(() => (kerja.sibuk || kembali(), true))
  })

  async function pilih(j: JenisToko) {
    jenis = j
    cadangan = null
    await tick()
    if (!nama) panel.querySelector('input')?.focus()
  }

  const kurang = $derived(!jenis ? 'Pilih jenis toko' : !nama.trim() ? 'Isi nama toko' : '')
  const mulai = () => {
    if (kurang) return
    void kerja.jalankan(async () => {
      const isi = contoh ? await (await import('../contoh/index.ts')).contohBarang(jenis!.id) : undefined
      await mulaiToko({ jenis: jenis!.id, nama, pemilik, contoh: isi })
    })
  }

  const baca = (e: Event & { currentTarget: HTMLInputElement }) => {
    const f = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (f) void kerja.jalankan(async () => (cadangan = await bacaCadangan(f)))
  }
  const pulihkan = () => void kerja.jalankan(() => pulihkanToko(cadangan!, false, (n) => (kemajuan = n)))
</script>

<div class="mulai">
  <div class="kiri" inert={kerja.sibuk}>
    <header>
      <h1>Jual apa?</h1>
      <p class="redup">Pilih yang paling mirip. Ini hanya susunan awalnya, semuanya bisa diubah nanti.</p>
    </header>
    <div class="petak">
      {#each JENIS_TOKO as j (j.id)}
        <button type="button" class="k-{j.warna}" aria-pressed={jenis === j} onclick={() => pilih(j)}>
          <span class="nama"><Etiket nama={j.nama} rasio={0.72} maks={0.3} /></span>
          <span class="ket">{j.ket}</span>
          {#if jenis === j}<span class="pilih"><Ikon nama="check" ukuran={22} /></span>{/if}
        </button>
      {/each}
      <button type="button" class="k-kapas pulih" aria-pressed={!!cadangan} onclick={() => berkas.click()}>
        <span class="nama"><Etiket nama="Pulihkan cadangan" rasio={0.72} maks={0.3} /></span>
        <span class="ket">Pindah dari perangkat lama</span>
      </button>
    </div>
    <input bind:this={berkas} type="file" hidden onchange={baca} />
    <div class="punya"><SudahPunya /></div>
  </div>

  <section class={['panel', { terbuka }]} bind:this={panel} aria-label="Toko baru">
    <button class="kembali" type="button" onclick={kembali}><Ikon nama="arrow-left" ukuran={22} />Jenis toko</button>
    {#if cadangan}
      <div class="isi gulir">
        <div class="papan k-kunyit"><Etiket nama={cadangan.toko} rasio={0.5} maks={0.3} /></div>
        <p>
          Cadangan tanggal {tulisTanggal(tanggal(cadangan.dibuat), true)} jam {pukul(cadangan.dibuat)}, isinya
          {angka(cadangan.dokumen.length)} catatan. Barang, stok, pelanggan, dan semua transaksinya kembali seperti saat itu.
        </p>
        {#if kerja.sibuk}<p class="angka" role="status">Memulihkan, {Math.round(kemajuan * 100)}%. Jangan ditutup dulu.</p>{/if}
      </div>
      <div class="utama"><Tombol ragam="aksi" besar nonaktif={kerja.sibuk} onklik={pulihkan}>{kerja.sibuk ? 'Memulihkan' : 'Pulihkan toko ini'}</Tombol></div>
    {:else}
      <div class="isi gulir">
        <div class={['papan', jenis ? `k-${jenis.warna}` : 'polos', { samar: !nama.trim() }]}>
          <Etiket nama={nama.trim() || 'Nama tokomu'} rasio={0.5} maks={0.3} />
        </div>
        <Isian label="Nama toko" bind:nilai={nama} contoh="Toko Berkah" maks={40} onenter={() => panel.querySelectorAll('input')[1]?.focus()} />
        <Isian label="Nama pemilik" bind:nilai={pemilik} contoh="Bu Sri" maks={30} ket="Tercatat di tiap transaksi. Boleh diisi nanti." onenter={mulai} />
        <Sakelar nama="Isi dengan barang contoh" ket="Supaya langsung bisa dicoba. Gampang dihapus." nyala={contoh} onubah={(n) => (contoh = n)} />
      </div>
      <div class="utama">
        <Tombol ragam="aksi" besar nonaktif={!!kurang || kerja.sibuk} onklik={mulai}>{kurang || (kerja.sibuk ? 'Menyiapkan toko' : 'Mulai jualan')}</Tombol>
      </div>
    {/if}
  </section>
</div>

<style>
  .punya {
    flex: none;
    padding-top: var(--j4);
  }
  .mulai {
    height: 100%;
  }
  .kiri {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 14px var(--tepi) var(--tepi);
    overflow-y: auto;
  }
  header {
    flex: none;
    padding-bottom: var(--j3);
  }
  h1 {
    font: 780 2.25rem / 1.05 var(--lebar);
    font-stretch: 118%;
    margin-bottom: 4px;
  }
  .petak {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(82px, 1fr);
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .petak button {
    container-type: inline-size;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
    padding: 10px;
    background: var(--b);
    color: var(--t);
    transition: transform var(--cepat) var(--lengkung);
  }
  .petak button:active {
    transform: scale(0.97);
  }
  .petak button:focus-visible {
    outline-offset: -5px;
    outline-color: currentColor;
  }
  .nama {
    --bidang: 100cqw;
  }
  .ket {
    display: none;
    font-size: var(--h-catatan);
    font-weight: 600;
    line-height: 1.3;
  }
  .pilih {
    position: absolute;
    right: 8px;
    bottom: 8px;
  }

  .panel {
    --latar: var(--lempeng);
    --kertas: var(--lempeng-naik);
    --tinta: var(--lempeng-tinta);
    --tinta-redup: var(--lempeng-redup);
    --garis: var(--lempeng-garis);
    --mati: var(--lempeng-naik);
    --mati-tinta: var(--lempeng-redup);
    --fokus: var(--aksi);
    display: none;
    flex-direction: column;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
  }
  .panel.terbuka {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    animation: masuk var(--sedang) var(--lengkung);
  }
  @keyframes masuk {
    from {
      transform: translateX(32px);
      opacity: 0;
    }
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    align-self: flex-start;
    min-height: 48px;
    margin: 4px 0 0 4px;
    padding: 0 12px;
    font-weight: 600;
  }
  .isi {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--j4);
    padding: 4px var(--tepi) var(--j4);
  }
  .papan {
    --bidang: calc(100cqw - 32px);
    display: grid;
    align-content: center;
    min-height: 128px;
    padding: 18px 16px;
    border-radius: var(--sudut-luar);
    background: var(--b);
    color: var(--t);
  }
  .isi {
    container-type: inline-size;
  }
  .polos {
    --b: var(--lempeng-naik);
    --t: var(--lempeng-tinta);
  }
  .samar :global(.etiket) {
    opacity: 0.55;
  }
  .utama {
    padding: 12px var(--tepi) max(12px, env(safe-area-inset-bottom));
  }

  @media (min-width: 760px) {
    .mulai {
      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--lempeng-lebar);
    }
    h1 {
      font-size: 3rem;
    }
    .kiri {
      padding-top: var(--tepi);
    }
    .panel,
    .panel.terbuka {
      position: static;
      display: flex;
      min-height: 0;
      animation: none;
    }
    .kembali {
      display: none;
    }
    .isi {
      padding-top: var(--tepi);
      gap: var(--j5);
    }
    .papan {
      min-height: 190px;
    }
    .utama {
      padding-bottom: 18px;
    }
  }
  @media (min-width: 1100px) {
    .petak {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    .petak button {
      padding: 16px;
    }
    .ket {
      display: block;
    }
    .pilih {
      top: auto;
      bottom: 14px;
      right: 14px;
    }
    .petak button[aria-pressed='true'] .ket {
      padding-right: 30px;
    }
    .utama {
      padding-bottom: 24px;
    }
  }
  .petak button[aria-pressed='true'] {
    box-shadow: inset 0 0 0 5px var(--tinta);
  }
</style>
