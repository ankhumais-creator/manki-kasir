<script module lang="ts">
  import type { Peran } from '../../inti/jenis.ts'

  export interface IsianOrang {
    /** Kosong untuk pengguna baru. */
    id?: string
    nama: string
    peran: Peran
    pinBaru: string
    /** PIN orang lain yang ternyata belum punya. */
    pinLain: string
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { simpanPengguna } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { NAMA_PERAN } from '../../inti/izin.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Isian from '../../komponen/Isian.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Isi from './Isi.svelte'

  let { id, awal, selesai }: { id: string | null; awal?: IsianOrang; selesai: () => void } = $props()

  const PERAN = Object.entries(NAMA_PERAN) as [Peran, { nama: string; ket: string }][]
  const orang = $derived(data.pengguna.find((p) => p.id === id))
  const asal = $derived<IsianOrang>({ id: id ?? undefined, nama: orang?.nama ?? '', peran: orang?.peran ?? 'kasir', pinBaru: '', pinLain: '' })
  let isi = $state<IsianOrang>(untrack(() => (awal && (awal.id ?? null) === id ? awal : { ...asal })))
  let salah = $state('')

  /** Begitu ada dua orang yang memakai kasir, semuanya perlu PIN. Yang belum punya, biasanya pemiliknya, diisi sekalian di sini. */
  const tanpaPin = $derived(
    isi.peran === 'petugas' || orang?.nonaktif ? undefined : data.pengguna.find((p) => p.id !== id && !p.nonaktif && p.peran !== 'petugas' && !p.pin),
  )

  async function simpan() {
    if (tanpaPin) {
      if (!isi.nama.trim()) throw new Error(t('Isi nama penggunanya.', 'Enter the user’s name.'))
      if (!isi.pinBaru && !orang?.pin) throw new Error(t('Isi PIN-nya, biar tiap orang tercatat atas namanya sendiri.', 'Enter a PIN, so everyone is recorded under their own name.'))
      if (!isi.pinLain) throw new Error(t(`Isi juga PIN ${tanpaPin.nama}.`, `Enter a PIN for ${tanpaPin.nama} too.`))
      await simpanPengguna(tanpaPin.id, { nama: tanpaPin.nama, peran: tanpaPin.peran, pinBaru: isi.pinLain })
    }
    await simpanPengguna(id, { nama: isi.nama, peran: isi.peran, pinBaru: isi.pinBaru || undefined, nonaktif: orang?.nonaktif })
    selesai()
  }
  async function aturAktif(aktif: boolean) {
    if (!orang) return
    salah = ''
    // Dipegang di sini: sesudah ditutup, `id` tidak lagi menunjuk orang ini.
    const { id, nama, peran } = orang
    try {
      await simpanPengguna(id, { nama, peran, nonaktif: !aktif })
      kasir.kabari(aktif ? t(`${nama} aktif lagi`, `${nama} is active again`) : t(`${nama} nggak bisa masuk lagi`, `${nama} can no longer sign in`), () => void simpanPengguna(id, { nama, peran, nonaktif: aktif }))
      selesai()
    } catch (e) {
      salah = pesanSalah(e)
    }
  }
</script>

<Isi bagian="pengguna" {isi} {asal} {simpan}>
  <Isian label={t('Nama', 'Name')} bind:nilai={isi.nama} maks={40} fokus={!id} />
  <div class="peran">
    <p>{t('Boleh apa aja', 'Permissions')}</p>
    <div role="group" aria-label={t('Peran', 'Role')}>
      {#each PERAN as [p, { nama, ket }] (p)}
        <button type="button" aria-pressed={isi.peran === p} onclick={() => (isi.peran = p)}>
          <span><b>{nama}</b><span class="redup">{ket}</span></span>
          {#if isi.peran === p}<Ikon nama="check" />{/if}
        </button>
      {/each}
    </div>
  </div>
  {#if isi.peran !== 'petugas'}
    <Isian
      label={orang?.pin ? t('PIN baru', 'New PIN') : 'PIN'}
      jenis="pin"
      bind:nilai={isi.pinBaru}
      ket={orang?.pin ? t('Kosongkan kalau PIN-nya nggak diganti.', 'Leave empty to keep the current PIN.') : t('4 sampai 6 angka, diketik setiap kali masuk.', '4 to 6 digits, typed at every sign-in.')}
    />
  {/if}
  {#if tanpaPin}
    <Isian label={t(`PIN ${tanpaPin.nama}`, `PIN for ${tanpaPin.nama}`)} jenis="pin" bind:nilai={isi.pinLain} ket={t(`${tanpaPin.nama} belum punya PIN. Kalau ada dua pengguna, tiap orang masuk pakai PIN sendiri.`, `${tanpaPin.nama} has no PIN yet. With two users, each signs in with their own PIN.`)} />
  {/if}
  {#if orang && orang.id !== data.saya?.id}
    <div class="akhir">
      {#if orang.nonaktif}
        <Tombol onklik={() => aturAktif(true)}>{t('Aktifkan lagi', 'Reactivate')}</Tombol>
      {:else}
        <Tombol ragam="bahaya" onklik={() => aturAktif(false)}>{t('Nonaktifkan pengguna ini', 'Deactivate user')}</Tombol>
        <p class="redup catatan">{t('Nggak bisa masuk lagi. Transaksinya tetap tercatat atas namanya.', "They can't sign in anymore. Their sales stay under their name.")}</p>
      {/if}
      {#if salah}<p class="salah" role="alert">{salah}</p>{/if}
    </div>
  {/if}
</Isi>

<style>
  /* Tombol berupa kata: hurufnya sejajar dengan kalimat di bawahnya. */
  .akhir > :global(.bahaya) {
    margin-left: -10px;
  }
  .peran {
    display: grid;
    gap: 5px;
  }
  .peran > p {
    font-weight: 600;
  }
  .peran > div {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut);
    overflow: hidden;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 60px;
    padding: 10px 14px;
    background: var(--kertas);
    line-height: 1.35;
  }
  @media (hover: hover) {
    button:hover {
      background: var(--latar);
    }
  }
  [aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--tinta);
    border-radius: var(--sudut);
  }
  button:focus-visible {
    outline-offset: -4px;
  }
  button > span {
    display: grid;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .salah {
    margin-top: 8px;
    color: var(--bahaya);
    font-weight: 600;
  }
  .catatan {
    margin-left: 10px;
  }
</style>
