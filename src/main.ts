import { mount } from 'svelte'
import App from './App.svelte'
import { pasang } from './perangkat/pasang.svelte.ts'
import './tema/dasar.css'

const target = document.getElementById('app')!
// Layar yang menghadap pembeli tidak membuka data toko, jadi tidak berebut dengan kasirnya.
if (location.search === '?pelanggan') void import('./layar/LayarPelanggan.svelte').then((L) => mount(L.default, { target }))
else {
  pasang.siapkan()
  mount(App, { target })
}
