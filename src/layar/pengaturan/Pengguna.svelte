<script lang="ts">
  import { untrack } from 'svelte'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { tahanMundur } from '../../aplikasi/kembali.ts'
  import { t } from '../../inti/bahasa.ts'
  import { NAMA_PERAN } from '../../inti/izin.ts'
  import Ikon from '../../komponen/Ikon.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Orang, { type IsianOrang } from './Orang.svelte'

  let { awal }: { awal?: IsianOrang } = $props()

  /** Yang sedang diubah: id pengguna, '' untuk yang baru, null untuk daftarnya. */
  let pilih = $state<string | null>(untrack(() => (awal ? (awal.id ?? '') : null)))

  const aktif = $derived(data.pengguna.filter((p) => !p.nonaktif))
  const nonaktif = $derived(data.pengguna.filter((p) => p.nonaktif))

  const kembali = () => (pilih = null)
  $effect(() => {
    if (pilih !== null) return tahanMundur(() => (kembali(), true))
  })
</script>

{#snippet baris(p: (typeof data.pengguna)[number])}
  <li>
    <button type="button" onclick={() => (pilih = p.id)}>
      <span>
        <b class="potong">{p.nama}{p.id === data.saya?.id ? t(' (kamu)', ' (you)') : ''}</b>
        <span class="redup">{NAMA_PERAN[p.peran].nama}{p.nonaktif || p.peran === 'petugas' ? '' : p.pin ? t(', masuk dengan PIN', ', signs in with a PIN') : t(', belum ada PIN', ', no PIN yet')}</span>
      </span>
      <Ikon nama="caret-right" ukuran={16} />
    </button>
  </li>
{/snippet}

{#if pilih !== null}
  <button type="button" class="kembali" onclick={kembali}><Ikon nama="arrow-left" ukuran={18} />{t('Semua pengguna', 'All users')}</button>
  {#key pilih}<Orang id={pilih || null} {awal} selesai={kembali} />{/key}
{:else}
  <ul>{#each aktif as p (p.id)}{@render baris(p)}{/each}</ul>
  <div class="tambah"><Tombol ikon="user-plus" onklik={() => (pilih = '')}>{t('Tambah pengguna', 'Add user')}</Tombol></div>
  {#if nonaktif.length}
    <h3>{t('Nggak aktif', 'Inactive')}</h3>
    <ul>{#each nonaktif as p (p.id)}{@render baris(p)}{/each}</ul>
  {/if}
{/if}

<style>
  ul {
    display: grid;
    gap: var(--sela);
    border-radius: var(--sudut-luar);
    overflow: hidden;
  }
  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 8px 14px;
    background: var(--kertas);
  }
  @media (hover: hover) {
    li button:hover {
      background: var(--latar);
    }
  }
  li button:focus-visible {
    outline-offset: -4px;
  }
  li button > span {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }
  b {
    font-size: 1rem;
    font-weight: 600;
  }
  .tambah {
    margin-top: 16px;
  }
  h3 {
    margin: 28px 0 8px;
    font-weight: 600;
  }
  .kembali {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    margin-bottom: 8px;
    color: var(--tinta-redup);
    font-weight: 600;
  }
</style>
