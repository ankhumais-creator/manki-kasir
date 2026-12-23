"""Memotong font dan membuat tabel lebar huruf untuk src/rupa/pas.ts.
Jalankan: python alat/huruf.py (perlu fonttools + brotli). Hasilnya ikut disimpan di repo."""
import json
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

AKAR = Path(__file__).resolve().parent.parent
SUMBER = AKAR / 'node_modules' / '@fontsource-variable'
TUJUAN = AKAR / 'src' / 'tema' / 'huruf'
HURUF = [*range(0x20, 0x7F), *map(ord, '×−–…’“”½¼²é')]
BERAT_LEBAR = 780
TITIK = list(range(50, 151, 10))


def potong(font, fitur):
    o = Options(); o.flavor = 'woff2'; o.layout_features = fitur; o.name_IDs = [0, 1, 2, 13, 14]; o.hinting = False
    s = Subsetter(o); s.populate(unicodes=HURUF); s.subset(font); font.flavor = 'woff2'
    return font


lebar = instantiateVariableFont(TTFont(SUMBER / 'anybody/files/anybody-latin-wdth-normal.woff2'), {'wght': BERAT_LEBAR})
potong(lebar, []).save(TUJUAN / 'lebar.woff2')
teks = instantiateVariableFont(TTFont(SUMBER / 'instrument-sans/files/instrument-sans-latin-wght-normal.woff2'), {'wght': (400, 700)})
potong(teks, ['kern', 'tnum']).save(TUJUAN / 'teks.woff2')

tabel = {}
for w in TITIK:
    f = instantiateVariableFont(TTFont(TUJUAN / 'lebar.woff2'), {'wdth': w})
    cmap, hmtx, upm = f.getBestCmap(), f['hmtx'], f['head'].unitsPerEm
    for u in HURUF:
        tabel.setdefault(chr(u), []).append(round(hmtx[cmap.get(u, cmap[0x20])][0] / upm * 1000))
isi = ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, separators=(",", ":"))}' for k, v in tabel.items())
(AKAR / 'src/rupa/lebar-huruf.ts').write_text(
    '// Dibuat oleh alat/huruf.py. Lebar tiap huruf (per 1000 em) pada sumbu lebar 50, 60, ... 150.\n'
    f'export const LEBAR_HURUF: Record<string, number[]> = {{\n{isi}\n}}\n', encoding='utf8')
for p in TUJUAN.glob('*.woff2'):
    print(p.name, p.stat().st_size)
