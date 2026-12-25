<script lang="ts">
  import { t } from '../../inti/bahasa.ts'
  import Ikon from '../../komponen/Ikon.svelte'

  /** Judul pekerjaan satu layar, dengan jalan pulangnya. */
  let { judul, kembali, nonaktif = false }: { judul: string; kembali: () => void; nonaktif?: boolean } = $props()
</script>

<header>
  <button type="button" aria-label={t('Kembali', 'Back')} disabled={nonaktif} onclick={kembali}><Ikon nama="arrow-left" ukuran={22} /></button>
  <h2 class="potong">{judul}</h2>
</header>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 56px;
    padding: 0 8px 0 6px;
    flex: none;
  }
  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
  button:disabled {
    opacity: 0.4;
  }
  h2 {
    flex: 1;
    min-width: 0;
    font: 780 1.3125rem / 1.15 var(--lebar);
    font-stretch: 96%;
  }
  @media (min-width: 1100px) {
    header {
      height: 72px;
      padding: 0 24px 0 14px;
    }
    h2 {
      font-size: 1.5625rem;
    }
  }
</style>
