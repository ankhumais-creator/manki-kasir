<script lang="ts">
  import { PRINTER } from '../../aplikasi/aksi.ts'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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
    browser: {
      nama: t('Jendela cetak', 'Print dialog'),
      ket: t(`Printer apa aja yang sudah terpasang di perangkat ini. Tiap ${tiket ? 'tiket' : 'struk'} lewat jendela cetak dulu.`, `Any printer already set up on this device. Each ${tiket ? 'ticket' : 'receipt'} goes through the print dialog first.`),
    },
    usb: { nama: t('Kabel USB', 'USB cable'), ket: t('Printer struk dicolok ke perangkat ini. Langsung cetak tanpa tanya.', 'A receipt printer plugged into this device. Prints right away, no prompts.') },
    bluetooth: { nama: 'Bluetooth', ket: t('Printer struk kecil tanpa kabel. Nyalakan printernya, lalu pilih dari daftar.', 'A small wireless receipt printer. Turn it on, then pick it from the list.') },
    serial: {
      nama: t('Bluetooth yang sudah dipasangkan atau kabel serial', 'Paired Bluetooth or serial cable'),
      ket: t('Kalau printernya nggak muncul di pilihan Bluetooth: pasangkan dulu di setelan Bluetooth perangkat, lalu pilih di sini.', "If it doesn't show up under Bluetooth: pair it in your device's Bluetooth settings, then pick it here."),
    },
    lan: { nama: t('Jaringan Wi-Fi atau LAN', 'Wi-Fi or LAN'), ket: t('Printer yang tersambung ke jaringan toko.', "A printer on your shop's network.") },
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
      if (langsung) kasir.kabari(t('Cetak percobaan sudah dikirim ke printer', 'Test print sent to the printer'))
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      mencetak = false
    }
  }
</script>

<section>
  <h3>{judul}</h3>
  <div class="jalur" role="group" aria-label={t('Sambungan printer', 'Printer connection')}>
    {#if tiket}
      <button type="button" aria-pressed={!printer} onclick={() => void atur(null)}>
        <span><b>{t('Tanpa printer', 'No printer')}</b><span class="redup">{t('Pesanannya cukup dilihat di layar Dapur.', 'Orders just show on the Kitchen screen.')}</span></span>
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
      <p>
        {!ada
          ? t('Mencari printer', 'Looking for printers')
          : ada.length
            ? t('Pilih printernya', 'Pick your printer')
            : jalur === 'bluetooth'
              ? t('Belum ada yang dipasangkan. Pasangkan printernya dulu di setelan Bluetooth, lalu kembali ke sini.', 'Nothing paired yet. Pair the printer in Bluetooth settings, then come back.')
              : jalur === 'usb'
                ? t('Belum ada printer yang dicolok.', 'No printer plugged in yet.')
                : t('Nggak ada printer yang ketemu. Tulis alamatnya sendiri di bawah.', 'No printer found. Type the address below.')}
      </p>
      {#if ada?.length}
        <div class="jalur">
          {#each ada as x (x.alamat)}
            <button type="button" onclick={() => void pakai(jalur, x)}><span><b>{x.nama}</b><span class="redup angka">{x.alamat}</span></span></button>
          {/each}
        </div>
      {/if}
      {#if jalur === 'lan'}
        <Isian label={t('Alamat printer', 'Printer address')} bind:nilai={alamat} contoh="192.168.1.50" maks={40} ket={t('Tercetak di kertas tes printernya.', "Printed on the printer's test page.")} />
        <Tombol nonaktif={!alamat.trim()} onklik={() => void pakai('lan', { nama: `Printer ${alamat.trim()}`, alamat: alamat.trim() })}>{t('Pakai alamat ini', 'Use this address')}</Tombol>
      {:else if ada}
        <span class="baris">
          {#if jalur === 'bluetooth'}<Tombol onklik={() => void setelanBluetooth()}>{t('Setelan Bluetooth', 'Bluetooth settings')}</Tombol>{/if}
          <Tombol onklik={() => void pilih(jalur)}>{t('Cari lagi', 'Search again')}</Tombol>
        </span>
      {/if}
    </div>
  {/if}
  {#if salah}<p class="salah" role="alert">{salah}</p>{/if}

  {#if printer}
    <div class="lebar">
      <p>{t('Lebar kertas', 'Paper width')}</p>
      <Segmen label={t('Lebar kertas', 'Paper width')} pilihan={[{ id: 58 as const, teks: '58 mm' }, { id: 80 as const, teks: '80 mm' }]} terpilih={p.lebar} onpilih={(lebar) => ubah({ lebar })} />
    </div>
    <div class="sakelar">
      {#if !tiket}<Sakelar nama={t('Cetak otomatis', 'Auto print')} ket={t('Struk dicetak begitu pembayaran diterima', 'Prints the receipt as soon as payment is taken')} nyala={p.otomatis} onubah={(otomatis) => ubah({ otomatis })} />{/if}
      {#if langsung}
        <Sakelar nama={t('Potong kertas', 'Cut paper')} ket={t('Buat printer yang punya pisau potong', 'For printers with a cutter')} nyala={p.potong} onubah={(potong) => ubah({ potong })} />
        {#if !tiket}<Sakelar nama={t('Buka laci uang', 'Open cash drawer')} ket={t('Waktu pembeli bayar tunai, kalau lacinya nyambung ke printer', 'On cash payments, if the drawer is wired to the printer')} nyala={p.laci} onubah={(laci) => ubah({ laci })} />{/if}
      {/if}
    </div>
    <Tombol ikon="printer" nonaktif={mencetak} onklik={coba}>{mencetak ? t('Mencetak', 'Printing') : t('Cetak percobaan', 'Test print')}</Tombol>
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
