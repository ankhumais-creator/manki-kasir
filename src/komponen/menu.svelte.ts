import { innerWidth } from 'svelte/reactivity/window'
import { data } from '../aplikasi/data.svelte.ts'
import type { Layar } from '../aplikasi/kasir.svelte.ts'
import { t } from '../inti/bahasa.ts'
import { boleh, type Izin } from '../inti/izin.ts'
import type { IdModul } from '../inti/modul.ts'
import { panjang } from '../rupa/pas.ts'

export interface Tujuan {
  id: Layar
  teks: string
  ket: string
}

/** Satu sumber untuk Kepala dan Lainnya. Urutannya menentukan siapa yang kebagian tempat di Kepala. */
const UTAMA: (Tujuan & { modul?: IdModul; izin?: Izin })[] = [
  { id: 'jual', teks: t('Jual', 'Sell'), ket: t('Keranjang dan pembayaran', 'Cart and payment') },
  { id: 'meja', teks: t('Meja', 'Tables'), ket: t('Pesanan tiap meja', 'Orders by table'), modul: 'meja' },
  { id: 'pesanan', teks: t('Pesanan', 'Orders'), ket: t('Titipan yang lagi dikerjakan', 'Drop-offs in progress'), modul: 'pesanan' },
  { id: 'dapur', teks: t('Dapur', 'Kitchen'), ket: t('Yang harus dibuat sekarang', 'What to make now'), modul: 'dapur' },
  { id: 'riwayat', teks: t('Riwayat', 'History'), ket: t('Struk lama, retur, dan cetak ulang', 'Past receipts, returns, reprints') },
  { id: 'barang', teks: t('Barang', 'Items'), ket: t('Harga, foto, dan barcode', 'Prices, photos, barcodes'), izin: 'barang' },
  { id: 'hariini', teks: t('Hari ini', 'Today'), ket: t('Penjualan dan laba', 'Sales and profit'), izin: 'laporan' },
]
/** Layar yang selalu dibuka lewat Lainnya. */
const DALAM: Partial<Record<Layar, string>> = {
  stok: t('Stok', 'Stock'), pelanggan: t('Pelanggan', 'Customers'), pemasok: t('Pemasok', 'Suppliers'), shift: 'Shift', pengaturan: t('Pengaturan', 'Settings'),
}

const lebarLayar = () => innerWidth.current ?? 1280
/** Perkiraan lebar tab `Kata` dengan huruf Manki Teks dan logo 34px di kiri. */
const ukuran = (w: number) =>
  w <= 480 ? [14, 18, 100, 100, 136] : w < 760 ? [15, 24, 100, 100, 132] : w < 1100 ? [15, 24, 100, 100, 464] : [16, 28, 100, 100, w < 1700 ? 568 : 636]
/** Muat tanpa digulir, kata mana pun yang sedang aktif. `ini`: kata aktif tambahan di ujungnya. */
function muat(kata: Tujuan[], w: number, ini?: string) {
  const [huruf, tepi, biasa, aktif, lain] = ukuran(w)
  const lebar = (teks: string, sumbu: number) => Math.max(44, panjang(teks, sumbu) * huruf + tepi)
  const semua = kata.reduce((t, k) => t + lebar(k.teks, biasa), 0)
  return semua + (ini ? lebar(ini, aktif) : Math.max(...kata.map((k) => lebar(k.teks, aktif) - lebar(k.teks, biasa)))) <= w - lain
}

const terbuka = () =>
  UTAMA.filter((m) => (!m.modul || data.punya(m.modul)) && (!m.izin || (!!data.saya && boleh(data.saya.peran, m.izin))))

/** Kata di Kepala: Jual dulu, lalu layar khas usahanya, lalu yang umum. HP paling banyak empat. */
export function menuKepala(lebar = lebarLayar()): Tujuan[] {
  let isi = terbuka()
  if (lebar < 760) isi = isi.slice(0, 4)
  while (isi.length > 1 && !muat(isi, lebar)) isi = isi.slice(0, -1)
  return isi
}
/** Yang tidak kebagian tempat di Kepala: tampil di Lainnya. */
export const menuSisa = (lebar = lebarLayar()): Tujuan[] => terbuka().slice(menuKepala(lebar).length)

export const namaLayar = (id: Layar): string => UTAMA.find((m) => m.id === id)?.teks ?? DALAM[id] ?? ''

/** Isi Kepala untuk layar yang sedang dibuka, termasuk kalau layarnya tidak punya kata sendiri di sana. */
export function kataKepala(layar: Layar): { id: Layar; teks: string }[] {
  const lebar = lebarLayar()
  let utama = menuKepala(lebar)
  if (layar === 'lainnya' || utama.some((m) => m.id === layar)) return utama
  const ini = namaLayar(layar)
  // HP: cukup jalan pulang ke Jual dan nama layarnya.
  if (lebar < 760) utama = utama.slice(0, 1)
  while (utama.length > 1 && !muat(utama, lebar, ini)) utama = utama.slice(0, -1)
  return [...utama, { id: layar, teks: ini }]
}
