package id.manki.kasir

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import android.window.OnBackInvokedDispatcher
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import java.io.File
import java.util.Locale
import java.util.TimeZone

private val SKEMA_LUAR = setOf("https", "tel", "mailto", "whatsapp")

@SuppressLint("SetJavaScriptEnabled")
fun aturWebView(web: WebView) {
    web.settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        allowFileAccess = false
        allowContentAccess = false
        setSupportZoom(false)
        mediaPlaybackRequiresUserGesture = false
        setSupportMultipleWindows(false)
        textZoom = 100
    }
    web.overScrollMode = View.OVER_SCROLL_NEVER
}

class Klien(private val pemuat: WebViewAssetLoader, private val utama: Utama) : WebViewClient() {
    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
        pemuat.shouldInterceptRequest(request.url)

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        if (request.url.scheme == "https" && request.url.host == INANG) return false
        utama.bukaLuar(request.url)
        return true
    }

    // Data aman di IndexedDB, jadi cukup mulai dari awal. Tanpa `true`, aplikasinya ikut mati.
    override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        utama.recreate()
        return true
    }
}

private val ZONA_ID = setOf("Asia/Jakarta", "Asia/Pontianak", "Asia/Makassar", "Asia/Ujung_Pandang", "Asia/Jayapura")

class Utama : Activity() {
    // Aturannya sama dengan src/inti/bahasa.ts: bahasa HP atau zona waktu Indonesia. Cuma bahasanya yang ditimpa, mode gelap tetap ikut HP.
    override fun attachBaseContext(dasar: Context) {
        val bahasa = dasar.resources.configuration.locales
        val indonesia = TimeZone.getDefault().id in ZONA_ID || (0 until bahasa.size()).any { bahasa[it].toLanguageTag().startsWith("id") }
        val baru = Configuration().apply { fontScale = 0f; setLocale(Locale.forLanguageTag(if (indonesia) "id" else "en")) }
        super.attachBaseContext(dasar.createConfigurationContext(baru))
    }

    private var web: WebView? = null
    private lateinit var wadah: FrameLayout
    private var jembatan: Jembatan? = null

    private var nomorMinta = 0
    private val izinDitunggu = HashMap<String, MutableList<(Boolean) -> Unit>>()
    private val nomorIzin = HashMap<Int, String>()
    private val hasilDitunggu = HashMap<Int, (Int, Intent?) -> Unit>()
    private var pilihBerkas: ValueCallback<Array<Uri>>? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Simpanan.bersihkanLama(this)
        wadah = FrameLayout(this)
        setContentView(wadah)
        pasangTepi()
        wadah.setBackgroundColor(getColor(R.color.ungu_tua))

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { kembali() }
        }

        val paket = WebViewCompat.getCurrentWebViewPackage(this)
        val versiWebView = paket?.versionName?.substringBefore('.')?.toIntOrNull() ?: 0
        if (versiWebView < 105) return mintaPerbarui(paket?.packageName ?: "com.google.android.webview")

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        val pemuat = Berkas(assets).pemuat()
        val w = WebView(this)
        web = w
        aturWebView(w)
        w.setBackgroundColor(Color.TRANSPARENT)
        w.webViewClient = Klien(pemuat, this)
        w.webChromeClient = Chrome()
        jembatan = Jembatan(this, pemuat).also {
            WebViewCompat.addWebMessageListener(w, "mankiAsli", setOf(ASAL), it)
        }
        wadah.addView(w)
        w.loadUrl("$ASAL/index.html")
    }

    override fun onDestroy() {
        jembatan?.tutup()
        web?.let {
            wadah.removeView(it)
            it.destroy()
        }
        super.onDestroy()
    }

    /** Halaman digambar di dalam bilah sistem dan di atas keyboard; di baliknya hanya warna wadah. */
    private fun pasangTepi() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        ViewCompat.setOnApplyWindowInsetsListener(wadah) { v, sisipan ->
            val s = sisipan.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime(),
            )
            v.setPadding(s.left, s.top, s.right, s.bottom)
            WindowInsetsCompat.CONSUMED
        }
    }

    private fun kembali() {
        val w = web
        if (w != null && w.canGoBack()) w.goBack() else moveTaskToBack(true)
    }

    @Deprecated("Android 12 ke bawah")
    @SuppressLint("GestureBackNavigation")
    override fun onBackPressed() = kembali()

    fun bukaLuar(alamat: Uri) {
        if (alamat.scheme !in SKEMA_LUAR || alamat.host == INANG) return
        try {
            startActivity(Intent(Intent.ACTION_VIEW, alamat))
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, R.string.tanpa_aplikasi, Toast.LENGTH_LONG).show()
        }
    }

    private fun mintaPerbarui(paket: String) {
        val kolom = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            val tepi = (32 * resources.displayMetrics.density).toInt()
            setPadding(tepi, tepi, tepi, tepi)
        }
        kolom.addView(TextView(this).apply {
            setText(R.string.perbarui_webview)
            textSize = 18f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
        })
        kolom.addView(Button(this).apply {
            setText(R.string.buka_play)
            setOnClickListener { bukaLuar(Uri.parse("https://play.google.com/store/apps/details?id=$paket")) }
        })
        wadah.addView(kolom)
    }

    /** Memanggil `lanjut` di thread utama; langsung kalau izinnya sudah ada. */
    fun izin(nama: String, lanjut: (Boolean) -> Unit) {
        if (checkSelfPermission(nama) == PackageManager.PERMISSION_GRANTED) return lanjut(true)
        // Permintaan kedua selagi dialognya terbuka langsung dianggap ditolak oleh Android, jadi digabung.
        izinDitunggu[nama]?.let {
            it.add(lanjut)
            return
        }
        izinDitunggu[nama] = mutableListOf(lanjut)
        nomorIzin[++nomorMinta] = nama
        requestPermissions(arrayOf(nama), nomorMinta)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        val nama = nomorIzin.remove(requestCode) ?: return
        val boleh = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
        izinDitunggu.remove(nama)?.forEach { it(boleh) }
    }

    /** false kalau tidak ada yang bisa membuka `niat`; `lanjut` tidak akan dipanggil. */
    fun untukHasil(niat: Intent, lanjut: (Int, Intent?) -> Unit): Boolean {
        val nomor = ++nomorMinta
        hasilDitunggu[nomor] = lanjut
        return try {
            startActivityForResult(niat, nomor)
            true
        } catch (e: ActivityNotFoundException) {
            hasilDitunggu.remove(nomor)
            false
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        hasilDitunggu.remove(requestCode)?.invoke(resultCode, data)
    }

    private inner class Chrome : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest) {
            val kamera = PermissionRequest.RESOURCE_VIDEO_CAPTURE
            if (request.origin.host != INANG || kamera !in request.resources) return request.deny()
            izin(Manifest.permission.CAMERA) { if (it) request.grant(arrayOf(kamera)) else request.deny() }
        }

        override fun onShowFileChooser(
            webView: WebView,
            filePathCallback: ValueCallback<Array<Uri>>,
            fileChooserParams: FileChooserParams,
        ): Boolean {
            // Callback yang tidak pernah dipanggil membuat tombol pilih berkas macet selamanya.
            jawabPemilih(null)
            pilihBerkas = filePathCallback
            val diterima = fileChooserParams.acceptTypes.flatMap { it.split(',') }.map(String::trim).filter(String::isNotEmpty)
            val banyak = fileChooserParams.mode == FileChooserParams.MODE_OPEN_MULTIPLE
            if (diterima.any { it.startsWith("image/") }) {
                izin(Manifest.permission.CAMERA) { bukaPemilih(diterima, banyak, it) }
            } else {
                bukaPemilih(diterima, banyak, false)
            }
            return true
        }
    }

    private fun jawabPemilih(hasil: Array<Uri>?) {
        pilihBerkas?.onReceiveValue(hasil)
        pilihBerkas = null
    }

    private fun bukaPemilih(diterima: List<String>, banyak: Boolean, denganKamera: Boolean) {
        val ambil = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE)
        // Ekstensi seperti .manki tidak dikenal Android sebagai jenis berkas.
        val bebas = diterima.isEmpty() || diterima.any { it.startsWith(".") }
        ambil.type = if (!bebas && diterima.size == 1) diterima[0] else "*/*"
        if (!bebas && diterima.size > 1) ambil.putExtra(Intent.EXTRA_MIME_TYPES, diterima.toTypedArray())
        ambil.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, banyak)

        val niat = Intent.createChooser(ambil, null)
        var foto: File? = null
        var alamatFoto: Uri? = null
        if (denganKamera) {
            val folder = File(cacheDir, "foto").apply { mkdirs() }
            foto = File(folder, "foto-${System.currentTimeMillis()}.jpg")
            alamatFoto = FileProvider.getUriForFile(this, "$packageName.berkas", foto)
            val jepret = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, alamatFoto)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            jepret.clipData = ClipData.newRawUri(null, alamatFoto)
            niat.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(jepret))
        }

        val terbuka = untukHasil(niat) { kode, data ->
            val klip = data?.clipData
            val satu = data?.data
            jawabPemilih(
                when {
                    kode != RESULT_OK -> null
                    klip != null && klip.itemCount > 0 -> Array(klip.itemCount) { klip.getItemAt(it).uri }
                    satu != null -> arrayOf(satu)
                    foto != null && foto.length() > 0 -> arrayOf(alamatFoto!!)
                    else -> null
                },
            )
        }
        if (!terbuka) jawabPemilih(null)
    }
}
