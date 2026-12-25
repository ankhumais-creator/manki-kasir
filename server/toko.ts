import { DurableObject } from 'cloudflare:workers'
import { sah } from '../src/inti/dokumen.ts'
import { acakHex, BERAKHIR, sama, sha256, type Env } from './bantu.ts'

/** 'utama' masuk dengan password pemilik; 'biasa' dipasangkan dengan kode dan tidak bisa mengatur perangkat lain. */
export type Tingkat = 'utama' | 'biasa'
export interface Perangkat {
  id: string
  nama: string
  huruf: string
  cabang: string
  tingkat: Tingkat
  dibuat: number
  terakhir: number
  dicabut: number | null
}
interface Kait {
  id: string
  tingkat: Tingkat
}
type Simpanan = { dari: number; n: number } | { tolak: string; tolak_en: string; status: number }

const MAKS_DOK = 1_000_000
/** Satu usaha paling banyak 1 GB, supaya satu toko tidak menghabiskan jatah semua toko. */
const MAKS_ISI = 1_000_000_000
/** Isi satu balasan tarik, sebelum dimampatkan jaringan. */
const MAKS_BALASAN = 1_500_000

/**
 * Catatan bersama satu usaha: satu baris per dokumen, urut menurut kedatangannya (`n`).
 * Server tidak menghitung apa pun; stok dan laporan dihitung di perangkat dari dokumen yang sama.
 */
export class Toko extends DurableObject<Env> {
  private sql = this.ctx.storage.sql
  /** Belum pernah didaftarkan: tidak ada tabel, dan tidak dibuat hanya karena ada yang mengetuk. */
  private ada = this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'dok'").toArray().length > 0

  /** Batas langganan; null = tanpa batas. */
  private batas = this.ada ? this.bacaBatas() : null

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // Denyut dijawab tanpa membangunkan objek ini.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  buat(): boolean {
    if (this.ada) return false
    // Baris `dok` tidak pernah dihapus, jadi nomornya selalu naik tanpa AUTOINCREMENT (yang menulis satu baris tambahan).
    this.sql.exec(`
      CREATE TABLE dok (n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, perangkat TEXT NOT NULL, isi TEXT NOT NULL);
      CREATE TABLE perangkat (id TEXT PRIMARY KEY, nama TEXT NOT NULL, huruf TEXT NOT NULL, cabang TEXT NOT NULL, tingkat TEXT NOT NULL,
        hash TEXT NOT NULL, dibuat INTEGER NOT NULL, terakhir INTEGER NOT NULL, dicabut INTEGER) WITHOUT ROWID;
      CREATE TABLE tanda (nama TEXT PRIMARY KEY, isi TEXT NOT NULL) WITHOUT ROWID;
    `)
    this.sql.exec("INSERT INTO tanda VALUES ('jilid', ?)", acakHex(8))
    return (this.ada = true)
  }
  /** Pengenal catatan ini. Berganti kalau toko dihapus dari server lalu didaftarkan lagi, dan perangkat harus mengirim dari awal. */
  jilid(): string {
    return this.sql.exec<{ isi: string }>("SELECT isi FROM tanda WHERE nama = 'jilid'").one().isi
  }

  // ---------- langganan ----------

  private bacaBatas(): number | null {
    const t = this.sql.exec<{ isi: string }>("SELECT isi FROM tanda WHERE nama = 'sampai'").toArray()[0]
    return t ? Number(t.isi) : null
  }
  sampai(): number | null {
    return this.batas
  }
  berakhir(): boolean {
    return this.batas !== null && this.batas <= Date.now()
  }
  aturSampai(sampai: number | null) {
    if (!this.ada) return
    this.batas = sampai
    if (sampai === null) this.sql.exec("DELETE FROM tanda WHERE nama = 'sampai'")
    else this.sql.exec("INSERT OR REPLACE INTO tanda VALUES ('sampai', ?)", String(sampai))
    if (this.berakhir()) for (const ws of this.ctx.getWebSockets()) ws.close(4002, 'berakhir')
  }

  // ---------- perangkat ----------

  /**
   * `id` hanya diisi oleh perangkat yang isinya memang toko ini; yang lain mendapat pengenal baru, karena `tarik`
   * melewatkan dokumen buatan perangkat yang meminta. `huruf` dipertahankan selama belum dipakai perangkat lain.
   */
  async tambahPerangkat(p: { id?: string; nama: string; huruf?: string; cabang: string; tingkat: Tingkat; rahasia: string }): Promise<Perangkat> {
    if (!this.ada) throw new Error('Toko belum ada')
    const semua = this.perangkat()
    let id = p.id
    while (!id || (!p.id && semua.some((x) => x.id === id))) id = acakHex(2)
    const lama = semua.find((x) => x.id === id)
    const dipakai = new Set(semua.filter((x) => x.id !== id).map((x) => x.huruf))
    const huruf =
      lama?.huruf ??
      (p.huruf && /^[A-Z]{1,3}$/.test(p.huruf) && !dipakai.has(p.huruf) ? p.huruf : hurufBerikutnya(dipakai))
    const kini = Date.now()
    this.sql.exec(
      `INSERT INTO perangkat VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT (id) DO UPDATE SET nama = excluded.nama, cabang = excluded.cabang, tingkat = excluded.tingkat, hash = excluded.hash, terakhir = excluded.terakhir, dicabut = NULL`,
      id, p.nama, huruf, p.cabang, p.tingkat, await sha256(p.rahasia), kini, kini,
    )
    return this.perangkat().find((x) => x.id === id)!
  }

  perangkat(): Perangkat[] {
    return this.sql
      .exec<Perangkat & Record<string, SqlStorageValue>>(
        'SELECT id, nama, huruf, cabang, tingkat, dibuat, terakhir, dicabut FROM perangkat ORDER BY dibuat',
      )
      .toArray()
  }

  /** null kalau tokennya dicabut atau tidak cocok, 'dihapus' kalau tokonya sudah tidak ada di sini. */
  async kenal(id: string, rahasia: string): Promise<Perangkat | null | 'dihapus'> {
    if (!this.ada) return 'dihapus'
    const p = this.sql.exec<Perangkat & { hash: string } & Record<string, SqlStorageValue>>('SELECT * FROM perangkat WHERE id = ?', id).toArray()[0]
    if (!p || p.dicabut || !sama(p.hash, await sha256(rahasia))) return null
    const { hash: _, ...isi } = p
    // Cukup dicatat sekali sejam, supaya kuota tulis tidak habis untuk "terakhir aktif".
    if (Date.now() - p.terakhir > 3_600_000) this.sql.exec('UPDATE perangkat SET terakhir = ? WHERE id = ?', Date.now(), id)
    return isi
  }

  cabut(id: string) {
    this.sql.exec('UPDATE perangkat SET dicabut = ? WHERE id = ? AND dicabut IS NULL', Date.now(), id)
    for (const ws of this.ctx.getWebSockets(id)) ws.close(4001, 'dicabut')
  }
  ubahPerangkat(id: string, nama: string, cabang: string) {
    this.sql.exec('UPDATE perangkat SET nama = ?, cabang = ? WHERE id = ?', nama, cabang, id)
  }

  /** Perangkat yang sedang tersambung. */
  tersambung(): string[] {
    return [...new Set(this.ctx.getWebSockets().map((ws) => (ws.deserializeAttachment() as Kait).id))]
  }

  // ---------- dokumen ----------

  private terakhir = () => this.sql.exec<{ n: number }>('SELECT coalesce(max(n), 0) AS n FROM dok').one().n

  /** Kiriman lewat HTTP. Dibongkar di sini, karena jatah waktu Worker jauh lebih sempit. */
  kirim(perangkat: string, teks: string): Simpanan {
    let dok: unknown
    try {
      dok = JSON.parse(teks)
    } catch {
      // Ditolak di bawah.
    }
    return this.simpan(perangkat, dok)
  }

  /**
   * Menyimpan dokumen dan mengabarkannya ke perangkat lain. Dokumen yang sudah ada diabaikan.
   * Balasannya nomor sebelum dan sesudahnya, atau alasan penolakan.
   */
  private simpan(perangkat: string, dok: unknown): Simpanan {
    if (this.berakhir()) return { tolak: BERAKHIR.pesan, tolak_en: BERAKHIR.pesan_en, status: 402 }
    if (!Array.isArray(dok) || !dok.length || dok.length > 1000 || !dok.every(sah)) return { tolak: 'Data yang dikirim nggak dikenali.', tolak_en: "The server couldn't read that data.", status: 400 }
    const isi = dok.map((d) => JSON.stringify(d))
    if (isi.some((x) => x.length > MAKS_DOK)) return { tolak: 'Ada catatan yang terlalu besar.', tolak_en: 'One record is too big.', status: 413 }
    if (this.sql.databaseSize > MAKS_ISI) return { tolak: 'Penyimpanan online toko ini penuh.', tolak_en: "This shop's online storage is full.", status: 507 }
    const sebelum = this.terakhir()
    const baru = isi.filter(
      (x, i) => this.sql.exec('INSERT OR IGNORE INTO dok (id, perangkat, isi) VALUES (?, ?, ?)', dok[i].id, perangkat, x).rowsWritten > 0,
    )
    const n = this.terakhir()
    if (baru.length) {
      const besar = baru.reduce((t, x) => t + x.length, 0)
      // Kiriman besar cukup diumumkan; perangkat lain mengambilnya lewat HTTP yang dimampatkan.
      const pesan = besar > 100_000 ? `{"t":"ada","n":${n}}` : `{"t":"dok","dari":${sebelum},"n":${n},"dok":[${baru.join(',')}]}`
      for (const ws of this.ctx.getWebSockets())
        try {
          if ((ws.deserializeAttachment() as Kait).id !== perangkat) ws.send(pesan)
        } catch {
          // Sambungan ini sudah mati; perangkatnya menyusul sendiri waktu tersambung lagi.
        }
    }
    return { dari: sebelum, n }
  }

  /** Dokumen sesudah `n` dari perangkat lain, sebagai teks JSON siap kirim. */
  tarik(perangkat: string, n: number): string {
    const isi: string[] = []
    let sampai = n, besar = 0, habis = true
    for (const d of this.sql.exec<{ n: number; perangkat: string; isi: string }>('SELECT n, perangkat, isi FROM dok WHERE n > ? ORDER BY n LIMIT 3000', n)) {
      if (besar > MAKS_BALASAN) {
        habis = false
        break
      }
      sampai = d.n
      if (d.perangkat === perangkat) continue
      isi.push(d.isi)
      besar += d.isi.length
    }
    const akhir = this.terakhir()
    return `{"n":${sampai},"habis":${habis && sampai >= akhir},"akhir":${akhir},"dok":[${isi.join(',')}]${this.berakhir() ? ',"berakhir":true' : ''}}`
  }

  hapusSemua() {
    for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'dihapus')
    this.ada = false
    this.batas = null
    return this.ctx.storage.deleteAll()
  }

  // ---------- sambungan langsung ----------

  /** Hanya dipanggil Worker sesudah tokennya diperiksa lewat `kenal`. */
  override async fetch(minta: Request): Promise<Response> {
    if (this.berakhir()) return Response.json(BERAKHIR, { status: 402 })
    const p = JSON.parse(minta.headers.get('x-perangkat')!) as Kait
    const { 0: luar, 1: dalam } = new WebSocketPair()
    // Sambungan lama perangkat yang sama biasanya sudah mati tanpa pamit.
    for (const ws of this.ctx.getWebSockets(p.id)) ws.close(4000, 'diganti')
    this.ctx.acceptWebSocket(dalam, [p.id])
    dalam.serializeAttachment({ id: p.id, tingkat: p.tingkat } satisfies Kait)
    dalam.send(JSON.stringify({ t: 'halo', n: this.terakhir(), kini: Date.now() }))
    return new Response(null, { status: 101, webSocket: luar, headers: { 'Sec-WebSocket-Protocol': 'manki' } })
  }

  override webSocketMessage(ws: WebSocket, pesan: string | ArrayBuffer) {
    let i: unknown, hasil: Simpanan
    try {
      const p = JSON.parse(pesan as string)
      i = p.i
      if (p.t !== 'kirim') return
      hasil = this.simpan((ws.deserializeAttachment() as Kait).id, p.dok)
    } catch (e) {
      console.error(e)
      hasil = { tolak: 'Data gagal disimpan.', tolak_en: "Couldn't save the upload.", status: 500 }
    }
    ws.send(JSON.stringify({ t: 'terima', i, ...hasil }))
  }
  override webSocketClose(ws: WebSocket, kode: number) {
    try {
      ws.close(kode === 1005 || kode === 1006 ? 1000 : kode)
    } catch {
      // Sudah tertutup.
    }
  }
}

/** A..Z, lalu AA, AB, ... */
function hurufBerikutnya(dipakai: Set<string>): string {
  const abjad = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const a of ['', ...abjad]) for (const b of abjad) if (!dipakai.has(a + b)) return a + b
  return 'ZZZ'
}
