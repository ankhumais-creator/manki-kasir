<script lang="ts">
  import { t } from '../inti/bahasa.ts'
  import type { BarisCetak } from '../inti/struk.ts'
  import Qris from './Qris.svelte'

  /** Kertas struk di layar: isinya sama persis dengan yang keluar dari printer. */
  let { baris, label = t('Struk', 'Receipt') }: { baris: BarisCetak[]; label?: string } = $props()
</script>

<article class="struk angka" aria-label={label}>
  {#each baris as b, i (i)}
    {#if 'garis' in b}
      <hr />
    {:else if 'qr' in b}
      <div class="qr"><Qris isi={b.qr} /></div>
    {:else if 'kosong' in b}
      <br />
    {:else}
      <p class={{ tengah: b.tengah, tebal: b.tebal, besar: b.besar }}>
        <span>{b.teks}</span>{#if b.kanan !== undefined}<span class="kanan">{b.kanan}</span>{/if}
      </p>
    {/if}
  {/each}
</article>

<style>
  .struk {
    padding: 18px 18px 20px;
    background: #fff;
    color: #102a27;
    border-radius: 4px;
    font-size: var(--h-catatan);
    line-height: 1.5;
    user-select: text;
  }
  p {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .kanan {
    flex: none;
    text-align: right;
    overflow-wrap: normal;
  }
  .tengah {
    display: block;
    text-align: center;
  }
  .tebal {
    font-weight: 700;
  }
  .besar {
    align-items: baseline;
    padding: 2px 0;
    font: 780 1.0625rem / 1.3 var(--lebar);
  }
  hr {
    height: 0;
    margin: 9px 0;
    border: 0;
    border-top: 1px dashed #102a2755;
  }
  .qr {
    width: 128px;
    margin: 10px auto;
  }
</style>
