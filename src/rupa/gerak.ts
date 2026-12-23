import { cubicOut } from 'svelte/easing'

export const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Transisi Svelte: geser + pudar, hanya transform dan opacity. */
export function geser(_: Element, { x = 0, y = 0, duration = 200 }: { x?: number | string; y?: number | string; duration?: number } = {}) {
  const px = (v: number | string) => (typeof v === 'number' ? `${v}px` : v)
  return {
    duration: tenang() ? 0 : duration,
    easing: cubicOut,
    css: (t: number, u: number) =>
      `transform:translate(calc(${px(x)} * ${u}),calc(${px(y)} * ${u}));opacity:${Math.min(1, t * 1.6)}`,
  }
}

/** Bidang penuh yang naik dari bawah, tanpa pudar. */
export function naik(_: Element, { duration = 280 }: { duration?: number } = {}) {
  return {
    duration: tenang() ? 0 : duration,
    easing: cubicOut,
    css: (_t: number, u: number) => `transform:translateY(${u * 100}%)`,
  }
}
