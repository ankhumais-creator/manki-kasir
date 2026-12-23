/** Memasang hasil bangunan (dan APK terakhir, kalau ada) ke Cloudflare. Jalankan: npm run terbit */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const AKUN = process.env.CLOUDFLARE_ACCOUNT_ID
if (existsSync('dist-apk/manki.apk')) {
  const { versi } = JSON.parse(readFileSync('dist-apk/apk.json', 'utf8')), kini = JSON.parse(readFileSync('package.json', 'utf8')).version
  if (versi !== kini) {
    console.error(`APK-nya masih versi ${versi}, sedangkan aplikasinya ${kini}. Jalankan npm run apk dulu.`)
    process.exit(1)
  }
  copyFileSync('dist-apk/manki.apk', 'dist/manki.apk')
  writeFileSync('dist/apk.json', readFileSync('dist-apk/apk.json'))
}
const { status } = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'deploy', '--config', 'server/wrangler.jsonc'], {
  stdio: 'inherit', env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: AKUN },
})
process.exit(status ?? 1)
