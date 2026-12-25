<script lang="ts">
  import '../komponen/ikon-kelola.ts'
  import { data } from '../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir } from '../aplikasi/kasir.svelte.ts'
  import { tahanMundur } from '../aplikasi/kembali.ts'
  import {
    aturTahap, cariPesanan, cetakNota, hitungPesanan, kabariSiap, ketBayar, kirimNota, pesananLama, semuaTitipan, sisaTagihan, teleponPesanan,
  } from '../aplikasi/usaha.ts'
  import { t } from '../inti/bahasa.ts'
  import type { Pesanan } from '../inti/jenis.ts'
  import { tanggal, tulisTanggal } from '../inti/jam.ts'
  import { belumDibayar, siapDiambil, tahapBerikut, tahapnya } from '../inti/pesanan.ts'
  import { jumlah, rp } from '../inti/uang.ts'
  import Cari from '../komponen/Cari.svelte'
  import DuaBidang from '../komponen/DuaBidang.svelte'
  import Kepala from '../komponen/Kepala.svelte'
  import Kosong from '../komponen/Kosong.svelte'
  import Tombol from '../komponen/Tombol.svelte'
  import { Kerja } from './lembar/kerja.svelte.ts'
  import Batalkan from './pesanan/Batalkan.svelte'
  import { tulisJanji } from './pesanan/janji.ts'
  import Rinci from './pesanan/Rinci.svelte'
  import Tindakan from './pesanan/Tindakan.svelte'
  import UangMuka from './pesanan/UangMuka.svelte'

  const kerja = new Kerja()
  let cari = $state('')
  let dibuka = $state('')
  let dalam = $state<'' | 'dp' | 'batal'>('')
  let lama = $state(false)
  /** Pesanan yang sudah selesai: hasil pencarian nomor, atau yang terakhir diambil. */
  let selesai = $state.raw<Pesanan[]>([])

  const tahap = $derived(data.setelan.tahap)
  const kata = $derived(cari.trim().toLowerCase())
  const semua = $derived(semuaTitipan())
  const cocok = $derived(
    !kata ? semua
    : semua.filter((p) => [judulPesanan(p), p.nomor, teleponPesanan(p), p.catatan].some((t) => t?.toLowerCase().includes(kata))),
  )
  const kolom = $derived(tahap.slice(0, -1).map((t) => ({ t, isi: cocok.filter((p) => tahapnya(p, tahap).id === t.id) })))

  $effect(() => {
    void data.denyut
    let basi = false
    const nomor = cari.trim()
    if (lama) void pesananLama().then((d) => !basi && (selesai = d.filter((p) => p.tahap)))
    else if (/\d{2,}/.test(nomor)) void cariPesanan(nomor).then((d) => !basi && (selesai = d.filter((p) => p.tahap && p.selesai)))
    else selesai = []
    return () => (basi = true)
  })

  const p = $derived(data.pesanan.get(dibuka) ?? selesai.find((x) => x.id === dibuka))
  const sisa = $derived(p ? sisaTagihan(p) : 0)
  const berikut = $derived(p && !p.selesai ? tahapBerikut(p, tahap) : undefined)
  const siap = $derived(!!p && !p.selesai && siapDiambil(p, tahap))
  const tutup = () => (dibuka = '')
  $effect(() => {
    if (dibuka) return tahanMundur(() => (tutup(), true))
  })

  /** Tombol besarnya selalu langkah berikutnya, dari diterima sampai diserahkan. */
  const utama = $derived.by((): { teks: string; onklik: () => void } | null => {
    if (!p || p.selesai || !berikut) return null
    if (siap && belumDibayar(p).length)
      return { teks: sisa ? t(`Terima ${rp(sisa)}`, `Take ${rp(sisa)}`) : t('Serahkan', 'Hand over'), onklik: () => void kasir.bukaPesanan(p.id).then(() => kasir.bukaBayar()) }
    return { teks: siap ? t('Serahkan', 'Hand over') : t(`Tandai ${berikut.nama.toLowerCase()}`, `Mark as ${berikut.nama.toLowerCase()}`), onklik: () => maju(p, berikut.id) }
  })
  const maju = (p: Pesanan, id: string) => {
    const semula = tahapnya(p, tahap).id
    void kerja.jalankan(async () => {
      await aturTahap(p, id)
      const kini = data.pesanan.get(p.id)
      if (!kini) tutup()
      const balik = kini ? () => void kerja.jalankan(() => aturTahap(kini, semula)) : undefined
      kasir.kabari(kini ? `${judulPesanan(p)}: ${tahap.find((t) => t.id === id)?.nama}` : t(`${judulPesanan(p)} sudah diserahkan`, `${judulPesanan(p)} handed over`), balik)
    })
  }

  const isinya = (p: Pesanan) => hitungPesanan(p, true).baris.map((b) => `${jumlah(b.jumlah)} ${b.nama}`).join(', ')
</script>

{#snippet kartu(p: Pesanan)}
  {const j = $derived(p.janji && !p.selesai ? tulisJanji(p.janji, data.waktu) : null)}
  <button type="button" class={['kartu', { pilih: p.id === dibuka }]} aria-pressed={p.id === dibuka} onclick={() => (dibuka = p.id)}>
    <span class="atas"><b class="potong">{judulPesanan(p)}</b><span class="redup angka">{p.nomor}</span></span>
    <span class="barang">{isinya(p)}</span>
    <span class="bawah angka">
      {#if p.selesai}<span class="redup">{p.batal ? t('Dibatalkan', 'Canceled') : t(`Diambil ${tulisTanggal(tanggal(p.selesai))}`, `Picked up ${tulisTanggal(tanggal(p.selesai))}`)}</span>
      {:else}
        <span class={{ lewat: j?.lewat }}>{j ? j.teks : t('tanpa janji', 'no due date')}</span>
        <span class={belumDibayar(p).length ? 'redup' : 'lunas'}>{ketBayar(p)}</span>
      {/if}
    </span>
  </button>
{/snippet}

<DuaBidang judul={p ? judulPesanan(p) : t('Pesanan', 'Order')} terbuka={!!p} {tutup}>
  {#snippet kiri()}
    <Kepala />
    <div class="alat">
      <Cari bind:nilai={cari} label={t('Nama, telepon, atau nomor nota', 'Name, phone, or invoice no.')} />
      <Tombol onklik={() => (lama = !lama)}>{lama ? t('Yang berjalan', 'Active') : t('Sudah diambil', 'Picked up')}</Tombol>
    </div>
    <div class="papan gulir">
      {#if lama}
        <div class="lama">{#each selesai as x (x.id)}{@render kartu(x)}{:else}<Kosong judul={t('Belum ada yang diambil', 'Nothing picked up yet')} />{/each}</div>
      {:else if !semua.length && !selesai.length}
        <Kosong
          judul={t('Nggak ada titipan yang berjalan', 'No active drop-offs')}
          ket={t('Pilih jasanya di Jual, lalu ketuk Jadikan titipan. Nama, janji selesai, dan uang mukanya tercatat di sini.', 'Pick the service in Sell, then tap Save as drop-off. Name, due date, and deposit show here.')}
        >
          <Tombol onklik={() => kasir.pindah('jual')}>{t('Terima titipan', 'Take a drop-off')}</Tombol>
        </Kosong>
      {:else}
        <div class="kolom" style:--banyak={kolom.length}>
          {#each kolom as { t, isi } (t.id)}
            <section class={{ kosong: !isi.length }}>
              <h2>{t.nama} <span class="redup angka">{isi.length}</span></h2>
              <div class="tumpuk">{#each isi as x (x.id)}{@render kartu(x)}{/each}</div>
            </section>
          {/each}
        </div>
        {#if selesai.length}<h2>{t('Sudah selesai', 'Done')}</h2><div class="lama">{#each selesai as x (x.id)}{@render kartu(x)}{/each}</div>{/if}
      {/if}
    </div>
  {/snippet}

  {#snippet panel()}
    {#if p}
      {#key p.id}<Rinci {p} />{/key}
      <div class="tindakan">
        <Tindakan
          sibuk={kerja.sibuk}
          isi={[
            siap && { ikon: 'whatsapp-logo', nama: t('Kabari sudah siap', "Tell them it's ready"), ket: teleponPesanan(p) ?? t('Nomornya belum diisi', 'No number yet'), onklik: () => void kerja.jalankan(async () => kabariSiap(p)) },
            { ikon: 'printer', nama: t('Cetak nota', 'Print invoice'), onklik: () => void kerja.jalankan(() => cetakNota(p)) },
            { ikon: 'receipt', nama: t('Kirim nota lewat WhatsApp', 'Send invoice on WhatsApp'), onklik: () => void kerja.jalankan(async () => kirimNota(p)) },
            !p.selesai && belumDibayar(p).length > 0 && { ikon: 'hand-coins', nama: t('Tambah uang muka', 'Add deposit'), onklik: () => (dalam = 'dp') },
            !p.selesai && { ikon: 'note-pencil', nama: t('Ubah isi atau datanya', 'Edit items or details'), ket: t('Dibuka di layar Jual', 'Opens in Sell'), onklik: () => void kasir.bukaPesanan(p.id) },
            !p.selesai && { ikon: 'trash', nama: t('Batalkan pesanan', 'Cancel order'), bahaya: true, onklik: () => (dalam = 'batal') },
          ]}
        />
      </div>
    {/if}
  {/snippet}
  {#snippet kaki()}
    {#if utama}<Tombol ragam="aksi" besar nonaktif={kerja.sibuk} onklik={utama.onklik}>{utama.teks}</Tombol>{/if}
  {/snippet}
</DuaBidang>

{#if p && dalam === 'dp'}<UangMuka {p} tutup={() => (dalam = '')} />{/if}
{#if p && dalam === 'batal'}<Batalkan {p} tutup={() => (dalam = '')} selesai={() => ((dalam = ''), tutup())} />{/if}

<style>
  .alat {
    display: flex;
    gap: 10px;
    padding: 4px var(--tepi) 10px;
    flex: none;
  }
  .alat :global(button) {
    min-height: 48px;
  }
  .papan {
    flex: 1;
    min-height: 0;
    padding: 0 var(--tepi) var(--j6);
    container-type: inline-size;
  }
  h2 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 12px 0 8px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .kosong {
    display: none;
  }
  .tumpuk,
  .lama {
    display: grid;
    align-content: start;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  .lama {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  }
  .kartu {
    display: grid;
    gap: 4px;
    align-content: start;
    width: 100%;
    padding: 12px 14px 13px;
    background: var(--kertas);
    line-height: 1.38;
  }
  @media (hover: hover) {
    .kartu:hover {
      background: var(--kertas-redup);
    }
  }
  .kartu:focus-visible {
    outline-offset: -4px;
  }
  .kartu.pilih {
    box-shadow: inset 0 0 0 3px var(--tinta);
    border-radius: var(--sudut);
  }
  .atas,
  .bawah {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .atas b {
    font-size: 1rem;
    font-weight: 650;
  }
  .barang {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .bawah {
    flex-wrap: wrap;
    gap: 0 12px;
    font-size: var(--h-catatan);
    font-weight: 600;
  }
  .lewat {
    color: var(--bahaya);
  }
  .lunas {
    color: var(--baik);
  }
  .tindakan {
    margin-top: 20px;
  }
  /* Bidang lebar: satu kolom per tahap, seperti papan kerja. */
  @container (min-width: 700px) {
    .kolom {
      display: grid;
      grid-template-columns: repeat(var(--banyak), minmax(0, 1fr));
      gap: 14px;
    }
    .kosong {
      display: block;
    }
  }
</style>
