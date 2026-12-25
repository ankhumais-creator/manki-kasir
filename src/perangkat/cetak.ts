/** Mengirim struk ke printer milik perangkat ini. */
import { t } from '../inti/bahasa.ts'
import type { Printer } from '../inti/jenis.ts'
import { keEscpos, keHtml } from '../inti/cetakan.ts'
import { kolomCetak, type BarisCetak } from '../inti/struk.ts'
import { asli, base64, diAndroid } from './asli.ts'

export type Jalur = Printer['jalur']

// lib.dom tidak mengenal Web Serial, Web Bluetooth, dan WebUSB.
interface PortSerial {
  getInfo(): { usbVendorId?: number; usbProductId?: number }
  open(o: { baudRate: number }): Promise<void>
  close(): Promise<void>
  writable: WritableStream<Uint8Array> | null
}
interface Serial {
  requestPort(o: { allowedBluetoothServiceClassIds: string[] }): Promise<PortSerial>
  getPorts(): Promise<PortSerial[]>
}
interface Karakteristik {
  properties: { writeWithoutResponse: boolean }
  writeValueWithoutResponse(d: Uint8Array<ArrayBuffer>): Promise<void>
  writeValue(d: Uint8Array<ArrayBuffer>): Promise<void>
}
interface PerangkatBle {
  id: string
  name?: string
  gatt: {
    connected: boolean
    connect(): Promise<{ getPrimaryService(u: string): Promise<{ getCharacteristic(u: string): Promise<Karakteristik> }> }>
    disconnect(): void
  }
}
interface Bluetooth {
  requestDevice(o: { acceptAllDevices: boolean; optionalServices: string[] }): Promise<PerangkatBle>
  getDevices?(): Promise<PerangkatBle[]>
}
interface PerangkatUsb {
  vendorId: number
  productId: number
  serialNumber?: string
  productName?: string
  configuration: {
    interfaces: {
      interfaceNumber: number
      alternates: {
        alternateSetting: number
        interfaceClass: number
        endpoints: { endpointNumber: number; direction: 'in' | 'out'; type: string }[]
      }[]
    }[]
  } | null
  open(): Promise<void>
  close(): Promise<void>
  selectConfiguration(n: number): Promise<void>
  claimInterface(n: number): Promise<void>
  releaseInterface(n: number): Promise<void>
  selectAlternateInterface(n: number, a: number): Promise<void>
  transferOut(n: number, d: Uint8Array<ArrayBuffer>): Promise<{ status: string }>
}
interface Usb {
  requestDevice(o: { filters: { classCode: number }[] }): Promise<PerangkatUsb>
  getDevices(): Promise<PerangkatUsb[]>
}
const alat = () => navigator as Navigator & { serial: Serial; bluetooth: Bluetooth; usb: Usb }

const uuid = (pendek: string) => `0000${pendek}-0000-1000-8000-00805f9b34fb`
const SPP = uuid('1101')
/** [layanan, karakteristik tulis] yang dipakai kebanyakan printer termal BLE. */
const LAYANAN_BLE: [string, string][] = [
  [uuid('18f0'), uuid('2af1')],
  [uuid('ff00'), uuid('ff02')],
  [uuid('ffe0'), uuid('ffe1')],
  ['e7810a71-73ae-499d-8c15-faa9aef0c3f2', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'],
  ['49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'],
]

const TIDAK_MENJAWAB = t('Printer nggak jawab. Nyalakan printernya lalu coba lagi.', "The printer isn't responding. Turn it on, then try again.")
const PILIH_ULANG = t('Printer belum dikenali di perangkat ini. Buka Pengaturan lalu pilih printernya lagi.', "This device doesn't recognize the printer yet. Pick it again in Settings.")
const HANYA_ANDROID = t('Printer jaringan cuma bisa dipakai dari aplikasi Android.', 'Network printers only work in the Android app.')
const TIDAK_DIDUKUNG = t('Jalur printer itu nggak bisa dipakai di browser ini. Pakai Chrome atau ganti jalurnya di Pengaturan.', "This browser can't use that printer connection. Use Chrome or change the connection in Settings.")

/** Galat yang pesannya sudah siap dibaca pengguna. */
class GalatCetak extends Error {}

const jelaskan = (e: unknown) => (e instanceof GalatCetak ? e : new GalatCetak(TIDAK_MENJAWAB, { cause: e }))

/** Tanpa batas waktu, satu printer yang diam menahan seluruh antrean. */
function batasi<T>(janji: Promise<T>, ms = 15_000): Promise<T> {
  let t: ReturnType<typeof setTimeout>
  const habis = new Promise<never>((_, tolak) => (t = setTimeout(() => tolak(new GalatCetak(TIDAK_MENJAWAB)), ms)))
  return Promise.race([janji, habis]).finally(() => clearTimeout(t))
}

export function jalurTersedia(): Jalur[] {
  if (diAndroid) return ['bluetooth', 'usb', 'lan', 'browser']
  const fitur = (['serial', 'bluetooth', 'usb'] as const).filter((j) => j in navigator)
  return ['browser', ...fitur]
}

const alamatSerial = (p: PortSerial) => {
  const { usbVendorId, usbProductId } = p.getInfo()
  return usbVendorId === undefined ? 'spp' : `${usbVendorId}:${usbProductId}`
}
const alamatUsb = (d: PerangkatUsb) => `${d.vendorId}:${d.productId}:${d.serialNumber ?? ''}`

const perangkatBle = new Map<string, PerangkatBle>()
const tulisBle = new Map<string, Karakteristik>()

/** Di aplikasi Android daftarnya ditampilkan Manki sendiri; di browser, `pilihPrinter` membuka jendela milik browsernya. */
export const cariPrinter = (jalur: Jalur) => asli('printer.cari', { jalur })
export const setelanBluetooth = () => asli('bluetooth.setelan')

export async function pilihPrinter(jalur: Jalur): Promise<{ nama: string; alamat?: string } | null> {
  if (jalur === 'browser') return { nama: t('Dialog cetak browser', 'Browser print dialog') }
  if (jalur === 'lan') throw new GalatCetak(HANYA_ANDROID)
  if (!(jalur in navigator)) throw new GalatCetak(TIDAK_DIDUKUNG)
  try {
    if (jalur === 'serial') {
      const port = await alat().serial.requestPort({ allowedBluetoothServiceClassIds: [SPP] })
      const alamat = alamatSerial(port)
      return { nama: alamat === 'spp' ? t('Printer Bluetooth (serial)', 'Bluetooth printer (serial)') : t('Printer serial', 'Serial printer'), alamat }
    }
    if (jalur === 'bluetooth') {
      // Banyak printer murah tidak mengiklankan layanannya, jadi semua perangkat ditampilkan.
      const d = await alat().bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: LAYANAN_BLE.map(([l]) => l) })
      perangkatBle.set(d.id, d)
      return { nama: d.name || t('Printer Bluetooth', 'Bluetooth printer'), alamat: d.id }
    }
    const d = await alat().usb.requestDevice({ filters: [{ classCode: 7 }] })
    return { nama: d.productName || t('Printer USB', 'USB printer'), alamat: alamatUsb(d) }
  } catch (e) {
    if ((e as Error).name === 'NotFoundError') return null
    throw new GalatCetak(t('Daftar printer nggak bisa dibuka. Izinkan aksesnya lalu pencet tombol pilih printer lagi.', "Can't open the printer list. Allow access, then pick a printer again."), { cause: e })
  }
}

async function lewatSerial(p: Printer, data: Uint8Array<ArrayBuffer>) {
  const port = (await alat().serial.getPorts()).find((x) => alamatSerial(x) === p.alamat)
  if (!port) throw new GalatCetak(PILIH_ULANG)
  await batasi(port.open({ baudRate: 9600 }))
  const penulis = port.writable!.getWriter()
  try {
    await batasi(penulis.write(data).then(() => penulis.close()), 30_000)
  } catch (e) {
    penulis.abort().catch(() => {})
    throw e
  } finally {
    penulis.releaseLock()
    await batasi(port.close(), 5000).catch(() => {})
  }
}

async function sambungBle(alamat: string): Promise<Karakteristik> {
  let d = perangkatBle.get(alamat)
  d ??= (await alat().bluetooth.getDevices?.())?.find((x) => x.id === alamat)
  if (!d) throw new GalatCetak(PILIH_ULANG)
  perangkatBle.set(alamat, d)
  const lama = tulisBle.get(alamat)
  if (lama && d.gatt.connected) return lama
  const server = await batasi(d.gatt.connect()).catch((e) => {
    d.gatt.disconnect()
    throw e
  })
  for (const [layanan, karakteristik] of LAYANAN_BLE) {
    try {
      const k = await (await server.getPrimaryService(layanan)).getCharacteristic(karakteristik)
      tulisBle.set(alamat, k)
      return k
    } catch {
      // Layanan ini tidak ada di printernya; coba yang berikutnya.
    }
  }
  d.gatt.disconnect()
  throw new GalatCetak(t('Perangkat ini bukan printer yang dikenali. Pilih perangkat lain di Pengaturan.', "That device isn't a recognized printer. Pick another device in Settings."))
}

async function lewatBle(p: Printer, data: Uint8Array<ArrayBuffer>) {
  const k = await sambungBle(p.alamat ?? '')
  try {
    for (let i = 0; i < data.length; i += 180) {
      const bagian = data.slice(i, i + 180)
      await batasi(k.properties.writeWithoutResponse ? k.writeValueWithoutResponse(bagian) : k.writeValue(bagian))
    }
  } catch (e) {
    tulisBle.delete(p.alamat ?? '')
    perangkatBle.get(p.alamat ?? '')?.gatt.disconnect()
    throw e
  }
}

async function lewatUsb(p: Printer, data: Uint8Array<ArrayBuffer>) {
  const d = (await alat().usb.getDevices()).find((x) => alamatUsb(x) === p.alamat)
  if (!d) throw new GalatCetak(PILIH_ULANG)
  await batasi(d.open())
  try {
    if (!d.configuration) await d.selectConfiguration(1)
    for (const i of d.configuration!.interfaces)
      for (const a of i.alternates) {
        const keluar = a.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk')
        if (a.interfaceClass !== 7 || !keluar) continue
        await d.claimInterface(i.interfaceNumber)
        try {
          if (a.alternateSetting) await d.selectAlternateInterface(i.interfaceNumber, a.alternateSetting)
          const { status } = await batasi(d.transferOut(keluar.endpointNumber, data), 30_000)
          if (status !== 'ok') throw new GalatCetak(TIDAK_MENJAWAB)
        } finally {
          await d.releaseInterface(i.interfaceNumber).catch(() => {})
        }
        return
      }
    throw new GalatCetak(t('Perangkat USB ini bukan printer. Pilih printer lain di Pengaturan.', "That USB device isn't a printer. Pick another printer in Settings."))
  } finally {
    await d.close().catch(() => {})
  }
}

/** Halaman ukuran kertas: label harga, faktur, surat jalan. Selalu lewat dialog cetak. */
export { lewatBrowser as cetakHtml }
export function lewatBrowser(html: string): Promise<void> {
  if (diAndroid) return asli('cetakHalaman', { html, nama: 'Manki' }).then(() => {})
  return new Promise((selesai, gagal) => {
    const bingkai = document.createElement('iframe')
    bingkai.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden'
    bingkai.onload = () => {
      const w = bingkai.contentWindow!
      // Di sebagian browser print() langsung kembali, jadi bingkainya baru dibuang sesudah dialognya ditutup.
      const buang = () => bingkai.remove()
      w.addEventListener('afterprint', () => setTimeout(buang))
      setTimeout(buang, 60_000)
      try {
        w.focus()
        w.print()
        selesai()
      } catch (e) {
        buang()
        gagal(new GalatCetak(t('Dialog cetak nggak bisa dibuka. Muat ulang halaman lalu coba lagi.', "Can't open the print dialog. Reload the page, then try again."), { cause: e }))
      }
    }
    bingkai.srcdoc = html
    document.body.append(bingkai)
  })
}

async function jalankan(p: Printer, baris: BarisCetak[], laci: boolean) {
  if (p.jalur === 'browser') return lewatBrowser(keHtml(baris, p.lebar))
  if (p.jalur === 'lan' && !diAndroid) throw new GalatCetak(HANYA_ANDROID)
  if (!diAndroid && !(p.jalur in navigator)) throw new GalatCetak(TIDAK_DIDUKUNG)
  const data = keEscpos(baris, { kolom: kolomCetak(p.lebar), potong: p.potong, laci })
  if (diAndroid) return void (await asli('printer.cetak', { jalur: p.jalur, alamat: p.alamat, data: await base64(new Blob([data])) }))
  const kirim = { serial: lewatSerial, bluetooth: lewatBle, usb: lewatUsb }[p.jalur as 'serial' | 'bluetooth' | 'usb']
  try {
    await kirim(p, data)
  } catch (e) {
    throw jelaskan(e)
  }
}

let antrean: Promise<unknown> = Promise.resolve()

export function cetak(p: Printer, baris: BarisCetak[], laci = false): Promise<void> {
  const hasil = antrean.then(() => jalankan(p, baris, laci))
  antrean = hasil.catch(() => {})
  return hasil
}
