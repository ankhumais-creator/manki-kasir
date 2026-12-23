<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { hargaSatuan } from '../../inti/hitung.ts'
  import type { Seribu } from '../../inti/jenis.ts'
  import { angka, jumlah, kali, rp } from '../../inti/uang.ts'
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
  const nama = /^(kg|kilo|g|gr|gram|ons)$/i.test(satuan) ? 'Berat' : /^(m|cm|meter)$/i.test(satuan) ? 'Panjang' : 'Takaran'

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
        { id: 'uang', teks: 'Beli seharga' },
      ]}
      nilai={cara}
      onpilih={(c) => (cara = c)}
      label="Cara menakar"
      peran="pilihan"
    />
  {/if}
  <Hasil teks={cara === 'takar' ? `${takar.teks || 0} ${satuan}` : rp(uang.nilai)} samar={!banyak}>
    {#if tanpaHarga}<span class="redup">Harganya diisi sesudah ini.</span>
    {:else if cara === 'takar'}{rp(kali(harga(banyak), banyak))} <span class="redup">({rp(harga(banyak))} per {satuan})</span>
    {:else}Dapat {jumlah(banyak)} {satuan} <span class="redup">({rp(harga(banyak))} per {satuan})</span>{/if}
    {#if !kunci && lain > 0}<br /><span class="redup">Di keranjang sudah ada {jumlah(lain)} {satuan}, jadi {jumlah(lain + banyak)} {satuan}.</span>{/if}
  </Hasil>
  <div class="cepat">
    {#if cara === 'takar'}
      <Segmen
        label="{nama} yang sering"
        pilihan={[250, 500, 1000, 2000, 5000].map((n) => ({ id: n, teks: jumlah(n) }))}
        terpilih={banyak}
        onpilih={(n) => takar.isi(jumlah(n))}
      />
    {:else}
      <Segmen
        label="Uang yang sering"
        pilihan={[5000, 10_000, 20_000, 50_000].map((n) => ({ id: n, teks: angka(n) }))}
        terpilih={uang.nilai}
        onpilih={(n) => uang.isi(String(n))}
      />
    {/if}
    <PapanAngka onketik={ketik} koma={cara === 'takar'} />
  </div>
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" nonaktif={!banyak} onklik={simpan}>
      {kunci ? 'Ubah' : tanpaHarga ? 'Lanjut isi harga' : 'Masukkan'}
    </Tombol>
  {/snippet}
</Lembar>

<style>
  .cepat {
    display: grid;
    gap: 10px;
  }
</style>
