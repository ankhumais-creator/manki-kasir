<script lang="ts">
  import { onMount } from 'svelte'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir, kodeSeri } from '../../aplikasi/kasir.svelte.ts'
  import { unitAda } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import { kunciStok } from '../../inti/hitung.ts'
  import { tulisTanggal } from '../../inti/jam.ts'
  import type { Seri } from '../../inti/jenis.ts'
  import Cari from '../../komponen/Cari.svelte'
  import Ikon from '../../komponen/Ikon.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { bunyi } from '../../perangkat/pindai.ts'

  /** Unit mana yang dijual. Dari daftar barang satu ketukan langsung masuk keranjang; dari barisnya bisa memilih beberapa. */
  let { id, varian, kunci }: { id: string; varian?: string; kunci?: string } = $props()
  // svelte-ignore state_referenced_locally
  const barang = data.barangnya(id)!, k = kunci ? $state.snapshot(kasir.barisnya(kunci)) : undefined
  // svelte-ignore state_referenced_locally
  const nama = [barang.nama, barang.varian?.find((v) => v.id === varian)?.nama].filter(Boolean).join(' ')
  let semua = $state.raw<Seri[] | null>(null)
  let pilih = $state<string[]>(k?.seri ?? [])
  let cari = $state('')

  onMount(() => {
    void unitAda(kunciStok(id, varian)).then((s) => (semua = s))
    const semula = kasir.terimaKode
    kasir.terimaKode = (kode) => (ketuk(kodeSeri(kode)), bunyi(true))
    return () => (kasir.terimaKode = semula)
  })

  const kata = $derived(kodeSeri(cari))
  const dipakai = $derived(new Set(kasir.keranjang.flatMap((x) => (x.kunci === kunci ? [] : (x.seri ?? [])))))
  const unit = $derived((semua ?? []).filter((s) => !dipakai.has(s.kode) && s.kode.includes(kata)))
  /** Nomor yang diketik tapi belum pernah dicatat masuk tetap boleh dijual, supaya pembeli tidak menunggu. */
  const asing = $derived(!!semua && kata.length > 3 && !unit.length && !dipakai.has(kata))

  const tutup = () => (kasir.lembar = null)
  function ketuk(kode: string) {
    if (!kunci) {
      kasir.masukkan({ id, varian, seri: [kode] })
      kasir.cari = ''
      return tutup()
    }
    pilih = pilih.includes(kode) ? pilih.filter((s) => s !== kode) : [...pilih, kode]
    cari = ''
  }
  async function simpan() {
    await kasir.ubahBaris(kunci!, { seri: $state.snapshot(pilih), jumlah: pilih.length * 1000 })
    if (kasir.lembar?.jenis === 'seri') tutup()
  }
</script>

<Lembar judul={nama} {tutup}>
  <div class="cari"><Cari bind:nilai={cari} label={t('Scan atau ketik nomor serinya', 'Scan or type the serial number')} onenter={() => (unit[0] ? ketuk(unit[0].kode) : asing && ketuk(kata))} /></div>
  {#if unit.length}
    <ul>
      {#each unit.slice(0, 60) as s (s.kode)}
        {const nyala = $derived(pilih.includes(s.kode))}
        <li>
          <button type="button" aria-pressed={kunci ? nyala : undefined} onclick={() => ketuk(s.kode)}>
            <span><b class="angka">{s.kode}</b><span class="redup">{t(`Masuk ${tulisTanggal(s.tgl)}`, `Received ${tulisTanggal(s.tgl)}`)}</span></span>
            {#if nyala}<Ikon nama="check" />{/if}
          </button>
        </li>
      {/each}
    </ul>
    {#if unit.length > 60}<p class="redup">{t(`Masih ada ${unit.length - 60} unit lagi. Ketik sebagian nomornya.`, `${unit.length - 60} more ${unit.length - 60 === 1 ? 'unit' : 'units'}. Type a few digits of the number.`)}</p>{/if}
  {:else if asing}
    <p class="redup">{t('Nomor ini belum tercatat masuk stok.', "This number isn't recorded in stock yet.")}</p>
    <Tombol onklik={() => ketuk(kata)}>{t(`Tetap jual ${kata}`, `Sell ${kata} anyway`)}</Tombol>
  {:else if semua}
    <p class="redup">{semua.length
        ? t('Semua unitnya sudah ada di keranjang.', 'All units are already in the cart.')
        : t('Belum ada unit yang tercatat. Scan atau ketik nomornya kalau mau tetap jual.', 'No units recorded. Scan or type the number to sell it anyway.')}</p>
  {/if}
  {#snippet kaki()}
    {#if kunci}
      <Tombol ragam="aksi" besar onklik={() => void simpan()}>{pilih.length ? t(`Pakai ${pilih.length} unit`, `Use ${pilih.length} ${pilih.length === 1 ? 'unit' : 'units'}`) : t('Hapus dari keranjang', 'Remove from cart')}</Tombol>
    {/if}
  {/snippet}
</Lembar>

<style>
  .cari {
    display: flex;
    margin-bottom: 10px;
  }
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 58px;
    padding: 8px 16px;
    background: var(--kertas);
    line-height: 1.35;
  }
  li button > span {
    display: grid;
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  b {
    font-size: 1rem;
    font-weight: 650;
  }
  p {
    margin: 12px 0;
  }
</style>
