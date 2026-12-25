import { t } from '../inti/bahasa.ts'
import { LEBAR_HURUF } from './lebar-huruf'

/**
 * Inti tampilan Manki: huruf melar supaya selalu pas mengisi bidangnya.
 * Lebar dihitung dari tabel font (alat/huruf.py), tanpa mengukur DOM, jadi ringan di HP murah
 * dan tetap benar saat ukuran layar berubah karena hasilnya berupa pecahan dari lebar bidang.
 */

const SUMBU_MIN = 50
const SUMBU_MAKS = 150

export interface Pas {
  /** Ukuran huruf sebagai pecahan lebar bidang. */
  ukuran: number
  /** Nilai font-stretch dalam persen. */
  lebar: number
}

/** Lebar teks dalam em pada satu titik sumbu lebar. */
export function panjang(teks: string, sumbu: number): number {
  const posisi = (sumbu - SUMBU_MIN) / 10
  const i = Math.min(Math.floor(posisi), 9)
  const sisa = posisi - i
  let jumlah = 0
  for (const huruf of teks) {
    const t = LEBAR_HURUF[huruf] ?? LEBAR_HURUF['n']
    jumlah += t[i] + (t[i + 1] - t[i]) * sisa
  }
  return jumlah / 1000
}

/** Mengisi bidang selebar 1 dengan tinggi huruf paling besar `maks` (pecahan lebar bidang). */
export function pas(teks: string, maks: number, sumbuMaks = SUMBU_MAKS): Pas {
  const target = 0.995 / maks
  const paling = panjang(teks, SUMBU_MIN)
  if (paling >= target) return { ukuran: 0.995 / paling, lebar: SUMBU_MIN }
  if (panjang(teks, sumbuMaks) <= target) return { ukuran: maks, lebar: sumbuMaks }
  let bawah = SUMBU_MIN
  let atas = sumbuMaks
  for (let i = 0; i < 9; i++) {
    const tengah = (bawah + atas) / 2
    if (panjang(teks, tengah) > target) atas = tengah
    else bawah = tengah
  }
  return { ukuran: maks, lebar: Math.floor(bawah * 2) / 2 }
}

export interface Susunan {
  ukuran: number
  baris: { teks: string; lebar: number }[]
}

const TINGGI_BARIS = 0.9
const ingatan = new Map<string, Susunan>()

/** Semua cara memecah kata menjadi paling banyak tiga baris. */
function pecahan(kata: string[]): string[][] {
  const hasil: string[][] = []
  const n = kata.length
  for (let pola = 0; pola < 1 << (n - 1); pola++) {
    const baris = [kata[0]]
    for (let i = 1; i < n; i++) {
      if (pola & (1 << (i - 1))) baris.push(kata[i])
      else baris[baris.length - 1] += ' ' + kata[i]
    }
    if (baris.length <= 3) hasil.push(baris)
  }
  return hasil
}

/** Nama panjang: semua kata dibagi ke paling banyak `banyak` baris yang lebarnya seimbang. */
function seimbang(kata: string[], banyak: number): string[] {
  const isiBaris = (batas: number) => {
    const baris = [kata[0]]
    for (const k of kata.slice(1)) {
      const calon = `${baris[baris.length - 1]} ${k}`
      if (panjang(calon, SUMBU_MIN) <= batas) baris[baris.length - 1] = calon
      else baris.push(k)
    }
    return baris
  }
  let bawah = 0
  let atas = panjang(kata.join(' '), SUMBU_MIN)
  for (let i = 0; i < 12; i++) {
    const tengah = (bawah + atas) / 2
    if (isiBaris(tengah).length > banyak) bawah = tengah
    else atas = tengah
  }
  return isiBaris(atas)
}

/**
 * Menyusun nama barang menjadi satu blok padat. Tidak pernah membuang kata: dua barang bisa hanya beda di ujungnya.
 * Spasi tak terputus menahan dua kata di baris yang sama. `rasio` = tinggi bidang dibagi lebarnya.
 * Dipilih susunan yang paling memenuhi bidang tanpa membuat huruf terlalu gepeng atau melar.
 */
export function susun(nama: string, rasio: number, maks = 0.38): Susunan {
  const kunci = `${nama}|${rasio.toFixed(2)}|${maks}`
  const ada = ingatan.get(kunci)
  if (ada) return ada

  const kata = nama.trim().split(/[ \t\n]+/).map((k) => k.replaceAll('\u00a0', ' '))
  // Nama satu kata boleh lebih tinggi supaya petaknya tidak kosong.
  if (kata.length === 1) maks *= 1.35
  let terbaik: Susunan = { ukuran: 0.14, baris: [{ teks: nama || t('Tanpa nama', 'No name'), lebar: SUMBU_MIN }] }
  let nilaiTerbaik = Infinity

  for (const baris of kata.length > 6 ? [seimbang(kata, 3), seimbang(kata, 4)] : pecahan(kata)) {
    const batas = Math.min(maks, rasio / (baris.length * TINGGI_BARIS))
    for (let ukuran = batas; ukuran > batas * 0.45; ukuran -= 0.01) {
      const terisi = Math.min(1, (baris.length * TINGGI_BARIS * ukuran) / Math.min(rasio, 0.8))
      let nilai = (1 - terisi) * 3
      const hasil: Susunan['baris'] = []
      for (const teks of baris) {
        const p = pas(teks, ukuran, 136)
        if (p.ukuran < ukuran) {
          nilai = Infinity
          break
        }
        const isi = panjang(teks, p.lebar) * ukuran
        nilai += (0.9 * ((p.lebar - 90) / 42) ** 2 + (1 - isi) * 2.6) / baris.length
        hasil.push({ teks, lebar: p.lebar })
      }
      if (nilai < nilaiTerbaik) {
        nilaiTerbaik = nilai
        terbaik = { ukuran, baris: hasil }
      }
    }
  }
  if (nilaiTerbaik === Infinity) {
    const p = pas(kata.join(' '), 0.2)
    terbaik = { ukuran: p.ukuran, baris: [{ teks: kata.join(' '), lebar: p.lebar }] }
  }
  ingatan.set(kunci, terbaik)
  return terbaik
}
