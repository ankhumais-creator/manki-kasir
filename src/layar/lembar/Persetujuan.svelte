<script lang="ts">
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import type { Izin } from '../../inti/izin.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Pin from '../../komponen/Pin.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import { KetikanPin, papanKetik } from './ketikan.svelte.ts'

  /** Atasan memasukkan PIN di perangkat kasir, lalu yang tadi diminta langsung jalan. */
  let { izin, untuk }: { izin: Izin; untuk: string } = $props()
  // svelte-ignore state_referenced_locally
  const atasan = kasir.penyetuju(izin)
  let id = $state(atasan[0]?.id ?? '')
  let salah = $state('')
  let sibuk = $state(false)
  const pin = new KetikanPin()

  const tutup = () => kasir.persetujuan?.jawab(null)
  const ketik = (t: string) => {
    salah = ''
    pin.ketik(t)
  }
  async function setuju() {
    if (pin.teks.length < 4 || sibuk) return
    sibuk = true
    try {
      if (!(await kasir.setujui(id, pin.teks))) salah = 'PIN salah. Coba lagi.'
    } catch (e) {
      salah = pesanSalah(e)
    }
    pin.isi('')
    sibuk = false
  }
</script>

<Lembar judul="Perlu persetujuan" {tutup} tekan={papanKetik(ketik, () => void setuju())}>
  <p class="untuk">{untuk}.</p>
  {#if atasan.length}
    <div class="isi">
      {#if atasan.length > 1}
        <Segmen
          label="Yang menyetujui"
          kolom={Math.min(3, atasan.length)}
          pilihan={atasan.map((p) => ({ id: p.id, teks: p.nama }))}
          terpilih={id}
          onpilih={(x) => ((id = x), (salah = ''), pin.isi(''))}
        />
      {/if}
      <Pin teks={pin.teks} {ketik} {salah} ket="PIN {atasan.find((p) => p.id === id)?.nama}" />
    </div>
  {:else}
    <p class="redup">
      Belum ada pemilik atau admin yang punya PIN di perangkat ini. Minta pemilik masuk, lalu membuat PIN di Pengaturan, Pengguna.
    </p>
  {/if}
  {#snippet kaki()}
    {#if atasan.length}
      <Tombol ragam="aksi" besar pintas="Enter" nonaktif={pin.teks.length < 4 || sibuk} onklik={() => void setuju()}>Setujui</Tombol>
    {:else}
      <Tombol besar onklik={tutup}>Mengerti</Tombol>
    {/if}
  {/snippet}
</Lembar>

<style>
  .untuk {
    margin-bottom: var(--j4);
    font-size: var(--h-nama);
    font-weight: 600;
  }
  .isi {
    display: grid;
    gap: var(--j5);
  }
</style>
