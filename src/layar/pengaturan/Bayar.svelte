<script lang="ts">
  import { untrack } from 'svelte'
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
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
    qris: 'Pembeli memindai kode, nominalnya sudah terisi',
    transfer: 'Nomor rekeningmu tampil di layar bayar',
    kartu: 'Lewat mesin EDC milik bank',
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
      if (!kode) salahQris = 'Kode di gambar ini tidak terbaca. Potong gambarnya sampai tinggal kodenya, atau foto lagi dari depan dengan terang.'
      else if (!pakaiQris(kode)) salahQris = 'Kode ini bukan QRIS. Pakai gambar QRIS dari aplikasi bank atau dompet digitalmu.'
    } catch {
      salahQris = 'Gambar ini tidak bisa dibuka. Pakai foto JPG atau PNG.'
    } finally {
      membaca = false
    }
  }
  function tempel(isian: string) {
    teks = isian
    salahQris = !isian.trim() || pakaiQris(isian) ? '' : 'Teksnya belum utuh. Salin seluruhnya, dari 000201 sampai akhir.'
  }

  async function simpan() {
    const metode = isi.cara.filter((c) => c.nyala).map((c) => c.id)
    if (!metode.length) throw new Error('Nyalakan paling sedikit satu cara bayar.')
    isi.rekening = isi.rekening.trim()
    await aturSetelan({ metode, qris: isi.qris, rekening: isi.rekening })
  }
</script>

<Isi bagian="bayar" {isi} {asal} {simpan}>
  <section>
    <p class="redup">Yang paling atas langsung terpilih saat membayar.</p>
    <ul>
      {#each isi.cara as c, i (c.id)}
        <li>
          <button type="button" class="naik" disabled={!i} aria-label="Naikkan {NAMA_METODE[c.id]}" onclick={() => naik(i)}><Ikon nama="arrow-up" ukuran={18} /></button>
          <Sakelar nama={NAMA_METODE[c.id]} ket={KET[c.id]} nyala={c.nyala} onubah={(n) => (c.nyala = n)} />
        </li>
      {/each}
    </ul>
    {#if data.punya('kasbon')}<p class="redup catatan">Kasbon selalu paling akhir. Mematikannya lewat Cara jualan.</p>{/if}
  </section>

  {#if nyala('qris')}
    <section>
      <h3>QRIS toko</h3>
      {#if toko !== null}
        <div class="qris">
          <div class="kode"><Qris isi={qrisBernominal(isi.qris, 25_000)} /></div>
          <div>
            <p class="redup catatan">Nama di QRIS</p>
            <p class="nama">{toko || 'Tanpa nama'}</p>
            <p class="redup catatan">Contoh untuk Rp25.000. Coba pindai: nama dan nominalnya harus muncul.</p>
          </div>
        </div>
      {:else}
        <p class="redup">Unggah foto atau tangkapan layar QRIS tokomu. Saat dipakai membayar, nominalnya diisikan otomatis.</p>
      {/if}
      <div class="tombol">
        <label class={{ sibuk: membaca }}>
          <Ikon nama="image" />
          {membaca ? 'Membaca kode' : toko === null ? 'Unggah gambar' : 'Ganti gambar'}
          <input type="file" accept="image/*" disabled={membaca} onchange={unggah} />
        </label>
        {#if toko !== null}<Tombol ragam="bahaya" onklik={() => (isi.qris = '')}>Hapus QRIS</Tombol>
        {:else if teks === null}<Tombol ragam="polos" onklik={() => (teks = '')}>Tempel teksnya</Tombol>{/if}
      </div>
      {#if teks !== null}
        <Isian label="Teks QRIS" bind:nilai={() => teks ?? '', (t) => tempel(String(t ?? ''))} baris={3} contoh="000201..." salah={salahQris} fokus />
      {:else if salahQris}
        <p class="salah" role="alert">{salahQris}</p>
      {/if}
    </section>
  {/if}

  {#if nyala('transfer')}
    <Isian label="Rekening untuk transfer" bind:nilai={isi.rekening} baris={2} maks={160} contoh="BCA 123 456 7890 atas nama Sri Rahayu" ket="Tampil di layar bayar, dan ikut di pesan tagihan kasbon." />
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
