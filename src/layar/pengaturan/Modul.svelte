<script lang="ts">
  import { aturSetelan } from '../../aplikasi/aksi.ts'
  import { data, pesanSalah } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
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
    meja: ['meja', 'Atur meja'], dapur: ['dapur', 'Atur dapur dan printer tiket'], pesanan: ['tahap', 'Atur tahapnya'], promo: ['promo', 'Atur promo'],
    poin: ['poin', 'Atur besar poinnya'], komisi: ['komisi', 'Atur besar komisinya'], timbang: ['timbangan', 'Atur label timbangan'],
  }

  /** Kenapa modul ini belum boleh dimatikan. */
  function tertahan(id: IdModul): string {
    const pesanan = [...data.pesanan.values()]
    const buka = id === 'meja' ? pesanan.filter((p) => p.meja) : id === 'pesanan' ? pesanan.filter((p) => p.tahap) : []
    if (buka.length) return `Masih ada ${buka.length} pesanan yang belum selesai. Selesaikan dulu, baru dimatikan`
    return id === 'shift' && data.shift ? 'Tutup shift yang berjalan dulu, supaya uang lacinya tercatat' : ''
  }

  async function atur(id: IdModul, nyala: boolean) {
    const ikut = nyala ? (BUTUH[id] ?? []).filter((m) => !data.punya(m)) : SEMUA.filter((m) => BUTUH[m]?.includes(id) && data.punya(m))
    const ubah = [id, ...ikut]
    const salah = nyala ? '' : ubah.map(tertahan).find(Boolean)
    if (salah) return kasir.kabari(salah)
    const lama = data.setelan.modul
    const nama = ubah.map((m) => MODUL[m].nama)
    const tulis = nama.length > 1 ? `${nama.slice(0, -1).join(', ')} dan ${nama.at(-1)}` : nama[0]
    try {
      await aturSetelan({ modul: nyala ? [...lama, ...ubah] : lama.filter((m) => !ubah.includes(m as IdModul)) })
      kasir.kabari(nyala ? `${tulis} menyala` : `${tulis} mati, datanya tetap tersimpan`, () => void aturSetelan({ modul: lama }))
    } catch (e) {
      kasir.kabari(pesanSalah(e))
    }
  }
</script>

<p class="redup">
  Nyalakan yang dipakai tokomu saja, supaya layar kasir tetap ringkas. Yang dimatikan hanya hilang dari layar: datanya
  tidak dihapus dan muncul lagi saat dinyalakan.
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
