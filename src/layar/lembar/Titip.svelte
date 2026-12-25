<script lang="ts">
  import { printer, simpanPelanggan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir, NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { cetakNota } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import { geserTanggal, pukul, tanggal } from '../../inti/jam.ts'
  import type { Metode, Pelanggan } from '../../inti/jenis.ts'
  import { rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { Kerja } from './kerja.svelte.ts'

  /** Barang yang dititipkan untuk dikerjakan: milik siapa, kapan selesai, dan uang mukanya. */
  const kerja = new Kerja()
  const p = kasir.pesanan
  const tersimpan = !!p?.dasar
  const hariIni = tanggal(Date.now())

  let id = $state(kasir.idPelanggan)
  const terpilih = $derived(data.pelanggannya(id))
  let nama = $state(kasir.pelanggan?.nama ?? p?.nama ?? '')
  let telepon = $state(p?.telepon ?? kasir.pelanggan?.telepon ?? '')
  let ingat = $state(true)
  let catatan = $state(p?.catatan ?? '')

  const awal = p?.janji ? tanggal(p.janji) : ''
  const DEKAT = [0, 1, 2, 3].map((n) => geserTanggal(hariIni, n))
  let tgl = $state(awal)
  let lain = $state(!!awal && !DEKAT.includes(awal))
  let jam = $state(p?.janji ? pukul(p.janji).replace('.', ':') : '17:00')
  const janji = $derived(tgl ? new Date(`${tgl}T${jam || '17:00'}`).getTime() : undefined)

  let dp = $state<number>()
  let metode = $state<Metode>(data.setelan.metode[0] ?? 'tunai')
  const lebih = $derived((dp ?? 0) > kasir.total)

  /** Pelanggan lama cukup diketik beberapa huruf. */
  const cocok = $derived.by(() => {
    const kata = nama.trim().toLowerCase()
    if (id || kata.length < 2) return []
    return data.pelanggan.filter((c) => !c.nonaktif && c.nama.toLowerCase().includes(kata)).slice(0, 4)
  })
  function pakai(c: Pelanggan) {
    id = c.id
    nama = c.nama
    telepon = c.telepon ?? telepon
  }

  const tutup = () => (kasir.lembar = null)
  const berpelanggan = data.punya('pelanggan') || data.punya('kasbon') || data.punya('member')
  /** false kalau isiannya belum lengkap. */
  async function terapkan() {
    if (!id && berpelanggan && ingat && nama.trim() && telepon.trim()) id = await simpanPelanggan(null, { nama: nama.trim(), telepon: telepon.trim() })
    kasir.idPelanggan = id
    kasir.aturPesanan({
      titip: true,
      nama: id ? undefined : nama.trim() || undefined,
      telepon: telepon.trim() && telepon.trim() !== data.pelanggannya(id)?.telepon ? telepon.trim() : undefined,
      janji,
      catatan: catatan.trim() || undefined,
    })
  }
  const simpan = () =>
    void kerja.jalankan(async () => {
      if (!nama.trim() || lebih) return
      await terapkan()
      const jadi = await kasir.simpanPesanan(dp ? { metode, nilai: dp } : undefined)
      if (!jadi || tersimpan) return
      const cetak = () => void cetakNota(jadi).catch((e) => kasir.kabari(pesanSalah(e)))
      if (printer().otomatis) cetak()
      else kasir.kabari(t(`Titipan ${jadi.nomor} disimpan`, `Drop-off ${jadi.nomor} saved`), cetak, t('Cetak nota', 'Print invoice'))
    })
  const lunasi = () =>
    void kerja.jalankan(async () => {
      if (!nama.trim()) return
      await terapkan()
      kasir.bukaBayar()
    })
</script>

<Lembar judul={tersimpan ? t('Ubah data titipan', 'Edit drop-off details') : t('Titipan', 'Drop-off')} {tutup}>
  <div class="isi">
    <div class="siapa">
      <Isian
        label={t('Atas nama', 'Name')} maks={60} fokus={!nama}
        bind:nilai={() => nama, (n) => ((nama = n), terpilih && n !== terpilih.nama && (id = undefined))}
        ket={terpilih ? t('Pelanggan tetap', 'Regular customer') : undefined}
      />
      {#if cocok.length}
        <ul>
          {#each cocok as c (c.id)}
            <li><button type="button" onclick={() => pakai(c)}><b class="potong">{c.nama}</b><span class="redup angka">{c.telepon ?? ''}</span></button></li>
          {/each}
        </ul>
      {/if}
    </div>
    <Isian label={t('Nomor WhatsApp', 'WhatsApp number')} jenis="telepon" bind:nilai={telepon} ket={t('Buat kasih kabar kalau sudah selesai.', "To tell them when it's done.")} maks={20} />
    {#if berpelanggan && !id && nama.trim() && telepon.trim()}
      <Sakelar nama={t('Simpan sebagai pelanggan', 'Save as customer')} ket={t('Lain kali cukup ketik namanya', 'Next time, just type their name')} nyala={ingat} onubah={(n) => (ingat = n)} />
    {/if}

    <section>
      <h3>{t('Dijanjikan selesai', 'Due date')}</h3>
      <Segmen
        label={t('Hari selesai', 'Due day')}
        kolom={3}
        pilihan={[...[t('Hari ini', 'Today'), t('Besok', 'Tomorrow'), t('Lusa', 'In 2 days'), t('3 hari lagi', 'In 3 days')].map((teks, i) => ({ id: DEKAT[i], teks })), { id: 'lain', teks: t('Tanggal lain', 'Other date') }, { id: '', teks: t('Belum tahu', 'Not sure') }]}
        terpilih={lain ? 'lain' : tgl}
        onpilih={(h) => ((lain = h === 'lain'), (tgl = lain ? geserTanggal(hariIni, 4) : h))}
      />
      {#if tgl}
        <div class="berdua">
          {#if lain}<Isian label={t('Tanggal', 'Date')} jenis="tanggal" bind:nilai={tgl} />{/if}
          <Isian label={t('Jam', 'Time')} jenis="jam" bind:nilai={jam} />
        </div>
      {/if}
    </section>

    <Isian label={t('Catatan', 'Notes')} bind:nilai={catatan} maks={200} baris={2} contoh={t('Kemeja putih dipisah', 'Wash white shirts separately')} />

    {#if !tersimpan}
      <section>
        <Isian
          label={t('Uang muka', 'Deposit')}
          jenis="uang"
          bind:nilai={dp}
          contoh={t('Boleh kosong', 'Optional')}
          salah={lebih ? t(`Lebih dari totalnya, ${rp(kasir.total)}`, `More than the total, ${rp(kasir.total)}`) : undefined}
        />
        {#if dp && data.setelan.metode.length > 1}
          <Segmen label={t('Cara bayar uang muka', 'Deposit payment method')} pilihan={data.setelan.metode.map((m) => ({ id: m, teks: NAMA_METODE[m] }))} terpilih={metode} onpilih={(m) => (metode = m)} />
        {/if}
      </section>
    {/if}
  </div>
  {#snippet kaki()}
    {#if !tersimpan && kasir.keranjang.length && !dp}<Tombol besar nonaktif={!nama.trim() || kerja.sibuk} onklik={lunasi}>{t('Bayar sekarang', 'Pay now')}</Tombol>{/if}
    <Tombol ragam="aksi" besar nonaktif={!nama.trim() || lebih || kerja.sibuk || (!tersimpan && !kasir.keranjang.length)} onklik={simpan}>
      {!nama.trim() ? t('Isi namanya', 'Enter a name') : dp ? t(`Terima ${rp(dp)} dan simpan`, `Take ${rp(dp)} and save`) : t('Simpan titipan', 'Save drop-off')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  .isi,
  section {
    display: grid;
    gap: var(--j4);
  }
  section {
    gap: 10px;
  }
  h3 {
    font-size: var(--h-nama);
    font-weight: 650;
  }
  ul {
    display: grid;
    gap: var(--sela);
    margin-top: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 48px;
    padding: 0 16px;
    background: var(--kertas);
  }
  li b {
    font-weight: 600;
  }
  .berdua {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 10px;
  }
</style>
