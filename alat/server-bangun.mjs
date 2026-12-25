/** Membangun aplikasi ke folder sementara dan menyajikannya persis seperti di server: dengan aturan _headers, tanpa Vite. */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright-core'
import { build } from 'vite'

const JENIS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webp': 'image/webp', '.json': 'application/json',
}

/** `tambahan`: modul uji yang disajikan di /uji/<nama>.js, dibangun dari sumber yang sama dengan aplikasinya. */
export async function nyalakanBangunan({ tambahan = {}, gerbang = 0 } = {}) {
  const akar = mkdtempSync(join(tmpdir(), 'manki-bangun-'))
  await build({ logLevel: 'error', build: { outDir: join(akar, 'app'), emptyOutDir: true } })
  if (Object.keys(tambahan).length)
    await build({
      configFile: false, logLevel: 'error', publicDir: false,
      build: { outDir: join(akar, 'uji'), lib: { entry: tambahan, formats: ['es'] }, target: 'chrome105', minify: false },
    })
  const aturan = Object.fromEntries(
    readFileSync('public/_headers', 'utf8').split(/^(?=\S)/m).filter((b) => b.trim()).map((b) => {
      const [jalur, ...isi] = b.trim().split('\n')
      return [jalur.trim(), isi.map((x) => /^\s*([^:]+):\s*(.*)$/.exec(x).slice(1, 3))]
    }),
  )
  let putus = false
  const server = createServer((minta, jawab) => {
    if (putus) return void minta.socket.destroy()
    const jalur = normalize(decodeURIComponent(new URL(minta.url, 'http://x').pathname)).replaceAll('\\', '/')
    const berkas = jalur.startsWith('/uji/') ? join(akar, jalur) : join(akar, 'app', jalur === '/' ? 'index.html' : jalur)
    try {
      const isi = readFileSync(berkas)
      for (const [pola, kepala] of Object.entries(aturan))
        if (new RegExp(`^${pola.replaceAll('*', '.*')}$`).test(jalur)) for (const [k, v] of kepala) jawab.setHeader(k, v)
      jawab.setHeader('content-type', JENIS[extname(berkas)] ?? 'application/octet-stream')
      jawab.end(isi)
    } catch {
      jawab.writeHead(404).end()
    }
  })
  await new Promise((ya) => server.listen(gerbang, '127.0.0.1', ya))
  return {
    // localhost dianggap aman oleh Chrome, jadi pekerja luring dan kripto jalan seperti di https.
    alamat: `http://localhost:${server.address().port}/`,
    folder: join(akar, 'app'),
    /** Internet mati: semua sambungan langsung diputus. */
    putuskan(ya = true) {
      putus = ya
      if (ya) server.closeAllConnections()
    },
    async tutup() {
      server.closeAllConnections()
      await new Promise((ya) => server.close(ya))
      rmSync(akar, { recursive: true, force: true })
    },
  }
}

/** Chrome dengan profil tetap, supaya bisa dimatikan paksa lalu dibuka lagi seperti perangkat yang mati listrik. */
export async function bukaChrome(profil, { lebar = 390, tinggi = 844 } = {}) {
  rmSync(join(profil, 'DevToolsActivePort'), { force: true })
  const proses = spawn(cariChrome(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', `--window-size=${lebar},${tinggi}`, 'about:blank',
  ], { stdio: 'ignore' })
  let gerbang
  for (let i = 0; !gerbang; i++) {
    if (i > 200) throw Error('Chrome tidak menyala')
    await new Promise((r) => setTimeout(r, 50))
    try {
      gerbang = readFileSync(join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]
    } catch {}
  }
  const chrome = await chromium.connectOverCDP(`http://127.0.0.1:${gerbang}`)
  const page = chrome.contexts()[0].pages()[0]
  await page.setViewportSize({ width: lebar, height: tinggi })
  // Uji mencari tulisan Indonesia, apa pun bahasa komputernya.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Jakarta' })
  await cdp.send('Emulation.setLocaleOverride', { locale: 'id-ID' })
  page.salah = []
  page.on('pageerror', (e) => page.salah.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.salah.push(m.text()))
  const mati = new Promise((r) => proses.once('exit', r))
  return {
    page,
    /** Seperti listrik padam: prosesnya langsung hilang, tanpa sempat menutup apa pun. */
    async matikan() {
      proses.kill('SIGKILL')
      await mati
      await chrome.close().catch(() => {})
      // Anak-anak prosesnya melepas kunci profil sesaat kemudian.
      await new Promise((r) => setTimeout(r, 400))
    },
  }
}

const cariChrome = () => {
  const tempat = [process.env.CHROME, ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).map((p) => join(p, 'Google/Chrome/Application/chrome.exe')), '/usr/bin/google-chrome']
  const ada = tempat.find((p) => p && existsSync(p))
  if (!ada) throw Error('Chrome tidak ditemukan. Isi variabel CHROME dengan letaknya.')
  return ada
}
