<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { grupBaru, pilihanBaru, type IsianGrup } from './rancangan.ts'

  /** Ukuran gelas, level pedas, topping: ditanya saat barangnya diketuk di layar jual. */
  let { isi = $bindable() }: { isi: IsianGrup[] } = $props()
</script>

{#each isi as g, i (g.id)}
  <div class="grup">
    <Isian label={t('Nama kelompok', 'Group name')} bind:nilai={isi[i].nama} contoh={i ? t('Tambahan', 'Extras') : t('Ukuran', 'Size')} maks={30} />
    <Segmen
      label={t(`Cara memilih ${g.nama}`, `How to pick ${g.nama}`)}
      pilihan={[{ id: 'satu', teks: t('Pilih satu', 'Pick one') }, { id: 'banyak', teks: t('Boleh banyak', 'Pick multiple') }]}
      terpilih={g.banyak ? 'banyak' : 'satu'}
      onpilih={(c) => (isi[i].banyak = c === 'banyak')}
    />
    <div class="baris">
      {#each g.isi as p, n (p.id)}
        <Isian label={t('Pilihan', 'Option')} tanpaLabel={n > 0} bind:nilai={isi[i].isi[n].nama} contoh={[t('Biasa', 'Regular'), 'Jumbo'][n] ?? ''} maks={40} />
        <Isian label={t('Tambahan harga', 'Extra charge')} tanpaLabel={n > 0} jenis="uang" bind:nilai={isi[i].isi[n].tambah} contoh="0" />
        <button type="button" aria-label={t(`Hapus pilihan ${p.nama || n + 1}`, `Remove option ${p.nama || n + 1}`)} onclick={() => isi[i].isi.splice(n, 1)}><Ikon nama="x" ukuran={18} /></button>
      {/each}
    </div>
    <div class="alat">
      <Tombol ikon="plus" onklik={() => isi[i].isi.push(pilihanBaru())}>{t('Pilihan', 'Option')}</Tombol>
      <Tombol ragam="bahaya" ikon="trash" onklik={() => isi.splice(i, 1)}>{t('Hapus kelompok', 'Remove group')}</Tombol>
    </div>
  </div>
{:else}
  <p class="redup">{t('Misalnya ukuran gelas (pilih satu) dan topping (boleh banyak), dengan tambahan harganya.', 'Like cup size (pick one) and toppings (pick multiple), with extra prices.')}</p>
{/each}
<Tombol ikon="plus" onklik={() => isi.push(grupBaru('', isi.length > 0))}>{t('Tambah kelompok pilihan', 'Add option group')}</Tombol>

<style>
  .grup {
    display: grid;
    gap: 12px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--garis);
  }
  .grup > :global(.segmen) {
    background: var(--garis);
    box-shadow: 0 0 0 1px var(--garis);
  }
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 44px;
    gap: 8px 4px;
    align-items: end;
  }
  .baris button {
    display: grid;
    place-items: center;
    height: 48px;
  }
  .alat {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }
  .alat > :global(button) {
    padding: 0 10px 0 0;
  }
</style>
