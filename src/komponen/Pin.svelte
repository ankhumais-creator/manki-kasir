<script lang="ts">
  import PapanAngka from './PapanAngka.svelte'
  import { t } from '../inti/bahasa.ts'

  /** Titik PIN dan papan angkanya. `salah` muncul di tempat yang sama dengan petunjuknya, jadi papannya tidak bergeser. */
  let { teks, ketik, salah = '', ket = t('4 sampai 6 angka', '4 to 6 digits'), besar = false }: {
    teks: string
    ketik: (tombol: string) => void
    salah?: string
    ket?: string
    besar?: boolean
  } = $props()
</script>

<div class="pin">
  <p class="titik" aria-label={t(`${teks.length} angka terisi`, `${teks.length} ${teks.length === 1 ? 'digit' : 'digits'} entered`)}>
    {#each { length: Math.max(4, teks.length) }, i}<i class={{ isi: i < teks.length }}></i>{/each}
  </p>
  <p class={['ket', { salah }]} role="status">{salah || ket}</p>
  <PapanAngka onketik={ketik} pin {besar} />
</div>

<style>
  .pin {
    display: grid;
    gap: var(--j3);
  }
  .titik {
    display: flex;
    justify-content: center;
    gap: 12px;
    height: 20px;
  }
  i {
    width: 20px;
    height: 20px;
    border-radius: 5px;
    box-shadow: inset 0 0 0 2px currentColor;
    opacity: 0.45;
    transition: transform var(--cepat) var(--lengkung);
  }
  .isi {
    background: currentColor;
    opacity: 1;
    transform: scale(1.08);
  }
  .ket {
    text-align: center;
    color: var(--tinta-redup);
  }
  .salah {
    color: var(--bahaya);
    font-weight: 650;
  }
</style>
