<script lang="ts">
  import { untrack } from 'svelte'
  import { kasir } from '../aplikasi/kasir.svelte.ts'
  import Baris from './lembar/Baris.svelte'
  import Harga from './lembar/Harga.svelte'
  import Pelanggan from './lembar/Pelanggan.svelte'
  import Persetujuan from './lembar/Persetujuan.svelte'
  import Potongan from './lembar/Potongan.svelte'
  import Timbang from './lembar/Timbang.svelte'
  import { t } from '../inti/bahasa.ts'

  /** Lembar menurut `kasir.lembar`. Yang jarang dipakai baru diunduh saat dibuka. */
  function malas<T>(isi: Promise<T>): Promise<T | null> {
    return isi.catch(() => {
      kasir.lembar = null
      kasir.kamera = false
      kasir.kabari(t('Bagian ini belum terunduh. Sambungkan internet sebentar, lalu coba lagi.', "This part isn't downloaded yet. Connect to the internet, then try again."))
      return null
    })
  }
</script>

{#if kasir.kamera}
  {#await malas(import('./lembar/Kamera.svelte')) then M}{#if M}<M.default />{/if}{/await}
{/if}

{#key kasir.lembar}
  <!-- Isinya dipegang selama lembarnya ada: `kasir.lembar` sudah kosong sebelum lembarnya selesai menutup. -->
  {const l = untrack(() => kasir.lembar)}
  {#if !l}<!-- tidak ada yang terbuka -->
  {:else if l.jenis === 'timbang'}<Timbang {...l} />
  {:else if l.jenis === 'varian'}
    {#await malas(import('./lembar/Varian.svelte')) then M}{#if M}<M.default id={l.id} />{/if}{/await}
  {:else if l.jenis === 'pilihan'}
    {#await malas(import('./lembar/Pilihan.svelte')) then M}{#if M}<M.default {...l} />{/if}{/await}
  {:else if l.jenis === 'harga'}<Harga {...l} />
  {:else if l.jenis === 'baris'}<Baris kunci={l.kunci} />
  {:else if l.jenis === 'potongan'}<Potongan kunci={l.kunci} />
  {:else if l.jenis === 'pelanggan'}<Pelanggan />
  {:else if l.jenis === 'ditahan'}
    {#await malas(import('./lembar/Ditahan.svelte')) then M}{#if M}<M.default namai={l.namai} />{/if}{/await}
  {:else if l.jenis === 'takdikenal'}
    {#await malas(import('./lembar/TakDikenal.svelte')) then M}{#if M}<M.default kode={l.kode} />{/if}{/await}
  {:else if l.jenis === 'bukashift'}
    {#await malas(import('./lembar/BukaShift.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'kas'}
    {#await malas(import('./lembar/Kas.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'tutupshift'}
    {#await malas(import('./lembar/TutupShift.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'seri'}
    {#await malas(import('./lembar/Seri.svelte')) then M}{#if M}<M.default {...l} />{/if}{/await}
  {:else if l.jenis === 'garansi'}
    {#await malas(import('./lembar/Garansi.svelte')) then M}{#if M}<M.default kode={l.kode} />{/if}{/await}
  {:else if l.jenis === 'petugas'}
    {#await malas(import('./lembar/Petugas.svelte')) then M}{#if M}<M.default kunci={l.kunci} lanjut={l.lanjut} />{/if}{/await}
  {:else if l.jenis === 'titip'}
    {#await malas(import('./lembar/Titip.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'meja'}
    {#await malas(import('./lembar/PilihMeja.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'bagi'}
    {#await malas(import('./lembar/Bagi.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {:else if l.jenis === 'pesanan'}
    {#await malas(import('./lembar/AksiPesanan.svelte')) then M}{#if M}<M.default />{/if}{/await}
  {/if}
{/key}

{#key kasir.persetujuan}
  {const p = untrack(() => kasir.persetujuan)}
  {#if p}<Persetujuan izin={p.izin} untuk={p.untuk} />{/if}
{/key}
