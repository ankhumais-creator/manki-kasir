<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { isiStruk } from '../aplikasi/aksi.ts'
  import { data } from '../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE, sisaStok, type ItemKeranjang } from '../aplikasi/kasir.svelte.ts'
  import { t } from '../inti/bahasa.ts'
  import { dasar } from '../inti/hitung.ts'
  import { pukul } from '../inti/jam.ts'
  import type { BarisJual, Dokumen } from '../inti/jenis.ts'
  import { kembalian } from '../inti/struk.ts'
  import { angka, jumlah, rp, saranUang, denganSatuan, warnaUang } from '../inti/uang.ts'
  import Cip from '../komponen/Cip.svelte'
  import Ikon from '../komponen/Ikon.svelte'
  import Pas from '../komponen/Pas.svelte'
  import Struk from '../komponen/Struk.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { geser } from '../rupa/gerak.ts'

  /** Lempeng uang. Bertahan sepanjang Jual, Bayar, Selesai; tombol utamanya tidak pernah pindah tempat. */
  const selesai = $derived(kasir.layar === 'selesai' ? kasir.terakhir : null)
  /** Uang yang berpindah tangan sekarang: uang muka dan poin sudah lebih dulu dibayar. */
  const dibayar = (d: Dokumen<'jual'>) => d.isi.bayar.reduce((t, b) => (b.metode === 'dp' || b.metode === 'poin' ? t : t + b.nilai), 0)
  const total = $derived(selesai ? dibayar(selesai) : kasir.tagihan)
  const ada = $derived(kasir.keranjang.length > 0)
  const berpelanggan = $derived(data.punya('pelanggan') || data.punya('kasbon') || data.punya('member'))

  const tombol = $derived.by((): { teks: string; bisa: boolean } => {
    const { layar, cara, diterima, sibuk } = kasir
    // Sedang menyimpan: tulisannya jangan sempat berganti.
    const bisa = sibuk || kasir.bisaSelesai
    if (layar === 'selesai') return { teks: kasir.sisaPesanan ? t('Bayar sisanya', 'Pay the rest') : t('Transaksi baru', 'New sale'), bisa: true }
    if (layar === 'jual') return { teks: t('Bayar', 'Pay'), bisa: ada }
    if (!kasir.tagihan) return { teks: t('Selesaikan', 'Finish'), bisa }
    if (cara === 'tunai') return { teks: !diterima ? t('Uang pas', 'Exact cash') : bisa ? t('Terima uang', 'Take payment') : t('Uang kurang', 'Not enough'), bisa }
    if (cara === 'kasbon') return { teks: bisa ? t('Catat kasbon', 'Add to tab') : t('Pilih pelanggan', 'Pick customer'), bisa: true }
    if (cara === 'campuran') {
      if (!diterima) return { teks: t('Isi tunainya', 'Enter cash'), bisa: false }
      if (diterima >= kasir.tagihan) return { teks: t('Pakai Tunai', 'Use Cash'), bisa: true }
      return { teks: bisa ? t('Terima uang', 'Take payment') : t('Pilih pelanggan', 'Pick customer'), bisa: true }
    }
    return { teks: t('Sudah masuk', 'Mark received'), bisa: true }
  })

  /** Layar lebar: satu ketukan dari Jual langsung ke Bayar dengan uang terisi. */
  const cepat = $derived(
    kasir.layar === 'jual' && kasir.tagihan && data.setelan.metode.includes('tunai') ? [kasir.tagihan, ...saranUang(kasir.tagihan, 3)] : [],
  )
  function bayarCepat(n: number) {
    kasir.bukaBayar()
    if (kasir.layar !== 'bayar') return
    kasir.cara = 'tunai'
    kasir.diterima = n
  }

  /** Apa yang terjadi dengan uangnya, tepat di bawah total. */
  const nasib = $derived.by((): [string, string][] => {
    if (selesai) {
      const kembali = kembalian(selesai)
      if (kembali) return [[t('Diterima', 'Received'), rp(selesai.isi.diterima!)], [t('Kembalian', 'Change'), rp(kembali)]]
      return selesai.isi.bayar.map((b) => [NAMA_METODE[b.metode], rp(b.nilai)])
    }
    const { cara, diterima, tagihan, dpKembali } = kasir
    if (!tagihan) return dpKembali ? [[t('Uang muka dikembalikan', 'Deposit returned'), rp(dpKembali)]] : []
    if (cara === 'campuran') return [[t('Tunai', 'Cash'), rp(diterima)], [NAMA_METODE[kasir.caraSisa], rp(Math.max(0, tagihan - diterima))]]
    if (cara !== 'tunai') return [[NAMA_METODE[cara], rp(tagihan)]]
    const uang = diterima || tagihan
    return [[t('Diterima', 'Received'), rp(uang)], uang < tagihan ? [t('Kurang', 'Short'), rp(tagihan - uang)] : [t('Kembalian', 'Change'), rp(uang - tagihan)]]
  })

  const tulisPersen = (p: number) => `${jumlah(p * 10)}%`
  /** Dari jumlah barang sampai yang harus dibayar, hanya kalau keduanya memang berbeda. */
  const hitungan = $derived.by((): [string, string][] => {
    const { subtotal, potonganStruk, layanan, pajak, bulat } = kasir.hitungan
    const { dariDp, poin, tagihan } = kasir
    const { pajak: aturan, layanan: persenLayanan } = data.setelan
    const p = kasir.potongan
    const hasil: [string, string][] = []
    if (potonganStruk) hasil.push([p?.jenis === 'persen' ? t(`Diskon ${tulisPersen(p.nilai)}`, `Discount ${tulisPersen(p.nilai)}`) : t('Diskon', 'Discount'), rp(-potonganStruk)])
    if (layanan) hasil.push([t(`Layanan ${tulisPersen(persenLayanan)}`, `Service ${tulisPersen(persenLayanan)}`), rp(layanan)])
    if (pajak) hasil.push([aturan.cara === 'termasuk' ? t(`Termasuk ${aturan.nama}`, `Incl. ${aturan.nama}`) : `${aturan.nama} ${tulisPersen(aturan.persen)}`, rp(pajak)])
    if (bulat) hasil.push([t('Pembulatan', 'Rounding'), rp(bulat)])
    if (dariDp) hasil.push([t('Uang muka', 'Deposit'), rp(-dariDp)])
    if (poin?.nilai) hasil.push([t(`${angka(poin.pakai)} poin`, `${angka(poin.pakai)} ${poin.pakai === 1 ? 'point' : 'points'}`), rp(-poin.nilai)])
    return hasil.length && subtotal !== tagihan ? [[t('Subtotal', 'Subtotal'), rp(subtotal)], ...hasil] : hasil
  })

  const keterangan = (h: BarisJual, k: ItemKeranjang, timbang?: boolean) => {
    const banyak = `${jumlah(h.jumlah)}${timbang || k.satuan ? ` ${h.satuan}` : ''}`
    const pokok = k.seharga ? t(`${banyak}, beli seharga`, `${banyak}, by price`) : `${banyak} × ${rp(h.harga)}`
    return h.potongan ? t(`${pokok}, diskon ${rp(h.potongan)}`, `${pokok}, ${rp(h.potongan)} off`) : pokok
  }

  /** Satuan dasar di keranjang menurut kunci stok: dus dan bungkus dari barang yang sama dijumlahkan. */
  const perSku = $derived.by(() => {
    const isi: Record<string, number> = {}
    for (const h of kasir.hitungan.baris) isi[h.sku] = (isi[h.sku] ?? 0) + dasar(h.jumlah, h.isi)
    return isi
  })

  const petugasnya = (k: ItemKeranjang) => (data.punya('komisi') ? (k.petugas ?? kasir.petugas) : undefined)

  /** Baris di atas total: pesanan siapa ini, dan tombol untuk menyimpannya dulu. */
  const p = $derived(kasir.pesanan)
  const tamu = $derived(p?.tamu ? t(`, ${p.tamu} orang`, `, ${p.tamu} ${p.tamu === 1 ? 'guest' : 'guests'}`) : '')
  const bukaPesanan = () => (kasir.lembar = { jenis: p?.dasar ? 'pesanan' : p?.titip || !data.punya('meja') ? 'titip' : 'meja' })

  /** Hanya di HP lempengnya bisa dibuka dan ditutup. */
  const lapang = new MediaQuery('min-width: 760px')
  function ringkas() {
    if (kasir.terbuka) kasir.terbuka = false
    else if (selesai || ada) kasir.terbuka = true
    else if (kasir.ditahan.length) kasir.lembar = { jenis: 'ditahan' }
  }

  let daftar = $state<HTMLElement>()
  $effect(() => {
    const kunci = kasir.aktif
    void kasir.keranjang.length
    if (!kunci || !daftar) return
    requestAnimationFrame(() =>
      daftar?.querySelector(`[data-baris="${CSS.escape(kunci)}"]`)?.scrollIntoView({ block: 'nearest' }),
    )
  })
</script>

{#if kasir.terbuka}
  <button class="tirai" aria-label={t('Tutup keranjang', 'Close cart')} onclick={() => (kasir.terbuka = false)}></button>
{/if}

<aside class={['lempeng', { terbuka: kasir.terbuka }]} aria-label={t('Keranjang', 'Cart')}>
  <div class="atas">
    {#if selesai}
      <p>{t(`Struk ${selesai.isi.nomor}, jam ${pukul(selesai.waktu)}`, `Receipt ${selesai.isi.nomor} at ${pukul(selesai.waktu)}`)}</p>
    {:else}
      {#if berpelanggan}
        <button class="pelanggan" type="button" onclick={() => (kasir.lembar = { jenis: 'pelanggan' })}>
          <Ikon nama="user" ukuran={18} />
          <span class="potong">{kasir.pelanggan?.nama ?? t('Pembeli umum', 'Walk-in customer')}</span>
        </button>
      {/if}
      {#if data.punya('potongan')}
        <button type="button" disabled={!ada} onclick={() => (kasir.lembar = { jenis: 'potongan' })}>{t('Diskon', 'Discount')} <kbd>F8</kbd></button>
      {/if}
      {#if data.punya('tahan')}
        <button type="button" disabled={!ada} onclick={() => kasir.tahan()}>{t('Tahan', 'Hold')} <kbd>F4</kbd></button>
      {/if}
    {/if}
  </div>

  {#if kasir.ditahan.length && !selesai}
    <button class="ditahan" type="button" onclick={() => (kasir.lembar = { jenis: 'ditahan' })}>
      <Ikon nama="pause" ukuran={16} />
      <span>{t(`${kasir.ditahan.length} transaksi ditahan`, `${kasir.ditahan.length} held ${kasir.ditahan.length === 1 ? 'sale' : 'sales'}`)}</span>
      <Ikon nama="caret-right" ukuran={16} />
    </button>
  {/if}

  <div class="isi gulir" bind:this={daftar}>
    {#if selesai}
      <div class="struk" in:geser={{ y: -24 }}><Struk baris={isiStruk(selesai)} label={t(`Struk ${selesai.isi.nomor}`, `Receipt ${selesai.isi.nomor}`)} /></div>
    {:else if !ada}
      <div class="kosong">
        <p class="kelompok">{t('Keranjang kosong', 'Cart is empty')}</p>
        <p>{t('Ketuk barang, atau langsung scan barcode.', 'Tap an item, or just scan a barcode.')}</p>
        {#if kasir.terakhir}
          <p class="angka">{t(`Terakhir ${rp(kasir.terakhir.isi.total)}, jam ${pukul(kasir.terakhir.waktu)}.`, `Last sale ${rp(kasir.terakhir.isi.total)} at ${pukul(kasir.terakhir.waktu)}.`)}</p>
        {/if}
      </div>
    {:else}
      {#each kasir.keranjang as k, i (k.kunci)}
        {const { barang, varian } = $derived(kasir.isi[i])}
        {const h = $derived(kasir.hitungan.baris[i])}
        {const terbuka = $derived(kasir.aktif === k.kunci && kasir.layar === 'jual')}
        {const timbang = $derived(barang.timbang && !k.satuan)}
        {const stok = $derived(sisaStok(barang, varian?.id))}
        <div class={['baris', { buka: terbuka }]} data-baris={k.kunci} in:geser={{ y: 10, duration: 180 }}>
          <button
            class="pokok"
            type="button"
            aria-expanded={terbuka}
            disabled={kasir.layar !== 'jual'}
            onclick={() => (kasir.aktif = terbuka ? null : k.kunci)}
          >
            <Cip {barang} sisi={46} />
            <span class="nama">
              <b>{h.nama}</b>
              <span class="ket angka">{keterangan(h, k, timbang)}</span>
              {#if k.pilihan.length}<span class="ket">{k.pilihan.join(', ')}</span>{/if}
              {#if k.catatan}<span class="ket">“{k.catatan}”</span>{/if}
              {#if k.seri}<span class="ket angka">{k.seri.join(', ')}</span>{/if}
              {#if !terbuka && petugasnya(k)}<span class="ket">{t(`Oleh ${data.namaPengguna(petugasnya(k)!)}`, `By ${data.namaPengguna(petugasnya(k)!)}`)}</span>{/if}
              {#if kasir.terkirim(k.kunci)}<span class="ket">{t('Sudah di dapur', 'Sent to kitchen')}</span>{/if}
              {#if stok !== null && perSku[h.sku] > stok}
                <span class="lewat">{stok > 0 ? t(`Stok tinggal ${denganSatuan(stok, barang.satuan)}`, `Only ${denganSatuan(stok, barang.satuan)} left`) : t('Stok tercatat habis', 'Shows out of stock')}</span>
              {/if}
            </span>
            <b class="angka">{rp(h.kotor - h.potongan)}</b>
          </button>
          {#if terbuka}
            <div class="kendali" in:geser={{ y: -8, duration: 160 }}>
              <span>
                <button type="button" class="bulat" aria-label={t(`Kurangi ${h.nama}`, `Decrease ${h.nama}`)} onclick={() => kasir.geser(k.kunci, -1)}><Ikon nama="minus" /></button>
                <button
                  type="button"
                  class="banyak"
                  aria-label={t(`${timbang ? 'Ubah berat' : 'Ubah jumlah'}, sekarang ${jumlah(k.jumlah)}`, `${timbang ? 'Change amount' : 'Change quantity'}, now ${jumlah(k.jumlah)}`)}
                  onclick={() => (kasir.lembar = timbang ? { jenis: 'timbang', id: k.id, varian: k.varian, kunci: k.kunci } : { jenis: 'baris', kunci: k.kunci })}
                >
                  {jumlah(k.jumlah)}{timbang ? ` ${barang.satuan}` : ''}
                </button>
                <button type="button" class="bulat" aria-label={t(`Tambah ${h.nama}`, `Increase ${h.nama}`)} onclick={() => kasir.geser(k.kunci, 1)}><Ikon nama="plus" /></button>
              </span>
              <span>
                {#if data.punya('potongan')}
                  <button type="button" class="kecil" onclick={() => (kasir.lembar = { jenis: 'potongan', kunci: k.kunci })}>{t('Diskon', 'Discount')}</button>
                {/if}
                <button type="button" class="kecil" onclick={() => (kasir.lembar = { jenis: 'baris', kunci: k.kunci })}>{t('Rincian', 'Edit')}</button>
                <button type="button" class="bulat polos" aria-label={t(`Hapus ${h.nama}`, `Remove ${h.nama}`)} onclick={() => kasir.hapus(k.kunci)}><Ikon nama="trash" /></button>
              </span>
              {#if data.punya('komisi')}
                <button type="button" class="kecil oleh" onclick={() => (kasir.lembar = { jenis: 'petugas', kunci: k.kunci })}>
                  <Ikon nama="user" ukuran={18} /> {petugasnya(k) ? data.namaPengguna(petugasnya(k)!) : t('Siapa yang mengerjakan?', 'Who did the work?')}
                </button>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  {#if hitungan.length && !selesai}
    <dl class="hitungan angka">
      {#each hitungan as [nama, nilai] (nama)}<div><dt>{nama}</dt><dd>{nilai}</dd></div>{/each}
    </dl>
  {/if}

  {#if kasir.berpesanan}
    <div class="pesanan">
      {#if selesai}
        <button type="button" class="simpan" onclick={() => kasir.tunda()}>{t('Transaksi baru', 'New sale')} <kbd>F6</kbd></button>
      {:else}
        <button type="button" class="milik" onclick={bukaPesanan}>
          <span class="potong">{p ? kasir.judul + tamu : data.punya('meja') ? t('Pilih meja', 'Choose table') : t('Jadikan titipan', 'Save as drop-off')}</span>
          <Ikon nama="caret-right" ukuran={16} />
        </button>
        {#if p && (p.dasar || !p.titip)}
          <button type="button" class="simpan" disabled={!kasir.berubah || kasir.sibuk || (!ada && !p.dasar)} onclick={() => kasir.tunda()}>
            {kasir.untukDapur ? t('Kirim ke dapur', 'Send to kitchen') : t('Simpan', 'Save')} <kbd>F6</kbd>
          </button>
        {/if}
      {/if}
    </div>
  {/if}

  <footer class="kaki">
    <button class="ringkas" type="button" disabled={lapang.current} aria-expanded={kasir.terbuka} onclick={ringkas}>
      <span class="label angka">
        <span class="potong">
          {#if selesai}{selesai.isi.bayar.some((b) => b.metode === 'kasbon') ? t('Masuk kasbon', 'On tab') : t('Lunas', 'Paid')}
          {:else if kasir.layar === 'bayar' && p}{kasir.judul}{p.sebagian ? t(', sebagian', ', partial') : ''}
          {:else if ada}{t(
            `${jumlah(kasir.banyak * 1000)} barang${kasir.hitungan.potonganStruk ? `, diskon ${rp(kasir.hitungan.potonganStruk)}` : ''}`,
            `${jumlah(kasir.banyak * 1000)} ${kasir.banyak === 1 ? 'item' : 'items'}${kasir.hitungan.potonganStruk ? `, ${rp(kasir.hitungan.potonganStruk)} off` : ''}`,
          )}
          {:else if kasir.ditahan.length}{t(`${kasir.ditahan.length} ditahan`, `${kasir.ditahan.length} held`)}
          {:else}Total{/if}
        </span>
        <span class="panah"><Ikon nama="caret-up" ukuran={14} /></span>
      </span>
      <span class="total" data-total>
        {#key total}<span class="nilai" in:geser={{ y: 14, duration: 180 }}><Pas teks={rp(total)} maks={0.2} /></span>{/key}
      </span>
    </button>
    <div class="uang">
      {#if kasir.layar === 'jual'}
        {#each cepat as n, i (n)}
          <button type="button" class="k-{i ? warnaUang(n) : 'kunyit'}" aria-label={t(`Bayar tunai ${rp(n)}`, `Pay cash ${rp(n)}`)} onclick={() => bayarCepat(n)}>
            <Pas teks={i ? angka(n) : t('Pas', 'Exact')} maks={0.38} />
          </button>
        {/each}
      {:else}
        {#each nasib as [nama, nilai] (nama)}
          <p class="angka"><span>{nama}</span><b>{nilai}</b></p>
        {/each}
      {/if}
    </div>
    <Tombol ragam="aksi" besar pintas="F9" nonaktif={!tombol.bisa} onklik={() => kasir.utama()}>{tombol.teks}</Tombol>
  </footer>
</aside>

<style>
  .lempeng {
    position: fixed;
    inset: auto 0 0;
    z-index: 20;
    display: flex;
    flex-direction: column;
    background: var(--lempeng);
    color: var(--lempeng-tinta);
    border-top: 1px solid var(--garis);
    --mati: var(--lempeng-naik);
    --mati-tinta: var(--lempeng-redup);
  }
  .atas,
  .ditahan,
  .isi,
  .hitungan {
    display: none;
  }
  .tirai {
    position: fixed;
    inset: 0;
    z-index: 19;
    background: var(--tirai);
  }
  .terbuka {
    max-height: calc(100% - 44px);
    border-radius: 16px 16px 0 0;
    animation: buka var(--lambat) var(--lengkung);
  }
  @keyframes buka {
    from {
      transform: translateY(50%);
    }
  }
  .terbuka .atas,
  .terbuka .ditahan,
  .terbuka .isi {
    display: flex;
  }
  .terbuka .hitungan {
    display: grid;
  }

  .atas {
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    min-height: 56px;
    padding: 6px 10px 6px var(--j3);
    border-bottom: 1px solid var(--lempeng-garis);
    flex: none;
  }
  .atas p {
    margin-right: auto;
    padding-left: 6px;
    color: var(--lempeng-redup);
  }
  .atas button {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 9px;
    border-radius: var(--sudut);
    font-weight: 600;
    white-space: nowrap;
  }
  @media (hover: hover) {
    .atas button:hover:not(:disabled) {
      background: var(--lempeng-naik);
    }
  }
  .atas button:disabled {
    color: var(--lempeng-redup);
    opacity: 0.6;
  }
  .atas .pelanggan {
    margin-right: auto;
    min-width: 0;
  }
  kbd {
    display: none;
    font: 600 var(--h-catatan) / 1 var(--teks);
    color: var(--lempeng-redup);
  }

  .ditahan {
    align-items: center;
    gap: 9px;
    min-height: 44px;
    margin: 0 var(--j3);
    padding: 0 12px;
    background: var(--lempeng-naik);
    border-radius: var(--sudut);
    font-weight: 600;
    flex: none;
  }
  .ditahan span {
    flex: 1;
  }

  /* Baris terbaru selalu tepat di atas total: daftar menumpuk dari bawah. */
  .isi {
    flex: 0 1 auto;
    min-height: 0;
    flex-direction: column;
    padding: var(--j3) var(--j3) 0;
    scrollbar-color: var(--lempeng-garis) transparent;
  }
  .isi > :first-child {
    margin-top: auto;
  }
  .kosong {
    display: grid;
    gap: 4px;
    padding: 0 8px 18px;
    color: var(--lempeng-redup);
  }
  .kosong .kelompok {
    color: var(--lempeng-tinta);
  }
  .struk {
    padding: 0 6px 18px;
    margin-bottom: auto;
  }
  .isi > .struk {
    margin-top: 0;
  }

  .baris {
    border-radius: 10px;
    flex: none;
  }
  .buka {
    background: var(--lempeng-naik);
  }
  .pokok {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    width: 100%;
    min-height: 64px;
    padding: 8px 10px 8px 8px;
  }
  .nama {
    display: grid;
    line-height: 1.32;
    overflow-wrap: anywhere;
  }
  .pokok b {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.25;
  }
  .ket {
    font-size: var(--h-catatan);
    color: var(--lempeng-redup);
  }
  .lewat {
    font-size: var(--h-catatan);
    font-weight: 600;
    color: var(--bahaya-lempeng);
  }
  .kendali,
  .kendali > span {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .kendali {
    justify-content: space-between;
    padding: 0 8px 8px;
  }
  .kendali > span {
    flex-wrap: nowrap;
  }
  .bulat {
    display: grid;
    place-items: center;
    width: 48px;
    height: 44px;
    border-radius: var(--sudut);
    background: var(--kertas);
    border: 1px solid var(--lempeng-garis);
  }
  .bulat:active {
    background: var(--aksi);
    color: var(--aksi-tinta);
  }
  .polos {
    background: none;
    width: 44px;
  }
  .banyak {
    min-width: 58px;
    min-height: 44px;
    padding: 0 6px;
    border-radius: var(--sudut);
    font: 780 1.3125rem / 1 var(--lebar);
    font-stretch: 90%;
    text-align: center;
    white-space: nowrap;
  }
  .kecil {
    min-height: 44px;
    padding: 0 9px;
    border-radius: var(--sudut);
    font-weight: 600;
  }
  @media (hover: hover) {
    .banyak:hover,
    .kecil:hover {
      background: var(--lempeng-garis);
    }
  }

  .hitungan {
    gap: 3px;
    margin: var(--j2) var(--tepi) 0;
    padding-top: var(--j2);
    border-top: 1px solid var(--lempeng-garis);
    color: var(--lempeng-redup);
    flex: none;
  }
  .hitungan div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .hitungan dd {
    color: var(--lempeng-tinta);
    font-weight: 550;
  }

  .kendali > .oleh {
    display: flex;
    align-items: center;
    gap: 7px;
    flex: 1 1 100%;
  }

  /* Tingginya ikut dihitung di Jualan. */
  .pesanan {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    height: 52px;
    margin: 0 var(--j3);
    border-bottom: 1px solid var(--lempeng-garis);
    flex: none;
  }
  .pesanan button {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 9px;
    border-radius: var(--sudut);
    font-weight: 600;
    white-space: nowrap;
  }
  .milik {
    min-width: 0;
    font-size: var(--h-nama);
  }
  .milik :global(svg) {
    flex: none;
  }
  .simpan {
    margin-left: auto;
    background: var(--lempeng-garis);
  }
  .pesanan .simpan {
    padding: 0 14px;
  }
  .simpan:disabled {
    background: none;
    color: var(--lempeng-redup);
  }

  .kaki {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 138px;
    align-items: center;
    gap: var(--j4);
    height: var(--kaki);
    padding: 0 var(--tepi) env(safe-area-inset-bottom);
    border-top: 1px solid var(--lempeng-garis);
    flex: none;
  }
  .uang {
    display: none;
  }
  .kaki :global(.besar) {
    padding: 0 8px;
    line-height: 1.05;
    font-size: 1.125rem;
    font-stretch: 100%;
    text-align: center;
    white-space: normal;
  }
  .ringkas {
    display: block;
    min-width: 0;
    min-height: 44px;
  }
  .label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: var(--h-catatan);
    color: var(--lempeng-redup);
    white-space: nowrap;
  }
  .panah {
    flex: none;
    transition: transform var(--sedang);
  }
  .terbuka .panah {
    transform: rotate(180deg);
  }
  .total,
  .nilai {
    display: block;
  }

  .lempeng :focus-visible {
    outline-color: var(--aksi);
  }

  @media (min-width: 760px) {
    .lempeng,
    .terbuka {
      position: relative;
      inset: auto;
      height: 100%;
      min-height: 0;
      max-height: none;
      border-top: 0;
      border-left: 1px solid var(--garis);
      border-radius: 0;
      animation: none;
    }
    .tirai {
      display: none;
    }
    .atas,
    .ditahan,
    .isi {
      display: flex;
    }
    .atas {
      min-height: 64px;
    }
    .isi {
      flex: 1;
    }
    .hitungan,
    .terbuka .hitungan {
      display: grid;
      margin-inline: 18px;
    }
    .pesanan {
      height: 60px;
      margin: var(--j2) 9px 0;
      border-block: 1px solid var(--lempeng-garis);
    }
    .kaki {
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
      height: auto;
      padding: 14px 18px 18px;
    }
    .uang {
      display: flex;
      gap: var(--sela);
      height: 56px;
      border-radius: var(--sudut);
      overflow: hidden;
    }
    .uang button {
      flex: 1;
      min-width: 0;
      display: grid;
      align-content: center;
      padding: 0 10px;
      background: var(--b);
      color: var(--t);
    }
    .uang button:active {
      opacity: 0.8;
    }
    .uang button:focus-visible {
      outline-offset: -4px;
      outline-color: var(--t);
    }
    .uang p {
      flex: 1;
      display: grid;
      align-content: center;
      line-height: 1.3;
      color: var(--lempeng-redup);
      font-size: var(--h-catatan);
    }
    .uang b {
      font-size: var(--h-nama);
      font-weight: 600;
      color: var(--lempeng-tinta);
    }
    .kaki :global(.besar) {
      white-space: nowrap;
      font-size: 1.3125rem;
      font-stretch: 108%;
    }
    .label {
      font-size: var(--h-isi);
    }
    .panah {
      display: none;
    }
  }
  @media (min-width: 1100px) {
    .atas {
      min-height: 72px;
      padding: 8px 14px;
    }
    .isi {
      padding-inline: 16px;
    }
    .ditahan,
    .pesanan {
      margin-inline: 16px;
    }
    .hitungan,
    .terbuka .hitungan {
      margin-inline: 24px;
    }
    .kaki {
      padding: 14px 24px 24px;
    }
    .uang {
      height: 62px;
    }
    .kaki :global(.besar) {
      font-size: 1.5625rem;
    }
  }
  @media (hover: hover) and (min-width: 1100px) {
    kbd {
      display: inline;
    }
  }
</style>
