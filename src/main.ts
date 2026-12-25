import { mount } from 'svelte'
import App from './App.svelte'
import { bahasa } from './inti/bahasa.ts'
import { pasang } from './perangkat/pasang.svelte.ts'
import './tema/dasar.css'

document.documentElement.lang = bahasa
if (bahasa === 'en') document.querySelector('link[rel=manifest]')?.setAttribute('href', './manifest.en.webmanifest')
const target = document.getElementById('app')!
// Layar yang menghadap pembeli tidak membuka data toko, jadi tidak berebut dengan kasirnya.
if (location.search === '?pelanggan') void import('./layar/LayarPelanggan.svelte').then((L) => mount(L.default, { target }))
else {
  pasang.siapkan()
  mount(App, { target })
}
