<script lang="ts">
  import { data, type BarisDraf } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Cip from '../../komponen/Cip.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Pilih from '../../komponen/Pilih.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { tulisTanggal } from '../../inti/jam.ts'
  import { angka, jumlah, rp, denganSatuan } from '../../inti/uang.ts'
  import NomorSeri from './NomorSeri.svelte'
  import { hargaSku } from './sku.ts'
  import { usulJual, type Uraian } from './terima.ts'

  /** Satu barang yang datang. Di layar lebar isiannya sebaris; di HP dibuka satu per satu. */
  let { b = $bindable(), i, u, seriLain, lebar, terbuka, lihatModal, onbuka, onhapus, ontanggal, selesai }: {
    b: BarisDraf
    /** Urutannya di isian. */
    i: number
    u: Uraian
    /** Nomor seri di baris lain. */
    seriLain: string[]
    lebar: boolean
    terbuka: boolean
    lihatModal: boolean
    onbuka: () => void
    onhapus: () => void
    /** Barang yang sama dengan tanggal kedaluwarsa lain. */
    ontanggal: () => void
    /** Enter di isian terakhir. */
    selesai: () => void
  } = $props()

  let akar: HTMLElement
  const penuh = $derived(lebar || terbuka)
  const satuanLain = $derived(u.seri ? [] : (u.s.barang.satuanLain ?? []))
  const hargaLain = $derived([u.s.barang.grosir?.length && t('harga bertingkat', 'wholesale prices'), u.s.barang.hargaMember && t('harga member', 'a member price')].filter(Boolean).join(t(' dan ', ' and ')))
  const belum = $derived(
    !u.masuk
      ? u.seri ? t('nomor serinya belum diisi', 'no serial numbers yet') : t('jumlahnya belum diisi', 'no quantity yet')
      : u.exp && !b.exp ? t('tanggal kedaluwarsanya belum diisi', 'no expiry date yet') : '',
  )
  /** Harga jual yang bisa ikut dinaikkan. Harga varian yang tidak punya harga sendiri berlaku untuk semua varian. */
  const jual = $derived(
    [
      { id: '', nama: u.s.barang.satuan, isi: 1000, kini: hargaSku(u.s) },
      ...(u.s.varian ? [] : satuanLain.map((x) => ({ id: x.id, nama: x.nama, isi: x.isi, kini: x.harga }))),
    ].filter((x) => x.kini),
  )
  const naikkan = (id: string, n: number | undefined) => (b.jual = { ...b.jual, [id]: n })
  /** Jumlah atau nomor seri, lalu harga, lalu tanggalnya kalau masih kosong. */
  function keHarga() {
    const harga = akar.querySelector<HTMLInputElement>('.harga input')
    if (harga) harga.focus()
    else keTanggal()
  }
  function keTanggal() {
    const tanggal = akar.querySelector<HTMLInputElement>('input[type=date]')
    if (tanggal && !tanggal.value) tanggal.focus()
    else selesai()
  }
</script>

<li bind:this={akar} class={{ lebar, terbuka }} data-i={i}>
  <svelte:element this={lebar ? 'div' : 'button'} role={lebar ? undefined : 'button'} type={lebar ? undefined : 'button'} class="pokok" aria-expanded={lebar ? undefined : terbuka} onclick={lebar ? undefined : onbuka}>
    <Cip barang={u.s.barang} sisi={44} />
    <span class="nama">
      <b>{u.s.nama}</b>
      {#if penuh}
        <span class="redup">{lihatModal && u.hargaLama ? t(`biasanya ${rp(u.hargaLama)} per ${u.satuan}`, `usually ${rp(u.hargaLama)} per ${u.satuan}`) : (u.s.barang.isi ?? u.s.barang.satuan)}</span>
      {:else}
        {#if u.masuk}<span class="redup">{denganSatuan(u.n, u.satuan)}{lihatModal ? `, ${rp(u.harga)} per ${u.satuan}` : ''}</span>{/if}
        {#if belum}<span class="kurang">{belum}</span>
        {:else if b.exp}<span class="redup">{t(`kedaluwarsa ${tulisTanggal(b.exp)}`, `expires ${tulisTanggal(b.exp)}`)}</span>{/if}
      {/if}
      {#if lihatModal && u.naik && !penuh}<span class="kurang">{t(`harga beli naik ${Math.round(u.naik * 100) || 1}%`, `buy price up ${Math.round(u.naik * 100) || 1}%`)}</span>{/if}
    </span>
    {#if !lebar}
      {#if !penuh && lihatModal && u.masuk}<b class="angka">{rp(u.biaya)}</b>{/if}
      <Ikon nama={terbuka ? 'caret-up' : 'caret-down'} ukuran={16} />
    {/if}
  </svelte:element>

  {#if penuh}
    <div class="isian-beli">
      {#if u.seri}
        <span class="satuan"><span class={{ 'hanya-pembaca': lebar }}>{t('Jumlah', 'Qty')}</span><b class="angka">{jumlah(u.n)}</b></span>
      {:else}
        <Isian label={t('Jumlah', 'Qty')} tanpaLabel={lebar} jenis="jumlah" bind:nilai={b.jumlah} contoh="0" onenter={(e) => (e.preventDefault(), keHarga())} />
      {/if}
      {#if satuanLain.length}
        <Pilih
          label={t('Satuan', 'Unit')}
          tanpaLabel={lebar}
          bind:nilai={() => b.satuan ?? '', (v) => (b.satuan = v)}
          pilihan={[{ id: '', teks: u.s.barang.satuan }, ...satuanLain.map((x) => ({ id: x.id, teks: lebar ? x.nama : t(`${x.nama}, isi ${jumlah(x.isi)}`, `${x.nama} of ${jumlah(x.isi)}`) }))]}
        />
      {:else}
        <span class="satuan"><span class={{ 'hanya-pembaca': lebar }}>{t('Satuan', 'Unit')}</span><b>{u.s.barang.satuan}</b></span>
      {/if}
      {#if lihatModal}
        <div class="harga"><Isian
          label={t(`Harga beli per ${u.satuan}`, `Buy price per ${u.satuan}`)}
          tanpaLabel={lebar}
          jenis="uang"
          bind:nilai={() => b.harga, (n) => ((b.harga = n as number | undefined), (b.total = undefined))}
          contoh={u.harga ? angka(u.harga) : '0'}
          onenter={(e) => (e.preventDefault(), keTanggal())}
        /></div>
        <Isian
          label="Total"
          tanpaLabel={lebar}
          jenis="uang"
          bind:nilai={() => b.total, (n) => ((b.total = n as number | undefined), (b.harga = undefined))}
          contoh={u.biaya ? angka(u.biaya) : '0'}
          onenter={(e) => (e.preventDefault(), keTanggal())}
        />
      {/if}
      {#if lebar}
        <button type="button" class="hapus" aria-label={t(`Hapus ${u.s.nama} dari daftar`, `Remove ${u.s.nama} from the list`)} onclick={onhapus}><Ikon nama="x" ukuran={18} /></button>
      {/if}
    </div>

    {#if u.seri}
      <div class="tambahan"><NomorSeri bind:nomor={() => b.seri ?? [], (n) => (b.seri = n)} semua={seriLain} selesai={keHarga} /></div>
    {/if}
    {#if u.exp}
      <div class="tambahan exp">
        <Isian
          label={t('Tanggal kedaluwarsa', 'Expiry date')}
          jenis="tanggal"
          bind:nilai={b.exp}
          salah={b.exp && b.exp <= data.tgl ? t('Tanggal ini sudah lewat.', 'This date has passed.') : undefined}
          onenter={(e) => (e.preventDefault(), selesai())}
        />
        <Tombol ikon="plus" onklik={ontanggal}>{t('Tanggal lain', 'Another date')}</Tombol>
      </div>
    {/if}

    {#if lihatModal && u.naik && u.masuk}
      <div class="naik">
        <p>
          <b>{t(`Harga beli naik ${Math.round(u.naik * 100) || 1}%`, `Buy price up ${Math.round(u.naik * 100) || 1}%`)}</b>{t(`, dari ${rp(u.hargaLama)} jadi ${rp(u.harga)} per ${u.satuan}.`, `, from ${rp(u.hargaLama)} to ${rp(u.harga)} per ${u.satuan}.`)}
        </p>
        {#each jual as j (j.id)}
          {const usul = $derived(usulJual(j.kini, u.naik))}
          {const nilai = $derived(b.jual?.[j.id] || j.kini)}
          {const untung = $derived(Math.round(nilai - (u.beli * j.isi) / 1000))}
          <div class="jual">
            <Isian
              label={t(`Jual per ${j.nama}`, `Sell price per ${j.nama}`)}
              jenis="uang"
              contoh={angka(j.kini)}
              bind:nilai={() => b.jual?.[j.id], (n) => naikkan(j.id, n as number | undefined)}
              ket={untung < 0
                ? undefined
                : u.s.barang.varian?.length && !u.s.varian?.harga
                  ? t(`untung ${rp(untung)}, berlaku buat semua varian`, `margin ${rp(untung)}, applies to all variants`)
                  : t(`untung ${rp(untung)}`, `margin ${rp(untung)}`)}
              salah={untung < 0 ? t(`rugi ${rp(-untung)}`, `loss ${rp(-untung)}`) : undefined}
            />
            {#if nilai !== usul}<Tombol onklik={() => naikkan(j.id, usul)}>{t(`Jadikan ${rp(usul)}`, `Set to ${rp(usul)}`)}</Tombol>{/if}
          </div>
        {/each}
        {#if hargaLain}
          <div class="lain">
            <p>{t(`Barang ini juga punya ${hargaLain}. Yang itu nggak ikut berubah.`, `This item also has ${hargaLain}, which won't change.`)}</p>
            <Tombol ikon="pencil-simple" onklik={() => kasir.bukaBarang({ id: u.s.barang.id })}>{t('Buka barangnya', 'Open item')}</Tombol>
          </div>
        {/if}
      </div>
    {/if}
    {#if !lebar}<Tombol ragam="bahaya" ikon="trash" onklik={onhapus}>{t('Hapus dari daftar', 'Remove from list')}</Tombol>{/if}
  {/if}
</li>

<style>
  li {
    background: var(--kertas-redup);
  }
  .pokok {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 8px 14px 8px 10px;
    text-align: left;
  }
  .pokok:focus-visible {
    outline-offset: -3px;
  }
  .nama {
    display: grid;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .pokok b {
    font-size: 1rem;
    font-weight: 600;
  }
  .nama span {
    font-size: var(--h-catatan);
  }
  .kurang {
    color: var(--bahaya);
    font-weight: 600;
  }
  .isian-beli {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 12px 10px;
    padding: 2px 10px 12px;
  }
  .satuan {
    display: grid;
    gap: 5px;
    align-content: start;
    font-weight: 600;
  }
  .satuan b {
    display: flex;
    align-items: center;
    height: 48px;
    font-weight: 550;
  }
  .tambahan {
    min-width: 0;
    padding: 0 10px 12px;
  }
  .exp {
    display: grid;
    grid-template-columns: minmax(0, 220px) auto;
    justify-content: start;
    gap: 10px;
  }
  .exp > :global(button) {
    min-height: 48px;
    margin-top: 26px;
  }
  .naik {
    display: grid;
    gap: 12px;
    margin: 0 10px 12px;
    padding: 12px;
    background: var(--garis);
    border-radius: var(--sudut);
  }
  .naik p b {
    color: var(--bahaya);
    font-weight: 650;
  }
  .jual {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
    align-items: start;
  }
  .jual > :global(button) {
    min-height: 48px;
    margin-top: 26px;
  }
  li > :global(button.bahaya) {
    margin: -4px 0 8px;
  }

  .lebar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 604px;
    align-items: center;
  }
  .lebar .isian-beli {
    grid-template-columns: 88px 124px 148px 156px 44px;
    gap: 8px;
    padding: 8px 4px 8px 0;
    justify-content: end;
  }
  .hapus {
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
    grid-column: -2;
  }
  .lain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 14px;
    grid-column: 1 / -1;
  }
  .lebar .tambahan {
    grid-column: 1 / -1;
    padding-left: 66px;
  }
  .lebar .naik {
    grid-column: 1 / -1;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    margin-left: 66px;
  }
  .naik p {
    grid-column: 1 / -1;
  }
</style>
