package id.manki.kasir

import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore.Downloads
import androidx.annotation.RequiresApi
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.UUID
import kotlin.concurrent.thread

private const val SEHARI = 24 * 3_600_000L
private val TERLARANG = Regex("""[\\/:*?"<>|\x00-\x1f]""")

/** Berkas dari halaman: ditampung di cache, lalu ke Download/Manki atau dibagikan. Selalu dari thread berkas. */
class Simpanan(private val konteks: Context) {
    private class Sementara(val berkas: File, val jenis: String) {
        val keluar = FileOutputStream(berkas)
    }

    private val isi = konteks.contentResolver
    private val terbuka = HashMap<String, Sementara>()

    fun buka(nama: String, jenis: String): String {
        val id = UUID.randomUUID().toString()
        val folder = File(konteks.cacheDir, "kirim/$id").apply { mkdirs() }
        val bersih = nama.replace(TERLARANG, "-").trimStart('.').takeLast(120).ifBlank { "berkas" }
        terbuka[id] = Sementara(File(folder, bersih), jenis.substringBefore(';'))
        return id
    }

    fun tulis(id: String, potongan: ByteArray) = terbuka.getValue(id).keluar.write(potongan)

    private fun selesaikan(id: String): Sementara = terbuka.remove(id)!!.also { it.keluar.close() }

    /** Nama akhirnya: Android menambah nomor kalau namanya sudah dipakai. */
    fun keUnduhan(id: String, sisakan: Int, awalan: String): String {
        val s = selesaikan(id)
        try {
            val nama = if (Build.VERSION.SDK_INT >= 29) lewatMedia(s) else lewatFolder(s)
            if (sisakan >= 0 && awalan.isNotEmpty()) buangLama(awalan, sisakan)
            return nama
        } finally {
            s.berkas.parentFile!!.deleteRecursively()
        }
    }

    @RequiresApi(29)
    private fun lewatMedia(s: Sementara): String {
        val tempat = isi.insert(Downloads.EXTERNAL_CONTENT_URI, ContentValues().apply {
            put(Downloads.DISPLAY_NAME, s.berkas.name)
            put(Downloads.MIME_TYPE, s.jenis)
            put(Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Manki")
            put(Downloads.IS_PENDING, 1)
        }) ?: throw IOException("Nggak bisa membuat berkas")
        try {
            isi.openOutputStream(tempat)!!.use { keluar -> s.berkas.inputStream().use { it.copyTo(keluar) } }
            isi.update(tempat, ContentValues().apply { put(Downloads.IS_PENDING, 0) }, null, null)
        } catch (e: Exception) {
            isi.delete(tempat, null, null)
            throw e
        }
        return isi.query(tempat, arrayOf(Downloads.DISPLAY_NAME), null, null, null)!!.use {
            it.moveToFirst()
            it.getString(0)
        }
    }

    @Suppress("DEPRECATION")
    private val folderUmum get() = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Manki")

    private fun lewatFolder(s: Sementara): String {
        folderUmum.mkdirs()
        val (nama, ekor) = s.berkas.run { nameWithoutExtension to if (extension.isEmpty()) "" else ".$extension" }
        val tujuan = generateSequence(0) { it + 1 }.map { File(folderUmum, if (it == 0) nama + ekor else "$nama ($it)$ekor") }.first { !it.exists() }
        try {
            s.berkas.copyTo(tujuan)
        } catch (e: IOException) {
            tujuan.delete()
            throw e
        }
        return tujuan.name
    }

    private fun buangLama(awalan: String, sisakan: Int) {
        if (Build.VERSION.SDK_INT < 29) {
            folderUmum.listFiles { f -> f.name.startsWith(awalan) }.orEmpty()
                .sortedByDescending(File::lastModified).drop(sisakan).forEach(File::delete)
            return
        }
        // Tanpa izin penyimpanan, yang terlihat di sini hanya berkas buatan aplikasi ini sendiri.
        val lama = mutableListOf<Uri>()
        isi.query(
            Downloads.EXTERNAL_CONTENT_URI, arrayOf(Downloads._ID),
            "${Downloads.RELATIVE_PATH} = ? AND ${Downloads.DISPLAY_NAME} LIKE ?",
            arrayOf("${Environment.DIRECTORY_DOWNLOADS}/Manki/", "$awalan%"),
            "${Downloads._ID} DESC",
        )!!.use { while (it.moveToNext()) lama += Uri.withAppendedPath(Downloads.EXTERNAL_CONTENT_URI, it.getString(0)) }
        lama.drop(sisakan).forEach { isi.delete(it, null, null) }
    }

    fun niatBagikan(id: String, teks: String): Intent {
        val s = selesaikan(id)
        val alamat = FileProvider.getUriForFile(konteks, "${konteks.packageName}.berkas", s.berkas)
        val kirim = Intent(Intent.ACTION_SEND).setType(s.jenis).putExtra(Intent.EXTRA_STREAM, alamat)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        if (teks.isNotEmpty()) kirim.putExtra(Intent.EXTRA_TEXT, teks)
        kirim.clipData = ClipData.newRawUri(null, alamat)
        return Intent.createChooser(kirim, null)
    }

    companion object {
        /** Yang dibagikan tidak bisa langsung dihapus: aplikasi penerimanya mungkin belum selesai membaca. */
        fun bersihkanLama(konteks: Context) {
            val cache = konteks.cacheDir
            thread {
                val batas = System.currentTimeMillis() - SEHARI
                for (folder in listOf("kirim", "foto")) {
                    File(cache, folder).listFiles().orEmpty().filter { it.lastModified() < batas }.forEach(File::deleteRecursively)
                }
            }
        }
    }
}
