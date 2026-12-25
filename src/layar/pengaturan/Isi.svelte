<script lang="ts" generics="T">
  import { onDestroy, type Snippet } from 'svelte'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import Tombol from '../../komponen/Tombol.svelte'
  import { bukaPengaturan, type IdBagian } from './buka.svelte.ts'
  import { t } from '../../inti/bahasa.ts'

  /**
   * Isian satu bagian. Tombol Simpan muncul begitu ada yang berubah, dan Enter juga menyimpan.
   * Isian yang ditinggal sebelum disimpan bisa dikembalikan dari pesannya.
   */
  let { bagian, isi, asal, simpan, children }: {
    /** Tempat isian yang ditinggal dikembalikan: bagian Pengaturan, atau cara membukanya lagi. */
    bagian: IdBagian | ((sisa: T) => void)
    isi: T
    /** Yang sekarang tersimpan. */
    asal: T
    /** Melempar Error berpesan kalau isiannya belum benar. */
    simpan: () => Promise<unknown>
    children: Snippet
  } = $props()

  const tulisan = $derived(JSON.stringify(isi))
  const kotor = $derived(tulisan !== JSON.stringify(asal))
  let tersimpan = ''
  let salah = $state('')
  let sibuk = $state(false)

  async function kirim(e?: Event) {
    e?.preventDefault()
    if (!kotor || sibuk) return
    sibuk = true
    salah = ''
    try {
      const ini = tulisan
      await simpan()
      tersimpan = ini
      kasir.kabari(t('Tersimpan', 'Saved'))
    } catch (e) {
      salah = pesanSalah(e)
    } finally {
      sibuk = false
    }
  }

  onDestroy(() => {
    if (!kotor || tulisan === tersimpan) return
    const sisa = JSON.parse(tulisan)
    kasir.kabari(t('Perubahan tadi belum disimpan', "Your changes weren't saved"), () => (typeof bagian === 'string' ? bukaPengaturan(bagian, sisa) : bagian(sisa)))
  })
</script>

<form onsubmit={kirim} novalidate>
  <div class="kolom">{@render children()}</div>
  <!-- Supaya Enter di isian mana pun ikut menyimpan. -->
  <button type="submit" hidden>{t('Simpan', 'Save')}</button>
  {#if kotor || salah}
    <div class="kaki">
      {#if salah}<p role="alert">{salah}</p>{/if}
      <Tombol ragam="aksi" besar nonaktif={sibuk || !kotor} onklik={() => kirim()}>{t('Simpan', 'Save')}</Tombol>
    </div>
  {/if}
</form>

<style>
  form {
    display: flex;
    flex-direction: column;
    min-height: 100%;
  }
  .kolom {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    padding-bottom: 20px;
  }
  /* Menempel di dasar panel, menutup jarak bawah milik DuaBidang. */
  .kaki {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: grid;
    gap: 10px;
    margin: auto calc(-1 * var(--tepi)) -20px;
    padding: 12px var(--tepi) max(16px, env(safe-area-inset-bottom));
    background: var(--kertas-redup);
  }
  p {
    color: var(--bahaya);
    font-weight: 600;
  }
  @media (min-width: 1100px) {
    .kaki {
      padding-bottom: 24px;
    }
  }
</style>
