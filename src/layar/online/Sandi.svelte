<script lang="ts">
  import Isian from '../../komponen/Isian.svelte'
  import { t } from '../../inti/bahasa.ts'

  /** Password yang bisa dilihat selagi diketik. */
  let { label = 'Password', nilai = $bindable(''), ket, onenter }: { label?: string; nilai: string; ket?: string; onenter?: () => void } = $props()
  let lihat = $state(false)
</script>

<div class="sandi">
  <div class="isian">
    <Isian {label} jenis={lihat ? 'teks' : 'sandi'} bind:nilai akhiran={lihat ? t('Tutup', 'Hide') : t('Lihat', 'Show')} {onenter} />
    <!-- Kata "Lihat" di isiannya hanya tulisan; tombolnya di atasnya. -->
    <button type="button" aria-label={lihat ? t(`Tutup ${label.toLowerCase()}`, `Hide ${label.toLowerCase()}`) : t(`Lihat ${label.toLowerCase()}`, `Show ${label.toLowerCase()}`)} onclick={() => (lihat = !lihat)}></button>
  </div>
  {#if ket}<p class="redup">{ket}</p>{/if}
</div>

<style>
  .sandi {
    display: grid;
    gap: 5px;
  }
  .isian {
    position: relative;
  }
  button {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 72px;
    height: 48px;
    border-radius: var(--sudut);
  }
  p {
    font-size: var(--h-catatan);
  }
</style>
