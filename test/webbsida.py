"""Provar webbsidan som en besökare: laddar den från en server, trycker på knapparna och går igenom alla banor.
   python3 bygg.py --sida /tmp/webb/um && python3 test/webbsida.py /tmp/webb webkit      (webkit = motorn i iPhone, chromium = Android)"""
import base64, functools, http.server, io, os, sys, threading, time
from playwright.sync_api import sync_playwright

rot, motor = sys.argv[1], sys.argv[2]
fel, bilder = [], []


class Tyst(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Tyst, directory=rot)); threading.Thread(target=sv.serve_forever, daemon=True).start()
BAS = f'http://127.0.0.1:{sv.server_port}/um/'
SIDA = BAS + '?lang'  # med ?lang visas alltid det här spelet, också när det korta spelet finns bredvid
CHROME = next((c for c in ('/usr/bin/google-chrome',) if os.path.exists(c)), None)


def kolla(ok, vad, v=''):
    print(('OK   ' if ok else 'FEL  ') + vad, v, flush=True)
    if not ok: fel.append(vad)


with sync_playwright() as p:
    b = p.webkit.launch() if motor == 'webkit' else p.chromium.launch(executable_path=CHROME, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for w, h in ((375, 553), (390, 664), (734, 343)):
        print(f'--- {motor} {w}x{h}', flush=True); cx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, device_scale_factor=2, locale='sv-SE'); pg = cx.new_page(); ute, saknas, js = [], [], []
        pg.on('request', lambda r: ute.append(r.url) if not r.url.startswith((BAS, 'data:', 'blob:')) else None); pg.on('response', lambda r: saknas.append(r.url) if r.status >= 400 else None)
        pg.on('pageerror', lambda e: js.append(str(e)[:300])); pg.on('console', lambda m: js.append(m.text[:300]) if m.type == 'error' else None)
        J = pg.evaluate

        def bild(n):
            J("(()=>{const m=SPRANG.mode;if(m==='kust'){const q=[SPRANG.kust,SPRANG.jakt,SPRANG.vakt].find(q=>q&&q.fas);if(q)q.render()}else SPRANG.view.render()})()")
            try: s = pg.screenshot(type='jpeg', quality=72, scale='css', timeout=60000)
            except Exception as e: print('ingen bild', n, str(e)[:100]); return
            t = base64.b64encode(s).decode(); [print(f'@@{motor}-{w}-{n}@{t[i:i + 3000]}') for i in range(0, len(t), 3000)]

        def steg(n): J(f"(()=>{{for(let i=0;i<{n};i++)SPRANG.step(1/30)}})()")
        # Som en vanlig besökare, med spelets egen klocka
        t = time.time(); pg.goto(SIDA); pg.wait_for_function("window.SPRANG&&!document.getElementById('go').disabled", timeout=120000); kolla(True, f'laddad på {time.time() - t:.1f} s')
        J('SPRANG.q(.4)'); kolla(J("document.body.classList.contains('tum')"), 'fingerläget är på'); r = J("(()=>{const r=document.getElementById('go').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()"); kolla(r[1] <= r[2], 'startknappen syns', [round(q) for q in r])
        kolla(J("Promise.all(['600 20px \"Barlow Condensed\"','900 20px \"Frank Ruhl Libre\"'].map(f=>document.fonts.load(f,'åäö'))).then(l=>l.every(q=>q.length))"), 'typsnitten finns')
        pg.tap('#go'); pg.wait_for_function('SPRANG.G.t>.15', timeout=60000); kolla(J("SPRANG.mode==='play'"), 'Lägg ut startar spelet och klockan går', round(J('SPRANG.G.t'), 2))
        n = J('history.length'); pg.go_back(); pg.wait_for_timeout(500); kolla(J("SPRANG.mode") == 'pause' and pg.url == SIDA, 'bakåtgesten pausar i stället för att lämna sidan'); pg.tap('#res'); pg.wait_for_timeout(300); kolla(J("SPRANG.mode") == 'play', 'Fortsätt'); print('ljud', J("(()=>{try{return SPRANG.audio&&SPRANG.audio.ctx?SPRANG.audio.ctx.state:'?'}catch(e){return ''+e}})()"))
        # Resten i provläge, där klockan drivs för hand
        cx.add_init_script('window.SPRANG_TEST=1'); pg.goto('about:blank'); pg.goto(SIDA); pg.wait_for_function("window.SPRANG&&!document.getElementById('go').disabled", timeout=120000); J('SPRANG.q(.6)'); bild('0-start')
        pg.tap('#go'); steg(40); bild('1-ubaten'); pg.tap('#sp3'); kolla(J('SPRANG.G.sub.order') == 3, 'fartskenan')
        J("(()=>{const z=document.getElementById('stick'),r=z.querySelector('.bas').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,s=(t,x)=>z.dispatchEvent(new PointerEvent(t,{pointerId:5,pointerType:'touch',bubbles:true,clientX:x,clientY:y}));s('pointerdown',x);s('pointermove',x+50);window.__j=SPRANG.I.jx;s('pointerup',x+50)})()"); kolla(J('__j') > .7 and J('SPRANG.I.jx') == 0, 'spaken')
        pg.tap('#ljudbox'); pg.wait_for_timeout(300); steg(6); kolla(J('SPRANG.hud.ljudBig'), 'ljudbilden blir stor'); bild('2-ljudbilden'); pg.tap('#ljudx'); pg.tap('#pause'); pg.wait_for_timeout(200); bild('3-paus'); print('inställningar', J("document.getElementById('installn').innerText.replace(/\\n/g,' ')")); pg.tap('#quit'); pg.wait_for_timeout(500)
        for nr, namn, knapp, sista in ((2, 'sparren', '#ogo', "SPRANG.setMode('pause');document.getElementById('quit').click()"), (3, 'vakten', '#kp1', "SPRANG.kust.stang();document.getElementById('kehem').click()"), (4, 'korvetten', '#jgo', "SPRANG.jakt.stang();document.getElementById('jehem').click()"), (5, 'dygnen', '#vgo', None)):
            pg.locator(f'#lvl button:nth-child({nr})').scroll_into_view_if_needed(); pg.tap(f'#lvl button:nth-child({nr})'); pg.wait_for_timeout(500); pg.wait_for_function("!document.getElementById('go').disabled", timeout=90000); pg.tap('#go'); pg.wait_for_function(f"(q=>q&&q.offsetParent&&!q.disabled)(document.querySelector('{knapp}'))", timeout=120000)
            pg.tap(knapp); pg.wait_for_timeout(600); steg(30); bild(f'{nr + 2}-{namn}'); kolla(J('SPRANG.mode') == ('play' if nr == 2 else 'kust'), namn + ' startar')
            if sista: J(sista); pg.wait_for_timeout(500)
        kolla(not js, 'inga fel i sidan', js[:4]); kolla(not ute, 'inget hämtas från någon annan', ute[:4]); kolla(not [s for s in saknas if 'favicon' not in s], 'inget saknas', saknas[:4]); cx.close()
    b.close()
print('RESULTAT', 'alla prov gick bra' if not fel else fel); sys.exit(1 if fel else 0)
