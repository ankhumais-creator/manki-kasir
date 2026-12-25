<script lang="ts">
  import { t } from '../inti/bahasa.ts'
  import { tenang } from '../rupa/gerak.ts'

  /** Deretan kategori yang bisa digeser. Ujungnya memudar selama masih ada lanjutannya. */
  let {
    pilihan,
    terpilih,
    onpilih,
  }: { pilihan: { id: string; nama: string }[]; terpilih: string | null; onpilih: (id: string) => void } = $props()

  let tergeser = $state(false)

  function pilih(k: string, tombol: Element) {
    onpilih(k)
    tombol.scrollIntoView({ block: 'nearest', inline: 'center', behavior: tenang() ? 'auto' : 'smooth' })
  }
</script>

<div class={['kategori', { tergeser }]} role="group" aria-label={t('Kategori', 'Categories')} onscroll={(e) => (tergeser = e.currentTarget.scrollLeft > 8)}>
  {#each pilihan as k (k.id)}
    <button type="button" class={{ aktif: k.id === terpilih }} aria-pressed={k.id === terpilih} onclick={(e) => pilih(k.id, e.currentTarget)}>{k.nama}</button>
  {/each}
</div>

<style>
  .kategori {
    --awal: 0px;
    --pudar: 28px;
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    scrollbar-width: none;
    padding-right: var(--pudar);
    mask-image: linear-gradient(to right, transparent, #000 var(--awal), #000 calc(100% - var(--pudar)), transparent);
  }
  .tergeser {
    --awal: 24px;
  }
  button {
    flex: none;
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--sudut);
    font-weight: 600;
    font-size: var(--h-catatan);
    white-space: nowrap;
    color: var(--tinta-redup);
  }
  @media (hover: hover) {
    button:hover {
      color: var(--tinta);
      background: var(--kertas);
    }
  }
  .aktif {
    background: var(--aksi);
    color: var(--aksi-tinta);
    font-weight: 700;
  }
  button:focus-visible {
    outline-offset: -3px;
  }
</style>
