<script lang="ts">
  import { PRINTER } from '../../aplikasi/aksi.ts'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Printer } from '../../inti/jenis.ts'
  import type { BarisCetak } from '../../inti/struk.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { diAndroid } from '../../perangkat/asli.ts'
  import { cariPrinter, cetak, jalurTersedia, pilihPrinter, setelanBluetooth, type Jalur } from '../../perangkat/cetak.ts'

  /** Memilih printer untuk perangkat ini. Semuanya langsung berlaku. */
  let { judul, printer, atur, baris, tiket = false }: {
    judul: string
    /** Kosong: tidak memakai printer, hanya untuk tiket. */
    printer: Printer | undefined
    atur: (p: Printer | null) => Promise<unknown>
    /** Untuk cetak percobaan. */
    baris: BarisCetak[]
    /** Untuk tiket dapur: boleh tanpa printer, dan tidak ada urusan laci. */
    tiket?: boolean
  } = $props()

  const JALUR: Record<Jalur, { nama: string; ket: string }> = $derived({
    browser: { nama: 'Jendela cetak', ket: `Printer apa saja yang sudah terpasang di perangkat ini. Tiap ${tiket ? 'tiket' : 'struk'} lewat jendela cetak dulu.` },
    usb: { nama: 'Kabel USB', ket: 'Printer struk dicolok ke perangkat ini. Cetakannya langsung keluar tanpa bertanya.' },
    bluetooth: { nama: 'Bluetooth', ket: 'Printer struk kecil tanpa kabel. Nyalakan printernya, lalu pilih dari daftar.' },
    serial: { nama: 'Bluetooth berpasangan atau kabel serial', ket: 'Kalau printernya tidak muncul di pilihan Bluetooth: pasangkan dulu di setelan Bluetooth perangkat, lalu pilih di sini.' },
    lan: { nama: 'Jaringan Wi-Fi atau LAN', ket: 'Printer yang tersambung ke jaringan toko.' },
  })
  /** Aplikasi Android: daftarnya ditampilkan di sini, bukan di jendela milik browser. */
  let cari = $state.raw<{ jalur: Jalur; ada: { nama: string; alamat: string }[] | null } | null>(null)
  let alamat = $state('')
  const p = $derived(printer ?? PRINTER)
  const ubah = (x: Partial<Printer>) => void atur({ ...p, ...x })
  /** Struk dikirim sendiri ke printernya, jadi bisa memotong kertas dan membuka laci. */
  const langsung = $derived(p.jalur !== 'browser')

  let salah = $state('')
  let mencetak = $state(false)

  async function pilih(jalur: Jalur) {
    salah = ''
    try {
      if (diAndroid && jalur !== 'browser') {
        cari = { jalur, ada: null }
        const ada = await cariPrinter(jalur)
        return void (cari = { jalur, ada })
      }
      const dapat = await pilihPrinter(jalur)
      if (dapat) await pakai(jalur, dapat)
    } catch (e) {
      salah = pesanSalah(e)
    }
  }
  async function pakai(jalur: Jalur, dapat: { nama: string; alamat?: string }) {
    const bisa = jalur !== 'browser'
    cari = null
    await atur({ ...p, jalur, nama: dapat.nama, alamat: dapat.alamat, potong: bisa && p.potong, laci: bisa && p.laci })
  }
  async function coba() {
    salah = ''
    mencetak = true
    try {
      await cetak(p, baris, p.laci)
      if (langsung) kasir.kabari('Percobaannya sudah dikirim ke printer')
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      mencetak = false
    }
  }
</script>

<section>
  <h3>{judul}</h3>
  <div class="jalur" role="group" aria-label="Sambungan printer">
    {#if tiket}
      <button type="button" aria-pressed={!printer} onclick={() => void atur(null)}>
        <span><b>Tanpa printer</b><span class="redup">Pesanannya cukup dilihat di layar Dapur.</span></span>
        {#if !printer}<Ikon nama="check" />{/if}
      </button>
    {/if}
    {#each jalurTersedia() as j (j)}
      {const ini = $derived(!!printer && p.jalur === j)}
      <button type="button" aria-pressed={ini} onclick={() => pilih(j)}>
        <span>
          <b>{JALUR[j].nama}</b>
          <span class="redup">{JALUR[j].ket}</span>
          {#if langsung && ini}<span class="nama">{p.nama}</span>{/if}
        </span>
        {#if ini}<Ikon nama="check" />{/if}
      </button>
    {/each}
  </div>
  {#if cari}
    {const { jalur, ada } = $derived(cari)}
    <div class="temuan">
      <p>{!ada ? 'Mencari printer' : ada.length ? 'Pilih printernya' : jalur === 'bluetooth' ? 'Belum ada yang dipasangkan. Pasangkan printernya dulu di setelan Bluetooth, lalu kembali ke sini.' : jalur === 'usb' ? 'Belum ada printer yang tercolok.' : 'Tidak ada yang menjawab. Tulis alamatnya sendiri di bawah.'}</p>
      {#if ada?.length}
        <div class="jalur">
          {#each ada as x (x.alamat)}
            <button type="button" onclick={() => void pakai(jalur, x)}><span><b>{x.nama}</b><span class="redup angka">{x.alamat}</span></span></button>
          {/each}
        </div>
      {/if}
      {#if jalur === 'lan'}
        <Isian label="Alamat printer" bind:nilai={alamat} contoh="192.168.1.50" maks={40} ket="Tercetak di kertas tes printernya." />
        <Tombol nonaktif={!alamat.trim()} onklik={() => void pakai('lan', { nama: `Printer ${alamat.trim()}`, alamat: alamat.trim() })}>Pakai alamat ini</Tombol>
      {:else if ada}
        <span class="baris">
          {#if jalur === 'bluetooth'}<Tombol onklik={() => void setelanBluetooth()}>Setelan Bluetooth</Tombol>{/if}
          <Tombol onklik={() => void pilih(jalur)}>Cari lagi</Tombol>
        </span>
      {/if}
    </div>
  {/if}
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}

  {#if printer}
    <div class="lebar">
      <p>Lebar kertas</p>
      <Segmen label="Lebar kertas" pilihan={[{ id: 58 as const, teks: '58 mm' }, { id: 80 as const, teks: '80 mm' }]} terpilih={p.lebar} onpilih={(lebar) => ubah({ lebar })} />
    </div>
    <div class="sakelar">
      {#if !tiket}<Sakelar nama="Cetak otomatis" ket="Struk dicetak begitu pembayaran diterima" nyala={p.otomatis} onubah={(otomatis) => ubah({ otomatis })} />{/if}
      {#if langsung}
        <Sakelar nama="Potong kertas" ket="Untuk printer yang punya pisau potong" nyala={p.potong} onubah={(potong) => ubah({ potong })} />
        {#if !tiket}<Sakelar nama="Buka laci uang" ket="Saat pembeli membayar tunai, kalau lacinya tersambung ke printer" nyala={p.laci} onubah={(laci) => ubah({ laci })} />{/if}
      {/if}
    </div>
    <Tombol ikon="printer" nonaktif={mencetak} onklik={coba}>{mencetak ? 'Mencetak' : 'Cetak percobaan'}</Tombol>
  {/if}
</section>

<style>
  .temuan {
    display: grid;
    gap: 10px;
    justify-items: start;
  }
  .temuan > .jalur,
  .temuan > :global(label) {
    width: 100%;
  }
  .baris {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  section {
    display: grid;
    gap: 12px;
  }
  section > :global(button) {
    justify-self: start;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .jalur {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .jalur button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 60px;
    padding: 10px 14px;
    background: var(--kertas);
    line-height: 1.35;
  }
  .jalur button > span {
    display: grid;
    min-width: 0;
  }
  @media (hover: hover) {
    .jalur button:hover {
      background: var(--latar);
    }
  }
  .jalur [aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--tinta);
    border-radius: var(--sudut);
  }
  .jalur button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .nama {
    margin-top: 4px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
  .lebar {
    display: grid;
    gap: 5px;
  }
  .lebar p {
    font-weight: 600;
  }
</style>
