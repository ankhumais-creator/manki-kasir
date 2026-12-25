<script lang="ts">
  import { version } from '../../../package.json'
  import LISENSI from '../../../contoh/LISENSI.md?raw'
  import { adaDonasi, TAUTAN_DUKUNG, tautanSaran, TEKS_DONASI } from '../../aplikasi/donasi.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { pasang } from '../../perangkat/pasang.svelte.ts'
  import PasangAplikasi from './PasangAplikasi.svelte'
  import { t } from '../../inti/bahasa.ts'

  /** LISENSI.md ditulis dalam bahasa Indonesia; yang tampil di layar Inggris diganti di sini. */
  const GANTI: [string, string][] = [
    ['Ikon dan pustaka', 'Icons and libraries'],
    ['Foto barang contoh', 'Sample item photos'],
    ['Huruf', 'Fonts'],
    ['nama barang, angka uang, tombol utama', 'item names, money amounts, main buttons'],
    ['semua teks lain', 'all other text'],
    ['hanya sketsa di', 'only sketches in'],
    ['pembuat tidak dicantumkan', 'author not listed'],
    ['pembuat kode QR', 'QR code maker'],
    ['gaya bold', 'bold style'],
  ]
  const tulis = (s: string) => GANTI.reduce((h, [id, en]) => h.replace(id, t(id, en)), s)

  /** Tabel-tabel di LISENSI.md, tanpa baris judul dan garisnya. */
  const lisensi = LISENSI.split(/^## /m).slice(1).map((bagian) => ({
    judul: tulis(bagian.slice(0, bagian.indexOf('\n')).trim()),
    isi: bagian.split('\n').filter((b) => b.startsWith('|')).slice(2)
      .map((b) => b.split('|').slice(1, -1).map((sel) => tulis(sel.replace(/[`<>]/g, '').trim()))),
  }))
</script>

<p class="versi">Manki {version}</p>
<p class="redup">{t('Aplikasi kasir buat semua jenis toko, tetap jalan tanpa internet.', 'A checkout app for any kind of shop. Works offline.')}</p>

{#if pasang.versiBaru}
  <section>
    <p>
      {pasang.apkBaru
        ? t('Ada versi baru. Unduh, buka berkasnya, lalu pencet Update. Data tokomu nggak berubah.', "There's a new version. Download it, open the file, then tap Update. Your shop data doesn't change.")
        : t('Versi baru sudah diunduh. Gantinya cuma sebentar, dan data tokomu nggak berubah.', "The new version is downloaded. Switching takes a moment, and your shop data doesn't change.")}
    </p>
    <Tombol ragam="aksi" ikon="arrows-clockwise" nonaktif={kasir.keranjang.length > 0} onklik={pasang.pakaiVersiBaru}>{pasang.apkBaru ? t('Unduh versi baru', 'Download update') : t('Pakai versi baru', 'Use new version')}</Tombol>
    {#if kasir.keranjang.length}<p class="redup">{t('Selesaikan atau tahan transaksi yang lagi jalan dulu.', 'Finish or hold the current sale first.')}</p>{/if}
  </section>
{/if}
<section><PasangAplikasi /></section>
<nav>
  <a href={tautanSaran(version)} target="_blank" rel="noopener noreferrer">{TEKS_DONASI.saran}</a>
  {#if adaDonasi}<a href={TAUTAN_DUKUNG} target="_blank" rel="noopener noreferrer">{TEKS_DONASI.dukung}</a>{/if}
</nav>

<h3>{t('Lisensi', 'Licenses')}</h3>
<p class="redup">{t('Manki pakai proyek open source ini. Makasih buat pembuatnya.', 'Manki uses these open-source projects. Thanks to the people who made them.')}</p>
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
  nav {
    display: flex;
    flex-wrap: wrap;
    column-gap: 20px;
    margin-top: 12px;
  }
  nav a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-weight: 600;
  }
</style>
