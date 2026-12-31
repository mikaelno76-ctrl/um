#!/usr/bin/env python3
"""Sätter ihop spelet av filerna i src/. Koden krymps inte, så den går att läsa även i det färdiga spelet.

  python3 bygg.py                 bygger app/src/main/assets/spel/index.html (allt ligger lokalt, inget internet behövs)
  python3 bygg.py --sida mapp     bygger webbsidan: samma spel, plus ikon och förhandsbild för den som delar länken
  python3 bygg.py --webb fil.html bygger en ensam fil där 3D-motorn och typsnitten hämtas från nätet
"""
import glob, os, re, shutil, sys

ADRESS = 'https://mikaelno76-ctrl.github.io/um/'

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

if '--sida' in sys.argv:
    mapp = sys.argv[sys.argv.index('--sida') + 1]
    shutil.copytree(os.path.dirname(ut), mapp, dirs_exist_ok=True)
    shutil.copytree(os.path.join(ROT, 'webb'), mapp, dirs_exist_ok=True)
    om = 'Smyg med en ubåt under språngskikten vid Gotland, eller led en hel styrka i skärgården. Svenskt marinspel i 3D, direkt i webbläsaren.'
    # Den som skannar QR-koden i taxin ska hamna i det korta spelet (repot ua), om det ligger på plats.
    # Finns det inte där visas det här spelet som vanligt. Med ?lang sist i adressen visas alltid det här spelet.
    # Frågan och hoppet går till exakt samma adress, med klockslaget sist. Annars kan frågan få ett färskt ja
    # medan hoppet får ett gammalt "finns inte" som telefonen eller GitHub minns i tio minuter.
    vidare = '''<script>
(function(){try{
  if(/[?&]lang\\b/.test(location.search)||window.top!==window||!/^https?:$/.test(location.protocol))return;
  var dit='/ua/?'+Date.now(),x=new XMLHttpRequest();x.open('HEAD',dit,false);x.send();
  if(x.status>=200&&x.status<300)location.replace(dit);
}catch(e){}})();
</script>
'''
    huvud = vidare + f'''<meta name="description" content="{om}">
<meta name="theme-color" content="#06211c">
<link rel="icon" href="ikon-192.png"><link rel="apple-touch-icon" href="ikon-180.png"><link rel="manifest" href="manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Språngskiktet">
<meta property="og:type" content="website"><meta property="og:locale" content="sv_SE"><meta property="og:title" content="Språngskiktet"><meta property="og:description" content="{om}"><meta property="og:url" content="{ADRESS}"><meta property="og:image" content="{ADRESS}delning.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
'''
    ut_text, n = re.subn(r'<meta name="claude:search"[^>]*>\n', lambda m: huvud, ut_text)
    assert n == 1, 'hittade inte platsen för webbsidans rader i src/page.html'
    open(os.path.join(mapp, 'index.html'), 'w', encoding='utf8').write(ut_text)
    open(os.path.join(mapp, '.nojekyll'), 'w').close()
    # Utskrivna blad i taxin har en äldre QR-kod hit, till mappen där spelet låg förut. Skicka dem till framsidan.
    gammal = os.path.join(mapp, 'app', 'src', 'main', 'assets', 'spel')
    os.makedirs(gammal, exist_ok=True)
    with open(os.path.join(gammal, 'index.html'), 'w', encoding='utf8') as f:
        f.write('<!doctype html><html lang="sv"><meta charset="utf-8"><title>Språngskiktet</title>'
                '<script>location.replace("/um/")</script><noscript><meta http-equiv="refresh" content="0;url=/um/"></noscript>'
                '<p><a href="/um/">Till spelet</a></p>')
    print(os.path.join(mapp, 'index.html'))
