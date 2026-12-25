<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import { pukul, tulisTanggal } from '../../inti/jam.ts'
  import { jumlah } from '../../inti/uang.ts'
  import type { Gerak } from './gerak.ts'

  /** Satu pergerakan stok. `nama` diisi kalau daftarnya berisi bermacam barang. */
  let { g, nama, tanggal = true }: { g: Gerak; nama?: string; tanggal?: boolean } = $props()
</script>

<span class="gerak">
  <span class="kiri">
    <b class={{ potong: nama }}>{nama ?? g.sebab}</b>
    <span class={['redup', { potong: nama }]}>{[nama && g.sebab, g.ket].filter(Boolean).join(', ') || g.siapa}</span>
    <span class="redup potong kecil">{tanggal ? `${tulisTanggal(g.tgl)}, ` : ''}{pukul(g.waktu)}{nama || g.ket ? `, ${g.siapa}` : ''}</span>
  </span>
  <span class="kanan angka">
    <b class={{ masuk: g.ubah > 0 }}>{g.ubah > 0 ? '+' : ''}{jumlah(g.ubah)}</b>
    <span class="redup kecil">{t(`sisa ${jumlah(g.sesudah)}`, `${jumlah(g.sesudah)} in stock`)}</span>
  </span>
</span>

<style>
  .gerak {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 14px;
    align-items: center;
    width: 100%;
    line-height: 1.34;
  }
  .kiri,
  .kanan {
    display: grid;
    min-width: 0;
  }
  .kanan {
    justify-items: end;
  }
  b {
    font-weight: 600;
  }
  .kanan b {
    font-size: var(--h-nama);
  }
  .masuk {
    color: var(--baik);
  }
  .kecil {
    font-size: var(--h-catatan);
  }
</style>
