#!/usr/bin/env python3
"""Sätter ihop spelet av filerna i src/. Koden krymps inte, så den går att läsa även i det färdiga spelet.

  python3 bygg.py                 bygger app/src/main/assets/spel/index.html (allt ligger lokalt, inget internet behövs)
  python3 bygg.py --webb fil.html bygger en webbversion där 3D-motorn och typsnitten hämtas från nätet
"""
import glob, os, re, sys

ROT = os.path.dirname(os.path.abspath(__file__))
las = lambda p: open(os.path.join(ROT, p), encoding='utf8').read()
sida = las('src/page.html')
kod = ''.join('<script>\n' + open(f, encoding='utf8').read() + '</script>\n' for f in sorted(glob.glob(os.path.join(ROT, 'src/[0-9]*.js'))))

if '--webb' in sys.argv:
    ut = sys.argv[sys.argv.index('--webb') + 1]
else:
    ut = os.path.join(ROT, 'app/src/main/assets/spel/index.html')
    sida, a = re.subn(r'<script src="https://cdn\.jsdelivr\.net/npm/three@[^"]+"></script>', '<script src="lib/three.min.js"></script>', sida)
    sida, b = re.subn(r'<link rel="preconnect"[^>]*>\n<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>', '<link rel="stylesheet" href="lib/typsnitt.css">', sida)
    assert a == b == 1, 'hittade inte länkarna till 3D-motorn och typsnitten i src/page.html'

ut_text = sida.replace('<!--SCRIPTS-->', kod)
open(ut, 'w', encoding='utf8').write(ut_text)
print(os.path.relpath(ut), len(ut_text), 'tecken')
