import { mount, unmount } from 'svelte'
import { tenang } from '../rupa/gerak.ts'
import type { Barang } from '../inti/jenis.ts'
import Cip from './Cip.svelte'

const SISI = 46

/**
 * Kemasan kecil barang lepas dari petaknya dan mendarat tepat di gambar barisnya di lempeng,
 * atau di total kalau keranjang sedang tertutup (HP). Tidak menahan ketukan berikutnya.
 */
export function terbangkan(barang: Barang, dari: Element, kunci: string | null) {
  if (tenang()) return
  const baris = [...document.querySelectorAll<HTMLElement>('[data-baris]')].find(
    (e) => e.dataset.baris === kunci && e.offsetParent,
  )
  const tujuan = baris?.querySelector('.cip') ?? document.querySelector('[data-total]')
  if (!tujuan) return

  const a = (dari.querySelector('.cip') ?? dari).getBoundingClientRect()
  const b = tujuan.getBoundingClientRect()
  // Baris baru sedang bergeser masuk: hitung tempat akhirnya, bukan tempatnya sekarang.
  const geser = baris ? new DOMMatrix(getComputedStyle(baris).transform).m42 : 0

  const wadah = document.createElement('div')
  wadah.className = 'keping'
  wadah.style.cssText = 'position:fixed;z-index:60;left:0;top:0;pointer-events:none'
  document.body.append(wadah)
  const cip = mount(Cip, { target: wadah, props: { barang, sisi: SISI } })

  const x0 = a.left + a.width / 2 - SISI / 2
  const y0 = a.top + a.height / 2 - SISI / 2
  const x1 = b.left
  const y1 = b.top - geser + (baris ? 0 : b.height / 2 - SISI / 2)
  const besar = Math.max(1, (a.width * 0.66) / SISI)

  wadah
    .animate(
      [
        { transform: `translate(${x0}px,${y0}px) scale(${besar})` },
        { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 24}px) scale(${(besar + 1) / 2})`, offset: 0.45 },
        { opacity: 1, offset: 0.88 },
        { transform: `translate(${x1}px,${y1}px) scale(${baris ? 1 : 0.4})`, opacity: baris ? 1 : 0 },
      ],
      { duration: 300, easing: 'cubic-bezier(.3,.1,.3,1)' },
    )
    .finished.finally(() => {
      unmount(cip)
      wadah.remove()
    })
}
