<script lang="ts">
  import PapanAngka from './PapanAngka.svelte'

  /** Titik PIN dan papan angkanya. `salah` muncul di tempat yang sama dengan petunjuknya, jadi papannya tidak bergeser. */
  let { teks, ketik, salah = '', ket = '4 sampai 6 angka', besar = false }: {
    teks: string
    ketik: (tombol: string) => void
    salah?: string
    ket?: string
    besar?: boolean
  } = $props()
</script>

<div class="pin">
  <p class="titik" aria-label="{teks.length} angka terisi">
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
