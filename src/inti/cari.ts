import type { Barang, SatuanLain, Seribu, Setelan, Varian } from './jenis.ts'

export interface Kena {
  barang: Barang
  varian?: Varian
  satuan?: SatuanLain
}

const polos = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')

/** Angka terakhir EAN-13 dihitung dari dua belas angka sebelumnya. */
const cekEan = (kode: string) => [...kode].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0

/** Indeks di memori: cukup cepat untuk puluhan ribu barang tanpa pustaka pencarian. */
export class Indeks {
  private teks = new Map<string, string>()
  private kode = new Map<string, Kena>()

  constructor(barang: Iterable<Barang> = []) {
    for (const b of barang) this.tambah(b)
  }

  pasang(b: Barang) {
    for (const [k, v] of this.kode) if (v.barang.id === b.id) this.kode.delete(k)
    this.tambah(b)
  }

  private tambah(b: Barang) {
    if (b.nonaktif) return void this.teks.delete(b.id)
    const kode = [
      ...(b.barcode ?? []).map((k) => [k, { barang: b }] as const),
      ...(b.varian ?? []).flatMap((varian) => (varian.barcode ?? []).map((k) => [k, { barang: b, varian }] as const)),
      ...(b.satuanLain ?? []).flatMap((satuan) => (satuan.barcode ?? []).map((k) => [k, { barang: b, satuan }] as const)),
    ]
    for (const [k, v] of kode) this.kode.set(k, v)
    this.teks.set(b.id, polos([b.nama, b.isi ?? '', ...(b.varian ?? []).map((v) => v.nama), ...kode.map(([k]) => k)].join(' ')))
  }

  /** Barcode persis. */
  kodenya(kode: string): Kena | undefined {
    return this.kode.get(kode.trim())
  }

  /**
   * Label dari timbangan: dua angka awalan, lima angka kode barang, lima angka berat (gram) atau harga, satu angka cek.
   * Kode barangnya ditulis sebagai barcode biasa di data barang, boleh tanpa nol di depannya.
   */
  timbangan(kode: string, t: Setelan['timbangan']): (Kena & { berat?: Seribu; harga?: number }) | undefined {
    if (!/^\d{13}$/.test(kode) || !t.awalan || !kode.startsWith(t.awalan) || !cekEan(kode)) return
    const plu = kode.slice(2, 7), nilai = Number(kode.slice(7, 12))
    const kena = this.kode.get(plu) ?? this.kode.get(String(Number(plu)))
    return kena && nilai ? { ...kena, ...(t.isi === 'berat' ? { berat: nilai } : { harga: nilai }) } : undefined
  }

  /** Semua kata harus ada; nama yang diawali kata pertama didahulukan. Urutan `dari` dipertahankan. */
  cari(dari: Barang[], teks: string): Barang[] {
    const kata = polos(teks).split(/\s+/).filter(Boolean)
    if (!kata.length) return dari
    const depan: Barang[] = [], awalKata: Barang[] = [], tengah: Barang[] = []
    for (const b of dari) {
      const t = this.teks.get(b.id)
      if (!t || !kata.every((k) => t.includes(k))) continue
      if (t.startsWith(kata[0])) depan.push(b)
      else if (t.includes(' ' + kata[0])) awalKata.push(b)
      else tengah.push(b)
    }
    return [...depan, ...awalKata, ...tengah]
  }
}
