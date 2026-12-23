/**
 * Hanya satu tab yang boleh memakai data toko. Dua tab dengan keranjang dan nomor struk
 * sendiri-sendiri akan saling menimpa.
 */
export function pegangTab(direbut: () => void, rebut = false): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(true)
  return new Promise((ya) => {
    navigator.locks
      .request('manki', rebut ? { steal: true } : { ifAvailable: true }, (kunci) => {
        ya(!!kunci)
        return kunci ? new Promise(() => {}) : undefined
      })
      .catch(direbut)
  })
}
