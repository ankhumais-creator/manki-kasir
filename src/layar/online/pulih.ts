import { mount, unmount } from 'svelte'
import KodePulih from './KodePulih.svelte'

/** Dipasang di luar layar mana pun, karena layarnya bisa berganti selagi kodenya belum disimpan. */
export function tampilkanKode(kode: string) {
  const lembar = mount(KodePulih, { target: document.body, props: { kode, tutup: () => void unmount(lembar, { outro: true }) } })
}
