<script lang="ts">
  import '../../komponen/ikon-kelola.ts'
  import { data } from '../../aplikasi/data.svelte.ts'
  import { judulPesanan, kasir } from '../../aplikasi/kasir.svelte.ts'
  import { cetakNota, gabungPesanan, hitungPesanan, kirimNota } from '../../aplikasi/usaha.ts'
  import { t } from '../../inti/bahasa.ts'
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
  const selesaiJanji = (janji: number) => {
    const j = tulisJanji(janji, data.waktu)
    return t(j.lewat ? j.teks : `selesai ${j.teks}`, j.lewat ? j.teks : `due ${j.teks}`)
  }
  const ringkas = $derived(
    p && [
      p.nomor !== kasir.judul && t(`Nomor ${p.nomor}`, `No. ${p.nomor}`),
      p.tahap ? p.janji && selesaiJanji(p.janji) : t(`sejak ${pukul(p.dibuat)} (${lamanya(p.dibuat, data.waktu)})`, `since ${pukul(p.dibuat)} (${lamanya(p.dibuat, data.waktu)})`),
      p.tamu && t(`${p.tamu} orang`, `${p.tamu} ${p.tamu === 1 ? 'guest' : 'guests'}`),
      p.dp > 0 && t(`uang muka ${rp(p.dp)}`, `deposit ${rp(p.dp)}`),
      t(`dicatat ${data.namaPengguna(p.oleh)}`, `added by ${data.namaPengguna(p.oleh)}`),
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
      kasir.kabari(t(`Digabung ke ${judulPesanan(ke)}`, `Merged into ${judulPesanan(ke)}`))
    })
  function selesai() {
    const titip = !!kasir.pesanan?.titip
    kasir.kosongkan()
    kasir.lembar = null
    if (data.punya('meja') || titip) kasir.pindah(titip ? 'pesanan' : 'meja')
  }
</script>

{#if p}
  <Lembar judul={dalam === 'gabung' ? t('Gabung ke pesanan mana?', 'Merge into which order?') : kasir.judul} {tutup}>
    {#if dalam === 'gabung'}
      <Tindakan
        sibuk={kerja.sibuk}
        isi={lain.map((x) => ({ ikon: 'receipt', nama: judulPesanan(x), ket: t(`${rp(hitungPesanan(x).total)}, sejak ${pukul(x.dibuat)}`, `${rp(hitungPesanan(x).total)}, since ${pukul(x.dibuat)}`), onklik: () => gabung(x) }))}
      />
    {:else}
      <p class="redup angka">{ringkas}</p>
      <Tindakan
        sibuk={kerja.sibuk}
        isi={[
          data.punya('meja') && !p.tahap && { ikon: 'arrow-bend-up-right', nama: p.meja ? t('Pindah meja', 'Move table') : t('Taruh di meja', 'Put on a table'), onklik: () => (kasir.lembar = { jenis: 'meja' }) },
          kasir.keranjang.length > 0 && (kasir.keranjang.length > 1 || kasir.keranjang[0].jumlah > 1000) && { ikon: 'users', nama: t('Bagi tagihan', 'Split bill'), ket: t('Satu orang bayar bagiannya dulu', 'One person pays their share first'), onklik: () => (kasir.lembar = { jenis: 'bagi' }) },
          !p.tahap && lain.length > 0 && { ikon: 'stack', nama: t('Gabung dengan pesanan lain', 'Merge with another order'), onklik: () => (dalam = 'gabung') },
          { ikon: 'printer', nama: p.tahap ? t('Cetak nota', 'Print invoice') : t('Cetak tagihan', 'Print bill'), onklik: () => lakukan(cetakNota) },
          { ikon: 'whatsapp-logo', nama: t(`Kirim ${p.tahap ? 'nota' : 'tagihan'} lewat WhatsApp`, `Send ${p.tahap ? 'invoice' : 'bill'} on WhatsApp`), onklik: () => lakukan(async (x) => kirimNota(x)) },
          !!p.tahap && { ikon: 'note-pencil', nama: t('Ubah data titipan', 'Edit drop-off details'), ket: t('Nama, nomor, janji selesai, catatan', 'Name, number, due date, notes'), onklik: () => (kasir.lembar = { jenis: 'titip' }) },
          belumDibayar(p).length > 0 && { ikon: 'hand-coins', nama: t('Tambah uang muka', 'Add deposit'), onklik: () => lakukan(async () => (dalam = 'dp')) },
          data.punya('meja') && !!p.meja && { ikon: 'plus', nama: t('Pesanan terpisah di meja ini', 'Separate order at this table'), onklik: () => void kasir.mulaiMeja(p.meja!) },
          { ikon: 'trash', nama: t('Batalkan pesanan', 'Cancel order'), bahaya: true, onklik: () => (dalam = 'batal') },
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
