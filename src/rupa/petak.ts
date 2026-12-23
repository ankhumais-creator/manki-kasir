export interface Kotak {
  x: number
  y: number
  w: number
  h: number
}

/** Membagi bidang sesuai nilai, sebisanya mendekati bujur sangkar (squarified treemap). `nilai` harus urut turun. */
export function bagiBidang(nilai: number[], lebar: number, tinggi: number): Kotak[] {
  const hasil: Kotak[] = []
  const total = nilai.reduce((t, n) => t + n, 0)
  if (!total || lebar <= 0 || tinggi <= 0) return hasil
  const luas = nilai.map((n) => (n / total) * lebar * tinggi)
  let x = 0
  let y = 0
  let w = lebar
  let h = tinggi
  let i = 0
  const terburuk = (deret: number[], sisi: number) => {
    const s = deret.reduce((t, n) => t + n, 0)
    return Math.max(...deret.map((n) => Math.max((sisi * sisi * n) / (s * s), (s * s) / (sisi * sisi * n))))
  }
  while (i < luas.length) {
    const sisi = Math.min(w, h)
    const deret = [luas[i]]
    while (i + deret.length < luas.length && terburuk([...deret, luas[i + deret.length]], sisi) <= terburuk(deret, sisi))
      deret.push(luas[i + deret.length])
    const s = deret.reduce((t, n) => t + n, 0)
    const tebal = s / sisi
    let geser = 0
    for (const n of deret) {
      const panjang = n / tebal
      hasil.push(w >= h ? { x, y: y + geser, w: tebal, h: panjang } : { x: x + geser, y, w: panjang, h: tebal })
      geser += panjang
    }
    if (w >= h) {
      x += tebal
      w -= tebal
    } else {
      y += tebal
      h -= tebal
    }
    i += deret.length
  }
  return hasil
}
