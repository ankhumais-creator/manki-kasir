import { DurableObject } from 'cloudflare:workers'
import { acakHex, kodeAcak, sama, sha256, type Env } from './bantu.ts'

const MENIT = 60_000
const HARI = 86_400_000

/**
 * Buku alamat: nomor HP atau email menuju usahanya, dan kode sekali pakai untuk memasangkan perangkat.
 * Password tidak pernah sampai ke sini; yang dikirim perangkat adalah hasil olahannya (PBKDF2), dan yang disimpan hash dari hasil itu.
 */
export class Akun extends DurableObject<Env> {
  private sql = this.ctx.storage.sql

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS akun (login TEXT PRIMARY KEY, usaha TEXT NOT NULL UNIQUE, garam TEXT NOT NULL, hash TEXT NOT NULL, pulih TEXT NOT NULL, dibuat INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pasangan (kode TEXT PRIMARY KEY, usaha TEXT NOT NULL, cabang TEXT NOT NULL, habis INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS coba (kunci TEXT PRIMARY KEY, kali INTEGER NOT NULL, sampai INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS langganan (kode TEXT PRIMARY KEY, nama TEXT NOT NULL, hari INTEGER NOT NULL, dibuat INTEGER NOT NULL, usaha TEXT UNIQUE, sampai INTEGER) WITHOUT ROWID;
    `)
  }

  /**
   * Detik yang harus ditunggu, atau 0. Terlalu sering gagal dalam 15 menit menutup pintu selama sisa waktunya.
   * Batas per alamat jaringan lebih longgar, karena satu alamat operator seluler dipakai banyak orang.
   */
  tertahan(kunci: string[]): number {
    const kini = Date.now()
    let tunggu = 0
    for (const k of kunci) {
      const c = this.sql.exec<{ kali: number; sampai: number }>('SELECT kali, sampai FROM coba WHERE kunci = ?', k).toArray()[0]
      if (c && c.kali >= (k.startsWith('ip:') ? 30 : 8) && c.sampai > kini) tunggu = Math.max(tunggu, Math.ceil((c.sampai - kini) / 1000))
    }
    return tunggu
  }
  gagal(kunci: string[]) {
    const kini = Date.now()
    this.sql.exec('DELETE FROM coba WHERE sampai < ?', kini)
    for (const k of kunci)
      this.sql.exec('INSERT INTO coba VALUES (?, 1, ?) ON CONFLICT (kunci) DO UPDATE SET kali = kali + 1', k, kini + 15 * MENIT)
  }
  private berhasil(kunci: string[]) {
    for (const k of kunci) this.sql.exec('DELETE FROM coba WHERE kunci = ?', k)
  }

  ada(login: string): boolean {
    return this.sql.exec('SELECT 1 FROM akun WHERE login = ?', login).toArray().length > 0
  }

  /**
   * Mengembalikan kode pemulihan dan batas langganannya, atau null kalau login, usaha, atau kodenya sudah dipakai.
   * Akun dan pemakaian kode langganan jadi bersama-sama, atau tidak sama sekali.
   */
  async daftar(login: string, kunci: string, usaha: string, kode?: string): Promise<{ pulih: string; sampai: number | null } | null> {
    const garam = acakHex(16), pulih = kodeAcak(16)
    const [hash, hashPulih] = await Promise.all([sha256(garam + kunci), sha256(garam + pulih)])
    try {
      return this.ctx.storage.transactionSync(() => {
        const kini = Date.now()
        this.sql.exec('INSERT INTO akun VALUES (?, ?, ?, ?, ?, ?)', login, usaha, garam, hash, hashPulih, kini)
        if (!kode) return { pulih, sampai: null }
        // Batas yang sudah berjalan dipertahankan: mendaftar ulang tidak memberi masa baru.
        const l = this.sql
          .exec<{ sampai: number | null }>(
            'UPDATE langganan SET usaha = ?, sampai = coalesce(sampai, CASE WHEN hari > 0 THEN ? + hari * ? END) WHERE kode = ? AND usaha IS NULL RETURNING sampai',
            usaha, kini, HARI, kode,
          )
          .toArray()[0]
        if (!l) throw new Error('Kode sudah dipakai')
        return { pulih, sampai: l.sampai }
      })
    } catch {
      return null
    }
  }

  /** Usaha milik login ini kalau kuncinya benar. */
  async masuk(login: string, kunci: string, hitungan: string[]): Promise<string | null> {
    const a = this.sql.exec<{ usaha: string; garam: string; hash: string }>('SELECT usaha, garam, hash FROM akun WHERE login = ?', login).toArray()[0]
    // Login yang tidak ada tetap dihitung hashnya, supaya lamanya tidak membocorkan siapa yang terdaftar.
    const cocok = sama(await sha256((a?.garam ?? '') + kunci), a?.hash ?? '')
    if (!a || !cocok) {
      this.gagal(hitungan)
      return null
    }
    this.berhasil(hitungan)
    return a.usaha
  }

  /** Password baru dengan kode pemulihan. Kodenya hangus dan diganti yang baru. */
  async pulihkan(login: string, kode: string, kunciBaru: string, hitungan: string[]): Promise<{ usaha: string; pulih: string } | null> {
    const a = this.sql.exec<{ usaha: string; garam: string; pulih: string }>('SELECT usaha, garam, pulih FROM akun WHERE login = ?', login).toArray()[0]
    if (!a || !sama(await sha256(a.garam + kode), a.pulih)) {
      this.gagal(hitungan)
      return null
    }
    this.berhasil(hitungan)
    return { usaha: a.usaha, pulih: await this.gantiSandi(a.usaha, kunciBaru) }
  }

  async gantiSandi(usaha: string, kunciBaru: string): Promise<string> {
    const garam = acakHex(16), pulih = kodeAcak(16)
    const [hash, hashPulih] = await Promise.all([sha256(garam + kunciBaru), sha256(garam + pulih)])
    this.sql.exec('UPDATE akun SET garam = ?, hash = ?, pulih = ? WHERE usaha = ?', garam, hash, hashPulih, usaha)
    return pulih
  }

  /** Kode 8 huruf untuk memasangkan satu perangkat, berlaku 10 menit. */
  buatKode(usaha: string, cabang: string): { kode: string; habis: number } {
    const kini = Date.now(), kode = kodeAcak(8), habis = kini + 10 * MENIT
    this.sql.exec('DELETE FROM pasangan WHERE habis < ?', kini)
    this.sql.exec('INSERT INTO pasangan VALUES (?, ?, ?, ?)', kode, usaha, cabang, habis)
    return { kode, habis }
  }
  pakaiKode(kode: string, hitungan: string[]): { usaha: string; cabang: string } | null {
    const p = this.sql
      .exec<{ usaha: string; cabang: string; habis: number }>('DELETE FROM pasangan WHERE kode = ? RETURNING usaha, cabang, habis', kode)
      .toArray()[0]
    if (!p || p.habis < Date.now()) {
      this.gagal(hitungan)
      return null
    }
    return { usaha: p.usaha, cabang: p.cabang }
  }

  // ---------- langganan ----------

  buatLangganan(nama: string, hari: number): string {
    const kode = kodeAcak(12)
    this.sql.exec('INSERT INTO langganan VALUES (?, ?, ?, ?, NULL, NULL)', kode, nama, hari, Date.now())
    return kode
  }

  /** `lama`: toko yang terdaftar tanpa kode langganan; aktif tanpa batas. */
  daftarLangganan() {
    const langganan = this.sql
      .exec<{ kode: string; nama: string; hari: number; dibuat: number; sampai: number | null; login: string | null }>(
        'SELECT l.kode, l.nama, l.hari, l.dibuat, l.sampai, a.login FROM langganan l LEFT JOIN akun a ON a.usaha = l.usaha ORDER BY l.dibuat DESC',
      )
      .toArray()
    const lama = this.sql
      .exec<{ login: string }>('SELECT login FROM akun WHERE usaha NOT IN (SELECT usaha FROM langganan WHERE usaha IS NOT NULL) ORDER BY dibuat DESC')
      .toArray()
      .map((a) => a.login)
    return { langganan, lama }
  }

  private langganan(kode: string) {
    return this.sql
      .exec<{ usaha: string | null; sampai: number | null }>('SELECT usaha, sampai FROM langganan WHERE kode = ?', kode)
      .toArray()[0]
  }

  cekLangganan(kode: string): 'bebas' | 'terpakai' | null {
    const l = this.langganan(kode)
    if (!l) return null
    return l.usaha || (l.sampai !== null && l.sampai <= Date.now()) ? 'terpakai' : 'bebas'
  }

  perpanjang(kode: string, hari: number): { usaha: string | null; sampai: number | null } | null {
    const l = this.langganan(kode)
    if (!l) return null
    if (l.usaha === null && l.sampai === null) {
      this.sql.exec('UPDATE langganan SET hari = ? WHERE kode = ?', hari, kode)
      return l
    }
    const kini = Date.now()
    const sampai = hari ? Math.max(kini, l.sampai ?? kini) + hari * HARI : null
    // `hari` 0 berarti tanpa batas, jadi ikut berganti saat langganan berpindah dari atau ke tanpa batas.
    if (!hari || l.sampai === null) this.sql.exec('UPDATE langganan SET hari = ? WHERE kode = ?', hari, kode)
    this.sql.exec('UPDATE langganan SET sampai = ? WHERE kode = ?', sampai, kode)
    return { usaha: l.usaha, sampai }
  }

  /** Kode yang tidak sedang dipakai dihapus; yang dipakai berakhir sekarang juga. */
  hentikan(kode: string): { usaha: string } | null {
    const l = this.langganan(kode)
    if (!l?.usaha) {
      this.sql.exec('DELETE FROM langganan WHERE kode = ?', kode)
      return null
    }
    this.sql.exec('UPDATE langganan SET sampai = ? WHERE kode = ?', Date.now(), kode)
    return { usaha: l.usaha }
  }

  hapus(usaha: string) {
    // Kodenya bisa dipakai lagi selama masih aktif.
    this.sql.exec('UPDATE langganan SET usaha = NULL WHERE usaha = ?', usaha)
    this.sql.exec('DELETE FROM akun WHERE usaha = ?', usaha)
    this.sql.exec('DELETE FROM pasangan WHERE usaha = ?', usaha)
  }
}
