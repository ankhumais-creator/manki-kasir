import { t } from './bahasa.ts'
import type { Peran } from './jenis.ts'

export type Izin =
  | 'jual' | 'potongan' | 'harga' | 'retur' | 'kasbon' | 'kasbon.lebih' | 'kas' | 'pelanggan'
  | 'barang' | 'stok' | 'modal' | 'laporan' | 'laci' | 'pengaturan' | 'pengguna' | 'cadangan'

/** Yang boleh dilakukan kasir tanpa PIN atasan. Admin boleh semua kecuali mengatur pengguna. */
const KASIR: Izin[] = ['jual', 'kasbon', 'kas', 'pelanggan']

export const boleh = (peran: Peran, izin: Izin) =>
  peran === 'pemilik' || (peran === 'admin' ? izin !== 'pengguna' : peran === 'kasir' && KASIR.includes(izin))

export const NAMA_PERAN: Record<Peran, { nama: string; ket: string }> = {
  pemilik: { nama: t('Pemilik', 'Owner'), ket: t('Boleh semuanya', 'Can do everything') },
  admin: { nama: 'Admin', ket: t('Semua kecuali mengatur pengguna', 'Everything except managing users') },
  kasir: { nama: t('Kasir', 'Cashier'), ket: t('Jualan dan catat kas. Batal, retur, dan potongan besar perlu PIN atasan', 'Sell and log cash. Voids, returns, and big discounts need a manager PIN') },
  petugas: { nama: t('Petugas', 'Staff'), ket: t('Nggak pakai kasir, cuma dicatat sebagai yang mengerjakan', 'No checkout access, only listed as doing the work') },
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

/** PIN menahan orang iseng, bukan enkripsi: 6 angka tetap bisa ditebak kalau datanya dicuri. */
export async function hashPin(pin: string, garam: string): Promise<string> {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(garam), iterations: 60_000 }, kunci, 256,
  ))
}
