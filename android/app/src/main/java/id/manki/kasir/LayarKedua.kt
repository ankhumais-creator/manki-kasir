package id.manki.kasir

import android.app.Presentation
import android.hardware.display.DisplayManager
import android.view.WindowManager
import android.webkit.WebView
import androidx.webkit.WebViewAssetLoader

/** Layar yang menghadap pembeli: halaman yang sama dengan alamat `?pelanggan`, tanpa jembatan. */
class LayarKedua(private val utama: Utama, private val pemuat: WebViewAssetLoader) {
    private var layar: Presentation? = null

    /** true kalau layarnya ada dan terbuka. */
    fun atur(buka: Boolean): Boolean {
        layar?.dismiss()
        layar = null
        if (!buka) return false
        val tujuan = utama.getSystemService(DisplayManager::class.java)
            .getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION).firstOrNull() ?: return false
        return try {
            layar = Presentation(utama, tujuan).apply {
                val web = WebView(context)
                aturWebView(web)
                web.webViewClient = Klien(pemuat, utama)
                setContentView(web)
                setOnDismissListener { web.destroy() }
                show()
                web.loadUrl("$ASAL/index.html?pelanggan")
            }
            true
        } catch (e: WindowManager.InvalidDisplayException) {
            // Layarnya baru dicabut sesudah dicari: anggap tidak ada, bukan galat untuk kasir.
            false
        }
    }
}
