<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Cip from '../../komponen/Cip.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { denganSatuan } from '../../inti/uang.ts'
  import { stokSku, type Sku } from './sku.ts'

  /** Satu barang atau varian di daftar pilihan, dengan stoknya sekarang. */
  let { s, terpilih, ket, onpilih }: { s: Sku; terpilih?: boolean; /** Pengganti isi kemasan dan kategorinya. */ ket?: string; onpilih: () => void } = $props()
  const kini = $derived(stokSku(s.sku))
</script>

<button type="button" class={{ terpilih }} aria-pressed={terpilih} onclick={onpilih}>
  <Cip barang={s.barang} sisi={44} />
  <span class="nama">
    <b class="potong">{s.nama}</b>
    <span class="redup potong">{ket ?? [s.barang.isi, data.kategorinya(s.barang.kategori)].filter(Boolean).join(', ')}</span>
  </span>
  <span class={['angka kanan', { habis: kini <= 0 }]}>{kini ? denganSatuan(kini, s.barang.satuan) : t('habis', 'out')}</span>
</button>

<style>
  button {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    width: 100%;
    height: 60px;
    padding: 0 12px 0 8px;
    border-radius: var(--sudut);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--kertas-redup);
    }
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  .terpilih,
  .terpilih:hover {
    background: var(--kertas);
  }
  .nama {
    display: grid;
    line-height: 1.32;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .kanan {
    white-space: nowrap;
  }
  .habis {
    color: var(--bahaya);
    font-weight: 650;
  }
</style>
