import { acakHex, bacaToken, BERAKHIR, buatToken, sama, Tolak, type Env, type Token } from './bantu.ts'
import type { Perangkat, Tingkat, Toko } from './toko.ts'

export { Akun } from './akun.ts'
export { Toko } from './toko.ts'

/** Halaman di dalam APK dilayani dari alamat ini. */
const ASAL_APK = 'https://appassets.androidplatform.net'

const akun = (env: Env) => env.AKUN.get(env.AKUN.idFromName('akun'))
const toko = (env: Env, usaha: string) => env.TOKO.get(env.TOKO.idFromName(usaha))

type Isi = Record<string, unknown>
const teks = (isi: Isi, nama: string, pola: RegExp, pesan: string, pesan_en: string): string => {
  const x = isi[nama]
  if (typeof x !== 'string' || !pola.test(x)) throw new Tolak(pesan, pesan_en)
  return x
}
const LOGIN = /^(\d{9,16}|[^\s@]{1,64}@[^\s@]{1,190})$/
const login = (isi: Isi) => teks(isi, 'login', LOGIN, 'Isi nomor HP atau email yang benar.', 'Enter a valid phone number or email.')
/** Hasil olahan password di perangkat: 256 bit. */
const kunci = (isi: Isi, nama = 'kunci') => teks(isi, nama, /^[0-9a-f]{64}$/, 'Perbarui aplikasinya dulu, lalu coba lagi.', 'Update the app first, then try again.')
const perangkat = (isi: Isi) => {
  const p = (isi.perangkat ?? {}) as Isi
  return {
    id: teks(p, 'id', /^[0-9a-z]{4}$/, 'Perangkat nggak dikenali.', "This device isn't recognized."),
    /** Toko yang isinya sekarang ada di perangkat ini. */
    usaha: p.usaha,
    nama: teks(p, 'nama', /^.{1,60}$/, 'Beri nama perangkat ini.', 'Name this device.'),
    huruf: typeof p.huruf === 'string' ? p.huruf : undefined,
  }
}

/** Kode boleh diketik dengan huruf kecil, spasi, atau tanda hubung. */
const bakuKode = (x: unknown) => String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
const KODE_DIPAKAI = [
  'Kode langganan ini sudah dipakai. Minta kode baru ke support@kodokapp.com.',
  'This subscription code has already been used. Ask support@kodokapp.com for a new one.',
] as const

async function pasang(env: Env, usaha: string, p: ReturnType<typeof perangkat>, tingkat: Tingkat, cabang: string) {
  const t = toko(env, usaha), rahasia = acakHex(24)
  const hasil = await t.tambahPerangkat({ id: p.usaha === usaha ? p.id : undefined, nama: p.nama, huruf: p.huruf, tingkat, cabang, rahasia })
  const token = await buatToken({ usaha, perangkat: hasil.id, rahasia }, env)
  return { token, usaha, jilid: await t.jilid(), perangkat: hasil.id, huruf: hasil.huruf, cabang: hasil.cabang, tingkat }
}

/** Menahan tebakan beruntun, per login dan per alamat jaringan. */
async function jagaPintu(env: Env, ip: string, siapa?: string): Promise<string[]> {
  const kunci = [`ip:${ip}`, ...(siapa ? [`login:${siapa}`] : [])]
  const tunggu = await akun(env).tertahan(kunci)
  const menit = Math.ceil(tunggu / 60)
  if (tunggu) throw new Tolak(`Terlalu banyak percobaan. Coba ${menit} menit lagi.`, `Too many attempts. Try again in ${menit} minute${menit === 1 ? '' : 's'}.`, 429)
  return kunci
}

/** Jalan yang boleh dipakai tanpa token. */
const UMUM: Record<string, (isi: Isi, env: Env, ip: string) => Promise<unknown>> = {
  async daftar(isi, env, ip) {
    const hitungan = await jagaPintu(env, ip)
    const siapa = login(isi), k = kunci(isi), p = perangkat(isi)
    const usaha = teks(isi, 'usaha', /^[0-9a-z]{16,40}$/, 'Data toko di perangkat ini nggak dikenali.', "The shop data on this device isn't recognized.")
    const kode = bakuKode(isi.kode)
    const status = await akun(env).cekLangganan(kode)
    if (status === 'terpakai') throw new Tolak(...KODE_DIPAKAI, 409)
    const bersama = bakuKode(env.KODE_UNDANGAN)
    if (!status && !(bersama && sama(kode, bersama))) {
      await akun(env).gagal(hitungan)
      throw new Tolak('Kode langganannya salah. Minta kode ke support@kodokapp.com.', 'Wrong subscription code. Ask support@kodokapp.com for one.', 403)
    }
    if (await akun(env).ada(siapa)) throw new Tolak('Nomor atau email ini sudah terdaftar. Pilih Masuk.', 'This number or email already has an account. Sign in instead.', 409)
    const t = toko(env, usaha)
    if (!(await t.buat())) throw new Tolak('Toko ini sudah pernah didaftarkan. Pilih Masuk.', 'This shop is already registered. Sign in instead.', 409)
    const hasil = await akun(env).daftar(siapa, k, usaha, status ? kode : undefined)
    if (!hasil) {
      // Keduluan pendaftaran lain; tanpa ini tokonya nyangkut dan tidak bisa didaftarkan lagi.
      await t.hapusSemua()
      const direbut = status && (await akun(env).cekLangganan(kode)) !== 'bebas'
      throw direbut ? new Tolak(...KODE_DIPAKAI, 409) : new Tolak('Nomor atau email ini sudah terdaftar. Pilih Masuk.', 'This number or email already has an account. Sign in instead.', 409)
    }
    if (hasil.sampai !== null) await t.aturSampai(hasil.sampai)
    return { ...(await pasang(env, usaha, p, 'utama', 'utama')), pulih: hasil.pulih }
  },
  async masuk(isi, env, ip) {
    const siapa = login(isi), k = kunci(isi), p = perangkat(isi)
    const usaha = await akun(env).masuk(siapa, k, await jagaPintu(env, ip, siapa))
    if (!usaha) throw new Tolak('Nomor, email, atau kata sandi salah.', 'Wrong number, email, or password.', 403)
    return pasang(env, usaha, p, 'utama', 'utama')
  },
  async pulihkan(isi, env, ip) {
    const siapa = login(isi), k = kunci(isi), p = perangkat(isi)
    const kode = bakuKode(isi.pulih)
    const hasil = await akun(env).pulihkan(siapa, kode, k, await jagaPintu(env, ip, siapa))
    if (!hasil) throw new Tolak('Nomor, email, atau kode pemulihan salah.', 'Wrong number, email, or recovery code.', 403)
    return { ...(await pasang(env, hasil.usaha, p, 'utama', 'utama')), pulih: hasil.pulih }
  },
  async pasangkan(isi, env, ip) {
    const p = perangkat(isi)
    const kode = bakuKode(isi.kode)
    const hasil = await akun(env).pakaiKode(kode, await jagaPintu(env, ip))
    if (!hasil) throw new Tolak('Kodenya salah atau sudah lewat 10 menit. Buat kode baru di perangkat utama.', 'The code is wrong or older than 10 minutes. Make a new one on the main device.', 403)
    if (await toko(env, hasil.usaha).berakhir()) throw new Tolak(BERAKHIR.pesan, BERAKHIR.pesan_en, 402)
    return pasang(env, hasil.usaha, p, 'biasa', hasil.cabang)
  },
}

interface Dikenal {
  token: Token
  saya: Perangkat
  toko: DurableObjectStub<Toko>
}
const wajibUtama = (d: Dikenal) => {
  if (d.saya.tingkat !== 'utama') throw new Tolak('Cuma bisa dari perangkat utama pemilik.', "Only the owner's main device can do this.", 403)
}
/** Jalan untuk perangkat yang sudah dikenal. */
const DALAM: Record<string, (isi: Isi, env: Env, d: Dikenal) => Promise<unknown>> = {
  async perangkat(_, __, { toko, saya }) {
    const [semua, tersambung, sampai] = await Promise.all([toko.perangkat(), toko.tersambung(), toko.sampai()])
    return { saya: saya.id, sampai, perangkat: semua.filter((p) => !p.dicabut).map((p) => ({ ...p, tersambung: tersambung.includes(p.id) })) }
  },
  async kode(isi, env, d) {
    wajibUtama(d)
    if (await d.toko.berakhir()) throw new Tolak(BERAKHIR.pesan, BERAKHIR.pesan_en, 402)
    return akun(env).buatKode(d.token.usaha, teks(isi, 'cabang', /^[0-9a-z]{1,24}$/, 'Pilih cabangnya.', 'Choose a branch.'))
  },
  async cabut(isi, _, d) {
    const id = teks(isi, 'id', /^[0-9a-z]{4}$/, 'Pilih perangkatnya.', 'Choose a device.')
    if (id !== d.saya.id) wajibUtama(d)
    await d.toko.cabut(id)
    return {}
  },
  async ubah(isi, _, d) {
    const id = teks(isi, 'id', /^[0-9a-z]{4}$/, 'Pilih perangkatnya.', 'Choose a device.')
    if (id !== d.saya.id) wajibUtama(d)
    await d.toko.ubahPerangkat(id, teks(isi, 'nama', /^.{1,60}$/, 'Beri nama perangkatnya.', 'Name the device.'), teks(isi, 'cabang', /^[0-9a-z]{1,24}$/, 'Pilih cabangnya.', 'Choose a branch.'))
    return {}
  },
  async sandi(isi, env, d) {
    wajibUtama(d)
    return { pulih: await akun(env).gantiSandi(d.token.usaha, kunci(isi)) }
  },
  async hapus(isi, env, d) {
    wajibUtama(d)
    const siapa = login(isi)
    if ((await akun(env).masuk(siapa, kunci(isi), await jagaPintu(env, d.token.usaha, siapa))) !== d.token.usaha)
      throw new Tolak('Kata sandi salah.', 'Wrong password.', 403)
    await akun(env).hapus(d.token.usaha)
    await d.toko.hapusSemua()
    return {}
  },
}

/** Untuk pemilik layanan: membuat, memperpanjang, dan menghentikan kode langganan. */
async function kelola(isi: Isi, env: Env, ip: string, pembawa = '') {
  if (!env.KUNCI_KELOLA) throw new Tolak('Nggak ketemu.', 'Not found.', 404)
  const hitungan = await jagaPintu(env, ip)
  if (!sama(pembawa, env.KUNCI_KELOLA)) {
    await akun(env).gagal(hitungan)
    throw new Tolak('Kunci admin salah.', 'Wrong admin key.', 403)
  }
  const hari = () => {
    const x = isi.hari
    if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x > 3660) throw new Tolak('Masa aktif harus 0 sampai 3660 hari.', 'Active days must be from 0 to 3660.')
    return x
  }
  const tidakAda = () => new Tolak('Kode ini nggak ketemu.', "Can't find this code.", 404)
  const kode = bakuKode(isi.kode)
  let baru: string | undefined
  if (isi.aksi === 'buat') {
    const nama = typeof isi.nama === 'string' ? isi.nama.trim() : ''
    if (!nama || nama.length > 60) throw new Tolak('Isi nama toko, maksimal 60 huruf.', 'Enter a shop name, up to 60 characters.')
    baru = await akun(env).buatLangganan(nama, hari())
  } else if (isi.aksi === 'perpanjang') {
    const l = await akun(env).perpanjang(kode, hari())
    if (!l) throw tidakAda()
    if (l.usaha) await toko(env, l.usaha).aturSampai(l.sampai)
  } else if (isi.aksi === 'hentikan') {
    if (!(await akun(env).cekLangganan(kode))) throw tidakAda()
    const l = await akun(env).hentikan(kode)
    if (l) await toko(env, l.usaha).aturSampai(Date.now())
  } else if (isi.aksi !== 'daftar') throw new Tolak('Perintah nggak dikenali.', 'Unknown action.')
  return { ...(await akun(env).daftarLangganan()), ...(baru && { kode: baru }) }
}

async function kenali(tokenTeks: string | null | undefined, env: Env): Promise<Dikenal> {
  const token = await bacaToken(tokenTeks, env)
  const t = token && toko(env, token.usaha)
  const saya = token && (await t!.kenal(token.perangkat, token.rahasia))
  if (saya === 'dihapus') throw new Tolak('Toko ini sudah dihapus dari server.', 'This shop was deleted from the server.', 410)
  if (!token || !t || !saya) throw new Tolak('Perangkat ini sudah dihapus dari toko. Masuk lagi buat menyambungkannya.', 'This device was removed from the shop. Sign in again to reconnect.', 401)
  return { token, saya, toko: t }
}

/** Dibaca sepotong-sepotong, jadi kiriman kecil yang mengembang jadi raksasa berhenti di batasnya. */
async function bacaTeks(minta: Request, maks: number, mampat = false): Promise<string> {
  if (!minta.body) return ''
  const isi: ReadableStream<Uint8Array> = mampat ? minta.body.pipeThrough(new DecompressionStream('gzip')) : minta.body
  const urai = new TextDecoder()
  let hasil = '', besar = 0
  try {
    for await (const potong of isi) {
      besar += potong.byteLength
      if (besar > maks) throw new Tolak('Data yang dikirim terlalu besar.', 'That upload is too big.', 413)
      hasil += urai.decode(potong, { stream: true })
    }
  } catch (e) {
    throw e instanceof Tolak ? e : new Tolak('Data yang dikirim nggak dikenali.', "The server couldn't read that data.")
  }
  return hasil + urai.decode()
}

async function jawab(minta: Request, env: Env): Promise<Response> {
  const url = new URL(minta.url)
  const jalan = url.pathname.slice('/api/'.length)
  const ip = minta.headers.get('cf-connecting-ip') ?? 'lokal'

  if (jalan === 'sambung') {
    if (minta.headers.get('upgrade') !== 'websocket') throw new Tolak('Harus lewat sambungan langsung.', 'This needs a live connection.', 426)
    const asal = minta.headers.get('origin')
    if (asal && asal !== url.origin && asal !== ASAL_APK) throw new Tolak('Alamat ini nggak diizinkan.', "This address isn't allowed.", 403)
    // Browser tidak bisa memberi header pada WebSocket, jadi tokennya dititipkan di daftar protokol, bukan di alamat.
    const token = minta.headers.get('sec-websocket-protocol')?.split(',')[1]?.trim()
    const d = await kenali(token, env)
    return d.toko.fetch('https://toko/', { headers: { upgrade: 'websocket', 'x-perangkat': JSON.stringify({ id: d.saya.id, tingkat: d.saya.tingkat }) } })
  }
  const pembawa = minta.headers.get('authorization')?.replace(/^Bearer /, '')
  if (jalan === 'tarik' && minta.method === 'GET') {
    const d = await kenali(pembawa, env)
    const isi = await d.toko.tarik(d.saya.id, Number(url.searchParams.get('n')) || 0)
    return new Response(isi, { headers: { 'content-type': 'application/json' } })
  }
  if (minta.method !== 'POST') throw new Tolak('Nggak ketemu.', 'Not found.', 404)
  if (jalan === 'kirim') {
    const d = await kenali(pembawa, env)
    const hasil = await d.toko.kirim(d.saya.id, await bacaTeks(minta, 4_000_000, minta.headers.get('x-mampat') === 'gzip'))
    if ('tolak' in hasil) throw new Tolak(hasil.tolak, hasil.tolak_en, hasil.status)
    return Response.json(hasil)
  }
  let isi: Isi = {}
  try {
    isi = Object(JSON.parse(await bacaTeks(minta, 20_000)))
  } catch (e) {
    throw e instanceof Tolak ? e : new Tolak('Data yang dikirim nggak dikenali.', "The server couldn't read that data.")
  }
  if (jalan === 'kelola') return Response.json(await kelola(isi, env, ip, pembawa))
  if (Object.hasOwn(UMUM, jalan)) return Response.json(await UMUM[jalan](isi, env, ip))
  if (Object.hasOwn(DALAM, jalan)) return Response.json(await DALAM[jalan](isi, env, await kenali(pembawa, env)))
  throw new Tolak('Nggak ketemu.', 'Not found.', 404)
}

export default {
  async fetch(minta, env) {
    const cors: Record<string, string> =
      minta.headers.get('origin') === ASAL_APK
        ? { 'access-control-allow-origin': ASAL_APK, 'access-control-allow-headers': 'authorization, content-type, x-mampat', 'access-control-max-age': '86400', vary: 'origin' }
        : {}
    if (minta.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    let hasil: Response
    try {
      hasil = await jawab(minta, env)
    } catch (e) {
      if (!(e instanceof Tolak)) console.error(e)
      hasil = e instanceof Tolak
        ? Response.json({ pesan: e.message, pesan_en: e.pesan_en }, { status: e.status })
        : Response.json({ pesan: 'Server lagi bermasalah. Coba sebentar lagi.', pesan_en: 'The server is having trouble. Try again in a moment.' }, { status: 500 })
    }
    if (hasil.status === 101) return hasil
    const balasan = new Response(hasil.body, hasil)
    for (const [k, v] of Object.entries({ ...cors, 'cache-control': 'no-store' })) balasan.headers.set(k, v)
    return balasan
  },
} satisfies ExportedHandler<Env>
