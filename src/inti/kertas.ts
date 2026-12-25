import { bahasa, t } from './bahasa.ts'
import type { IsiJual, Seribu, Setelan } from './jenis.ts'
import { tulisTanggal } from './jam.ts'
import { angka, rp, denganSatuan, terbilang } from './uang.ts'

/** Faktur dan surat jalan untuk printer kertas biasa. */
export interface Kertas {
  setelan: Setelan
  nomor: string
  tgl: string
  kepada?: { nama: string; alamat?: string; telepon?: string }
  catatan?: string
  /** Ada isinya: faktur dengan harga. Kosong: surat jalan. */
  jual?: IsiJual
  sisaUtang?: number
  baris: { nama: string; jumlah: Seribu; satuan: string; ket?: string }[]
}

const aman = (teks: string) => teks.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const barisTeks = (teks = '') => aman(teks.trim()).replace(/\r?\n/g, '<br>')

export function kertasHtml(k: Kertas, ukuran: 'a5' | 'a4' = 'a5'): string {
  const { setelan: s, jual: j } = k
  const judul = j ? t('Faktur', 'Invoice') : t('Surat jalan', 'Delivery note')
  const isi = j
    ? j.baris.map((b) => [aman([b.nama, ...(b.pilihan ?? [])].join(', ')) + (b.seri ? `<small>${t('No. seri', 'Serial no.')} ${aman(b.seri.join(', '))}</small>` : ''), denganSatuan(b.jumlah, aman(b.satuan)), angka(b.harga), b.potongan ? angka(b.potongan) : '', angka(b.kotor - b.potongan)])
    : k.baris.map((b) => [aman(b.nama) + (b.ket ? `<small>${aman(b.ket)}</small>` : ''), denganSatuan(b.jumlah, aman(b.satuan)), ''])
  const barang = t('Barang', 'Item'), banyak = t('Banyaknya', 'Qty')
  const kepala = j ? [barang, banyak, t('Harga', 'Price'), t('Potongan', 'Discount'), t('Jumlah', 'Amount')] : [barang, banyak, t('Diperiksa', 'Checked')]
  const belum = t('Belum dibayar', 'Amount due')
  const kasbon = j?.bayar.reduce((t, b) => t + (b.metode === 'kasbon' ? b.nilai : 0), 0) ?? 0
  const potongan = j ? j.baris.reduce((t, b) => t + b.bagi, 0) : 0
  const jumlahan: [string, string][] = j
    ? [
        ...(potongan ? [[j.promo ? aman(j.promo) : t('Potongan', 'Discount'), angka(-potongan)]] as [string, string][] : []),
        ...(j.layanan ? [[t('Layanan', 'Service charge'), angka(j.layanan)]] as [string, string][] : []),
        ...(j.pajak ? [[j.pajakTermasuk ? t(`Termasuk ${aman(s.pajak.nama)}`, `Includes ${aman(s.pajak.nama)}`) : aman(s.pajak.nama), angka(j.pajak)]] as [string, string][] : []),
        ...(j.bulat ? [[t('Pembulatan', 'Rounding'), angka(j.bulat)]] as [string, string][] : []),
        ['Total', rp(j.total)],
        ...(kasbon ? [[t('Sudah dibayar', 'Paid'), angka(j.total - kasbon)], [belum, rp(kasbon)]] as [string, string][] : []),
      ]
    : []
  const penerima = t('Penerima', 'Received by'), kami = t('Hormat kami', 'Issued by')
  const tanda = j ? [penerima, kami] : [penerima, t('Pengirim', 'Delivered by'), kami]
  return `<!DOCTYPE html>
<html lang="${bahasa}"><head><meta charset="utf-8"><title>${judul} ${aman(k.nomor)}</title><style>
@page { size: ${ukuran === 'a5' ? 'A5 landscape' : 'A4'}; margin: ${ukuran === 'a5' ? 10 : 16}mm }
body { margin: 0; background: #fff; color: #000; font: ${ukuran === 'a5' ? '9pt' : '10.5pt'}/1.4 Arial, Helvetica, sans-serif }
header { display: flex; justify-content: space-between; gap: 10mm; margin-bottom: 5mm }
h1 { margin: 0; font-size: 1.5em; line-height: 1.2 }
h2 { margin: 0; font-size: 1.5em; line-height: 1.2; text-align: right }
.kanan { text-align: right }
table { width: 100%; border-collapse: collapse }
thead { display: table-header-group }
tr { break-inside: avoid }
th { text-align: left; border-bottom: 0.4mm solid #000; padding: 1mm 0 }
td { border-bottom: 0.1mm solid #888; padding: 1.2mm 0; vertical-align: top }
th + th, td + td { padding-left: 4mm; text-align: right; white-space: nowrap }
td small { display: block }
.jumlahan { width: auto; margin: 3mm 0 0 auto }
.jumlahan td { border: 0; padding: 0.4mm 0 }
.jumlahan td + td { padding-left: 10mm }
.tebal { font-weight: bold; font-size: 1.2em }
.kaki { display: flex; justify-content: space-between; gap: 10mm; margin-top: 6mm; break-inside: avoid; text-align: center }
.kaki div { flex: 1; max-width: 55mm; padding-top: 1mm }
.kaki span { display: block; margin-top: 16mm; border-top: 0.2mm solid #000 }
</style></head><body>
<header><div><h1>${aman(s.nama)}</h1>${barisTeks(s.alamat)}${s.alamat && s.telepon ? '<br>' : ''}${aman(s.telepon)}</div>
<div class="kanan"><h2>${judul}</h2>${aman(k.nomor)}<br>${tulisTanggal(k.tgl, true)}</div></header>
${k.kepada ? `<p>${t('Kepada', 'To')}<br><b>${aman(k.kepada.nama)}</b>${k.kepada.alamat ? `<br>${barisTeks(k.kepada.alamat)}` : ''}${k.kepada.telepon ? `<br>${aman(k.kepada.telepon)}` : ''}</p>` : ''}
<table><thead><tr>${kepala.map((t) => `<th>${t}</th>`).join('')}</tr></thead>
<tbody>${isi.map((b) => `<tr>${b.map((t) => `<td>${t}</td>`).join('')}</tr>`).join('\n')}</tbody></table>
${jumlahan.length ? `<table class="jumlahan">${jumlahan.map(([a, b]) => `<tr${a === 'Total' || a === belum ? ' class="tebal"' : ''}><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}
${j ? `<p>${t('Terbilang', 'In words')}: ${terbilang(j.total)}</p>` : ''}
${j && k.sisaUtang ? `<p>${t('Seluruh kasbon sampai hari ini', 'Total store credit owed as of today')}: ${rp(k.sisaUtang)}</p>` : ''}
${j && kasbon && s.rekening ? `<p>${t('Pembayaran ke', 'Pay to')} ${barisTeks(s.rekening)}</p>` : ''}
${k.catatan ? `<p>${barisTeks(k.catatan)}</p>` : ''}
<div class="kaki">${tanda.map((t) => `<div>${t}<span></span></div>`).join('')}</div>
</body></html>`
}
