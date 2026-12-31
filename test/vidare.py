"""Provar att webbsidan skickar besökaren vidare till det korta spelet när det finns, och låter bli annars.
   python3 bygg.py --sida /tmp/webb/um && python3 test/vidare.py /tmp/webb"""
import functools, http.server, os, shutil, sys, threading
from playwright.sync_api import sync_playwright

rot = sys.argv[1]; kort = os.path.join(rot, 'ua'); fel = []


class Tyst(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Tyst, directory=rot)); threading.Thread(target=sv.serve_forever, daemon=True).start()
BAS = f'http://127.0.0.1:{sv.server_port}'
CHROME = next((c for c in ('/usr/bin/google-chrome',) if os.path.exists(c)), None)


def kolla(ok, vad, v=''):
    print(('OK   ' if ok else 'FEL  ') + vad, v, flush=True)
    if not ok: fel.append(vad)


with sync_playwright() as p:
    for motor in sys.argv[2:] or ['webkit', 'chromium']:
        b = p.webkit.launch() if motor == 'webkit' else p.chromium.launch(executable_path=CHROME, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        cx = b.new_context(viewport={'width': 375, 'height': 553}, has_touch=True, is_mobile=True)

        def hamnar(adress):
            pg = cx.new_page(); pg.goto(BAS + adress, wait_until='domcontentloaded'); pg.wait_for_timeout(1200); u = pg.url[len(BAS):]; pg.close(); return u

        shutil.rmtree(kort, ignore_errors=True)
        kolla(hamnar('/um/') == '/um/', f'{motor}: utan det korta spelet visas det långa')
        os.makedirs(kort); open(os.path.join(kort, 'index.html'), 'w').write('<!doctype html><title>Kort</title>Det korta spelet')
        kolla(hamnar('/um/') == '/ua/', f'{motor}: med det korta spelet på plats skickas man dit')
        kolla(hamnar('/um/?lang') == '/um/?lang', f'{motor}: med ?lang stannar man i det långa')
        shutil.rmtree(kort, ignore_errors=True); b.close()
print('\n' + (f'{len(fel)} fel' if fel else 'vidareskickningen fungerar'))
sys.exit(1 if fel else 0)
