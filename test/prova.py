"""Installerar appen i en Android-emulator och spelar den som en människa: trycker på skärmen, tittar och läser loggen."""
import base64, io, json, os, re, subprocess, sys, time, urllib.request
os.makedirs('prov', exist_ok=True)
APP, fel, sida = 'se.sprangskiktet.spel', [], None


def adb(*a, t=60):
    try: return subprocess.run(['adb', *a], capture_output=True, timeout=t).stdout.decode('utf8', 'replace')
    except subprocess.TimeoutExpired: return ''


def kolla(ok, vad):
    print('OK   ' if ok else 'FEL  ', vad, flush=True)
    if not ok: fel.append(vad)


def bild(n):
    if sida:
        try: sida.js("(()=>{const m=SPRANG.mode;if(m==='kust'){const q=[SPRANG.kust,SPRANG.jakt,SPRANG.vakt].find(q=>q&&q.fas);if(q)q.render()}else SPRANG.view.render()})()"); time.sleep(3)
        except Exception as e: print('kunde inte rita', e)
    r = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=90).stdout
    open(f'prov/{n}.png', 'wb').write(r)
    try:                                               # en liten kopia i loggen, så att den går att titta på i efterhand
        from PIL import Image
        im = Image.open(io.BytesIO(r)).convert('RGB'); im.thumbnail((760, 760)); o = io.BytesIO(); im.save(o, 'JPEG', quality=70)
        t = base64.b64encode(o.getvalue()).decode()
        for i in range(0, len(t), 3000): print(f'@@{n}@{t[i:i + 3000]}')
    except Exception as e: print('ingen bild', n, e)


class Sida:
    """Frågar sidan var saker finns. Själva trycken görs på skärmen, precis som av ett finger."""
    def __init__(o):
        import websocket
        for _ in range(30):
            pid = adb('shell', 'pidof', APP).split()
            if pid: break
            time.sleep(1)
        adb('forward', '--remove-all'); adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid[0])
        for _ in range(30):
            try:
                l = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=20))
                if 'index.html' in l[0]['url']: break
            except Exception: pass
            time.sleep(1)
        o.ws = websocket.create_connection(l[0]['webSocketDebuggerUrl'], timeout=90, suppress_origin=True); o.n = 0

    def cdp(o, metod, **p):
        o.n += 1; o.ws.send(json.dumps({'id': o.n, 'method': metod, 'params': p}))
        while True:
            m = json.loads(o.ws.recv())
            if m.get('id') == o.n: return m.get('result', {})

    def js(o, kod):
        r = o.cdp('Runtime.evaluate', expression=kod, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r: print('JS-fel', kod[:80], r['exceptionDetails'].get('exception', {}).get('description', '')[:300])
        return r.get('result', {}).get('value')


def vanta(kod, sek, vad):
    t = time.time()
    while time.time() - t < sek:
        try:
            if sida.js(kod): kolla(True, f'{vad} ({time.time() - t:.0f} s)'); return True
        except Exception as e: print('väntar', e)
        time.sleep(2)
    kolla(False, vad); return False


def plats(val):
    return sida.js(f"(()=>{{const e=document.querySelector('{val}');if(!e)return null;const b=e.getBoundingClientRect(),d=devicePixelRatio,x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return b.width?[Math.round(x*d),Math.round(y*d),!!t&&(e===t||e.contains(t)||t.contains(e)),Math.round(b.width),Math.round(b.height),b.left*d,b.top*d,b.width*d,b.height*d]:null}})()")


def tryck(val):
    r = plats(val); print('tryck', val, r and r[:5], flush=True)
    if not r: return False
    adb('shell', 'input', 'tap', str(r[0]), str(r[1])); time.sleep(3); return r[2]


def dra(x0, y0, x1, y1, ms): adb('shell', 'input', 'swipe', *[str(int(v)) for v in (x0, y0, x1, y1, ms)], t=90)
def steg(n=30): sida.js(f"(()=>{{for(let i=0;i<{n};i++)SPRANG.step(1/30);return 1}})()")
def bak(): adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); time.sleep(3)


adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
adb('shell', 'wm', 'size', '720x1440'); adb('shell', 'wm', 'density', '320')      # emulatorn har inget grafikkort
adb('shell', 'cmd', 'overlay', 'enable', 'com.android.internal.display.cutout.emulation.tall')
adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable'); [adb('shell', 'svc', x, 'disable') for x in ('wifi', 'data')]; time.sleep(4)


def prov():
    global sida
    print('--- den riktiga APK:n i flygplansläge', flush=True)
    kolla('Success' in adb('install', '-r', 'Sprangskiktet.apk', t=300), 'riktiga APK:n installeras'); adb('logcat', '-c')
    print(adb('shell', 'am', 'start', '-W', '-n', APP + '/.MainActivity')); time.sleep(45); bild('0-riktig')
    kolla(bool(adb('shell', 'pidof', APP).split()), 'riktiga APK:n är i gång utan nät'); logg = adb('logcat', '-d', '-s', 'Sprang:V', 'AndroidRuntime:E'); print(logg[-1500:]); kolla('ERROR' not in logg and 'FATAL' not in logg, 'inga fel i loggen')

    print('--- provversionen, med fingrar', flush=True)
    kolla('Success' in adb('install', '-r', 'prov.apk', t=300), 'provversionen installeras ovanpå'); adb('shell', 'am', 'start', '-W', '-n', APP + '/.MainActivity'); time.sleep(6)
    sida = Sida(); sida.cdp('Page.enable'); sida.cdp('Page.addScriptToEvaluateOnNewDocument', source='window.SPRANG_TEST=1'); sida.cdp('Page.reload'); time.sleep(5)
    vanta("!!window.SPRANG&&!!document.getElementById('go')&&!document.getElementById('go').disabled", 150, 'spelet laddat'); sida.js('SPRANG.q(.7)'); time.sleep(2); bild('1-start')
    print('skärm', sida.js("['--st','--sr','--sb','--sl'].map(k=>document.documentElement.style.getPropertyValue(k)).join()+' '+innerWidth+'x'+innerHeight+' '+document.body.className+' '+navigator.userAgent"))
    kolla(sida.js("document.body.classList.contains('tum')"), 'fingerläget är på'); kolla(sida.js("parseFloat(document.documentElement.style.getPropertyValue('--st'))>0"), 'spelet vet var kamerahålet är')
    kolla(sida.js("typeof navigator.vibrate==='function'"), 'vibration finns')
    kolla(tryck('#go'), 'Lägg ut går att trycka'); kolla(sida.js('SPRANG.mode') == 'play', 'Gotland startar'); steg(40); bild('2-ubaten'); kolla(sida.js("(()=>{const h=i=>document.getElementById(i).getBoundingClientRect().height;return h('kt1')>40&&Math.abs(h('kt1')-h('kt2'))<2})()"), 'torpedvalet har två lika stora halvor')
    kolla(tryck('#sp3') and sida.js('SPRANG.G.sub.order') == 3, 'fartskenan: tryck'); a, b = plats('#sp3'), plats('#sp0'); dra(a[0], a[1], b[0], b[1], 700); time.sleep(1); kolla(sida.js('SPRANG.G.sub.order') == 0, 'fartskenan: dra till Stopp'); tryck('#sp1')
    sida.js("window.__m=0;window.__t=setInterval(()=>{__m=Math.max(__m,Math.abs(SPRANG.I.jx))},20)"); s = plats('#stick .bas'); dra(s[0], s[1], s[0] + 100, s[1], 900); time.sleep(1); kolla(sida.js('__m') > .7, f"spaken svänger: {sida.js('__m')}"); kolla(sida.js('SPRANG.I.jx') == 0, 'spaken går tillbaka')
    tryck('#ljudbox'); steg(4); bild('3-ljudbilden'); kolla(sida.js('SPRANG.hud.ljudBig'), 'ljudbilden öppnas'); q = plats('#ljud'); dra(q[0], q[6] + q[8] * .3, q[0], q[6] + q[8] * 60 / 256, 800); time.sleep(1); d = sida.js('SPRANG.G.sub.dOrder'); kolla(abs(d - 60) < 8, f'djupet valt i bilden: {d:.0f} m')
    bak(); kolla(not sida.js('SPRANG.hud.big') and sida.js('SPRANG.mode') == 'play', 'bakåtknappen stänger ljudbilden'); bak(); kolla(sida.js('SPRANG.mode') == 'pause', 'bakåtknappen pausar'); bild('4-paus'); tryck('#res'); kolla(sida.js('SPRANG.mode') == 'play', 'Fortsätt')
    adb('shell', 'wm', 'user-rotation', 'lock', '1'); time.sleep(8); steg(4); bild('5-liggande'); kolla(sida.js("innerWidth>innerHeight&&document.body.classList.contains('lag')"), 'vrider sig till liggande'); adb('shell', 'wm', 'user-rotation', 'lock', '0'); time.sleep(6)
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); time.sleep(4); adb('shell', 'am', 'start', '-n', APP + '/.MainActivity'); time.sleep(6); kolla(sida.js('SPRANG.mode') == 'pause', 'pausar när man lämnar appen'); tryck('#quit')
    for nr, namn, vag in ((2, 'sparren', None), (3, 'vakten', '#kp1'), (4, 'korvetten', '#jgo'), (5, 'dygnen', '#vgo')):
        sida.js(f"document.querySelector('#lvl button:nth-child({nr})').scrollIntoView({{block:'center'}})"); time.sleep(1); tryck(f'#lvl button:nth-child({nr})'); vanta("!document.getElementById('go').disabled", 90, namn + ' laddad'); tryck('#go')
        if vag: vanta(f"!document.querySelector('{vag}').disabled", 150, namn + ' byggd'); tryck(vag); steg(30)
        else:
            tryck('#owrite'); time.sleep(3); print('tangentbord', sida.js("document.documentElement.style.getPropertyValue('--kb')")); kolla(sida.js("(()=>{const b=document.getElementById('otext').getBoundingClientRect(),k=parseFloat(document.documentElement.style.getPropertyValue('--kb'))||0;return b.top>=0&&b.bottom<innerHeight-k-60})()"), 'hela skrivrutan syns ovanför tangentbordet')
        bild(f'{nr + 4}-{namn}')
        if not vag: bak()
        for _ in range(4):
            if sida.js('SPRANG.mode') == 'title': break
            if sida.js('SPRANG.mode') == 'pause': tryck('#quit'); time.sleep(3); sida.js("(()=>{for(let i=0;i<200&&SPRANG.mode==='kust';i++)SPRANG.step(1/20);return 1})()")
            else: bak()
        kolla(sida.js('SPRANG.mode') == 'title', namn + ': tillbaka till start')
    logg = adb('logcat', '-d', '-s', 'Sprang:V', 'AndroidRuntime:E'); print(logg[-2500:]); kolla('FATAL' not in logg and 'Uncaught' not in logg, 'inga krascher')


try: prov()
except Exception as e:
    import traceback; traceback.print_exc(); fel.append(repr(e))
print('RESULTAT', 'alla prov gick bra' if not fel else fel); sys.exit(1 if fel else 0)
