<script lang="ts">
  /** Satu baris nyala/mati. Seluruh barisnya bisa diketuk. */
  let { nama, ket, nyala, onubah, nonaktif = false }: {
    nama: string
    ket?: string
    nyala: boolean
    onubah: (nyala: boolean) => void
    nonaktif?: boolean
  } = $props()
</script>

<button type="button" role="switch" aria-checked={nyala} disabled={nonaktif} onclick={() => onubah(!nyala)}>
  <span class="tulis"><b>{nama}</b>{#if ket}<span class="redup">{ket}</span>{/if}</span>
  <span class={['rel', { nyala }]} aria-hidden="true"><i></i></span>
</button>

<style>
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--j4);
    width: 100%;
    min-height: 56px;
    padding: 8px 0;
  }
  button:disabled {
    opacity: 0.55;
  }
  .tulis {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-weight: 600;
    font-size: 1rem;
  }
  .rel {
    flex: none;
    width: 52px;
    height: 32px;
    padding: 4px;
    border-radius: var(--sudut);
    background: var(--garis);
    transition: background var(--cepat);
  }
  i {
    display: block;
    width: 22px;
    height: 24px;
    border-radius: 5px;
    background: var(--kertas);
    transition: transform var(--sedang) var(--lengkung);
  }
  .rel.nyala {
    background: var(--tinta);
  }
  .nyala i {
    transform: translateX(22px);
    background: var(--latar);
  }
</style>
