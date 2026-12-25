<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { pesananMeja, pindahMeja } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
  import type { Meja } from '../../inti/jenis.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Langkah from '../../komponen/Langkah.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import DaftarMeja from '../pesanan/DaftarMeja.svelte'
  import { Kerja } from './kerja.svelte.ts'

  /** Meja untuk keranjang ini. Meja yang sudah terisi menerima tambahannya; pesanan yang tersimpan langsung dipindah. */
  const kerja = new Kerja()
  const { dasar, meja, tamu: semula, nama: pemesan } = kasir.pesanan ?? {}
  let tamu = $state(semula ?? 0)
  let nama = $state(pemesan ?? '')
  const tutup = () => (kasir.lembar = null)

  function pilih(m: Meja) {
    const isi = pesananMeja(m.id).filter((p) => p.id !== dasar?.id)[0]
    if (dasar) {
      if (m.id === meja) return tutup()
      return void kerja.jalankan(async () => {
        await pindahMeja(dasar, m.id)
        tutup()
        kasir.kabari(t(`Dipindah ke meja ${m.nama}`, `Moved to table ${m.nama}`))
      })
    }
    if (isi && kasir.keranjang.length) {
      kasir.tambahKe(isi.id)
      return kasir.kabari(t(`Ditambahkan ke pesanan meja ${m.nama}`, `Added to table ${m.nama}'s order`))
    }
    if (isi) return void kasir.bukaPesanan(isi.id)
    kasir.aturPesanan({ meja: m.id, tamu: tamu || undefined, nama: undefined })
    tutup()
  }
  function ubahTamu(n: number) {
    tamu = n
    if (meja) kasir.aturPesanan({ tamu: n || undefined })
  }
  function bawaPulang() {
    kasir.aturPesanan({ meja: undefined, tamu: undefined, nama: nama.trim() || undefined })
    tutup()
  }
</script>

<Lembar judul={dasar ? t('Pindah ke meja mana?', 'Move to which table?') : t('Meja berapa?', 'Which table?')} {tutup}>
  <DaftarMeja onpilih={pilih} kini={meja} />
  <div class="tamu">
    <span>{t('Berapa orang', 'Guests')}</span>
    <Langkah nilai={tamu} tulis={tamu ? String(tamu) : '-'} maks={99} label={t('tamu', 'guests')} onubah={ubahTamu} />
  </div>
  <div class="pulang">
    <Isian label={t('Dibawa pulang atas nama', 'Takeout name')} bind:nilai={nama} contoh={t('Boleh kosong', 'Optional')} maks={40} onenter={bawaPulang} />
    <Tombol onklik={bawaPulang}>{t('Bawa pulang', 'Takeout')}</Tombol>
  </div>
  {#if data.punya('pesanan') && !dasar}
    <Tombol ragam="polos" onklik={() => (kasir.lembar = { jenis: 'titip' })}>{t('Titipan, diambil nanti', 'Drop-off, pick up later')}</Tombol>
  {/if}
</Lembar>

<style>
  .tamu {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: var(--j4) 0;
    padding: 6px 6px 6px 16px;
    border-radius: var(--sudut);
    background: var(--kertas);
    font-weight: 600;
  }
  .pulang {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 8px;
    margin-bottom: 8px;
  }
  .pulang :global(button) {
    min-height: 52px;
  }
</style>
