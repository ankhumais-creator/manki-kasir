import type { BarisJual, Promo, Seribu } from './jenis.ts'
import type { BarisKeranjang } from './hitung.ts'
import { geserTanggal, tanggal } from './jam.ts'
import { persen } from './uang.ts'

/** Promo yang berlaku pada saat ini untuk pembeli ini. Jam yang melewati tengah malam ikut hari mulainya. */
export function promoAktif(semua: Promo[], waktu: number, member: boolean): Promo[] {
  const d = new Date(waktu)
  const menit = d.getHours() * 60 + d.getMinutes()
  return semua.filter((p) => {
    if (p.nonaktif || (p.member && !member)) return false
    let tgl = tanggal(waktu), hari = d.getDay()
    if (p.jam) {
      const [awal, akhir] = p.jam
      const lewatMalam = akhir <= awal
      if (lewatMalam ? menit < awal && menit >= akhir : menit < awal || menit >= akhir) return false
      if (lewatMalam && menit < akhir) (tgl = geserTanggal(tgl, -1)), (hari = (hari + 6) % 7)
    }
    return (!p.mulai || tgl >= p.mulai) && (!p.sampai || tgl <= p.sampai) && (!p.hari?.length || p.hari.includes(hari))
  })
}

const kena = (p: Promo, b: BarisKeranjang) =>
  p.barang?.length || p.kategori?.length ? !!p.barang?.includes(b.barang.id) || !!p.kategori?.includes(b.barang.kategori) : true

export interface PotonganPromo {
  nilai: number
  nama: string
}

/** Potongan terbesar untuk tiap baris yang tidak dipotong atau diberi harga sendiri oleh kasir. Kuncinya nomor baris. */
export function potonganPromo(keranjang: BarisKeranjang[], baris: BarisJual[], promo: Promo[]): Map<number, PotonganPromo> {
  const hasil = new Map<number, PotonganPromo>()
  const usul = (i: number, nilai: number, nama: string) => {
    nilai = Math.min(Math.round(nilai), baris[i].kotor)
    if (nilai > (hasil.get(i)?.nilai ?? 0)) hasil.set(i, { nilai, nama })
  }
  const boleh = keranjang.map((b, i) => ({ b, i })).filter(({ b }) => !b.potongan && b.harga === undefined && b.seharga === undefined)
  const dasar = (i: number): Seribu => Math.round((baris[i].jumlah * baris[i].isi) / 1000)

  for (const p of promo) {
    if (p.jenis === 'struk') continue
    const cocok = boleh.filter(({ b }) => kena(p, b))
    // Jumlah minimal dan "gratis" dihitung per barang, apa pun variannya.
    const kelompok = new Map<string, number[]>()
    for (const { b, i } of cocok) kelompok.set(b.barang.id, [...(kelompok.get(b.barang.id) ?? []), i])
    for (const isi of kelompok.values()) {
      const jumlah = isi.reduce((t, i) => t + dasar(i), 0)
      if (jumlah < (p.minimal ?? 0)) continue
      if (p.jenis === 'gratis') {
        let gratis = Math.floor(jumlah / 1000 / ((p.beli ?? 1) + p.nilai)) * p.nilai * 1000
        // Yang termurah yang gratis, supaya tidak bisa diakali dengan varian mahal.
        const murah = isi.map((i) => ({ i, harga: baris[i].kotor / dasar(i) })).sort((x, y) => x.harga - y.harga)
        for (const { i, harga } of murah) {
          const ambil = Math.min(gratis, dasar(i))
          if (ambil > 0) usul(i, harga * ambil, p.nama)
          gratis -= ambil
        }
        continue
      }
      for (const i of isi) {
        const { kotor } = baris[i], n = dasar(i) / 1000
        if (p.jenis === 'persen') usul(i, persen(kotor, p.nilai), p.nama)
        else if (p.jenis === 'rupiah') usul(i, p.nilai * n, p.nama)
        else usul(i, kotor - (p.nilai + keranjang[i].tambah / (baris[i].isi / 1000)) * n, p.nama)
      }
    }
  }
  return hasil
}

/** Potongan terbesar untuk seluruh struk. */
export function promoStruk(subtotal: number, promo: Promo[]): PotonganPromo | undefined {
  const cocok = promo
    .filter((p) => p.jenis === 'struk' && subtotal >= (p.minimal ?? 0))
    .map((p) => ({ nilai: persen(subtotal, p.nilai), nama: p.nama }))
    .filter((p) => p.nilai > 0)
  return cocok.sort((a, b) => b.nilai - a.nilai)[0]
}
