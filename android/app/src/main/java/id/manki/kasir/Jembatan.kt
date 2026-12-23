package id.manki.kasir

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintManager
import android.provider.Settings
import android.system.ErrnoException
import android.system.OsConstants
import android.util.Base64
import android.util.Log
import android.view.WindowManager
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import org.json.JSONObject
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/** Galat yang pesannya sudah siap dibaca pengguna. */
class GalatAsli(pesan: String, sebab: Throwable? = null) : Exception(pesan, sebab)

private const val GALAT_UMUM = "Terjadi kesalahan di perangkat ini. Coba lagi."
private const val PENUH = "Penyimpanan perangkat ini penuh. Hapus foto atau aplikasi yang tidak dipakai, lalu coba lagi."
private const val IZIN_BLUETOOTH = "Izinkan akses Bluetooth (Perangkat di sekitar) untuk Manki, lalu coba lagi."

class Jembatan(private val utama: Utama, pemuat: WebViewAssetLoader) : WebViewCompat.WebMessageListener {
    private val antreCetak = Executors.newSingleThreadExecutor()
    private val antreBerkas = Executors.newSingleThreadExecutor()
    private val pencetak = Pencetak(utama)
    private val simpanan = Simpanan(utama)
    private val layarKedua = LayarKedua(utama, pemuat)
    private var lembarCetak: WebView? = null

    private inner class Balasan(private val kanal: JavaScriptReplyProxy, private val id: Any, val aksi: String) {
        private var sudah = false

        fun hasil(isi: Any = JSONObject()) = kirim(JSONObject().put("id", id).put("hasil", isi))
        fun salah(pesan: String) = kirim(JSONObject().put("id", id).put("salah", pesan))

        private fun kirim(jawaban: JSONObject) = utama.runOnUiThread {
            if (!sudah && !utama.isDestroyed) kanal.postMessage(jawaban.toString())
            sudah = true
        }

        fun coba(kerja: () -> Unit) {
            try {
                kerja()
            } catch (e: GalatAsli) {
                salah(e.message!!)
            } catch (e: Throwable) {
                if ((e.cause as? ErrnoException)?.errno == OsConstants.ENOSPC) return salah(PENUH)
                // Pesan galatnya tidak dicatat: bisa memuat potongan isi struk atau berkas.
                Log.e("Manki", "$aksi: ${e.javaClass.name}\n${e.stackTrace.take(8).joinToString("\n")}")
                salah(GALAT_UMUM)
            }
        }

        fun di(antrean: ExecutorService, kerja: () -> Any) = antrean.execute { coba { hasil(kerja()) } }
    }

    override fun onPostMessage(
        view: WebView,
        message: WebMessageCompat,
        sourceOrigin: Uri,
        isMainFrame: Boolean,
        replyProxy: JavaScriptReplyProxy,
    ) {
        // Asal lain sudah disaring oleh daftar asal di addWebMessageListener.
        if (!isMainFrame) return
        val pesan = runCatching { JSONObject(message.data!!) }.getOrNull() ?: return
        val balas = Balasan(replyProxy, pesan.opt("id") ?: return, pesan.optString("aksi"))
        balas.coba { bagikan(pesan, balas) }
    }

    private fun bagikan(p: JSONObject, balas: Balasan) {
        when (balas.aksi) {
            "info" -> balas.hasil(info())
            "printer.cari" -> {
                val jalur = p.getString("jalur")
                siapkanJalur(jalur, null, balas) { balas.di(antreCetak) { pencetak.cari(jalur) } }
            }
            "printer.cetak" -> {
                val jalur = p.getString("jalur")
                val alamat = p.optString("alamat")
                siapkanJalur(jalur, alamat, balas) {
                    antreCetak.execute {
                        balas.coba {
                            val data = Base64.decode(p.getString("data"), Base64.DEFAULT)
                            pencetak.cetak(jalur, alamat, data) { balas.hasil() }
                        }
                    }
                }
            }
            "bluetooth.setelan" -> {
                utama.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
                balas.hasil()
            }
            "berkas.buka" -> balas.di(antreBerkas) {
                JSONObject().put("berkas", simpanan.buka(p.getString("nama"), p.getString("jenis")))
            }
            "berkas.tulis" -> balas.di(antreBerkas) {
                simpanan.tulis(p.getString("berkas"), Base64.decode(p.getString("isi"), Base64.DEFAULT))
                JSONObject()
            }
            "berkas.tutup" -> tutupBerkas(p, balas)
            "cetakHalaman" -> cetakHalaman(p.getString("html"), p.getString("nama"), balas)
            "nyala" -> {
                val bendera = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                if (p.getBoolean("nyala")) utama.window.addFlags(bendera) else utama.window.clearFlags(bendera)
                balas.hasil()
            }
            "buka" -> {
                utama.bukaLuar(Uri.parse(p.getString("alamat")))
                balas.hasil()
            }
            "keluar" -> {
                utama.moveTaskToBack(true)
                balas.hasil()
            }
            "layarKedua" -> balas.hasil(JSONObject().put("ada", layarKedua.atur(p.getBoolean("buka"))))
            else -> balas.salah("Aplikasi Manki di perangkat ini belum mendukung itu. Perbarui aplikasinya.")
        }
    }

    private fun info(): JSONObject {
        val merek = Build.BRAND.replaceFirstChar(Char::uppercase)
        val model = if (Build.MODEL.startsWith(merek, ignoreCase = true)) Build.MODEL else "$merek ${Build.MODEL}"
        return JSONObject()
            .put("versi", BuildConfig.VERSION_NAME)
            .put("kode", BuildConfig.VERSION_CODE)
            .put("model", model)
            .put("android", Build.VERSION.SDK_INT)
    }

    /** Semua yang butuh jawaban pengguna dibereskan di thread utama sebelum pekerjaannya diantrekan. */
    @SuppressLint("MissingPermission")
    private fun siapkanJalur(jalur: String, alamat: String?, balas: Balasan, lanjut: () -> Unit) {
        when (jalur) {
            "bluetooth" -> {
                val nyalakan = { boleh: Boolean ->
                    balas.coba {
                        if (!boleh) throw GalatAsli(IZIN_BLUETOOTH)
                        val adaptor = pencetak.adaptor()
                        if (adaptor.isEnabled) {
                            lanjut()
                        } else {
                            val terbuka = utama.untukHasil(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)) { _, _ ->
                                if (adaptor.isEnabled) lanjut() else balas.salah(BLUETOOTH_MATI)
                            }
                            if (!terbuka) balas.salah(BLUETOOTH_MATI)
                        }
                    }
                }
                if (Build.VERSION.SDK_INT >= 31) utama.izin(Manifest.permission.BLUETOOTH_CONNECT, nyalakan) else nyalakan(true)
            }
            "usb" -> if (alamat == null) lanjut() else pencetak.izinUsb(alamat) { boleh ->
                if (boleh) lanjut() else balas.salah("Izinkan Manki memakai printer USB-nya, lalu coba lagi.")
            }
            "lan" -> lanjut()
            else -> throw IllegalArgumentException("jalur")
        }
    }

    private fun tutupBerkas(p: JSONObject, balas: Balasan) {
        val id = p.getString("berkas")
        when (p.getString("tujuan")) {
            "unduhan" -> {
                val simpan = {
                    balas.di(antreBerkas) {
                        val nama = simpanan.keUnduhan(id, p.optInt("sisakan", -1), p.optString("awalan"))
                        JSONObject().put("tempat", "Download/Manki/$nama")
                    }
                }
                if (Build.VERSION.SDK_INT >= 29) simpan() else utama.izin(Manifest.permission.WRITE_EXTERNAL_STORAGE) {
                    if (it) simpan() else balas.salah("Izinkan Manki menyimpan berkas, lalu coba lagi.")
                }
            }
            "bagikan" -> antreBerkas.execute {
                balas.coba {
                    val niat = simpanan.niatBagikan(id, p.optString("teks"))
                    utama.runOnUiThread {
                        balas.coba {
                            utama.startActivity(niat)
                            balas.hasil()
                        }
                    }
                }
            }
            else -> throw IllegalArgumentException("tujuan")
        }
    }

    private fun cetakHalaman(html: String, nama: String, balas: Balasan) {
        val lembar = WebView(utama)
        lembarCetak = lembar
        lembar.settings.apply {
            javaScriptEnabled = false
            blockNetworkLoads = true
            allowFileAccess = false
            allowContentAccess = false
        }
        var dibuka = false
        lembar.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String?) {
                if (dibuka) return
                dibuka = true
                balas.coba {
                    val cetakan = utama.getSystemService(PrintManager::class.java)
                    cetakan.print(nama, Lepas(view, view.createPrintDocumentAdapter(nama)), null)
                    balas.hasil()
                }
            }
        }
        lembar.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }

    /** WebView-nya harus tetap dipegang sampai dialog cetak selesai membaca, sesudah itu dibuang. */
    private inner class Lepas(private val lembar: WebView, private val asli: PrintDocumentAdapter) : PrintDocumentAdapter() {
        override fun onStart() = asli.onStart()

        override fun onLayout(
            oldAttributes: PrintAttributes?,
            newAttributes: PrintAttributes,
            cancellationSignal: CancellationSignal?,
            callback: LayoutResultCallback,
            extras: Bundle?,
        ) = asli.onLayout(oldAttributes, newAttributes, cancellationSignal, callback, extras)

        override fun onWrite(
            pages: Array<out PageRange>,
            destination: ParcelFileDescriptor,
            cancellationSignal: CancellationSignal?,
            callback: WriteResultCallback,
        ) = asli.onWrite(pages, destination, cancellationSignal, callback)

        override fun onFinish() {
            asli.onFinish()
            if (lembarCetak === lembar) lembarCetak = null
            lembar.destroy()
        }
    }

    fun tutup() {
        layarKedua.atur(false)
        antreCetak.shutdown()
        antreBerkas.shutdown()
    }
}
