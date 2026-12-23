<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { aturTahap, hitungPesanan, riwayatPesanan, sisaTagihan, teleponPesanan } from '../../aplikasi/usaha.ts'
  import { pukul, tanggal, tulisTanggal } from '../../inti/jam.ts'
  import type { Pesanan, SembarangDokumen } from '../../inti/jenis.ts'
  import { barisPesanan, tahapnya } from '../../inti/pesanan.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Segmen from '../../komponen/Segmen.svelte'
  import { Kerja } from '../lembar/kerja.svelte.ts'
  import { tulisJanji } from './janji.ts'

  let { p }: { p: Pesanan } = $props()
  const kerja = new Kerja()
  const tahap = $derived(data.setelan.tahap)
  const h = $derived(hitungPesanan(p, true))
  const baris = $derived(barisPesanan(p))
  const sisa = $derived(sisaTagihan(p))
  const janji = $derived(p.janji && !p.selesai ? tulisJanji(p.janji, data.waktu) : null)

  let dok = $state.raw<SembarangDokumen[]>([])
  $effect(() => {
    void data.denyut
    let basi = false
    void riwayatPesanan(p.id).then((d) => !basi && (dok = d))
    return () => (basi = true)
  })
  const uang = $derived(
    dok.flatMap((d) => {
      const saat = `${tulisTanggal(d.tgl)}, ${pukul(d.waktu)}`
      if (d.jenis === 'dp') return [{ id: d.id, nama: d.isi.nilai > 0 ? 'Uang muka' : 'Uang muka kembali', ket: `${saat}, ${NAMA_METODE[d.isi.metode]}`, nilai: d.isi.nilai }]
      if (d.jenis === 'jual') return [{ id: d.id, nama: `Struk ${d.isi.nomor}`, ket: saat, nilai: d.isi.total }]
      return []
    }),
  )
  const rincian = $derived(
    ([
      ['Telepon', teleponPesanan(p)],
      ['Diterima', `${tulisTanggal(tanggal(p.dibuat))}, ${pukul(p.dibuat)}, ${data.namaPengguna(p.oleh)}`],
      ['Catatan', p.catatan],
      ['Diambil', p.selesai && !p.batal && `${tulisTanggal(tanggal(p.selesai))}, ${pukul(p.selesai)}`],
      ['Dibatalkan', p.batal],
    ] as [string, string | false | undefined | 0][]).filter((x): x is [string, string] => !!x[1]),
  )
  const pindah = (id: string) => void kerja.jalankan(() => aturTahap(p, id))
</script>

{#if janji}<p class={['janji', { lewat: janji.lewat }]}>{janji.lewat ? 'Janjinya ' : 'Selesai '}{janji.teks}</p>{/if}

{#if !p.selesai}
  <div class="tahap">
    <Segmen label="Tahap pengerjaan" kolom={2} pilihan={tahap.map((t) => ({ id: t.id, teks: t.nama }))} terpilih={tahapnya(p, tahap).id} onpilih={pindah} />
  </div>
{/if}

<ul class="angka">
  {#each baris as b, i (b.kunci)}
    {const x = $derived(h.baris[i])}
    {#if x}
      <li>
        <span><b>{x.nama}</b>{#if b.catatan}<span class="redup">“{b.catatan}”</span>{/if}<span class="redup">{jumlah(b.jumlah)} {x.satuan} × {rp(x.harga)}</span></span>
        <b>{rp(x.kotor - x.potongan)}</b>
      </li>
    {/if}
  {/each}
</ul>
<dl class="angka jumlah">
  <div><dt>Total</dt><dd>{rp(h.total)}</dd></div>
  {#if p.dp > 0}<div><dt>Uang muka</dt><dd>{rp(-p.dp)}</dd></div>{/if}
  <div class="sisa"><dt>{sisa ? 'Belum dibayar' : 'Pembayaran'}</dt><dd>{sisa ? rp(sisa) : 'Lunas'}</dd></div>
</dl>

<dl class="angka">{#each rincian as [nama, isi] (nama)}<div><dt>{nama}</dt><dd>{isi}</dd></div>{/each}</dl>

{#if uang.length}
  <h3>Pembayaran</h3>
  <ul class="angka">
    {#each uang as u (u.id)}<li><span><b>{u.nama}</b><span class="redup">{u.ket}</span></span><b>{rp(u.nilai)}</b></li>{/each}
  </ul>
{/if}

<style>
  .janji {
    margin-bottom: 14px;
    font: 780 1.5rem / 1.15 var(--lebar);
    font-stretch: 92%;
  }
  .lewat {
    color: var(--bahaya);
  }
  .tahap {
    margin-bottom: 18px;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--garis);
    line-height: 1.38;
  }
  li > span {
    display: grid;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  b {
    font-weight: 600;
  }
  li > b {
    font-weight: 650;
  }
  dl div {
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    gap: 12px;
    padding: 6px 0;
  }
  dt {
    color: var(--tinta-redup);
  }
  dd {
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  .jumlah {
    margin-bottom: 14px;
    padding: 8px 0;
    border-block: 1px solid var(--garis);
  }
  .jumlah dd {
    text-align: right;
  }
  .sisa dt,
  .sisa dd {
    color: var(--tinta);
    font-size: var(--h-nama);
    font-weight: 700;
  }
  h3 {
    margin: 20px 0 6px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
</style>
