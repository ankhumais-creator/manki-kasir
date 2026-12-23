/** PNG ikon dari SVG buatan alat/ikon.py. */
import sharp from 'sharp'

const png = (dari, sisi, ke) => sharp(dari, { density: 300 }).resize(sisi, sisi).png({ palette: true }).toFile(ke)
await png('public/ikon.svg', 192, 'public/ikon-192.png')
await png('public/ikon.svg', 512, 'public/ikon-512.png')
await png('alat/ikon-penuh.svg', 512, 'public/ikon-penuh-512.png')
await png('alat/ikon-penuh.svg', 180, 'public/apple-touch-icon.png')
