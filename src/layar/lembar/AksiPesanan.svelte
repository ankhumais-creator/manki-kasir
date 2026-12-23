<script lang="ts">
  import '../../komponen/ikon-kelola.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir } from '../../aplikasi/kasir.svelte.ts'
  import { cetakNota, gabungPesanan, hitungPesanan, kirimNota } from '../../aplikasi/usaha.ts'
  import type { Pesanan } from '../../inti/jenis.ts'
  import { pukul } from '../../inti/jam.ts'
  import { belumDibayar } from '../../inti/pesanan.ts'
  import { rp } from '../../inti/uang.ts'
  import Lembar from '../../komponen/Lembar.svelte'
  import Batalkan from '../pesanan/Batalkan.svelte'
  import { lamanya, tulisJanji } from '../pesanan/janji.ts'
  import Tindakan from '../pesanan/Tindakan.svelte'
  import UangMuka from '../pesanan/UangMuka.svelte'
  import { Kerja } from './kerja.svelte.ts'

  /** Pesanan yang sedang terbuka di keranjang. Tambahan yang belum disimpan ikut disimpan sebelum tagihannya dicetak atau digabung. */
  const kerja = new Kerja()
  const id = kasir.pesanan!.dasar!.id
  const p = $derived(data.pesanan.get(id))
  let dalam = $state<'' | 'gabung' | 'dp' | 'batal'>('')
  const tutup = () => (dalam === 'gabung' ? (dalam = '') : (kasir.lembar = null))

  const lain = $derived([...data.pesanan.values()].filter((x) => x.id !== id && !x.tahap && belumDibayar(x).length).sort((a, b) => b.dibuat - a.dibuat))
  const ringkas = $derived(
    p && [
      p.nomor !== kasir.judul && `Nomor ${p.nomor}`,
      p.tahap ? p.janji && `selesai ${tulisJanji(p.janji, data.waktu).teks}` : `sejak ${pukul(p.dibuat)} (${lamanya(p.dibuat, data.waktu)})`,
      p.tamu && `${p.tamu} orang`,
      p.dp > 0 && `uang muka ${rp(p.dp)}`,
      `dicatat ${data.namaPengguna(p.oleh)}`,
    ].filter(Boolean).join(', '),
  )

  const lakukan = (apa: (p: Pesanan) => Promise<unknown>) =>
    void kerja.jalankan(async () => {
      const kini = await kasir.simpanDiTempat()
      if (kini) await apa(kini)
    })
  const gabung = (ke: Pesanan) =>
    lakukan(async (dari) => {
      kasir.kosongkan()
      await gabungPesanan(dari, ke)
      await kasir.bukaPesanan(ke.id)
      kasir.kabari(`Digabung ke ${judulPesanan(ke)}`)
    })
  function selesai() {
    const titip = !!kasir.pesanan?.titip
    kasir.kosongkan()
    kasir.lembar = null
    if (data.punya('meja') || titip) kasir.pindah(titip ? 'pesanan' : 'meja')
  }
</script>

{#if p}
  <Lembar judul={dalam === 'gabung' ? 'Gabung ke pesanan mana?' : kasir.judul} {tutup}>
    {#if dalam === 'gabung'}
      <Tindakan
        sibuk={kerja.sibuk}
        isi={lain.map((x) => ({ ikon: 'receipt', nama: judulPesanan(x), ket: `${rp(hitungPesanan(x).total)}, sejak ${pukul(x.dibuat)}`, onklik: () => gabung(x) }))}
      />
    {:else}
      <p class="redup angka">{ringkas}</p>
      <Tindakan
        sibuk={kerja.sibuk}
        isi={[
          data.punya('meja') && !p.tahap && { ikon: 'arrow-bend-up-right', nama: p.meja ? 'Pindah meja' : 'Taruh di meja', onklik: () => (kasir.lembar = { jenis: 'meja' }) },
          kasir.keranjang.length > 0 && (kasir.keranjang.length > 1 || kasir.keranjang[0].jumlah > 1000) && { ikon: 'users', nama: 'Bagi tagihan', ket: 'Satu orang bayar miliknya dulu', onklik: () => (kasir.lembar = { jenis: 'bagi' }) },
          !p.tahap && lain.length > 0 && { ikon: 'stack', nama: 'Gabung dengan pesanan lain', onklik: () => (dalam = 'gabung') },
          { ikon: 'printer', nama: p.tahap ? 'Cetak nota' : 'Cetak tagihan', onklik: () => lakukan(cetakNota) },
          { ikon: 'whatsapp-logo', nama: `Kirim ${p.tahap ? 'nota' : 'tagihan'} lewat WhatsApp`, onklik: () => lakukan(async (x) => kirimNota(x)) },
          !!p.tahap && { ikon: 'note-pencil', nama: 'Ubah data titipan', ket: 'Nama, nomor, janji selesai, catatan', onklik: () => (kasir.lembar = { jenis: 'titip' }) },
          belumDibayar(p).length > 0 && { ikon: 'hand-coins', nama: 'Tambah uang muka', onklik: () => lakukan(async () => (dalam = 'dp')) },
          data.punya('meja') && !!p.meja && { ikon: 'plus', nama: 'Pesanan terpisah di meja ini', onklik: () => void kasir.mulaiMeja(p.meja!) },
          { ikon: 'trash', nama: 'Batalkan pesanan', bahaya: true, onklik: () => (dalam = 'batal') },
        ]}
      />
    {/if}
  </Lembar>
  {#if dalam === 'dp'}<UangMuka {p} tutup={() => (dalam = '')} />{/if}
  {#if dalam === 'batal'}<Batalkan {p} tutup={() => (dalam = '')} {selesai} />{/if}
{/if}

<style>
  p {
    margin: -4px 0 14px;
  }
</style>
