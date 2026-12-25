<script lang="ts">
  import { aturan, kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { hitung } from '../../inti/hitung.ts'
  import { jumlah, rp } from '../../inti/uang.ts'
  import Langkah from '../../komponen/Langkah.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'

  /** Satu orang membayar miliknya dulu. Pajak, layanan, dan diskon persen ikut terbagi sendiri. */
  let pilih = $state<Record<string, number>>({})
  let orang = $state(2)

  const isi = $derived(kasir.isi.flatMap((b) => (pilih[b.kunci] ? [{ ...b, jumlah: pilih[b.kunci] }] : [])))
  const penuh = $derived(kasir.isi.every((b) => pilih[b.kunci] === b.jumlah))
  // Potongan rupiah untuk seluruh pesanan dipakai yang membayar terakhir.
  const potongan = $derived(penuh || kasir.potongan?.jenis === 'persen' ? kasir.potongan : undefined)
  const total = $derived(isi.length ? hitung(isi, aturan(kasir.pelanggan, potongan, false)).total : 0)
  const rata = $derived(Math.ceil(kasir.total / orang / 500) * 500)
  const tutup = () => (kasir.lembar = null)
</script>

<Lembar judul={t('Bagi tagihan', 'Split bill')} {tutup}>
  <p class="redup">{t(`Pilih yang dibayar orang ini. Sisanya tetap di ${kasir.judul}.`, `Pick what this person pays. The rest stays on ${kasir.judul}.`)}</p>
  <ul>
    {#each kasir.isi as b, i (b.kunci)}
      {const h = $derived(kasir.hitungan.baris[i])}
      {const n = $derived(pilih[b.kunci] ?? 0)}
      <!-- Barang timbang dan "beli seharga" tidak bisa dibelah. -->
      {const utuh = $derived(b.jumlah <= 1000 || b.jumlah % 1000 > 0 || b.seharga !== undefined)}
      <li class={{ nyala: n }}>
        <button type="button" aria-pressed={!!n} onclick={() => (pilih[b.kunci] = n ? 0 : b.jumlah)}>
          <b>{h.nama}</b>
          <span class="redup angka">{jumlah(b.jumlah)} × {rp(h.harga)}{b.pilihan.length ? `, ${b.pilihan.join(', ')}` : ''}</span>
        </button>
        {#if utuh}<span class="tanda" aria-hidden="true">{n ? t('Dibayar', 'Paying') : ''}</span>
        {:else}<Langkah nilai={n / 1000} maks={b.jumlah / 1000} label={h.nama} onubah={(x) => (pilih[b.kunci] = x * 1000)} />{/if}
      </li>
    {/each}
  </ul>
  <div class="rata">
    <span>{t('Atau dibagi rata', 'Or split evenly:')} <b class="angka">{rp(rata)}</b> {t('per orang', 'each')}</span>
    <Langkah nilai={orang} min={2} maks={50} label={t('orang', 'people')} onubah={(n) => (orang = n)} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar nonaktif={!isi.length || kasir.sibuk} onklik={() => void kasir.bagiTagihan($state.snapshot(pilih))}>
      {isi.length ? t(`Bayar ${rp(total)}`, `Pay ${rp(total)}`) : t('Pilih yang dibayar', 'Pick what to pay')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  ul {
    display: grid;
    gap: var(--sela);
    margin: 12px 0;
    border-radius: var(--sudut);
    overflow: hidden;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-right: 8px;
    background: var(--kertas);
  }
  .nyala {
    box-shadow: inset 4px 0 0 var(--tinta);
  }
  li button:first-child {
    display: grid;
    flex: 1;
    min-width: 0;
    min-height: 60px;
    align-content: center;
    padding: 8px 0 8px 16px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  b {
    font-weight: 650;
  }
  .tanda {
    padding-right: 10px;
    font-weight: 600;
  }
  .rata {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 6px 6px 16px;
    border-radius: var(--sudut);
    background: var(--kertas);
  }
</style>
