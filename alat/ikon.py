"""Membuat ikon aplikasi: MAN / KI, tiap baris melar sampai tepat mengisi bidang yang sama.

Jalankan: python alat/ikon.py   (menulis public/ikon*.svg, lalu node alat/ikon.mjs untuk PNG)
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

AKAR = Path(__file__).resolve().parent.parent
FONT = AKAR / 'node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2'
RAPAT = 26  # sela antar huruf, satuan font


def baris(teks: str, lebar: float):
    f = instantiateVariableFont(TTFont(FONT), {'wdth': lebar, 'wght': 850})
    glif, peta = f.getGlyphSet(), f.getBestCmap()
    x, bentuk = 0.0, []
    for h in teks:
        g = glif[peta[ord(h)]]
        batas = BoundsPen(glif)
        g.draw(batas)
        x0, y0, x1, y1 = batas.bounds
        bentuk.append((g, x - x0))
        x += x1 - x0 + RAPAT
    return glif, bentuk, x - RAPAT, y1 - y0


def pas(teks: str, rasio: float):
    """Lebar huruf yang membuat baris ini paling dekat dengan rasio lebar/tinggi bidangnya."""
    return min((baris(teks, w) for w in range(50, 151, 5)), key=lambda b: abs(b[2] / b[3] - rasio))


def ikon(sisi: float, latar: str) -> str:
    """`sisi`: sisi bujur sangkar tulisan di kanvas 512."""
    sela = sisi * 0.075
    tinggi = (sisi - sela) / 2
    awal = (512 - sisi) / 2
    jalur = []
    for i, teks in enumerate(['MAN', 'KI']):
        glif, bentuk, w, h = pas(teks, sisi / tinggi)
        sx, sy = sisi / w, tinggi / h
        bawah = awal + tinggi + i * (tinggi + sela)
        for g, geser in bentuk:
            pena = SVGPathPen(glif, ntos=lambda n: f'{n:.1f}'.rstrip('0').rstrip('.'))
            g.draw(TransformPen(pena, (sx, 0, 0, -sy, awal + geser * sx, bawah)))
            jalur.append(pena.getCommands())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{latar}<path fill="#ffb629" d="{"".join(jalur)}"/></svg>\n'


keluar = AKAR / 'public'
(keluar / 'ikon.svg').write_text(ikon(336, '<rect width="512" height="512" rx="112" fill="#2a1030"/>'), 'utf-8')
(AKAR / 'alat/ikon-penuh.svg').write_text(ikon(282, '<rect width="512" height="512" fill="#2a1030"/>'), 'utf-8')
