<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { MODUL, type IdModul } from '../../inti/modul.ts'
  import Sakelar from '../../komponen/Sakelar.svelte'
  import { bukaPengaturan, type IdBagian } from './buka.svelte.ts'

  const SEMUA = Object.keys(MODUL) as IdModul[]
  /** Yang tidak ada artinya tanpa modul lain. */
  const BUTUH: Partial<Record<IdModul, IdModul[]>> = {
    kasbon: ['pelanggan'], member: ['pelanggan'], poin: ['pelanggan', 'member'],
    resep: ['stok'], seri: ['stok'], kedaluwarsa: ['stok'], pemasok: ['stok'],
  }
  /** Modul yang masih perlu diatur, dan tempat mengaturnya. */
  const ATUR: Partial<Record<IdModul, [IdBagian, string]>> = {
    meja: ['meja', t('Atur meja', 'Set up tables')], dapur: ['dapur', t('Atur dapur dan printer tiket', 'Set up kitchen and ticket printers')],
    pesanan: ['tahap', t('Atur tahapnya', 'Set up stages')], promo: ['promo', t('Atur promo', 'Set up promos')],
    poin: ['poin', t('Atur besar poinnya', 'Set point value')], komisi: ['komisi', t('Atur besar komisinya', 'Set commission')],
    timbang: ['timbangan', t('Atur label timbangan', 'Set up scale labels')],
  }

  /** Kenapa modul ini belum boleh dimatikan. */
  function tertahan(id: IdModul): string {
    const pesanan = [...data.pesanan.values()]
    const buka = id === 'meja' ? pesanan.filter((p) => p.meja) : id === 'pesanan' ? pesanan.filter((p) => p.tahap) : []
    if (buka.length)
      return t(
        `Masih ada ${buka.length} pesanan yang belum selesai. Selesaikan dulu, baru dimatikan`,
        buka.length === 1 ? '1 order is still open. Finish it before turning this off' : `${buka.length} orders are still open. Finish them before turning this off`,
      )
    return id === 'shift' && data.shift ? t('Tutup shift yang berjalan dulu, supaya uang lacinya tercatat', 'Close the open shift first so the cash in the drawer gets recorded') : ''
  }

  async function atur(id: IdModul, nyala: boolean) {
    const ikut = nyala ? (BUTUH[id] ?? []).filter((m) => !data.punya(m)) : SEMUA.filter((m) => BUTUH[m]?.includes(id) && data.punya(m))
    const ubah = [id, ...ikut]
    const salah = nyala ? '' : ubah.map(tertahan).find(Boolean)
    if (salah) return kasir.kabari(salah)
    const lama = data.setelan.modul
    const nama = ubah.map((m) => MODUL[m].nama)
    const tulis = nama.length > 1 ? `${nama.slice(0, -1).join(', ')}${t(' dan ', nama.length > 2 ? ', and ' : ' and ')}${nama.at(-1)}` : nama[0]
    try {
      await aturSetelan({ modul: nyala ? [...lama, ...ubah] : lama.filter((m) => !ubah.includes(m as IdModul)) })
      kasir.kabari(nyala ? t(`${tulis} dinyalakan`, `${tulis} turned on`) : t(`${tulis} dimatikan, datanya tetap tersimpan`, `${tulis} turned off, and its data is kept`), () => void aturSetelan({ modul: lama }))
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<p class="redup">
  {t('Nyalakan yang dipakai tokomu aja, biar layar kasir ringkas. Yang dimatikan cuma hilang dari layar: datanya nggak dihapus dan muncul lagi kalau dinyalakan.', "Turn on only what your shop uses, so checkout stays clean. Turning something off just hides it: its data isn't deleted and comes back when you turn it on.")}
</p>
<ul>
  {#each SEMUA as id (id)}
    {const lanjut = $derived(data.punya(id) ? ATUR[id] : undefined)}
    <li>
      <Sakelar nama={MODUL[id].nama} ket={MODUL[id].ket} nyala={data.punya(id)} onubah={(n) => atur(id, n)} />
      {#if lanjut}<button type="button" onclick={() => bukaPengaturan(lanjut[0])}>{lanjut[1]}</button>{/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    margin-top: 12px;
  }
  li {
    border-top: 1px solid var(--garis);
    padding: 4px 0;
  }
  button {
    min-height: 44px;
    margin-top: -6px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--garis);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
</style>
