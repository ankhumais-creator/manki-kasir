<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE, type CaraBayar } from '../aplikasi/kasir.svelte.ts'
  import { boleh } from '../inti/izin.ts'
  import type { Metode } from '../inti/jenis.ts'
  import { qrisBernominal } from '../inti/qris.ts'
  import { angka, rp, saranUang, warnaUang } from '../inti/uang.ts'
  import Ikon from '../komponen/Ikon.svelte'
  import Kata from '../komponen/Kata.svelte'
  import PapanAngka from '../komponen/PapanAngka.svelte'
  import Pas from '../komponen/Pas.svelte'
  import Qris from '../komponen/Qris.svelte'
  import Tombol from '../komponen/Tombol.svelte'

  /** Cara untuk sisa pembayaran campuran. */
  const lewat = $derived(kasir.caraTersedia.filter((m): m is Exclude<Metode, 'tunai'> => m !== 'tunai'))
  const cara = $derived<{ id: CaraBayar; teks: string }[]>([
    ...kasir.caraTersedia.map((m) => ({ id: m, teks: NAMA_METODE[m] })),
    ...(lewat.length && kasir.caraTersedia.includes('tunai') ? [{ id: 'campuran' as const, teks: 'Campur' }] : []),
  ])

  /** Yang masih harus dibayar: total dikurangi uang muka dan poin. */
  const tagihan = $derived(kasir.tagihan)
  const saran = $derived(saranUang(tagihan, 5))
  /** HP hanya memuat tiga saran di samping uang pas. */
  const saranPendek = $derived(saranUang(tagihan, 3))
  /** Petak saran di HP sempit dan jangkung, jadi angkanya boleh lebih tinggi. */
  const hp = new MediaQuery('max-width: 759px')
  const sisa = $derived(tagihan - kasir.diterima)
  const campur = $derived(kasir.cara === 'campuran')

  const pelanggan = $derived(kasir.pelanggan)
  const utang = (id: string) => data.saldo.get(id)?.utang ?? 0
  const jadinya = $derived(pelanggan ? utang(pelanggan.id) + (campur ? Math.max(0, sisa) : tagihan) : 0)
  const lewatBatas = $derived(!!pelanggan?.batasUtang && jadinya > pelanggan.batasUtang)
  /** Yang paling sering dicari: masih berutang atau baru saja belanja. Sisanya lewat pencarian. */
  const calon = $derived.by(() => {
    const kapan = (id: string) => data.saldo.get(id)?.terakhir ?? ''
    return data.pelanggan
      .filter((p) => !p.nonaktif)
      .sort((a, b) => Number(utang(b.id) > 0) - Number(utang(a.id) > 0) || (kapan(b.id) > kapan(a.id) ? 1 : -1))
      .slice(0, 8)
  })

  const qris = $derived(data.setelan.qris)
  const bolehAtur = $derived(!!data.saya && boleh(data.saya.peran, 'pengaturan'))
  /** Campuran di HP: kode QR dan papan angka bergantian di tempat yang sama. */
  let tampilQr = $state(false)

  /** "BRI 0123 4567 a.n. Bu Sri" jadi nama bank, nomor, dan sisanya. Tulisan lain ditampilkan apa adanya. */
  const rekening = $derived(
    data.setelan.rekening
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => {
        const [, bank, nomor, atas] = /^(\D*?)[\s:,-]*(\d[\d .-]{4,}\d)[\s,:-]*(.*)$/.exec(t) ?? []
        return nomor ? { bank, nomor, atas } : { bank: '', nomor: t, atas: '' }
      }),
  )
  const WARNA = ['nila', 'langit', 'toska', 'terung'] as const

  function pilihCara(c: CaraBayar) {
    kasir.cara = c
    kasir.diterima = 0
    tampilQr = false
    if (c === 'campuran' && !lewat.includes(kasir.caraSisa)) kasir.caraSisa = lewat[0]
  }
</script>

{#snippet orang()}
  <div class="orang">
    <p>
      <b>{pelanggan?.nama ?? 'Siapa yang berutang?'}</b>
      {#if pelanggan}
        <span class={['angka', lewatBatas ? 'lebih' : 'redup']}>
          utang {rp(utang(pelanggan.id))}{campur && sisa > 0 && kasir.diterima ? ` jadi ${rp(jadinya)}` : ''}
        </span>
      {/if}
    </p>
    <Tombol onklik={() => (kasir.lembar = { jenis: 'pelanggan' })}>{pelanggan ? 'Ganti' : 'Pilih'}</Tombol>
  </div>
{/snippet}

{#snippet belumAda(judul: string, ket: string)}
  <div class="isikan">
    <p class="kelompok">{judul}</p>
    <p class="redup">{bolehAtur ? ket : 'Minta pemilik mengisinya di Pengaturan, sekali saja.'}</p>
    {#if bolehAtur}<Tombol onklik={() => kasir.pindah('pengaturan')}>Buka Pengaturan</Tombol>{/if}
  </div>
{/snippet}

<header class="kepala">
  <button class="kembali" type="button" aria-label="Kembali ke Jual" onclick={() => kasir.pindah('jual')}>
    <Ikon nama="arrow-left" ukuran={22} />
  </button>
  {#if tagihan}<Kata pilihan={cara} nilai={kasir.cara} onpilih={pilihCara} label="Cara bayar" peran="pilihan" rapat />{/if}
</header>

{#if kasir.poin?.bisa}
  {const { bisa, pakai, nilai } = $derived(kasir.poin)}
  <button type="button" class={['poin', { dipakai: pakai }]} aria-pressed={!!pakai} onclick={() => ((kasir.pakaiPoin = !pakai), (kasir.diterima = 0))}>
    <span class="angka">{pakai ? `${angka(pakai)} poin dipakai, hemat ${rp(nilai)}` : `Punya poin senilai ${rp(bisa * data.setelan.poin.nilai)}`}</span>
    <b>{pakai ? 'Batal' : 'Pakai'}</b>
  </button>
{/if}

{#if !tagihan}
  <div class="satu">
    <p class="label">Tidak ada yang perlu dibayar lagi</p>
    <div class="besar"><Pas teks="Lunas" maks={0.155} /></div>
    {#if kasir.dpKembali}<p class="ket angka">Uang mukanya lebih. Kembalikan <b>{rp(kasir.dpKembali)}</b> tunai.</p>{/if}
  </div>
{:else if kasir.cara === 'tunai' || campur}
  <div class="tunai">
    <div class="uang">
      <p class="label">{campur ? 'Bagian tunai' : 'Uang diterima'}</p>
      <div class={['besar', { samar: !kasir.diterima }]}><Pas teks={rp(kasir.diterima || (campur ? 0 : tagihan))} maks={0.155} /></div>
      <p class="ket angka" aria-live="polite">
        {#if campur}
          {#if !kasir.diterima}Ketik uang tunainya dulu, sisanya lewat cara lain.
          {:else if sisa > 0}Sisa <b>{rp(sisa)}</b> lewat {NAMA_METODE[kasir.caraSisa]}
          {:else}Tunainya sudah cukup. Pakai Tunai saja.{/if}
        {:else if !kasir.diterima || sisa === 0}Uang pas, tanpa kembalian
        {:else if sisa > 0}Masih kurang <b>{rp(sisa)}</b>
        {:else}Kembalian <b>{rp(-sisa)}</b>{/if}
      </p>
    </div>

    <div class="kerja">
      {#if campur}
        {const bisaQr = $derived(kasir.caraSisa === 'qris' && !!qris && kasir.diterima > 0 && sisa > 0)}
        <div class="sisanya">
          <p class="label">Sisanya lewat</p>
          <div class="lewat" style:--banyak={lewat.length}>
            {#each lewat as l (l)}
              <button type="button" class={{ aktif: kasir.caraSisa === l }} aria-pressed={kasir.caraSisa === l} onclick={() => ((kasir.caraSisa = l), (tampilQr = false))}>
                {NAMA_METODE[l]}
              </button>
            {/each}
          </div>
          {#if kasir.caraSisa === 'kasbon'}{@render orang()}{/if}
          {#if bisaQr}
            {#if hp.current}
              <Tombol onklik={() => (tampilQr = !tampilQr)}>{tampilQr ? 'Ubah uang tunainya' : `Tampilkan kode QR ${rp(sisa)}`}</Tombol>
            {:else}
              <div class="kode kecil"><Qris isi={qrisBernominal(qris, sisa)} /></div>
            {/if}
          {/if}
        </div>
        {#if bisaQr && tampilQr && hp.current}
          <div class="kode kecil"><Qris isi={qrisBernominal(qris, sisa)} /></div>
        {:else}
          <PapanAngka besar onketik={(t) => kasir.ketikUang(t)} />
        {/if}
      {:else}
        <div class={['saran', { ganjil: saran.length % 2 === 0 }]}>
          <button type="button" class={['k-kunyit', 'uangpas', { pilih: kasir.diterima === tagihan }]} onclick={() => (kasir.diterima = tagihan)}>
            <Pas teks="Uang pas" maks={hp.current ? 0.36 : 0.2} /><span class="angka">{angka(tagihan)}</span>
          </button>
          {#each saran as n (n)}
            <button
              type="button"
              class={[`k-${warnaUang(n)}`, { pilih: kasir.diterima === n, panjang: !saranPendek.includes(n) }]}
              onclick={() => (kasir.diterima = n)}
            >
              <Pas teks={angka(n)} maks={hp.current ? 0.36 : 0.27} /><span class="angka"><i>kembali</i> {angka(n - tagihan)}</span>
            </button>
          {/each}
        </div>
        <PapanAngka besar onketik={(t) => kasir.ketikUang(t)} />
      {/if}
    </div>
  </div>
{:else if kasir.cara === 'qris'}
  <div class="qris">
    {#if qris}<div class="kode"><Qris isi={qrisBernominal(qris, tagihan)} /></div>{/if}
    <div class="petunjuk">
      <p class="label">{qris ? 'Minta pembeli memindai' : 'Minta pembeli membayar lewat QRIS toko'}</p>
      <div class="besar"><Pas teks={rp(tagihan)} maks={0.21} /></div>
      {#if qris}
        <p>Nominalnya sudah terisi. Tekan Sudah masuk setelah notifikasinya muncul.</p>
      {:else}
        <p>Pakai stiker QRIS di meja kasir seperti biasa, lalu tekan Sudah masuk setelah notifikasinya muncul.</p>
        {@render belumAda('Mau kode QR-nya muncul di sini?', 'Unggah gambar QRIS toko sekali saja di Pengaturan. Sesudah itu nominalnya terisi sendiri di tiap transaksi.')}
      {/if}
    </div>
  </div>
{:else if kasir.cara === 'transfer'}
  <div class="satu">
    <p class="label">Minta pembeli mentransfer</p>
    <div class="besar"><Pas teks={rp(tagihan)} maks={0.155} /></div>
    {#if rekening.length}
      <ul class="rekening">
        {#each rekening as r, i (i)}
          <li class="k-{WARNA[i % WARNA.length]}">
            {#if r.bank}<b>{r.bank}</b>{/if}
            <span class="angka">{r.nomor}</span>
            {#if r.atas}<span>{r.atas}</span>{/if}
          </li>
        {/each}
      </ul>
    {:else}
      {@render belumAda('Nomor rekeningnya belum diisi', 'Isi sekali di Pengaturan, lalu muncul di sini supaya pembeli bisa langsung menyalinnya.')}
    {/if}
    <p class="redup">Periksa mutasi rekening dulu, baru tekan Sudah masuk.</p>
  </div>
{:else if kasir.cara === 'kartu'}
  <div class="satu">
    <p class="label">Gesek atau tempel kartunya di mesin EDC</p>
    <div class="besar"><Pas teks={rp(tagihan)} maks={0.155} /></div>
    <p class="redup">Ketik angka ini di mesinnya, lalu tekan Sudah masuk setelah struk mesinnya keluar.</p>
  </div>
{:else}
  <div class="satu">
    <p class="label">{pelanggan ? 'Utangnya menjadi' : 'Siapa yang berutang?'}</p>
    {#if pelanggan}
      <div class="besar"><Pas teks={rp(jadinya)} maks={0.155} /></div>
      <p class="ket angka">
        {#if utang(pelanggan.id)}Sebelumnya {rp(utang(pelanggan.id))}, ditambah <b>{rp(tagihan)}</b> sekarang{:else}Belum punya utang sebelumnya{/if}
      </p>
      {#if lewatBatas}<p class="lebih angka">Melewati batasnya, {rp(pelanggan.batasUtang!)}. {data.saya && boleh(data.saya.peran, 'kasbon.lebih') ? 'Pastikan memang mau diberi.' : 'Perlu PIN atasan.'}</p>{/if}
      {@render orang()}
    {:else}
      <ul class="calon">
        {#each calon as p (p.id)}
          <li>
            <button type="button" onclick={() => (kasir.idPelanggan = p.id)}>
              <b>{p.nama}</b>
              <span class="redup angka">{utang(p.id) ? `utang ${rp(utang(p.id))}` : 'tidak ada utang'}</span>
            </button>
          </li>
        {/each}
        <li>
          <button type="button" class="cari" onclick={() => (kasir.lembar = { jenis: 'pelanggan' })}>
            <Ikon nama={calon.length ? 'magnifying-glass' : 'plus'} /><b>{calon.length ? 'Cari atau tambah pelanggan' : 'Tambah pelanggan pertama'}</b>
          </button>
        </li>
      </ul>
    {/if}
  </div>
{/if}

<style>
  .poin {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: center;
    min-height: 48px;
    margin: 0 var(--tepi) 8px;
    padding: 0 16px;
    background: var(--kertas);
    border-radius: var(--sudut);
    flex: none;
  }
  .poin b {
    font-weight: 650;
  }
  .dipakai {
    background: var(--tinta);
    color: var(--latar);
  }
  .kepala {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 56px;
    padding: 0 10px 0 6px;
    flex: none;
  }
  .kembali {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--sudut);
    flex: none;
  }
  @media (hover: hover) {
    .kembali:hover {
      background: var(--kertas);
    }
  }
  .label {
    font-weight: 600;
    color: var(--tinta-redup);
  }
  .ket {
    font-size: var(--h-nama);
  }
  .ket b {
    font-weight: 700;
  }
  .samar {
    color: var(--tinta-redup);
    opacity: 0.72;
  }
  .lebih {
    color: var(--bahaya);
    font-weight: 600;
  }

  .tunai {
    container-type: inline-size;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 var(--tepi) 12px;
  }
  .uang {
    flex: none;
  }
  .besar {
    margin: 4px 0 8px;
  }
  .kerja {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 10px;
  }
  .saran {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .saran button {
    display: grid;
    align-content: space-between;
    gap: 5px;
    min-height: 62px;
    padding: 9px 10px 8px;
    background: var(--b);
    color: var(--t);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.15;
  }
  .saran button:focus-visible {
    outline-color: var(--t);
    outline-offset: -4px;
  }
  .saran button:active {
    opacity: 0.8;
  }
  .saran i {
    font-style: normal;
  }
  .pilih {
    box-shadow: inset 0 0 0 4px var(--t);
  }
  .saran .panjang {
    display: none;
  }

  .sisanya {
    display: grid;
    gap: 6px;
  }
  .lewat {
    display: grid;
    grid-template-columns: repeat(var(--banyak), 1fr);
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .lewat button {
    min-height: 48px;
    background: var(--kertas);
    font-weight: 600;
    text-align: center;
  }
  .lewat button:focus-visible {
    outline-offset: -4px;
  }
  .lewat .aktif {
    background: var(--tinta);
    color: var(--latar);
  }

  .qris {
    flex: 1;
    min-height: 0;
    display: grid;
    align-content: start;
    gap: var(--j5);
    padding: var(--j2) var(--tepi) var(--j5);
    overflow-y: auto;
  }
  .kode {
    background: #fff;
    border-radius: var(--sudut-luar);
    padding: 20px;
    width: min(100%, 46vh, 420px);
  }
  .kode.kecil {
    align-self: start;
    justify-self: center;
    width: min(100%, 36vh);
    padding: 14px;
  }
  .petunjuk {
    max-width: 420px;
  }
  .isikan {
    display: grid;
    justify-items: start;
    gap: var(--j2);
    max-width: 440px;
    margin: var(--j5) 0;
  }

  .satu {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: var(--j2) var(--tepi) var(--j5);
  }
  .rekening {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: var(--sela);
    margin: var(--j4) 0;
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .rekening li {
    display: grid;
    align-content: space-between;
    gap: 2px;
    padding: 16px 18px 18px;
    background: var(--b);
    color: var(--t);
    font-weight: 550;
    overflow-wrap: anywhere;
    user-select: text;
  }
  .rekening b {
    font: 780 1.3125rem / 1.2 var(--lebar);
    font-stretch: 120%;
  }
  .rekening .angka {
    font-size: var(--h-kelompok);
    font-weight: 600;
  }
  .rekening b + .angka {
    margin-top: 14px;
  }

  .orang {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--j4);
    max-width: 480px;
    margin-top: var(--j4);
  }
  .orang p {
    display: grid;
    min-width: 0;
  }
  .orang b,
  .calon b {
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .calon {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: var(--sela);
    margin-top: var(--j3);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  .calon button {
    display: grid;
    width: 100%;
    height: 100%;
    min-height: 64px;
    align-content: center;
    padding: 8px 16px;
    background: var(--kertas);
  }
  .calon .cari {
    display: flex;
    align-items: center;
    gap: 10px;
    background: none;
  }
  @media (hover: hover) {
    .calon button:hover {
      background: var(--kertas-redup);
    }
  }
  .calon button:focus-visible {
    outline-offset: -4px;
  }

  @media (min-width: 760px) {
    .kepala {
      gap: 14px;
      height: 64px;
      padding: 0 var(--tepi) 0 calc(var(--tepi) - 12px);
    }
    .tunai {
      gap: var(--j4);
      padding-bottom: 18px;
    }
    .kerja {
      gap: var(--j3);
    }
    .saran button {
      font-size: var(--h-catatan);
    }
  }
  /* Tablet tegak: saran dua lajur karena tingginya longgar. */
  @media (min-width: 760px) and (min-height: 900px) {
    .kerja {
      grid-template-rows: minmax(0, 1fr) minmax(0, 440px);
    }
    .sisanya {
      align-content: end;
    }
    .saran {
      grid-auto-flow: row;
      grid-template-columns: 1fr 1fr;
      grid-auto-rows: 1fr;
    }
    .saran.ganjil .uangpas {
      grid-column: 1 / -1;
    }
    .saran .panjang {
      display: grid;
    }
    .saran button {
      padding: 12px 14px;
      font-size: var(--h-isi);
    }
  }
  /* Bidang lebar: saran dan papan angka berdampingan. */
  @container (min-width: 620px) {
    .kerja {
      grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1.1fr);
      gap: var(--j4);
    }
    .saran {
      grid-auto-flow: row;
      grid-template-columns: 1fr 1fr;
      grid-auto-rows: 1fr;
    }
    .saran.ganjil .uangpas {
      grid-column: 1 / -1;
    }
    .saran button,
    .saran .panjang {
      display: grid;
      padding: 14px 16px;
      font-size: var(--h-isi);
    }
    .sisanya {
      align-content: start;
      gap: 10px;
      overflow-y: auto;
    }
    .lewat {
      grid-template-columns: repeat(2, 1fr);
    }
    .lewat button {
      min-height: 60px;
      padding: 0 18px;
      text-align: left;
    }
  }
  @container (min-width: 900px) {
    .saran button,
    .saran .panjang {
      padding: 16px 18px;
      font-size: var(--h-nama);
    }
  }
  @media (min-width: 1100px) {
    .kepala {
      height: 72px;
    }
    .tunai {
      gap: var(--j5);
      padding: var(--j3) var(--tepi) var(--tepi);
    }
    .ket {
      font-size: var(--h-kelompok);
    }
    .qris {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      align-content: center;
      gap: var(--j7);
      padding: var(--tepi) var(--j7) var(--j7) var(--tepi);
    }
    .kode:not(.kecil) {
      width: min(46vh, 440px);
      padding: 32px;
    }
    .petunjuk:only-child {
      grid-column: 1 / -1;
      max-width: 620px;
    }
    .satu {
      padding-top: var(--j3);
    }
  }
</style>
