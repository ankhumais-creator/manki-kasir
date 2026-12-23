// Pekerja luring Manki. Semua berkas aplikasi disimpan utuh per versi, jadi aplikasi terbuka tanpa internet
// dan tidak pernah mencampur berkas dari dua versi.
const VERSI = 'manki-__VERSI__'
const TAMBAHAN = 'manki-tambahan'
const BERKAS = __BERKAS__

self.addEventListener('install', (e) => {
  // cache: 'reload' melewati simpanan HTTP browser: isi lama tidak boleh masuk ke versi baru.
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(BERKAS.map((b) => new Request(b === 'index.html' ? './' : b, { cache: 'reload' })))))
})

// Versi baru menunggu sampai halaman memintanya, supaya aplikasi tidak berganti di tengah transaksi.
self.addEventListener('message', (e) => {
  if (e.data === 'pakai') self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((n) => Promise.all(n.filter((x) => x.startsWith('manki-') && x !== VERSI && x !== TAMBAHAN).map((x) => caches.delete(x))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || /^\/(api\/|manki\.apk|apk\.json)/.test(url.pathname)) return
  e.respondWith(jawab(request, url))
})

async function jawab(request, url) {
  const versi = await caches.open(VERSI)
  if (request.mode === 'navigate') return (await versi.match('./')) ?? fetch(request)
  const ada = (await versi.match(request, { ignoreSearch: true })) ?? (await caches.match(request))
  if (ada) return ada
  const baru = await fetch(request)
  if (baru.ok && /\.(wasm|webp)$/.test(url.pathname)) (await caches.open(TAMBAHAN)).put(request, baru.clone())
  return baru
}
