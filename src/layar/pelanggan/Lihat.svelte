<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { NAMA_METODE } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { kapan, pukul, tulisTanggal } from '../../inti/jam.ts'
  import type { Pelanggan, SembarangDokumen } from '../../inti/jenis.ts'
  import { angka, rp } from '../../inti/uang.ts'
  import Maya from '../../komponen/Maya.svelte'
  import Pas from '../../komponen/Pas.svelte'

  let { pelanggan: p, dok }: { pelanggan: Pelanggan; dok: SembarangDokumen[] } = $props()

  const saldo = $derived(data.saldo.get(p.id))
  const utang = $derived(saldo?.utang ?? 0)

  const rincian = $derived(
    [
      [t('Nomor HP', 'Phone'), p.telepon || (utang > 0 && t('Belum ada, jadi belum bisa ditagih lewat WhatsApp', "None yet, so you can't send a WhatsApp reminder"))],
      [t('Alamat', 'Address'), p.alamat],
      [t('Catatan', 'Notes'), p.catatan],
      ['Member', p.member && t('Ya', 'Yes')],
      [t('Batas kasbon', 'Tab limit'), p.batasUtang !== undefined && data.punya('kasbon') && rp(p.batasUtang)],
      [t('Total belanja', 'Total spent'), saldo?.kali ? t(`${rp(saldo.belanja)}, ${angka(saldo.kali)} kali`, `${rp(saldo.belanja)}, ${angka(saldo.kali)} ${saldo.kali === 1 ? 'time' : 'times'}`) : t('Belum pernah', 'Never')],
      [t('Terakhir datang', 'Last visit'), saldo?.terakhir && kapan(saldo.terakhir, data.tgl)],
    ].filter((x): x is [string, string] => !!x[1]),
  )

  interface Baris {
    id: string
    judul: string
    ket: string
    nilai: number
  }
  const riwayat = $derived(
    [...dok].sort((a, b) => b.waktu - a.waktu).flatMap((d): Baris[] => {
      const saat = `${tulisTanggal(d.tgl)}, ${pukul(d.waktu)}`
      if (d.jenis === 'jual') {
        const kasbon = d.isi.bayar.find((b) => b.metode === 'kasbon')?.nilai
        return [{ id: d.id, judul: d.isi.baris.map((b) => b.nama).join(', '), ket: `${saat}${kasbon ? t(`, kasbon ${kasbon === d.isi.total ? '' : rp(kasbon)}`, `, on tab ${kasbon === d.isi.total ? '' : rp(kasbon)}`) : ''}`.trim(), nilai: d.isi.total }]
      }
      if (d.jenis === 'retur') return [{ id: d.id, judul: t(`${d.isi.batal ? 'Dibatalkan' : 'Retur'}, struk ${d.isi.nomorJual}`, `${d.isi.batal ? 'Voided' : 'Return'}, receipt ${d.isi.nomorJual}`), ket: saat, nilai: -d.isi.total }]
      if (d.jenis === 'kasbon') return [{ id: d.id, judul: t('Bayar kasbon', 'Tab payment'), ket: `${saat}, ${NAMA_METODE[d.isi.metode]}`, nilai: d.isi.nilai }]
      return []
    }),
  )

  let akar = $state<HTMLElement>()
  const wadah = $derived(akar?.closest<HTMLElement>('.gulir') ?? undefined)
</script>

<div bind:this={akar}>
  {#if utang > 0}
    <p class="redup">{t('Kasbon', 'Tab')}</p>
    <Pas teks={rp(utang)} maks={0.2} />
    {#if p.batasUtang !== undefined && utang > p.batasUtang}<p class="lewat">{t(`Melewati batas ${rp(p.batasUtang)}`, `Over the ${rp(p.batasUtang)} limit`)}</p>{/if}
  {:else if utang < 0}
    <p class="lebih">{t(`Tokomu berutang ${rp(-utang)} ke ${p.nama}, dari kasbon yang sudah dibayar lalu barangnya diretur.`, `Your shop owes ${p.nama} ${rp(-utang)}: items on a paid tab were returned.`)}</p>
  {/if}

  <dl class={['angka', { jauh: utang > 0 }]}>
    {#each rincian as [nama, isi] (nama)}<div><dt>{nama}</dt><dd>{isi}</dd></div>{/each}
  </dl>

  {#if riwayat.length}
    <h3>{t('Riwayat', 'History')}</h3>
    <Maya isi={riwayat} {wadah} tinggi={58} kunci={(r) => r.id}>
      {#snippet satu(r)}
        <div class="baris">
          <b class="potong">{r.judul}</b>
          <span class="redup potong angka">{r.ket}</span>
          <b class="nilai angka">{rp(r.nilai)}</b>
        </div>
      {/snippet}
    </Maya>
  {/if}
</div>

<style>
  .lewat,
  .lebih {
    margin-top: 8px;
    color: var(--bahaya);
    font-weight: 600;
  }
  .jauh {
    margin-top: 18px;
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
  h3 {
    margin: 24px 0 4px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: center;
    column-gap: 14px;
    border-top: 1px solid var(--garis);
    line-height: 1.35;
  }
  .baris b {
    font-weight: 600;
  }
  .baris .redup {
    grid-column: 1;
    font-size: var(--h-catatan);
  }
  .baris .nilai {
    grid-area: 1 / 2 / 3 / 3;
    align-self: center;
    font-weight: 650;
  }
</style>
