import { data } from '../../aplikasi/data.svelte.ts'
import { t } from '../../inti/bahasa.ts'
import type { AlasanStok, JenisDokumen, SembarangDokumen, Seribu } from '../../inti/jenis.ts'
import { dasar } from '../../inti/hitung.ts'
import { angka, jumlah } from '../../inti/uang.ts'

/** Satu perubahan stok pada satu barang atau varian. */
export interface Gerak {
  kunci: string
  jenis: JenisDokumen
  waktu: number
  tgl: string
  sku: string
  sebab: string
  ket: string
  siapa: string
  ubah: Seribu
  /** Stok sesudah kejadian ini. */
  sesudah: Seribu
}

export const NAMA_ALASAN: Record<AlasanStok, string> = {
  awal: t('Stok awal', 'Opening stock'), opname: t('Opname', 'Stock count'), rusak: t('Rusak', 'Damaged'), hilang: t('Hilang', 'Lost'),
  dipakai: t('Dipakai sendiri', 'Shop use'), koreksi: t('Dibetulkan', 'Corrected'), modal: t('Modal diubah', 'Cost changed'),
  kedaluwarsa: t('Kedaluwarsa', 'Expired'), produksi: t('Dibuat sendiri', 'Made in-house'),
}

/**
 * Dokumen, terbaru dulu, menjadi pergerakan per barang. `sisa` berisi stok sekarang dan ikut berkurang:
 * panggilan berikutnya meneruskan mundur dari dokumen yang lebih lama.
 */
export function uraiGerak(dok: SembarangDokumen[], sisa: Map<string, Seribu>, hanya: Set<string> | null, lihatModal: boolean): Gerak[] {
  const hasil: Gerak[] = [], sini = data.lokal.cabang
  const namaCabang = (id: string) => data.setelan.cabang.find((c) => c.id === id)?.nama ?? t('cabang lain', 'another branch')
  for (const d of dok) {
    if (d.cabang !== sini && !(d.jenis === 'pindah' && d.isi.ke === sini)) continue
    let urut = 0
    const catat = (sku: string, ubah: Seribu, sebab: string, ket = '') => {
      if (hanya && !hanya.has(sku)) return
      const sesudah = sisa.get(sku) ?? data.stok.get(sku)?.jumlah ?? 0
      sisa.set(sku, sesudah - ubah)
      hasil.push({ kunci: `${d.id}${sku}${urut++}`, jenis: d.jenis, waktu: d.waktu, tgl: d.tgl, sku, sebab, ket, siapa: data.namaPengguna(d.pengguna), ubah, sesudah })
    }
    /** Barang yang sama bisa ada di beberapa baris: dua bungkus dan satu dus, atau dijual sekaligus jadi bahan. */
    const gabung = <T extends { sku: string }>(baris: T[], ubah: (b: T) => Seribu, bahan: { sku: string; jumlah: Seribu }[] = [], arah = 1) => {
      const jumlahnya = new Map<string, Seribu>()
      const tambah = (sku: string, n: Seribu) => jumlahnya.set(sku, (jumlahnya.get(sku) ?? 0) + n)
      for (const b of baris) tambah(b.sku, ubah(b))
      for (const x of bahan) tambah(x.sku, arah * x.jumlah)
      return jumlahnya
    }
    if (d.jenis === 'jual') {
      const barang = d.isi.baris.filter((b) => b.lacak)
      gabung(barang, (b) => -dasar(b.jumlah, b.isi), d.isi.baris.flatMap((b) => b.bahan ?? []), -1).forEach((n, sku) =>
        catat(sku, n, barang.some((b) => b.sku === sku) ? t('Terjual', 'Sold') : t('Terpakai jadi bahan', 'Used as an ingredient'), t(`struk ${d.isi.nomor}`, `receipt ${d.isi.nomor}`)),
      )
    } else if (d.jenis === 'retur')
      gabung(d.isi.baris.filter((b) => b.masukStok), (b) => dasar(b.jumlah, b.isi), d.isi.baris.flatMap((b) => b.bahan ?? [])).forEach((n, sku) =>
        catat(sku, n, d.isi.batal ? t('Penjualan batal', 'Voided sale') : t('Diretur', 'Returned'), t(`struk ${d.isi.nomorJual}`, `receipt ${d.isi.nomorJual}`)),
      )
    else if (d.jenis === 'terima')
      gabung(d.isi.baris, (b) => b.jumlah).forEach((n, sku) => catat(sku, n, t('Barang masuk', 'Received'), d.isi.pemasok && t(`dari ${d.isi.pemasok}`, `from ${d.isi.pemasok}`)))
    else if (d.jenis === 'pindah') {
      const keluar = d.cabang === sini
      gabung(d.isi.baris, (b) => (keluar ? -b.jumlah : b.jumlah)).forEach((n, sku) =>
        catat(sku, n, keluar ? t('Dikirim', 'Transferred out') : t('Kiriman masuk', 'Transferred in'), keluar ? t(`ke ${namaCabang(d.isi.ke)}`, `to ${namaCabang(d.isi.ke)}`) : t(`dari ${namaCabang(d.cabang)}`, `from ${namaCabang(d.cabang)}`)),
      )
    } else if (d.jenis === 'stok')
      for (const b of d.isi.baris) {
        if (!b.ubah && d.isi.alasan !== 'opname' && !(b.modal && lihatModal)) continue
        const ket =
          d.isi.alasan === 'opname' ? (b.ubah ? t(`dihitung ${jumlah(b.hitung ?? 0)}`, `counted ${jumlah(b.hitung ?? 0)}`) : t('hitungannya pas', 'count matches'))
          : !b.ubah && b.modal ? t(`jadi Rp${angka(b.modal / 1000)}`, `now Rp${angka(b.modal / 1000)}`)
          : ''
        const sebab =
          d.isi.alasan === 'produksi' && b.ubah < 0 ? t('Terpakai jadi bahan', 'Used as an ingredient')
          : b.ubah || d.isi.alasan === 'opname' ? NAMA_ALASAN[d.isi.alasan]
          : NAMA_ALASAN.modal
        catat(b.sku, b.ubah, sebab, [ket, d.isi.catatan].filter(Boolean).join(', '))
      }
  }
  return hasil
}
