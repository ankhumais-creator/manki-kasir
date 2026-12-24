package id.manki.kasir

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbEndpoint
import android.hardware.usb.UsbInterface
import android.hardware.usb.UsbManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.SystemClock
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.io.IOException
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.Socket
import java.net.UnknownHostException
import java.util.Timer
import java.util.UUID
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import kotlin.concurrent.schedule

const val BLUETOOTH_MATI = "Nyalakan Bluetooth lalu coba lagi."
private const val DIAM = "Printer nggak menjawab. Nyalakan printernya lalu coba lagi."
private const val TAK_DIKENAL = "Printer belum dikenali di perangkat ini. Buka Pengaturan lalu pilih printernya lagi."
private const val USB_LEPAS = "Printer USB belum tersambung. Colokkan dan nyalakan printernya, lalu coba lagi."
private const val ALAMAT_SALAH = "Alamat printer jaringannya salah. Contoh: 192.168.1.50"
private const val AKSI_USB = "id.manki.kasir.IZIN_USB"
private const val GERBANG = 9100
private val SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
private val MIRIP_PRINTER = Regex("print|pos|rpp|mtp|thermal|58|80", RegexOption.IGNORE_CASE)
private val ALAMAT_LAN = Regex("""([A-Za-z0-9.-]+)(?::(\d{1,5}))?""")

/** Sambungan yang macet ditutup paksa dari thread lain, supaya cetakan berikutnya tidak menunggu selamanya. */
private fun <T> berbatas(ms: Long, soket: Closeable, kerja: () -> T): T {
    val jam = Timer(true).apply { schedule(ms) { runCatching { soket.close() } } }
    return try {
        kerja()
    } finally {
        jam.cancel()
    }
}

/** Mengirim byte ke printer. [cari] dan [cetak] bisa lama, jadi selalu dari thread cetak. */
@SuppressLint("MissingPermission")
class Pencetak(private val konteks: Context) {
    private val usb = konteks.getSystemService(UsbManager::class.java)

    fun cari(jalur: String): JSONArray {
        val daftar = when (jalur) {
            "bluetooth" -> adaptor().bondedDevices.sortedByDescending(::sepertiPrinter).map { (it.name ?: it.address) to it.address }
            "usb" -> usb.deviceList.values.filter { saluran(it) != null }.map { (it.productName ?: "Printer USB") to alamatUsb(it) }
            else -> cariLan()
        }
        return JSONArray(daftar.map { (nama, alamat) -> JSONObject().put("nama", nama).put("alamat", alamat) })
    }

    /** [terkirim] dipanggil begitu semua byte terkirim. Kembalinya sesudah sambungannya boleh dipakai lagi. */
    fun cetak(jalur: String, alamat: String, data: ByteArray, terkirim: () -> Unit) = when (jalur) {
        "bluetooth" -> keBluetooth(alamat, data, terkirim)
        "usb" -> keUsb(alamat, data, terkirim)
        else -> keLan(alamat, data, terkirim)
    }

    // ---------- Bluetooth ----------

    fun adaptor(): BluetoothAdapter = konteks.getSystemService(BluetoothManager::class.java)?.adapter
        ?: throw GalatAsli("Perangkat ini nggak punya Bluetooth. Pakai printer USB atau jaringan.")

    private fun sepertiPrinter(d: BluetoothDevice) =
        d.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.IMAGING || MIRIP_PRINTER.containsMatchIn(d.name.orEmpty())

    private fun sambung(buat: () -> BluetoothSocket): BluetoothSocket? {
        val soket = runCatching(buat).getOrNull() ?: return null
        return try {
            berbatas(10_000, soket) { soket.connect() }
            soket
        } catch (e: IOException) {
            runCatching { soket.close() }
            null
        }
    }

    private fun keBluetooth(alamat: String, data: ByteArray, terkirim: () -> Unit) {
        val printer = adaptor().bondedDevices.find { it.address == alamat } ?: throw GalatAsli(TAK_DIKENAL)
        // Sebagian printer murah hanya mau disambung dengan cara kedua atau ketiga.
        val cara = listOf<() -> BluetoothSocket>(
            { printer.createRfcommSocketToServiceRecord(SPP) },
            { printer.createInsecureRfcommSocketToServiceRecord(SPP) },
            { printer.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType).invoke(printer, 1) as BluetoothSocket },
        )
        val mulai = SystemClock.elapsedRealtime()
        // Sudah lama tidak dijawab berarti printernya mati atau jauh, bukan salah caranya.
        val soket = cara.firstNotNullOfOrNull { if (SystemClock.elapsedRealtime() - mulai > 6_000) null else sambung(it) }
            ?: throw GalatAsli(DIAM)
        soket.use {
            try {
                berbatas(30_000, it) {
                    it.outputStream.write(data)
                    it.outputStream.flush()
                }
            } catch (e: IOException) {
                throw GalatAsli(DIAM, e)
            }
            terkirim()
            // Printer murah membuang sisa data kalau sambungannya diputus terlalu cepat.
            Thread.sleep(300L + data.size / 20)
        }
    }

    // ---------- USB ----------

    private class Saluran(val antarmuka: UsbInterface, val keluar: UsbEndpoint)

    private fun saluran(alat: UsbDevice): Saluran? {
        for (i in 0 until alat.interfaceCount) {
            val a = alat.getInterface(i)
            if (a.interfaceClass != UsbConstants.USB_CLASS_PRINTER) continue
            for (j in 0 until a.endpointCount) {
                val e = a.getEndpoint(j)
                if (e.type == UsbConstants.USB_ENDPOINT_XFER_BULK && e.direction == UsbConstants.USB_DIR_OUT) return Saluran(a, e)
            }
        }
        return null
    }

    private fun alamatUsb(alat: UsbDevice) = "${alat.vendorId}:${alat.productId}"

    private fun alatUsb(alamat: String): UsbDevice =
        usb.deviceList.values.find { alamatUsb(it) == alamat && saluran(it) != null } ?: throw GalatAsli(USB_LEPAS)

    fun izinUsb(alamat: String, lanjut: (Boolean) -> Unit) {
        val alat = alatUsb(alamat)
        if (usb.hasPermission(alat)) return lanjut(true)
        val penerima = object : BroadcastReceiver() {
            override fun onReceive(k: Context, niat: Intent) {
                konteks.unregisterReceiver(this)
                lanjut(usb.hasPermission(alat))
            }
        }
        ContextCompat.registerReceiver(konteks, penerima, IntentFilter(AKSI_USB), ContextCompat.RECEIVER_NOT_EXPORTED)
        val jawaban = Intent(AKSI_USB).setPackage(konteks.packageName)
        usb.requestPermission(alat, PendingIntent.getBroadcast(konteks, 0, jawaban, PendingIntent.FLAG_IMMUTABLE))
    }

    private fun keUsb(alamat: String, data: ByteArray, terkirim: () -> Unit) {
        val alat = alatUsb(alamat)
        val jalan = saluran(alat)!!
        val sambungan = usb.openDevice(alat) ?: throw GalatAsli(DIAM)
        try {
            if (!sambungan.claimInterface(jalan.antarmuka, true)) throw GalatAsli(DIAM)
            var i = 0
            while (i < data.size) {
                val n = sambungan.bulkTransfer(jalan.keluar, data, i, minOf(4096, data.size - i), 5_000)
                if (n <= 0) throw GalatAsli(DIAM)
                i += n
            }
            terkirim()
        } finally {
            sambungan.releaseInterface(jalan.antarmuka)
            sambungan.close()
        }
    }

    // ---------- jaringan ----------

    private fun keLan(alamat: String, data: ByteArray, terkirim: () -> Unit) {
        val (inang, gerbang) = ALAMAT_LAN.matchEntire(alamat.trim())?.destructured ?: throw GalatAsli(ALAMAT_SALAH)
        val nomor = if (gerbang.isEmpty()) GERBANG else gerbang.toInt()
        if (nomor !in 1..65535) throw GalatAsli(ALAMAT_SALAH)
        try {
            Socket().use {
                it.connect(InetSocketAddress(inang, nomor), 4_000)
                berbatas(15_000, it) {
                    it.getOutputStream().write(data)
                    it.shutdownOutput()
                }
                terkirim()
                // Printernya diberi waktu menutup lebih dulu, supaya sisa datanya tidak ikut terputus.
                it.soTimeout = 1_000
                runCatching { berbatas(3_000, it) { while (it.getInputStream().read() >= 0) Unit } }
            }
        } catch (e: UnknownHostException) {
            throw GalatAsli(ALAMAT_SALAH, e)
        } catch (e: IOException) {
            throw GalatAsli(DIAM, e)
        }
    }

    /** Hanya jaringan Wi-Fi dan kabel: alamat di jaringan seluler milik orang lain. */
    private fun cariLan(): List<Pair<String, String>> {
        val penghubung = konteks.getSystemService(ConnectivityManager::class.java)
        @Suppress("DEPRECATION")
        val sendiri = penghubung.allNetworks.filter { n ->
            penghubung.getNetworkCapabilities(n)?.let {
                it.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || it.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
            } == true
        }.flatMap { penghubung.getLinkProperties(it)?.linkAddresses.orEmpty() }
            .map { it.address }.filterIsInstance<Inet4Address>().map { it.hostAddress!! }.distinct()
        if (sendiri.isEmpty()) throw GalatAsli("Sambungkan perangkat ini ke Wi-Fi yang sama dengan printernya, lalu coba lagi.")

        val pekerja = Executors.newFixedThreadPool(64)
        try {
            return sendiri.flatMap { s -> (1..254).map { "${s.substringBeforeLast('.')}.$it" } - s }
                .map { a ->
                    pekerja.submit(Callable {
                        a.takeIf { runCatching { Socket().use { it.connect(InetSocketAddress(a, GERBANG), 500) } }.isSuccess }
                    })
                }
                .mapNotNull { it.get() }.map { "Printer jaringan" to it }
        } finally {
            pekerja.shutdownNow()
        }
    }
}
