"""Öppnar webbsidan i Safari i en iPhone-simulator (kräver en Mac med Xcode). Sidan spelar sig själv med test/iphone-bot.js.
   python3 bygg.py --sida /tmp/webb/um && python3 test/iphone.py /tmp/webb"""
import base64, functools, http.server, io, json, os, re, subprocess, sys, threading, time
from PIL import Image

rot, klar, hamtad, fel = sys.argv[1], threading.Event(), threading.Event(), []
BOT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'iphone-bot.js'), encoding='utf8').read()


def kor(*a, t=900):
    try: return subprocess.run(a, capture_output=True, timeout=t).stdout.decode('utf8', 'replace')
    except subprocess.TimeoutExpired: return 'tog för lång tid'


def bild(n):                                            # hela telefonens skärm, med Safaris egna fält
    kor('xcrun', 'simctl', 'io', tele['udid'], 'screenshot', '/tmp/s.png', t=90)
    try:
        im = Image.open('/tmp/s.png').convert('RGB'); im.thumbnail((820, 820)); b = io.BytesIO(); im.save(b, 'JPEG', quality=74); t = base64.b64encode(b.getvalue()).decode()
        for i in range(0, len(t), 3000): print(f'@@iphone-{n}@{t[i:i + 3000]}')
        sys.stdout.flush()
    except Exception as e: print('ingen bild', n, e, flush=True)


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass

    def svar(s, b=b'ok', typ='text/plain'): s.send_response(200); s.send_header('Content-Type', typ); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)

    def do_GET(s):
        if s.path.startswith('/bild?'): bild(s.path[6:]); return s.svar()
        if s.path.split('?')[0] in ('/um/', '/um/index.html'):
            print('Safari hämtar sidan', flush=True); hamtad.set(); return s.svar(open(rot + '/um/index.html', encoding='utf8').read().replace('</body>', '<script>' + BOT + '</script></body>').encode(), 'text/html; charset=utf-8')
        super().do_GET()

    def do_POST(s):
        t = s.rfile.read(int(s.headers['Content-Length'])).decode(); print(t, flush=True)
        if t.startswith('FEL'): fel.append(t)
        if t.startswith('RESULTAT'): klar.set()
        s.svar()


if '</body>' not in open(rot + '/um/index.html', encoding='utf8').read(): sys.exit('sidan saknar </body>')
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 8000), functools.partial(Server, directory=rot)); threading.Thread(target=sv.serve_forever, daemon=True).start()
L = [(k, e) for k, l in json.loads(kor('xcrun', 'simctl', 'list', 'devices', 'available', '-j'))['devices'].items() if 'iOS' in k for e in l if e['name'].startswith('iPhone')]
if not L: sys.exit('ingen iPhone-simulator finns')
L.sort(key=lambda q: ([int(v) for v in re.findall(r'\d+', q[0].split('iOS')[1])], bool(re.fullmatch(r'iPhone \d+', q[1]['name'])))); ios, tele = L[-1]; print('telefon', tele['name'], ios.split('.')[-1], flush=True)
t = time.time(); kor('xcrun', 'simctl', 'boot', tele['udid']); kor('xcrun', 'simctl', 'bootstatus', tele['udid'], '-b'); print(f'telefonen är i gång efter {time.time() - t:.0f} s', flush=True); time.sleep(15)
for _ in range(4):
    print('öppnar', kor('xcrun', 'simctl', 'openurl', tele['udid'], 'http://localhost:8000/um/?lang', t=120), flush=True)
    if hamtad.wait(150): klar.wait(840); break           # öppna aldrig om sidan medan den spelar
time.sleep(1)
if not klar.is_set(): fel.append('blev aldrig klar')
print('SLUT', fel or 'inga fel'); sys.exit(1 if fel else 0)
