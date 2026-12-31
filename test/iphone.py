"""Öppnar webbsidan i Safari i en iPhone-simulator (kräver en Mac med Xcode) och spelar den med fingertryck.
   python3 test/iphone.py http://localhost:8000/um/"""
import base64, io, subprocess, sys, time
from PIL import Image
from selenium import webdriver
from selenium.webdriver.common.actions import interaction
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.safari.options import Options

BAS, fel = sys.argv[1], []


def kolla(ok, vad, v=''):
    print(('OK   ' if ok else 'FEL  ') + vad, v, flush=True)
    if not ok: fel.append(vad)


def bild(n):                                            # hela telefonens skärm, med Safaris egna fält
    r = subprocess.run(['xcrun', 'simctl', 'io', 'booted', 'screenshot', '/tmp/s.png'], capture_output=True, timeout=120)
    try:
        im = Image.open('/tmp/s.png').convert('RGB'); im.thumbnail((820, 820)); b = io.BytesIO(); im.save(b, 'JPEG', quality=74); t = base64.b64encode(b.getvalue()).decode()
        for i in range(0, len(t), 3000): print(f'@@iphone-{n}@{t[i:i + 3000]}')
    except Exception as e: print('ingen bild', n, e, r.stderr[-200:])


# Simulatorn är seg första gången. Den startas och får öppna Safari en gång innan testet tar över.
kor = lambda *a, t=600: subprocess.run(a, capture_output=True, timeout=t).stdout.decode('utf8', 'replace')
import json
L = [(k, e) for k, l in json.loads(kor('xcrun', 'simctl', 'list', 'devices', 'available', '-j'))['devices'].items() if 'iOS' in k for e in l if e['name'].startswith('iPhone')]
L.sort(key=lambda q: ([int(v) for v in q[0].split('iOS-')[1].split('-')], 'SE' in q[1]['name'] or q[1]['name'].endswith('e'), 'Pro' not in q[1]['name']))
if not L: sys.exit('ingen iPhone-simulator finns')
ios, tele = L[-1]; print('telefon', tele['name'], ios.split('.')[-1], flush=True)
kor('xcrun', 'simctl', 'boot', tele['udid']); print(kor('xcrun', 'simctl', 'bootstatus', tele['udid'], '-b')[-200:], flush=True); kor('open', '-a', 'Simulator'); time.sleep(25)
kor('xcrun', 'simctl', 'openurl', tele['udid'], BAS); time.sleep(45); bild('00-vanlig-safari')
o = Options(); o.set_capability('safari:deviceUDID', tele['udid']); o.set_capability('platformName', 'iOS'); o.set_capability('safari:useSimulator', True); o.set_capability('safari:deviceType', 'iPhone')
for forsok in range(5):
    try: d = webdriver.Safari(options=o); break
    except Exception as e: print('försök', forsok, str(e)[:400], flush=True); time.sleep(30)
else: sys.exit('Safari i simulatorn gick inte att starta')
print({k: v for k, v in d.capabilities.items() if k in ('browserVersion', 'platformVersion', 'safari:deviceName', 'safari:deviceUDID', 'safari:platformVersion')}, flush=True)
d.set_script_timeout(120); d.set_page_load_timeout(180)
J = lambda s: d.execute_script('return ' + s)


def vanta(kod, sek, vad):
    t = time.time()
    while time.time() - t < sek:
        try:
            if J(kod): kolla(True, vad, f'{time.time() - t:.0f} s'); return True
        except Exception as e: print('väntar', str(e)[:120])
        time.sleep(1)
    kolla(False, vad); return False


def finger(*vag, ms=500):                               # ett finger: ner, längs vägen, upp
    a = ActionBuilder(d, mouse=PointerInput(interaction.POINTER_TOUCH, 'finger'), duration=ms); p = a.pointer_action; p.move_to_location(*[int(v) for v in vag[0]]); p.pointer_down()
    for q in vag[1:]: p.move_to_location(*[int(v) for v in q])
    if len(vag) == 1: p.pause(.06)
    p.pointer_up(); a.perform(); time.sleep(.7)


def mitt(val): r = J(f"(()=>{{const r=document.querySelector('{val}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()"); return r
def tryck(val): finger(mitt(val))


try:
    t = time.time(); d.get(BAS); vanta("!!(window.SPRANG&&!document.getElementById('go').disabled)", 120, 'sidan laddad'); print('skärm', J("[innerWidth,innerHeight,devicePixelRatio,document.body.className,navigator.userAgent].join(' | ')"))
    d.execute_script("window.__fel=[];addEventListener('error',e=>__fel.push(e.message));SPRANG.q(.6)"); time.sleep(3); bild('0-start'); kolla(J("document.body.classList.contains('tum')"), 'fingerläget är på'); r = J("(()=>{const r=document.getElementById('go').getBoundingClientRect();return [r.bottom,innerHeight]})()"); kolla(r[0] <= r[1], 'startknappen syns', r)
    tryck('#go'); time.sleep(3); kolla(J("SPRANG.mode") == 'play', 'Lägg ut'); g = J('SPRANG.G.t'); time.sleep(3); kolla(J('SPRANG.G.t') > g, 'spelets klocka går', [round(g, 2), round(J('SPRANG.G.t'), 2)]); print('bilder per sekund', J('SPRANG.frameNo')); bild('1-ubaten')
    tryck('#sp3'); kolla(J('SPRANG.G.sub.order') == 3, 'fartskenan: tryck'); a, z = mitt('#sp3'), mitt('#sp0'); finger(a, z); kolla(J('SPRANG.G.sub.order') == 0, 'fartskenan: dra')
    d.execute_script("window.__m=0;window.__i=setInterval(()=>{__m=Math.max(__m,Math.abs(SPRANG.I.jx))},15)"); s = mitt('#stick .bas'); finger(s, [s[0] + 60, s[1]], ms=700); kolla(J('__m') > .6 and J('SPRANG.I.jx') == 0, 'spaken svänger och går tillbaka', J('__m'))
    tryck('#ljudbox'); kolla(J('SPRANG.hud.ljudBig'), 'ljudbilden blir stor'); b = J("(()=>{const r=document.getElementById('ljud').getBoundingClientRect();return [r.left+r.width/2,r.top,r.height]})()"); finger([b[0], b[1] + b[2] * .3], [b[0], b[1] + b[2] * 60 / 256], ms=600); kolla(abs(J('SPRANG.G.sub.dOrder') - 60) < 6, 'djupet dras i ljudbilden', J('Math.round(SPRANG.G.sub.dOrder)')); bild('2-ljudbilden'); tryck('#ljudx')
    tryck('#pause'); kolla(J('SPRANG.mode') == 'pause', 'paus'); bild('3-paus'); print('inställningar', J("document.getElementById('installn').innerText")); d.back(); time.sleep(1); print('efter bakåt', J('SPRANG.mode'), d.current_url); d.execute_script("SPRANG.setMode('pause');document.getElementById('quit').click()"); time.sleep(1.5)
    for nr, namn, knapp, sista in ((3, 'vakten', '#kp1', "SPRANG.kust.stang();document.getElementById('kehem').click()"), (4, 'korvetten', '#jgo', "SPRANG.jakt.stang();document.getElementById('jehem').click()"), (5, 'dygnen', '#vgo', None)):
        d.execute_script(f"document.querySelector('#lvl button:nth-child({nr})').scrollIntoView({{block:'center'}})"); time.sleep(.6); tryck(f'#lvl button:nth-child({nr})'); time.sleep(1); vanta("!document.getElementById('go').disabled", 60, namn + ' vald'); tryck('#go')
        if vanta(f"(q=>!!(q&&q.offsetParent&&!q.disabled))(document.querySelector('{knapp}'))", 120, namn + ' byggd'): tryck(knapp); time.sleep(5); kolla(J('SPRANG.mode') == 'kust', namn + ' startar'); bild(f'{nr + 1}-{namn}')
        if sista: d.execute_script(sista); time.sleep(1.5)
    kolla(not J('__fel'), 'inga fel i sidan', J('__fel'))
except Exception as e:
    import traceback; traceback.print_exc(); fel.append(str(e)[:200]); bild('fel')
finally: d.quit()
print('RESULTAT', 'alla prov gick bra' if not fel else fel); sys.exit(1 if fel else 0)
