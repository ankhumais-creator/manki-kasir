<script lang="ts">
  import { data } from '../../aplikasi/data.svelte.ts'
  import { kasir } from '../../aplikasi/kasir.svelte.ts'
  import { t } from '../../inti/bahasa.ts'
  import { dasar, hargaSatuan } from '../../inti/hitung.ts'
  import { boleh } from '../../inti/izin.ts'
  import { jumlah, kali, rp } from '../../inti/uang.ts'
  import Isian from '../../komponen/Isian.svelte'
  import Kata from '../../komponen/Kata.svelte'
  import Lembar from '../../komponen/Lembar.svelte'
  import PapanAngka from '../../komponen/PapanAngka.svelte'
  import Segmen from '../../komponen/Segmen.svelte'
  import Tombol from '../../komponen/Tombol.svelte'
  import Hasil from './Hasil.svelte'
  import { Ketikan, papanKetik } from './ketikan.svelte.ts'

  let { kunci }: { kunci: string } = $props()
  // svelte-ignore state_referenced_locally
  const k = $state.snapshot(kasir.barisnya(kunci))!
  const barang = data.barangnya(k.id)!
  const varian = barang.varian?.find((v) => v.id === k.varian)
  const asal = kasir.keranjang.findIndex((x) => x.kunci === k.kunci)
  const isiAsal = kasir.isi[asal]?.satuan?.isi ?? 1000
  const lain = (kasir.diKeranjang[k.id] ?? 0) - dasar(k.jumlah, isiAsal)

  let bagian = $state<'jumlah' | 'harga' | 'catatan'>('jumlah')
  let satuan = $state(k.satuan ?? '')
  let catatan = $state(k.catatan ?? '')
  const banyak = new Ketikan(jumlah(k.jumlah).replaceAll('.', ''), barang.timbang ? 3 : 0)
  /** Kosong berarti harga biasa. */
  const khusus = new Ketikan(k.harga === undefined ? '' : String(k.harga))

  const isiSatuan = $derived(barang.satuanLain?.find((s) => s.id === satuan))
  const namaSatuan = $derived(isiSatuan?.nama ?? barang.satuan)
  const n = $derived(Math.round(banyak.nilai * 1000))
  const biasa = $derived(
    hargaSatuan(
      { kunci: '', barang, varian, satuan: isiSatuan, jumlah: n, pilihan: [], tambah: 0 },
      lain + dasar(n, isiSatuan?.isi ?? 1000),
      !!kasir.pelanggan?.member,
    ),
  )
  const harga = $derived(khusus.nilai || biasa)
  /** "Beli seharga" bertahan selama jumlah dan harganya tidak disentuh. */
  const tetap = $derived(n === k.jumlah && (khusus.nilai || undefined) === k.harga && satuan === (k.satuan ?? ''))
  const nilai = $derived(tetap && k.seharga ? k.seharga : kali(harga + k.tambah, n))

  function gantiSatuan(id: string) {
    satuan = id
    // Harga khusus berlaku untuk satu satuan saja, dan dus tidak dijual pecahan.
    khusus.isi('')
    if (id && n % 1000) banyak.isi('1')
  }
  const ketik = (t: string) => {
    if (bagian === 'harga') khusus.ketik(t)
    else if (bagian === 'jumlah' && !(t === ',' && satuan)) banyak.ketik(t)
  }

  const tutup = () => (kasir.lembar = null)
  async function simpan() {
    const hargaBaru = khusus.nilai || undefined
    if (hargaBaru !== k.harga && !(await kasir.aturHarga(kunci, hargaBaru))) return
    await kasir.ubahBaris(kunci, {
      satuan: satuan || undefined,
      catatan: catatan.trim() || undefined,
      ...(n !== k.jumlah && { jumlah: n }),
    })
    tutup()
  }
</script>

<Lembar judul={varian ? `${barang.nama} ${varian.nama}` : barang.nama} {tutup} tekan={papanKetik(ketik, simpan)}>
  <Kata
    pilihan={[
      { id: 'jumlah', teks: t('Jumlah', 'Quantity') },
      { id: 'harga', teks: t('Harga', 'Price') },
      { id: 'catatan', teks: t('Catatan', 'Note') },
    ]}
    nilai={bagian}
    onpilih={(b) => (bagian = b)}
    label={t('Yang diubah', 'What to change')}
    peran="pilihan"
  />
  {#if bagian === 'jumlah'}
    <Hasil teks="{banyak.teks || 0} {namaSatuan}" samar={!n}>
      {rp(nilai)} <span class="redup">({rp(harga + k.tambah)} per {namaSatuan})</span>
    </Hasil>
    <div class="cepat">
      {#if barang.satuanLain?.length}
        <Segmen
          label={t('Satuan', 'Unit')}
          kolom={Math.min(3, barang.satuanLain.length + 1)}
          pilihan={[
            { id: '', teks: barang.satuan, ket: rp(barang.harga) },
            ...barang.satuanLain.map((s) => ({ id: s.id, teks: s.nama, ket: t(`isi ${jumlah(s.isi)}, ${rp(s.harga)}`, `holds ${jumlah(s.isi)}, ${rp(s.harga)}`) })),
          ]}
          terpilih={satuan}
          onpilih={gantiSatuan}
        />
      {/if}
      <PapanAngka onketik={ketik} koma={barang.timbang && !satuan} />
    </div>
  {:else if bagian === 'harga'}
    <Hasil teks={rp(harga)} samar={!khusus.nilai}>
      {#if khusus.nilai}{t(`Harga khusus per ${namaSatuan}`, `Special price per ${namaSatuan}`)}{:else}<span class="redup">{t('Harga biasa. Ketik angka buat ganti.', 'Regular price. Type a number to change it.')}</span>{/if}
    </Hasil>
    <div class="cepat">
      {#if khusus.nilai && biasa}
        <Tombol onklik={() => khusus.isi('')}>{t(`Kembali ke harga biasa, ${rp(biasa)}`, `Back to regular price, ${rp(biasa)}`)}</Tombol>
      {:else if !boleh(data.saya!.peran, 'harga')}
        <p class="redup">{t('Harga khusus disetujui atasan pakai PIN.', 'A manager approves special prices with their PIN.')}</p>
      {/if}
      <PapanAngka onketik={ketik} />
    </div>
  {:else}
    <div class="catatan">
      <Isian label={t('Catatan di struk', 'Note on receipt')} bind:nilai={catatan} contoh={t('Misalnya: tanpa gula', 'e.g. no sugar')} maks={60} fokus onenter={() => void simpan()} />
    </div>
  {/if}
  {#snippet kaki()}
    <Tombol ragam="aksi" besar pintas="Enter" onklik={() => void simpan()}>{n ? t('Simpan', 'Save') : t('Hapus dari keranjang', 'Remove from cart')}</Tombol>
  {/snippet}
</Lembar>

<style>
  .cepat {
    display: grid;
    gap: 10px;
  }
  .catatan {
    margin-top: var(--j4);
  }
</style>
