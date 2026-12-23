/**
 * Membangun aplikasi Android dari hasil bangunan web.
 *   npm run apk          APK rilis bertanda tangan ke dist-apk/manki.apk, beserta apk.json untuk pemberitahuan versi baru
 *   npm run apk -- uji   APK debug ke dist-apk/manki-uji.apk, bisa dipasang di samping yang rilis
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'

const BATAS = 3 * 1024 * 1024
const WWW = 'android/app/src/main/assets/www'
const uji = process.argv[2] === 'uji'
function jalankan(perintah, pilihan, lain) {
  const { status } = spawnSync(perintah, pilihan, { stdio: 'inherit', ...lain })
  if (status) process.exit(status)
}

jalankan(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', WWW, '--emptyOutDir', '--logLevel', 'warn'], {
  env: { ...process.env, VITE_SERVER: 'https://manki.kodokapp.com' },
})
// Hanya berguna di server: di dalam APK tidak ada service worker.
for (const x of ['sw.js', '.vite', '_headers', '.assetsignore']) rmSync(`${WWW}/${x}`, { recursive: true, force: true })

const varian = uji ? 'debug' : 'release'
const [gradle, ...awal] = process.platform === 'win32' ? ['cmd.exe', '/c', '.\\gradlew.bat'] : ['./gradlew']
jalankan(gradle, [...awal, uji ? 'assembleDebug' : 'assembleRelease', '-q', '--console=plain'], { cwd: 'android' })

mkdirSync('dist-apk', { recursive: true })
const hasil = `dist-apk/${uji ? 'manki-uji' : 'manki'}.apk`
copyFileSync(`android/app/build/outputs/apk/${varian}/app-${varian}.apk`, hasil)
const besar = statSync(hasil).size
console.log(`${hasil} ${(besar / 1024 / 1024).toFixed(2)} MB dari batas ${BATAS / 1024 / 1024} MB`)
if (!uji) {
  if (besar > BATAS) process.exit(1)
  const { versi, kode } = (([{ versionName, versionCode }]) => ({ versi: versionName, kode: versionCode }))(
    JSON.parse(readFileSync('android/app/build/outputs/apk/release/output-metadata.json', 'utf8')).elements,
  )
  writeFileSync('dist-apk/apk.json', JSON.stringify({ versi, kode, besar }))
}
