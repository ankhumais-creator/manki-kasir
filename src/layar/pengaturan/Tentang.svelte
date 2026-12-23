<script lang="ts">
  import { version } from '../../../package.json'
  import LISENSI from '../../../contoh/LISENSI.md?raw'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { pasang } from '../../perangkat/pasang.svelte.ts'
  import PasangAplikasi from './PasangAplikasi.svelte'

  /** Tabel-tabel di LISENSI.md, tanpa baris judul dan garisnya. */
  const lisensi = LISENSI.split(/^## /m).slice(1).map((bagian) => ({
    judul: bagian.slice(0, bagian.indexOf('\n')).trim(),
    isi: bagian.split('\n').filter((b) => b.startsWith('|')).slice(2)
      .map((b) => b.split('|').slice(1, -1).map((sel) => sel.replace(/[`<>]/g, '').trim())),
  }))
</script>

<p class="versi">Manki {version}</p>
<p class="redup">Aplikasi kasir untuk semua jenis toko, tetap jalan tanpa internet.</p>

{#if pasang.versiBaru}
  <section>
    <p>{pasang.apkBaru ? 'Ada versi baru. Unduh, lalu buka berkasnya dan ketuk Update. Data tokomu tidak berubah.' : 'Versi baru sudah terunduh. Memakainya hanya sebentar, dan data tokomu tidak berubah.'}</p>
    <Tombol ragam="aksi" ikon="arrows-clockwise" nonaktif={kasir.keranjang.length > 0} onklik={pasang.pakaiVersiBaru}>{pasang.apkBaru ? 'Unduh versi baru' : 'Pakai versi baru'}</Tombol>
    {#if kasir.keranjang.length}<p class="redup">Selesaikan atau tahan transaksi yang sedang berjalan dulu.</p>{/if}
  </section>
{/if}
<section><PasangAplikasi /></section>

<h3>Lisensi</h3>
<p class="redup">Manki memakai karya terbuka ini. Terima kasih kepada pembuatnya.</p>
{#each lisensi as { judul, isi } (judul)}
  <details>
    <summary>{judul}<Ikon nama="caret-down" /></summary>
    <ul>
      {#each isi as [nama, ...lain] (nama)}
        <li>
          <b>{nama}</b>
          {#each lain as l, i (i)}
            <span class="redup">{#if l.startsWith('https://')}<a href={l} target="_blank" rel="noopener">{new URL(l).hostname}</a>{:else}{l}{/if}</span>
          {/each}
        </li>
      {/each}
    </ul>
  </details>
{/each}

<style>
  .versi {
    font: 780 1.3125rem / 1.2 var(--lebar);
    font-stretch: 100%;
  }
  section {
    display: grid;
    gap: 10px;
    justify-items: start;
    margin-top: 20px;
  }
  section:empty {
    display: none;
  }
  h3 {
    margin-top: 28px;
    font-size: var(--h-nama);
    font-weight: 650;
  }
  details {
    margin-top: 8px;
    border-top: 1px solid var(--garis);
  }
  summary {
    display: flex;
    align-items: center;
    min-height: 44px;
    justify-content: space-between;
    font-weight: 600;
    cursor: pointer;
  }
  details[open] summary :global(svg) {
    transform: rotate(180deg);
  }
  ul {
    display: grid;
    gap: 14px;
    padding: 4px 0 16px;
  }
  li {
    display: grid;
    font-size: var(--h-catatan);
    overflow-wrap: anywhere;
  }
  b {
    font-weight: 600;
  }
  a {
    color: inherit;
  }
</style>
