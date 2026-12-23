import type {
  BahanTerpakai, Barang, BarisJual, BarisRetur, Bayar, IsiJual, Poin, Potongan, Promo, SatuanLain, Seribu, Setelan, StatusJual, Varian,
} from './jenis.ts'
import { geserTanggal } from './jam.ts'
import { potonganPromo, promoStruk } from './promo.ts'
import { bagi, kali, nilaiPotongan, persen } from './uang.ts'

/** Satu baris keranjang: barang dan yang dipilih pembeli. Harganya baru dihitung oleh `hitung`. */
export interface BarisKeranjang {
  kunci: string
  barang: Barang
  varian?: Varian
  satuan?: SatuanLain
  jumlah: Seribu
  pilihan: string[]
  /** Tambahan harga dari pilihan, per satuan. */
  tambah: number
  /** Harga yang diketik kasir. */
  harga?: number
  /** Beli seharga uang tertentu: gula Rp10.000. */
  seharga?: number
  potongan?: Potongan
  catatan?: string
  petugas?: string
  seri?: string[]
}

export interface Aturan {
  pajak: Setelan['pajak']
  layanan: number
  bulat: Setelan['bulat']
  member: boolean
  potongan?: Potongan | null
  /** Pembulatan hanya untuk bayar tunai penuh. */
  tunai: boolean
  /** Modal rata-rata (rupiah per seribu satuan dasar) menurut kunci stok. */
  modal: (sku: string) => number
  /** Yang sedang berlaku saja, lihat `promoAktif`. */
  promo?: Promo[]
  /** Untuk jasa yang tidak mengatur komisinya sendiri. Barang berstok hanya berkomisi kalau diatur di barangnya. */
  komisi?: Potongan
  /** Hari ini, untuk menghitung akhir garansi. */
  tgl?: string
}

export const kunciStok = (barang: string, varian?: string) => (varian ? `${barang}:${varian}` : barang)
export const dasar = (jumlah: Seribu, isi: Seribu): Seribu => Math.round((jumlah * isi) / 1000)

/**
 * Harga satu satuan sebelum pilihan: yang termurah antara harga biasa, bertingkat, dan member.
 * Selisih harga varian tetap ikut, supaya ukuran XL tidak jadi semurah ukuran S saat harga grosir berlaku.
 */
export function hargaSatuan(b: BarisKeranjang, jumlahDasar: Seribu, member: boolean): number {
  if (b.harga !== undefined) return b.harga
  if (b.satuan) return b.satuan.harga
  const { barang } = b
  let harga = barang.harga
  for (const g of barang.grosir ?? []) if (jumlahDasar >= g.mulai) harga = Math.min(harga, g.harga)
  if (member && barang.hargaMember) harga = Math.min(harga, barang.hargaMember)
  return harga + (b.varian?.harga === undefined ? 0 : b.varian.harga - barang.harga)
}

export function bulatkan(total: number, { kelipatan, arah }: Setelan['bulat']): number {
  if (!kelipatan) return 0
  const cara = arah === 'atas' ? Math.ceil : arah === 'bawah' ? Math.floor : Math.round
  return cara(total / kelipatan) * kelipatan - total
}

export type Hitungan = Pick<IsiJual, 'baris' | 'kotor' | 'potongan' | 'layanan' | 'pajak' | 'bulat' | 'total' | 'promo'> & {
  /** Jumlah sesudah potongan baris, sebelum potongan struk. */
  subtotal: number
  potonganStruk: number
}

const jumlahkan = <T>(a: T[], f: (x: T) => number) => a.reduce((t, x) => t + f(x), 0)

/** Urutannya tetap: harga, potongan baris, potongan struk, layanan, pajak, pembulatan. */
export function hitung(keranjang: BarisKeranjang[], aturan: Aturan): Hitungan {
  const { pajak, member, promo = [] } = aturan
  // Harga bertingkat melihat jumlah barang yang sama di seluruh keranjang, apa pun variannya.
  const semua = new Map<string, Seribu>()
  for (const b of keranjang)
    semua.set(b.barang.id, (semua.get(b.barang.id) ?? 0) + dasar(b.jumlah, b.satuan?.isi ?? 1000))

  const baris = keranjang.map((b): BarisJual => {
    const harga = hargaSatuan(b, semua.get(b.barang.id)!, member) + b.tambah
    const kotor = b.seharga ?? kali(harga, b.jumlah)
    const sku = kunciStok(b.barang.id, b.varian?.id)
    const isi = b.satuan?.isi ?? 1000
    const jumlahDasar = dasar(b.jumlah, isi)
    const resep = b.barang.lacak ? undefined : (b.varian?.resep ?? b.barang.resep)
    const bahan = resep?.map((r): BahanTerpakai => {
      const jumlah = dasar(jumlahDasar, r.jumlah)
      return { sku: r.sku, jumlah, modal: Math.round((aturan.modal(r.sku) * jumlah) / 1_000_000) }
    })
    return {
      sku,
      nama: b.varian ? `${b.barang.nama} ${b.varian.nama}` : b.barang.nama,
      jumlah: b.jumlah,
      satuan: b.satuan?.nama ?? b.barang.satuan,
      isi,
      harga,
      kotor,
      potongan: nilaiPotongan(kotor, b.potongan),
      bagi: 0,
      layanan: 0,
      pajak: 0,
      total: 0,
      modal: bahan ? jumlahkan(bahan, (x) => x.modal) : Math.round((aturan.modal(sku) * jumlahDasar) / 1_000_000),
      lacak: b.barang.lacak,
      ...(b.pilihan.length && { pilihan: b.pilihan }),
      ...(b.catatan && { catatan: b.catatan }),
      ...(bahan?.length && { bahan }),
      ...(b.seri?.length && { seri: b.seri }),
      ...(b.barang.garansi && aturan.tgl && { garansi: geserTanggal(aturan.tgl, b.barang.garansi) }),
      ...(b.petugas && { petugas: b.petugas }),
      ...(b.harga !== undefined && b.barang.harga && { semula: hargaSatuan({ ...b, harga: undefined }, semua.get(b.barang.id)!, member) + b.tambah }),
    }
  })
  // Potongan yang diketik kasir mengalahkan promo; keduanya tidak pernah ditumpuk di satu baris.
  for (const [i, p] of potonganPromo(keranjang, baris, promo)) (baris[i].potongan = p.nilai), (baris[i].promo = p.nama)

  const bersih = baris.map((b) => b.kotor - b.potongan)
  const subtotal = jumlahkan(bersih, (n) => n)
  const promoSemua = aturan.potongan ? undefined : promoStruk(subtotal, promo)
  const potonganStruk = promoSemua?.nilai ?? nilaiPotongan(subtotal, aturan.potongan)
  bagi(potonganStruk, bersih).forEach((n, i) => (baris[i].bagi = n))

  const dibayar = baris.map((b, i) => bersih[i] - b.bagi)
  const layanan = persen(subtotal - potonganStruk, aturan.layanan)
  bagi(layanan, dibayar).forEach((n, i) => (baris[i].layanan = n))

  const kena = baris.map((b, i) => (keranjang[i].barang.bebasPajak ? 0 : dibayar[i] + b.layanan))
  const dasarPajak = jumlahkan(kena, (n) => n)
  const nilaiPajak =
    pajak.cara === 'tambah' ? persen(dasarPajak, pajak.persen)
    : pajak.cara === 'termasuk' ? Math.round((dasarPajak * pajak.persen) / (10_000 + pajak.persen))
    : 0
  if (nilaiPajak) bagi(nilaiPajak, kena).forEach((n, i) => (baris[i].pajak = n))

  baris.forEach((b, i) => {
    b.total = dibayar[i] + b.layanan + (pajak.cara === 'tambah' ? b.pajak : 0)
    const { barang } = keranjang[i]
    const komisi = barang.komisi ?? (barang.lacak ? undefined : aturan.komisi)
    if (!b.petugas || !komisi?.nilai) return
    const nilai = dibayar[i] - (pajak.cara === 'termasuk' ? b.pajak : 0)
    b.komisi = Math.min(nilai, komisi.jenis === 'persen' ? persen(nilai, komisi.nilai) : kali(komisi.nilai, b.jumlah))
  })
  const total = jumlahkan(baris, (b) => b.total)
  const bulat = aturan.tunai ? bulatkan(total, aturan.bulat) : 0
  return {
    baris,
    kotor: jumlahkan(baris, (b) => b.kotor),
    subtotal,
    potonganStruk,
    ...(promoSemua && { promo: promoSemua.nama }),
    potongan: jumlahkan(baris, (b) => b.potongan) + potonganStruk,
    layanan,
    pajak: nilaiPajak,
    bulat,
    total: total + bulat,
  }
}

/**
 * Retur sebagian. Tiap baris dihitung dari jumlah yang sudah diretur sejauh ini, jadi
 * berapa kali pun dicicil, jumlah semua returnya tepat sama dengan struk asalnya.
 */
export function hitungRetur(
  jual: IsiJual,
  status: StatusJual | undefined,
  /** `masukStok`: barangnya (atau bahannya) kembali ke rak. */
  ambil: { i: number; jumlah: Seribu; masukStok: boolean; seri?: string[] }[],
  batal = false,
): { baris: BarisRetur[]; bulat: number; total: number } {
  const sudah = (i: number) => status?.retur[i] ?? 0
  const baris = ambil
    .filter((a) => a.jumlah > 0)
    .map(({ i, jumlah, masukStok, seri }): BarisRetur => {
      const b = jual.baris[i]
      const dari = sudah(i)
      const sampai = Math.min(b.jumlah, dari + jumlah)
      const bagian = (nilai: number) => Math.round((nilai * sampai) / b.jumlah) - Math.round((nilai * dari) / b.jumlah)
      const unit = seri ?? (batal ? b.seri : undefined)
      return {
        i, sku: b.sku, nama: b.nama, jumlah: sampai - dari, isi: b.isi, masukStok: masukStok && b.lacak,
        total: bagian(b.total),
        pajak: bagian(b.pajak),
        // Barang yang tidak kembali ke rak tetap jadi kerugian, kecuali penjualannya memang batal.
        modal: masukStok || batal ? bagian(b.modal) : 0,
        ...(masukStok && b.bahan && { bahan: b.bahan.map((x) => ({ sku: x.sku, jumlah: bagian(x.jumlah), modal: bagian(x.modal) })) }),
        ...(unit?.length && { seri: unit }),
        ...(b.petugas && { petugas: b.petugas, komisi: bagian(b.komisi ?? 0) }),
      }
    })
  const habis = jual.baris.every((b, i) => sudah(i) + jumlahkan(baris.filter((r) => r.i === i), (r) => r.jumlah) >= b.jumlah)
  const bulat = habis ? jual.bulat : 0
  return { baris, bulat, total: jumlahkan(baris, (b) => b.total) + bulat }
}

/**
 * Uang retur. Utang struk itu dikurangi dulu, lalu uang yang pernah dibayarkan, dan terakhir poinnya:
 * belanja yang dibayar dengan poin tidak bisa diuangkan lewat retur. `sudah`: pengembalian dari retur sebelumnya.
 */
export function bagiKembali(jual: IsiJual, sudah: Bayar[], total: number, metode: Bayar['metode']): Bayar[] {
  const sisa = (m: (x: Bayar['metode']) => boolean) =>
    Math.max(0, jumlahkan(jual.bayar.filter((b) => m(b.metode)), (b) => b.nilai) - jumlahkan(sudah.filter((b) => m(b.metode)), (b) => b.nilai))
  const kasbon = Math.min(total, sisa((m) => m === 'kasbon'))
  const poin = Math.max(0, Math.min(sisa((m) => m === 'poin'), total - kasbon - sisa((m) => m !== 'kasbon' && m !== 'poin')))
  return [
    { metode: 'kasbon' as const, nilai: kasbon },
    { metode, nilai: total - kasbon - poin },
    { metode: 'poin' as const, nilai: poin },
  ].filter((b) => b.nilai)
}

/** Poin dari belanja ini. Bagian yang dibayar dengan poin tidak menghasilkan poin lagi. */
export const poinDapat = (total: number, dariPoin: number, per: number) => (per > 0 ? Math.max(0, Math.floor((total - dariPoin) / per)) : 0)

/** Poin yang ditarik lagi (sebanding dengan nilai returnya) dan yang dikembalikan. `sudah`: nilai retur sebelumnya. */
export function poinRetur(jual: IsiJual, sudah: number, total: number, kembali: Bayar[]): Poin | undefined {
  if (!jual.poin) return
  const bagian = (n: number) => (jual.total ? Math.round((n * (sudah + total)) / jual.total) - Math.round((n * sudah) / jual.total) : 0)
  const nilai = (b: Bayar[]) => jumlahkan(b.filter((x) => x.metode === 'poin'), (x) => x.nilai)
  const dibayar = nilai(jual.bayar)
  return { dapat: bagian(jual.poin.dapat), pakai: dibayar ? Math.round((jual.poin.pakai * nilai(kembali)) / dibayar) : 0 }
}

/** Modal rata-rata (rupiah per seribu satuan dasar) sesudah barang masuk. Stok minus dianggap kosong. */
export function modalRataRata(stok: Seribu, modal: number, masuk: Seribu, biaya: number): number {
  const ada = Math.max(0, stok)
  return Math.round((modal * ada + biaya * 1_000_000) / (ada + masuk))
}
