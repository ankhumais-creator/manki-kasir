package id.manki.kasir

import android.content.res.AssetManager
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader
import java.io.IOException

const val INANG = "appassets.androidplatform.net"
const val ASAL = "https://$INANG"

private const val CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob:; font-src 'self'; " +
    "connect-src 'self' https://manki.kodokapp.com https://api.kodokapp.com wss://manki.kodokapp.com data: blob:; " +
    "media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'"

private val JENIS = mapOf(
    "html" to "text/html",
    "js" to "text/javascript",
    "css" to "text/css",
    "svg" to "image/svg+xml",
    "png" to "image/png",
    "webp" to "image/webp",
    "woff2" to "font/woff2",
    "wasm" to "application/wasm",
    "json" to "application/json",
    "webmanifest" to "application/manifest+json",
)

/** Melayani berkas web dari dalam APK. */
class Berkas(private val aset: AssetManager) : WebViewAssetLoader.PathHandler {
    fun pemuat(): WebViewAssetLoader = WebViewAssetLoader.Builder().addPathHandler("/", this).build()

    // Yang tidak ada dijawab 404, bukan null, supaya WebView tidak pernah mencarinya ke jaringan.
    override fun handle(path: String): WebResourceResponse {
        val jalur = path.ifEmpty { "index.html" }
        if (".." in jalur) return tidakAda()
        val isi = try {
            aset.open("www/$jalur")
        } catch (e: IOException) {
            return tidakAda()
        }
        val jenis = JENIS[jalur.substringAfterLast('.')] ?: "application/octet-stream"
        val kepala = if (jenis == "text/html") mapOf("Content-Security-Policy" to CSP) else emptyMap()
        return WebResourceResponse(jenis, "utf-8", 200, "OK", kepala, isi)
    }

    private fun tidakAda() =
        WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
}
