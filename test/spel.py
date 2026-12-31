"""Öppnar det byggda spelet i Chrome som om det vore en telefon. Används av mobilkoll.py och fingrar.py.
Behövs: pip install playwright pillow, och Chrome eller 'playwright install chromium'. Kör python3 bygg.py först."""
import os, pathlib
from playwright.sync_api import sync_playwright

SIDA = pathlib.Path(__file__).resolve().parent.parent / 'app/src/main/assets/spel/index.html'
CHROME = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(c)), None)


def game(w=412, h=820, touch=True, dpr=1, init=''):
    p = sync_playwright().start()
    b = p.chromium.launch(executable_path=CHROME, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-background-networking', '--disable-component-update', '--disable-sync'])
    pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=dpr).new_page()
    pg.on('pageerror', lambda e: print('ERR', str(e)[:900])); pg.on('console', lambda m: print('LOG', m.text[:500]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    # I testläge drivs spelet för hand med SPRANG.step(), och slumpen är alltid densamma
    pg.add_init_script("window.SPRANG_TEST=1;let __s=7;Math.random=()=>{__s=(__s*16807)%2147483647;return __s/2147483647}")
    if init: pg.add_init_script(init)
    pg.goto(SIDA.as_uri()); pg.wait_for_function("!document.getElementById('go').disabled", timeout=60000); pg.evaluate("SPRANG.q(1)")
    return p, b, pg
