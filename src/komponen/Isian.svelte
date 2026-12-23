<script lang="ts">
  import { angka, bacaJumlah, jumlah } from '../inti/uang.ts'
  import Ikon from './Ikon.svelte'

  /**
   * Satu isian berlabel. Nilainya mengikuti `jenis`: 'uang' rupiah bulat, 'jumlah' per seribu,
   * 'tanggal' "2026-12-31", 'jam' "17:00", selain itu teks. Isian angka yang dikosongkan bernilai undefined.
   */
  let {
    label,
    nilai = $bindable(),
    jenis = 'teks',
    ikon,
    akhiran,
    ket,
    salah,
    contoh,
    maks,
    baris = 1,
    fokus = false,
    saran,
    tanpaLabel = false,
    onubah,
    onenter,
  }: {
    label: string
    nilai: string | number | undefined
    jenis?: 'teks' | 'uang' | 'jumlah' | 'telepon' | 'pin' | 'sandi' | 'tanggal' | 'jam'
    ikon?: string
    /** Satuan di ujung kanan: "%", "kg". */
    akhiran?: string
    ket?: string
    salah?: string
    contoh?: string
    maks?: number
    /** Lebih dari satu: isian panjang. */
    baris?: number
    fokus?: boolean
    /** Usulan yang muncul saat mengetik; isian lain tetap boleh. */
    saran?: string[]
    /** Labelnya hanya untuk pembaca layar, untuk isian di dalam baris daftar. */
    tanpaLabel?: boolean
    onubah?: () => void
    onenter?: (e: KeyboardEvent) => void
  } = $props()

  const id = $props.id()
  const berangka = $derived(jenis === 'uang' || jenis === 'jumlah')
  const tulis = (n: string | number | undefined) =>
    typeof n !== 'number' ? (n ?? '') : jenis === 'uang' ? angka(n) : jumlah(n)
  /** Teks yang sedang diketik, supaya "1," tidak langsung berubah jadi "1". Tidak dipakai lagi kalau nilainya diganti dari luar. */
  let mentah = $state<string | null>(null)
  const bacaMentah = (t: string) => (t ? Math.min(999_999_999, bacaJumlah(t) ?? 0) : undefined)
  const tampil = $derived(mentah !== null && bacaMentah(mentah) === nilai ? mentah : tulis(nilai))

  function ketik(e: Event & { currentTarget: HTMLInputElement | HTMLTextAreaElement }) {
    const el = e.currentTarget
    if (jenis === 'uang') {
      const n = el.value.replace(/\D/g, '')
      nilai = n ? Math.min(999_999_999, Number(n)) : undefined
      el.value = tulis(nilai)
    } else if (jenis === 'jumlah') {
      mentah = el.value = el.value.replace(/[^\d,.]/g, '').replace('.', ',')
      nilai = bacaMentah(mentah)
    } else if (jenis === 'pin') nilai = el.value = el.value.replace(/\D/g, '').slice(0, 6)
    else nilai = el.value
    onubah?.()
  }
  function masuk(e: FocusEvent & { currentTarget: HTMLInputElement }) {
    if (!berangka) return
    // Titik ribuan dilepas selama diketik, karena titik yang diketik berarti koma.
    if (jenis === 'jumlah') mentah = e.currentTarget.value = tulis(nilai).replaceAll('.', '')
    e.currentTarget.select()
  }
  const fokuskan = (el: HTMLElement) => {
    if (fokus) requestAnimationFrame(() => el.focus())
  }
</script>

<div class={['isian', { salah }]}>
  <label for={id} class={{ 'hanya-pembaca': tanpaLabel }}>{label}</label>
  <span class={['kotak', { awal: ikon || jenis === 'uang' }]}>
    {#if ikon}<span class="depan"><Ikon nama={ikon} /></span>{:else if jenis === 'uang'}<span class="depan">Rp</span>{/if}
    {#if baris > 1}
      <textarea {id} rows={baris} value={tulis(nilai)} placeholder={contoh} maxlength={maks} oninput={ketik} aria-describedby="{id}-ket"></textarea>
    {:else}
      <input
        {id}
        class={{ angka: berangka }}
        type={jenis === 'sandi' || jenis === 'pin' ? 'password' : jenis === 'telepon' ? 'tel' : jenis === 'tanggal' ? 'date' : jenis === 'jam' ? 'time' : 'text'}
        inputmode={jenis === 'uang' || jenis === 'pin' ? 'numeric' : jenis === 'jumlah' ? 'decimal' : undefined}
        value={tampil}
        placeholder={contoh}
        maxlength={maks}
        autocomplete="off"
        oninput={ketik}
        onblur={() => (mentah = null)}
        onfocus={masuk}
        onkeydown={(e) => e.key === 'Enter' && onenter?.(e)}
        list={saran?.length ? `${id}-saran` : undefined}
        aria-describedby="{id}-ket"
        aria-invalid={!!salah}
        {@attach fokuskan}
      />
    {/if}
    {#if saran?.length}<datalist id="{id}-saran">{#each saran as s (s)}<option value={s}></option>{/each}</datalist>{/if}
    {#if akhiran}<span class="belakang">{akhiran}</span>{/if}
  </span>
  {#if salah || ket}<p id="{id}-ket" class={salah ? 'galat' : 'redup'}>{salah || ket}</p>{/if}
</div>

<style>
  .isian {
    display: grid;
    gap: 5px;
    align-content: start;
    min-width: 0;
  }
  label {
    font-weight: 600;
  }
  .kotak {
    display: flex;
    align-items: center;
    min-height: 48px;
    background: var(--kertas);
    border-radius: var(--sudut);
    box-shadow: inset 0 0 0 1px var(--garis);
  }
  .kotak:focus-within {
    box-shadow: inset 0 0 0 2px var(--tinta);
  }
  .salah .kotak {
    box-shadow: inset 0 0 0 2px var(--bahaya);
  }
  input,
  textarea {
    flex: 1;
    min-width: 0;
    width: 100%;
    min-height: 48px;
    padding: 0 14px;
    border: 0;
    background: none;
    outline: none;
    font: 550 1rem / 1.4 var(--teks);
    color: inherit;
    resize: none;
  }
  textarea {
    padding-block: 12px;
  }
  .awal input {
    padding-left: 8px;
  }
  .depan {
    padding-left: 14px;
    color: var(--tinta-redup);
    font-weight: 550;
  }
  .belakang {
    padding-right: 14px;
    color: var(--tinta-redup);
    font-weight: 550;
  }
  input::placeholder,
  textarea::placeholder {
    color: var(--tinta-redup);
    opacity: 1;
    font-weight: 500;
  }
  p {
    font-size: var(--h-catatan);
  }
  .galat {
    color: var(--bahaya);
    font-weight: 600;
  }
</style>
