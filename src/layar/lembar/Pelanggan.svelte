<script lang="ts">
  import { onMount } from 'svelte'
  import { simpanPelanggan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Pelanggan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import Cari from '../../komponen/Cari.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Maya from '../../komponen/Maya.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { Kerja } from './kerja.svelte.ts'

  let badan = $state<HTMLElement>()
  let cari = $state('')
  let baru = $state<{ nama: string; telepon: string } | null>(null)
  const kerja = new Kerja()

  const saldo = (p: Pelanggan) => data.saldo.get(p.id)
  /** Yang terakhir belanja didahulukan. */
  const semua = $derived(
    data.pelanggan
      .filter((p) => !p.nonaktif)
      .sort((a, b) => (saldo(b)?.terakhir ?? '').localeCompare(saldo(a)?.terakhir ?? '') || a.nama.localeCompare(b.nama)),
  )
  const kata = $derived(cari.trim().toLowerCase())
  const nomor = $derived(kata.replace(/\D/g, ''))
  const cocok = $derived(
    !kata
      ? semua
      : semua.filter((p) => p.nama.toLowerCase().includes(kata) || (nomor.length > 2 && p.telepon?.replace(/\D/g, '').includes(nomor))),
  )
  /** Kasbon selalu butuh nama, jadi "Pembeli umum" tidak ditawarkan. */
  const umum = $derived(!kata && !(kasir.layar === 'bayar' && (kasir.cara === 'kasbon' || kasir.caraSisa === 'kasbon')))
  const baris = $derived<(Pelanggan | null)[]>(umum ? [null, ...cocok] : cocok)

  const tutup = () => {
    if (baru) baru = null
    else kasir.lembar = null
  }
  function pilih(p: Pelanggan | null) {
    kasir.idPelanggan = p?.id
    kasir.lembar = null
  }
  function tambah() {
    const angka = /^[\d\s+-]{6,}$/.test(cari.trim())
    baru = { nama: angka ? '' : cari.trim(), telepon: angka ? cari.trim() : '' }
  }
  const simpan = () =>
    kerja.jalankan(async () => {
      const id = await simpanPelanggan(null, { nama: baru!.nama, telepon: baru!.telepon.trim() || undefined })
      pilih(data.pelanggannya(id)!)
    })

  // Di HP papan ketiknya baru muncul kalau isiannya diketuk, supaya daftarnya tidak tertutup.
  onMount(() => {
    if (matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => badan?.querySelector('input')?.focus())
  })
</script>

<Lembar judul={baru ? 'Pelanggan baru' : 'Pelanggan'} {tutup} bind:badan>
  {#if baru}
    <div class="isian">
      <Isian label="Nama" bind:nilai={baru.nama} maks={60} fokus={!baru.nama} onenter={() => void simpan()} />
      <Isian label="Nomor WhatsApp" bind:nilai={baru.telepon} jenis="telepon" ket="Boleh kosong. Dipakai untuk mengirim struk." maks={20} fokus={!!baru.nama} onenter={() => void simpan()} />
    </div>
  {:else}
    <div class="cari"><Cari bind:nilai={cari} label="Cari nama atau nomor" onenter={() => (cocok.length ? kata && pilih(cocok[0]) : tambah())} /></div>
    {#if baris.length}
      <div class="daftar">
        <Maya isi={baris} wadah={badan} tinggi={60} sela={3} kunci={(p) => p?.id ?? ''}>
          {#snippet satu(p)}
            <button type="button" onclick={() => pilih(p)}>
              <span class="nama">
                <b class="potong">{p?.nama ?? 'Pembeli umum'}</b>
                {#if p}<span class="redup angka potong">{[p.telepon || 'Tanpa nomor', p.member && 'member'].filter(Boolean).join(', ')}</span>{/if}
              </span>
              {#if p && saldo(p)?.utang}<span class="angka utang">utang {rp(saldo(p)!.utang)}</span>{/if}
              {#if p?.id === kasir.idPelanggan}<Ikon nama="check" />{/if}
            </button>
          {/snippet}
        </Maya>
      </div>
    {:else}
      <p class="redup kosong">{kata ? `Belum ada pelanggan bernama “${cari.trim()}”.` : 'Belum ada pelanggan. Tambahkan yang pertama di bawah.'}</p>
    {/if}
  {/if}
  {#snippet kaki()}
    {#if baru}
      <Tombol ragam="aksi" besar nonaktif={!baru.nama.trim() || kerja.sibuk} onklik={() => void simpan()}>Simpan dan pakai</Tombol>
    {:else}
      <Tombol besar ikon="plus" onklik={tambah}>{kata && !cocok.length ? `Tambah ${cari.trim()}` : 'Pelanggan baru'}</Tombol>
    {/if}
  {/snippet}
</Lembar>

<style>
  .isian {
    display: grid;
    gap: var(--j4);
  }
  .cari {
    position: sticky;
    top: -8px;
    z-index: 1;
    display: flex;
    padding: 8px 0 10px;
    margin-top: -8px;
    background: var(--latar);
  }
  .daftar {
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .daftar button {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    height: 60px;
    padding: 0 16px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    .daftar button:hover {
      background: var(--kertas-redup);
    }
  }
  .daftar button:focus-visible {
    outline-offset: -4px;
  }
  .nama {
    display: grid;
    flex: 1;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-weight: 600;
    font-size: 1rem;
  }
  .utang {
    font-weight: 600;
  }
  .kosong {
    padding: 14px 0;
  }
</style>
