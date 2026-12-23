<script lang="ts">
  import { untrack } from 'svelte'
  import { daftarCabang } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { online, type PerangkatToko } from '../../aplikasi/online.svelte.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Qris from '../../komponen/Qris.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Kode sekali pakai untuk satu perangkat baru. Lembarnya menutup sendiri begitu perangkatnya masuk. */
  let { ada, tutup, masuk }: {
    /** Perangkat yang sudah terdaftar sebelum lembar ini dibuka. */
    ada: PerangkatToko[]
    tutup: () => void
    masuk: (daftar: PerangkatToko[]) => void
  } = $props()

  const LAMA = 600_000
  const cabang = daftarCabang()
  let pilih = $state(untrack(() => data.lokal.cabang))
  let kode = $state.raw<{ kode: string; alamat: string; sampai: number } | null>(null)
  let salah = $state('')
  let kini = $state(Date.now())
  const sisa = $derived(kode ? Math.max(0, Math.ceil((kode.sampai - kini) / 1000)) : 0)

  async function buat() {
    const untuk = pilih
    kode = null
    salah = ''
    try {
      const k = await online.kodePasangan(untuk)
      if (untuk !== pilih) return
      kini = Date.now()
      // Jam perangkat yang meleset dari jam server jangan sampai membuat kodenya tampak habis.
      const lama = k.habis - kini
      kode = { kode: k.kode, alamat: k.alamat, sampai: kini + (lama > 0 && lama < LAMA ? lama : LAMA) }
    } catch (e) {
      if (untuk === pilih) salah = pesanSalah(e)
    }
  }
  void buat()

  const dulu = new Set(untrack(() => ada).map((p) => p.id))
  let selesai = false
  async function tengok() {
    const semua = await online.daftarPerangkat().catch(() => [])
    const baru = semua.find((p) => !dulu.has(p.id))
    if (!baru || selesai) return
    selesai = true
    kasir.kabari(`${baru.nama} sudah tersambung`)
    masuk(semua)
    tutup()
  }
  $effect(() => {
    let detak = 0
    const jam = setInterval(() => {
      kini = Date.now()
      if (++detak % 3 === 0 && document.visibilityState === 'visible') void tengok()
    }, 1000)
    return () => {
      selesai = true
      clearInterval(jam)
    }
  })
</script>

<Lembar judul="Tambah perangkat" {tutup}>
  <div class="isi">
    {#if cabang.length > 1}
      <Pilih label="Dipakai di cabang" bind:nilai={pilih} pilihan={cabang.map((c) => ({ id: c.id, teks: c.nama }))} onubah={buat} />
    {/if}
    {#if salah}
      <p class="salah" role="alert">{salah}</p>
      <Tombol onklik={buat}>Coba lagi</Tombol>
    {:else if kode && !sisa}
      <p class="kelompok">Kodenya sudah habis</p>
      <Tombol onklik={buat}>Buat kode baru</Tombol>
    {:else}
      <div class="qr">{#if kode}<Qris isi={kode.alamat} label="Kode QR untuk menyambungkan perangkat" />{/if}</div>
      <p class="kode">{kode?.kode ?? '····-····'}</p>
      <p class="angka sisa">{kode ? `Berlaku ${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')} lagi, untuk satu perangkat` : 'Membuat kode'}</p>
      <ol>
        <li>Pindai QR ini dengan kamera HP yang baru, atau buka <b>{kode ? new URL(kode.alamat).host : 'Manki'}</b> di sana.</li>
        <li>Kalau diminta, pilih <b>Sudah punya toko di Manki</b>, lalu ketik kodenya.</li>
      </ol>
    {/if}
  </div>
</Lembar>

<style>
  .isi {
    display: grid;
    gap: 12px;
  }
  .isi > :global(button) {
    justify-self: start;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  /* Latar putih di tema apa pun, supaya kamera bisa membacanya. */
  .qr {
    width: min(100%, 252px);
    aspect-ratio: 1;
    margin: 4px auto 0;
    padding: 22px;
    background: #fff;
    border-radius: var(--sudut-luar);
  }
  .kode {
    font: 780 2.5rem / 1 var(--lebar);
    font-stretch: 92%;
    letter-spacing: 0.03em;
    text-align: center;
    white-space: nowrap;
    user-select: all;
  }
  .sisa {
    color: var(--tinta-redup);
    text-align: center;
  }
  ol {
    display: grid;
    gap: 8px;
    margin-top: 6px;
    padding-left: 1.3em;
    list-style: decimal;
    line-height: 1.45;
  }
  b {
    font-weight: 650;
    overflow-wrap: anywhere;
  }
</style>
