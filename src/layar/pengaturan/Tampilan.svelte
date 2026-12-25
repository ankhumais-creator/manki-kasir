<script lang="ts">
  import PilihBahasa from '../../komponen/PilihBahasa.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import { t } from '../../inti/bahasa.ts'
  import { tampilan, type Tema } from '../../rupa/tampilan.svelte.ts'

  const TEMA: { id: Tema; teks: string }[] = [
    { id: 'ikut', teks: t('Ikut perangkat', 'System') },
    { id: 'terang', teks: t('Terang', 'Light') },
    { id: 'gelap', teks: t('Gelap', 'Dark') },
  ]
</script>

<Segmen label={t('Tampilan', 'Appearance')} pilihan={TEMA} terpilih={tampilan.tema} onpilih={(x) => tampilan.atur(x)} />
<p class="redup">{t('Cuma buat perangkat ini. Gelap lebih nyaman buat toko yang buka malam.', 'Only for this device. Dark is easier on the eyes if your shop is open at night.')}</p>

<h3>{t('Bahasa', 'Language')}</h3>
<PilihBahasa />

<style>
  p {
    margin-top: 10px;
  }
  h3 {
    margin: 28px 0 8px;
    font-weight: 600;
  }
</style>
