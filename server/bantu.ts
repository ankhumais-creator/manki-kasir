export interface Env {
  TOKO: DurableObjectNamespace<import('./toko.ts').Toko>
  AKUN: DurableObjectNamespace<import('./akun.ts').Akun>
  /** Kode bersama tanpa batas waktu, untuk orang yang menjalankan server sendiri. */
  KODE_UNDANGAN?: string
  /** Kunci untuk membuat dan mengatur kode langganan. */
  KUNCI_KELOLA?: string
  /** Kunci HMAC untuk token perangkat. */
  KUNCI_TOKEN: string
}

const kata = new TextEncoder()
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

export const sha256 = async (teks: string) => hex(await crypto.subtle.digest('SHA-256', kata.encode(teks)))
export const acakHex = (byte: number) => hex(crypto.getRandomValues(new Uint8Array(byte)).buffer)

/** 29 huruf, tanpa yang mudah tertukar: 0/O, 1/I/L, U/V. */
const HURUF = 'ABCDEFGHJKMNPQRSTWXYZ23456789'
export function kodeAcak(panjang: number): string {
  let hasil = ''
  while (hasil.length < panjang)
    for (const b of crypto.getRandomValues(new Uint8Array(panjang))) if (b < 232 && hasil.length < panjang) hasil += HURUF[b % 29]
  return hasil
}

async function tanda(isi: string, kunci: string) {
  if (!kunci) throw new Error('KUNCI_TOKEN belum dipasang')
  const k = await crypto.subtle.importKey('raw', kata.encode(kunci), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', k, kata.encode(isi))).slice(0, 32)
}

/** Sama lamanya untuk tebakan yang salah di huruf mana pun. */
export function sama(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let beda = 0
  for (let i = 0; i < a.length; i++) beda |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return beda === 0
}

export interface Token {
  usaha: string
  perangkat: string
  rahasia: string
}
/** Token bertanda tangan: token karangan ditolak di Worker tanpa membangunkan penyimpanan toko mana pun. */
export async function buatToken({ usaha, perangkat, rahasia }: Token, env: Env): Promise<string> {
  const badan = `${usaha}.${perangkat}.${rahasia}`
  return `${badan}.${await tanda(badan, env.KUNCI_TOKEN)}`
}
export async function bacaToken(teks: string | null | undefined, env: Env): Promise<Token | null> {
  const [usaha, perangkat, rahasia, cap] = (teks ?? '').split('.')
  if (!cap || !sama(cap, await tanda(`${usaha}.${perangkat}.${rahasia}`, env.KUNCI_TOKEN))) return null
  return { usaha, perangkat, rahasia }
}

/** Pesan ke pengguna selalu dua bahasa: aplikasinya memilih sendiri, dan aplikasi lama membaca `pesan`. */
export const BERAKHIR = {
  pesan: 'Langganan mode online toko ini sudah berakhir. Perpanjang lewat support@kodokapp.com.',
  pesan_en: "This shop's online subscription has ended. Renew it through support@kodokapp.com.",
}

/** Kesalahan yang pesannya boleh dibaca pengguna. */
export class Tolak extends Error {
  pesan_en: string
  status: number
  constructor(pesan: string, pesan_en: string, status = 400) {
    super(pesan)
    this.pesan_en = pesan_en
    this.status = status
  }
}
