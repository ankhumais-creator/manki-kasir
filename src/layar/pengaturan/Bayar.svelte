<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Metode } from '../../inti/jenis.ts'
  import { periksaQris, qrisBernominal } from '../../inti/qris.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Qris from '../../komponen/Qris.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { bacaGambar } from '../../perangkat/kamera.ts'
  import Isi from './Isi.svelte'

  let { awal }: { awal?: typeof asal } = $props()

  const SEMUA: Metode[] = ['tunai', 'qris', 'transfer', 'kartu']
  const KET: Partial<Record<Metode, string>> = {
    qris: t('Pembeli scan kode, nominalnya sudah terisi', 'Customer scans with the amount already filled in'),
    transfer: t('Nomor rekeningmu tampil di layar bayar', 'Your account number shows on the payment screen'),
    kartu: t('Lewat mesin EDC milik bank', "On your bank's card machine"),
  }

  /** Yang menyala di atas menurut urutannya, sisanya menyusul. */
  const asal = $derived.by(() => {
    const { metode, qris, rekening } = data.setelan
    return { cara: [...metode, ...SEMUA.filter((m) => !metode.includes(m))].map((id) => ({ id, nyala: metode.includes(id) })), qris, rekening }
  })
  let isi = $state(untrack(() => awal ?? structuredClone(asal)))

  const nyala = (id: Metode) => isi.cara.some((c) => c.id === id && c.nyala)
  function naik(i: number) {
    ;[isi.cara[i - 1], isi.cara[i]] = [isi.cara[i], isi.cara[i - 1]]
  }

  // ---------- QRIS ----------

  const toko = $derived(isi.qris ? periksaQris(isi.qris) : null)
  let membaca = $state(false)
  let salahQris = $state('')
  /** Isian teks QRIS, untuk yang menerima kodenya sebagai tulisan. */
  let teks = $state<string | null>(null)

  function pakaiQris(kode: string): boolean {
    const bersih = kode.trim()
    if (periksaQris(bersih) === null) return false
    isi.qris = bersih
    teks = null
    salahQris = ''
    return true
  }
  async function unggah(e: Event & { currentTarget: HTMLInputElement }) {
    const berkas = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!berkas) return
    membaca = true
    salahQris = ''
    try {
      const kode = await bacaGambar(berkas)
      if (!kode) salahQris = t('Kode di gambar ini nggak terbaca. Potong gambarnya sampai tinggal kodenya, atau foto lagi dari depan di tempat terang.', "Can't read the code in this image. Crop it to just the code, or retake it straight on in good light.")
      else if (!pakaiQris(kode)) salahQris = t('Kode ini bukan QRIS. Pakai gambar QRIS dari aplikasi bank atau dompet digitalmu.', "This code isn't QRIS. Use the QRIS image from your bank or e-wallet app.")
    } catch {
      salahQris = t('Gambar ini nggak bisa dibuka. Pakai foto JPG atau PNG.', "Can't open this image. Use a JPG or PNG photo.")
    } finally {
      membaca = false
    }
  }
  function tempel(isian: string) {
    teks = isian
    salahQris = !isian.trim() || pakaiQris(isian) ? '' : t('Teksnya belum utuh. Salin seluruhnya, dari 000201 sampai akhir.', "The text isn't complete. Copy all of it, from 000201 to the end.")
  }

  async function simpan() {
    const metode = isi.cara.filter((c) => c.nyala).map((c) => c.id)
    if (!metode.length) throw new Error(t('Nyalakan minimal satu cara bayar.', 'Turn on at least one payment method.'))
    isi.rekening = isi.rekening.trim()
    await aturSetelan({ metode, qris: isi.qris, rekening: isi.rekening })
  }
</script>

<Isi bagian="bayar" {isi} {asal} {simpan}>
  <section>
    <p class="redup">{t('Yang paling atas langsung terpilih saat bayar.', 'The top one is preselected at checkout.')}</p>
    <ul>
      {#each isi.cara as c, i (c.id)}
        <li>
          <button type="button" class="naik" disabled={!i} aria-label={t(`Naikkan ${NAMA_METODE[c.id]}`, `Move ${NAMA_METODE[c.id]} up`)} onclick={() => naik(i)}><Ikon nama="arrow-up" ukuran={18} /></button>
          <Sakelar nama={NAMA_METODE[c.id]} ket={KET[c.id]} nyala={c.nyala} onubah={(n) => (c.nyala = n)} />
        </li>
      {/each}
    </ul>
    {#if data.punya('kasbon')}<p class="redup catatan">{t('Kasbon selalu paling akhir. Bisa dimatikan lewat Cara jualan.', 'Tab is always last. Turn it off under How you sell.')}</p>{/if}
  </section>

  {#if nyala('qris')}
    <section>
      <h3>{t('QRIS toko', 'Shop QRIS')}</h3>
      {#if toko !== null}
        <div class="qris">
          <div class="kode"><Qris isi={qrisBernominal(isi.qris, 25_000)} /></div>
          <div>
            <p class="redup catatan">{t('Nama di QRIS', 'Name on QRIS')}</p>
            <p class="nama">{toko || t('Tanpa nama', 'No name')}</p>
            <p class="redup catatan">{t('Contoh buat Rp25.000. Coba scan: nama dan nominalnya harus muncul.', 'Sample for Rp25.000. Try scanning it: the name and amount should show.')}</p>
          </div>
        </div>
      {:else}
        <p class="redup">{t('Unggah foto atau tangkapan layar QRIS tokomu. Saat dipakai bayar, nominalnya otomatis terisi.', "Upload a photo or screenshot of your shop's QRIS. At checkout, the amount is filled in for you.")}</p>
      {/if}
      <div class="tombol">
        <label class={{ sibuk: membaca }}>
          <Ikon nama="image" />
          {membaca ? t('Membaca kode', 'Reading code') : toko === null ? t('Unggah gambar', 'Upload image') : t('Ganti gambar', 'Change image')}
          <input type="file" accept="image/*" disabled={membaca} onchange={unggah} />
        </label>
        {#if toko !== null}<Tombol ragam="bahaya" onklik={() => (isi.qris = '')}>{t('Hapus QRIS', 'Remove QRIS')}</Tombol>
        {:else if teks === null}<Tombol ragam="polos" onklik={() => (teks = '')}>{t('Tempel teksnya', 'Paste the text')}</Tombol>{/if}
      </div>
      {#if teks !== null}
        <Isian label={t('Teks QRIS', 'QRIS text')} bind:nilai={() => teks ?? '', (v) => tempel(String(v ?? ''))} baris={3} contoh="000201..." salah={salahQris} fokus />
      {:else if salahQris}
        <p class="salah" role="alert">{salahQris}</p>
      {/if}
    </section>
  {/if}

  {#if nyala('transfer')}
    <Isian label={t('Rekening buat transfer', 'Account for transfers')} bind:nilai={isi.rekening} baris={2} maks={160} contoh={t('BCA 123 456 7890 atas nama Sri Rahayu', 'BCA 123 456 7890, Sri Rahayu')} ket={t('Tampil di layar bayar, dan ikut di pesan tagihan kasbon.', 'Shown on the payment screen and in tab reminder messages.')} />
  {/if}
</Isi>

<style>
  section {
    display: grid;
    gap: 10px;
  }
  h3 {
    font-weight: 600;
  }
  li {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    align-items: center;
    gap: 6px;
    border-top: 1px solid var(--garis);
  }
  .naik {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-left: -12px;
    color: var(--tinta-redup);
  }
  .naik:disabled {
    opacity: 0;
  }
  .qris {
    display: grid;
    grid-template-columns: 132px minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }
  /* Kode selalu di atas putih, juga di tampilan gelap, supaya terbaca kamera. */
  .kode {
    padding: 12px;
    background: #fff;
    border-radius: var(--sudut);
  }
  .nama {
    margin-bottom: 8px;
    font-size: var(--h-nama);
    font-weight: 650;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .tombol {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  label {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    padding: 0 16px;
    background: var(--kertas);
    border-radius: var(--sudut);
    font-weight: 600;
    cursor: pointer;
  }
  label:focus-within {
    outline: 3px solid var(--fokus);
    outline-offset: 2px;
  }
  .sibuk {
    color: var(--mati-tinta);
    background: var(--mati);
  }
  input[type='file'] {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
  .salah {
    color: var(--bahaya);
    font-weight: 600;
  }
</style>
