<script lang="ts">
  import Segmen from '../../komponen/Segmen.svelte'
  import { tampilan, type Tema } from '../../rupa/tampilan.svelte.ts'

  const TEMA: { id: Tema; teks: string }[] = [
    { id: 'ikut', teks: 'Ikut perangkat' },
    { id: 'terang', teks: 'Terang' },
    { id: 'gelap', teks: 'Gelap' },
  ]
</script>

<Segmen label="Tampilan" pilihan={TEMA} terpilih={tampilan.tema} onpilih={(t) => tampilan.atur(t)} />
<p class="redup">Cuma buat perangkat ini. Gelap lebih nyaman buat toko yang buka malam.</p>

<style>
  p {
    margin-top: 10px;
  }
</style>
