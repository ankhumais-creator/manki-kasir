<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kodeSeri } from '../../aplikasi/kasir.svelte.ts'
  import { unitAda } from '../../aplikasi/usaha.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import { t } from '../../inti/bahasa.ts'
  import type { Seri } from '../../inti/jenis.ts'
  import { tulisTanggal } from '../../inti/jam.ts'

  /** Memilih unit bernomor seri yang ada di stok cabang ini, yang paling lama dulu. */
  let { sku, terpilih = $bindable() }: { sku: string; terpilih: string[] } = $props()

  let unit = $state.raw<Seri[] | null>(null)
  let cari = $state('')
  $effect(() => {
    void data.denyut
    void unitAda(sku).then((u) => (unit = u))
  })
  const tampil = $derived((unit ?? []).filter((u) => u.kode.includes(kodeSeri(cari))))
  const balik = (kode: string) => (terpilih = terpilih.includes(kode) ? terpilih.filter((k) => k !== kode) : [...terpilih, kode])
  function masuk(e: KeyboardEvent) {
    if (!cari.trim()) return
    e.preventDefault()
    const pas = tampil.find((u) => u.kode === kodeSeri(cari)) ?? (tampil.length === 1 ? tampil[0] : undefined)
    if (pas && !terpilih.includes(pas.kode)) balik(pas.kode)
    if (pas) cari = ''
  }
</script>

{#if unit?.length}
  <div class="unit">
    <p><b>{t('Pilih unitnya', 'Pick the units')}</b><span class="redup angka">{t(`${terpilih.length} dari ${unit.length}`, `${terpilih.length} of ${unit.length}`)}</span></p>
    {#if unit.length > 5}<Isian label={t('Cari nomor seri', 'Search serial numbers')} tanpaLabel bind:nilai={cari} contoh={t('Ketik atau scan nomornya', 'Type or scan the number')} onenter={masuk} />{/if}
    <ul class="gulir">
      {#each tampil as u (u.kode)}
        {const nyala = $derived(terpilih.includes(u.kode))}
        <li>
          <button type="button" role="checkbox" aria-checked={nyala} class={{ nyala }} onclick={() => balik(u.kode)}>
            <i aria-hidden="true">{#if nyala}<Ikon nama="check" ukuran={16} />{/if}</i>
            <b class="angka">{u.kode}</b>
            <span class="redup">{t(`masuk ${tulisTanggal(u.tgl)}`, `received ${tulisTanggal(u.tgl)}`)}</span>
          </button>
        </li>
      {:else}
        <li class="redup kosong">{t('Nggak ada nomor itu di stok.', 'That serial isn’t in stock.')}</li>
      {/each}
    </ul>
  </div>
{:else if unit}
  <p>{t('Belum ada unit yang nomornya tercatat di stok.', 'No units with serial numbers in stock yet.')}</p>
{/if}

<style>
  .unit {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    min-width: 0;
  }
  p {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  b {
    font-weight: 600;
  }
  ul {
    display: grid;
    gap: var(--sela);
    max-height: 292px;
    border-radius: var(--sudut);
  }
  button {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 48px;
    padding: 6px 14px;
    text-align: left;
    background: var(--kertas);
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  button b {
    overflow-wrap: anywhere;
  }
  button span {
    font-size: var(--h-catatan);
  }
  i {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    box-shadow: inset 0 0 0 2px var(--tinta-redup);
  }
  .nyala i {
    background: var(--tinta);
    color: var(--latar);
    box-shadow: none;
  }
  .kosong {
    padding: 12px 14px;
  }
</style>
