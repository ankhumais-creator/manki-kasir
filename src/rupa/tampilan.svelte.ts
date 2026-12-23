export type Tema = 'ikut' | 'terang' | 'gelap'

const KUNCI = 'manki.tema'

function baca(): Tema {
  try {
    const t = localStorage.getItem(KUNCI)
    if (t === 'terang' || t === 'gelap') return t
  } catch {
    /* penyimpanan ditutup di iframe */
  }
  return 'ikut'
}

/** Bawaan mengikuti data-theme dari halaman induk, lalu setelan perangkat. Pilihan pemakai menimpa keduanya. */
class Tampilan {
  tema = $state<Tema>(baca())
  private bawaanGelap = $state(false)
  gelap = $derived(this.tema === 'ikut' ? this.bawaanGelap : this.tema === 'gelap')

  pasang() {
    const akar = document.documentElement
    const perangkat = matchMedia('(prefers-color-scheme: dark)')
    const periksa = () => {
      const induk = akar.dataset.theme
      this.bawaanGelap = induk ? induk === 'dark' : perangkat.matches
    }
    periksa()
    perangkat.addEventListener('change', periksa)
    new MutationObserver(periksa).observe(akar, { attributeFilter: ['data-theme'] })
    $effect(() => {
      akar.dataset.tampil = this.gelap ? 'gelap' : 'terang'
    })
  }

  atur(tema: Tema) {
    this.tema = tema
    try {
      if (tema === 'ikut') localStorage.removeItem(KUNCI)
      else localStorage.setItem(KUNCI, tema)
    } catch {
      /* penyimpanan ditutup di iframe */
    }
  }
}

export const tampilan = new Tampilan()
