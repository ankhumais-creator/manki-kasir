<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { hargaSatuan } from '../../inti/hitung.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { angka, jumlah, kali, rp, denganSatuan } from '../../inti/uang.ts'
  import Kata from '../../komponen/Kata.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  /** `kunci`: mengubah baris yang sudah ada. Tanpa itu takarannya ditambahkan. */
  let { id, varian, kunci, pilihan = [], tambah = 0 }: {
    id: string
    varian?: string
    kunci?: string
    pilihan?: string[]
    tambah?: number
  } = $props()

  // Lembarnya dibuat ulang tiap kali dibuka, jadi cukup dibaca sekali.
  // svelte-ignore state_referenced_locally
  const awal = { id, varian, kunci, pilihan, tambah }
  const barang = data.barangnya(awal.id)!
  const { satuan } = barang
  const isiVarian = barang.varian?.find((v) => v.id === awal.varian)
  const semula = awal.kunci ? kasir.barisnya(awal.kunci) : undefined
  const tambahan = semula?.tambah ?? awal.tambah
  /** Barang yang sama di baris lain ikut menentukan harga bertingkat. */
  const lain = (kasir.diKeranjang[barang.id] ?? 0) - (semula?.jumlah ?? 0)
  const nama = /^(kg|kilo|g|gr|gram|ons)$/i.test(satuan) ? t('Berat', 'Weight') : /^(m|cm|meter)$/i.test(satuan) ? t('Panjang', 'Length') : t('Takaran', 'Amount')

  const harga = (n: Seribu) =>
    tambahan +
    hargaSatuan(
      { kunci: '', barang, varian: isiVarian, jumlah: n, pilihan: [], tambah: 0, harga: semula?.harga },
      lain + n,
      !!kasir.pelanggan?.member,
    )
  const tanpaHarga = !harga(0)

  let cara = $state<'takar' | 'uang'>(semula?.seharga ? 'uang' : 'takar')
  const takar = new Ketikan(semula ? jumlah(semula.jumlah).replaceAll('.', '') : '', 3)
  const uang = new Ketikan(semula?.seharga ? String(semula.seharga) : '')
  const banyak = $derived.by((): Seribu => {
    if (cara === 'takar') return Math.round(takar.nilai * 1000)
    let n = 0
    // Harga bertingkat turun begitu takarannya cukup banyak, jadi dihitung sampai tetap.
    for (let i = 0; i < 3; i++) n = Math.round((uang.nilai * 1000) / harga(n))
    return n
  })
  const ketik = (t: string) => (cara === 'takar' ? takar : uang).ketik(t)

  const tutup = () => (kasir.lembar = null)
  function simpan() {
    if (!banyak) return
    const seharga = cara === 'uang' ? uang.nilai : undefined
    kasir.cari = ''
    if (kunci) kasir.ubahBaris(kunci, { jumlah: banyak, seharga })
    else if (tanpaHarga) return void (kasir.lembar = { jenis: 'harga', id, varian, jumlah: banyak, pilihan, tambah })
    else kasir.masukkan({ id, varian, jumlah: banyak, seharga, pilihan, tambah })
    tutup()
  }
</script>

<Lembar judul={isiVarian ? `${barang.nama} ${isiVarian.nama}` : barang.nama} {tutup} tekan={papanKetik(ketik, simpan)}>
  {#if !tanpaHarga}
    <Kata
      pilihan={[
        { id: 'takar', teks: nama },
        { id: 'uang', teks: t('Beli seharga', 'By price') },
      ]}
      nilai={cara}
      onpilih={(c) => (cara = c)}
      label={t('Cara hitung', 'How to measure')}
      peran="pilihan"
    />
  {/if}
  <Hasil teks={cara === 'takar' ? `${takar.teks || 0} ${satuan}` : rp(uang.nilai)} samar={!banyak}>
    {#if tanpaHarga}<span class="redup">{t('Harganya diisi habis ini.', 'You’ll enter the price next.')}</span>
    {:else if cara === 'takar'}{rp(kali(harga(banyak), banyak))} <span class="redup">({rp(harga(banyak))} per {satuan})</span>
    {:else}{t('Dapat', 'You get')} {denganSatuan(banyak, satuan)} <span class="redup">({rp(harga(banyak))} per {satuan})</span>{/if}
    {#if !kunci && lain > 0}<br /><span class="redup">{t(`Di keranjang sudah ada ${denganSatuan(lain, satuan)}, jadi ${denganSatuan(lain + banyak, satuan)}.`, `The cart already has ${denganSatuan(lain, satuan)}, making ${denganSatuan(lain + banyak, satuan)} total.`)}</span>{/if}
  </Hasil>
  <div class="cepat">
    {#if cara === 'takar'}
      <Segmen
        label={t(`${nama} yang sering dipakai`, `Common ${nama.toLowerCase()} values`)}
        pilihan={[250, 500, 1000, 2000, 5000].map((n) => ({ id: n, teks: jumlah(n) }))}
        terpilih={banyak}
        onpilih={(n) => takar.isi(jumlah(n))}
      />
    {:else}
      <Segmen
        label={t('Nominal yang sering dipakai', 'Common amounts')}
        pilihan={[5000, 10_000, 20_000, 50_000].map((n) => ({ id: n, teks: angka(n) }))}
        terpilih={uang.nilai}
        onpilih={(n) => uang.isi(String(n))}
      />
    {/if}
    <PapanAngka onketik={ketik} koma={cara === 'takar'} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!banyak} onklik={simpan}>
      {kunci ? t('Ubah', 'Update') : tanpaHarga ? t('Lanjut isi harga', 'Next: price') : t('Masukkan', 'Add')}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  .cepat {
    display: grid;
    gap: 10px;
  }
</style>
