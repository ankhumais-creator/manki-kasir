<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import { geserTanggal } from '../../inti/jam.ts'

  /** Tanggal sesudah hari ini, dengan pilihan cepat sekian hari lagi. */
  let { label, nilai = $bindable(), hari }: { label: string; nilai: string | undefined; hari: number[] } = $props()
</script>

<div>
  <Isian {label} jenis="tanggal" bind:nilai />
  <Segmen label="{label}, sekian hari lagi" pilihan={hari.map((h) => ({ id: geserTanggal(data.tgl, h), teks: `${h} hari` }))} terpilih={nilai ?? null} onpilih={(t) => (nilai = t)} />
</div>

<style>
  div {
    display: grid;
    gap: 8px;
  }
</style>
