// Tema dipasang sebelum gambar pertama, supaya perangkat gelap tidak melihat kilat terang.
// Aturannya sama dengan src/rupa/tampilan.svelte.ts.
;(function (akar) {
  var tema = null
  try {
    tema = localStorage.getItem('manki.tema')
  } catch (e) {}
  var gelap = tema ? tema === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches
  akar.dataset.tampil = gelap ? 'gelap' : 'terang'
})(document.documentElement)
