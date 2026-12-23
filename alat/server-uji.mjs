/** Worker sungguhan di komputer sendiri (wrangler dev) dengan penyimpanan kosong yang dibuang sesudahnya. */
import { execSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const portBebas = () =>
  new Promise((ya) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => ya(port))
    })
  })

export const UNDANGAN = 'UJILOKAL'
export const KELOLA = 'kunci-kelola-uji'

export async function nyalakanServer() {
  if (!existsSync('dist/index.html')) {
    mkdirSync('dist', { recursive: true })
    writeFileSync('dist/index.html', '<!doctype html>')
  }
  writeFileSync('server/.dev.vars', `KODE_UNDANGAN=${UNDANGAN}\nKUNCI_TOKEN=kunci-khusus-uji-lokal-bukan-rahasia\nKUNCI_KELOLA=${KELOLA}\n`)
  const port = await portBebas()
  const simpanan = mkdtempSync(join(tmpdir(), 'manki-uji-'))
  const proses = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'dev', '--config', 'server/wrangler.jsonc', '--port', String(port), '--inspector-port', '0', '--persist-to', simpanan, '--show-interactive-dev-session=false', '--log-level', 'warn'],
    { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } },
  )
  let catatan = ''
  for (const s of [proses.stdout, proses.stderr]) s.on('data', (d) => (catatan += d))
  let tertutup = false
  const tutup = () => {
    if (tertutup) return
    tertutup = true
    try {
      if (process.platform === 'win32') execSync(`taskkill /pid ${proses.pid} /t /f`, { stdio: 'ignore' })
      else proses.kill()
      rmSync(simpanan, { recursive: true, force: true, maxRetries: 5 })
    } catch {
      // Sudah mati sendiri, atau berkasnya masih dipegang sebentar; foldernya di tempat sementara.
    }
  }
  process.on('exit', tutup)
  const alamat = `http://127.0.0.1:${port}`
  for (let i = 0; ; i++) {
    if (await fetch(alamat + '/api/x').then((r) => r.status === 404, () => false)) break
    if (i > 100) throw new Error('Server tidak mau hidup.\n' + catatan)
    await new Promise((ya) => setTimeout(ya, 200))
  }
  return { port, alamat, tutup, catatan: () => catatan }
}
