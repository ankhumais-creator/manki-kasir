<script lang="ts">
  import { pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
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
      if (!(await kasir.setujui(id, pin.teks))) salah = t('PIN salah. Coba lagi.', 'Wrong PIN. Try again.')
    } catch (e) {
      salah = pesanSalah(e)
    }
    pin.isi('')
    sibuk = false
  }
</script>

<Lembar judul={t('Perlu persetujuan', 'Approval needed')} {tutup} tekan={papanKetik(ketik, () => void setuju())}>
  <p class="untuk">{untuk}.</p>
  {#if atasan.length}
    <div class="isi">
      {#if atasan.length > 1}
        <Segmen
          label={t('Yang menyetujui', 'Approver')}
          kolom={Math.min(3, atasan.length)}
          pilihan={atasan.map((p) => ({ id: p.id, teks: p.nama }))}
          terpilih={id}
          onpilih={(x) => ((id = x), (salah = ''), pin.isi(''))}
        />
      {/if}
      <Pin teks={pin.teks} {ketik} {salah} ket={t(`PIN ${atasan.find((p) => p.id === id)?.nama}`, `${atasan.find((p) => p.id === id)?.nama}'s PIN`)} />
    </div>
  {:else}
    <p class="redup">
      {t('Belum ada pemilik atau admin yang punya PIN di perangkat ini. Minta pemilik masuk, lalu bikin PIN di Pengaturan, Pengguna.', 'No owner or admin on this device has a PIN. Ask the owner to sign in, then set one in Settings, Users.')}
    </p>
  {/if}
  {#snippet kaki()}
    {#if atasan.length}
      <Tombol ragam="aksi" besar pintas="Enter" nonaktif={pin.teks.length < 4 || sibuk} onklik={() => void setuju()}>{t('Setujui', 'Approve')}</Tombol>
    {:else}
      <Tombol besar onklik={tutup}>{t('Oke', 'Got it')}</Tombol>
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
