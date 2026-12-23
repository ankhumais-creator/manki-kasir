<script lang="ts">
  import { onMount } from 'svelte'
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import { pindaiKamera } from '../../perangkat/kamera.ts'

  /** Membaca barcode dengan kamera, satu demi satu sampai ditutup. `dapat` mengembalikan tulisan untuk hasilnya. */
  let { tutup, dapat }: { tutup: () => void; dapat: (kode: string) => string } = $props()

  let video: HTMLVideoElement
  let salah = $state('')
  let hasil = $state('')
  onMount(() => {
    let matikan = () => {}
    let pergi = false
    pindaiKamera(video, (kode) => (hasil = dapat(kode))).then(
      (f) => (pergi ? f() : (matikan = f)),
      (e) => (salah = pesanSalah(e)),
    )
    return () => {
      pergi = true
      matikan()
    }
  })
</script>

<Lembar judul="Scan dengan kamera" {tutup}>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted></video>
  <p class={{ salah }} role="status">{salah || hasil || 'Arahkan kamera ke barcode sampai garisnya terlihat jelas.'}</p>
</Lembar>

<style>
  video {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    background: var(--lempeng);
    border-radius: var(--sudut-luar);
    object-fit: cover;
  }
  p {
    margin-top: 12px;
    font-weight: 600;
  }
  .salah {
    color: var(--bahaya);
  }
</style>
