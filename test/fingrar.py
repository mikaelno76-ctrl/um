# Riktiga fingertryck (även två fingrar samtidigt) i ubåten, stridsbåten, landstigningen och korvetten.  fingrar.py BREDD HÖJD
import sys
from spel import *
W,H=int(sys.argv[1]),int(sys.argv[2]);p,b,pg=game(W,H,True,1);cx=pg.context;c=cx.new_cdp_session(pg);P={};fel=[]
J=lambda s:pg.evaluate(s)
def sand(k): c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in P.items()]})
# Testverktyget kan inte lyfta ett finger av två. Den andra tummen skickas därför som egna pekarhändelser, som i en riktig telefon utan "click".
A={}
def syn(typ,i,x,y): pg.evaluate("([t,i,x,y])=>{window.__m=window.__m||{};if(t==='pointerdown')__m[i]=document.elementFromPoint(x,y);__m[i].dispatchEvent(new PointerEvent(t,{pointerId:i+100,pointerType:'touch',bubbles:true,cancelable:true,clientX:x,clientY:y,isPrimary:false}))}",[typ,i,x,y])
def ner(i,x,y):
    if P: A[i]=(x,y);syn('pointerdown',i,x,y)
    else: P[i]=(x,y);sand('touchStart')
def dra(i,x,y,n=6):
    D=A if i in A else P;x0,y0=D[i]
    for k in range(1,n+1):
        D[i]=(x0+(x-x0)*k/n,y0+(y-y0)*k/n);syn('pointermove',i,*A[i]) if i in A else sand('touchMove');pg.wait_for_timeout(10)
def upp(i):
    if i in A: syn('pointerup',i,*A.pop(i))
    else: del P[i];sand('touchEnd')
def box(s): q=pg.locator(s).bounding_box();return q['x'],q['y'],q['width'],q['height']
def mitt(s): x,y,w,h=box(s);return x+w/2,y+h/2
def tryck(s): x,y=mitt(s);ner(9,x,y);upp(9);pg.wait_for_timeout(120)
def steg(n=8): J(f"for(let i=0;i<{n};i++)SPRANG.step(1/30)")
def koll(namn,ok,v=''):
    print(('ok   ' if ok else 'FEL  ')+namn,v)
    if not ok: fel.append(namn)
G='SPRANG.G'
tryck('#go');steg(20);koll('Gotland startar',J("SPRANG.mode")=='play')
# spaken flyttar sig till tummen
x,y,w,h=box('#stick');r0=box('#stick .bas');ner(1,x+14,y+h-8);r1=box('#stick .bas');koll('spaken kommer till tummen',abs(r1[0]-r0[0])+abs(r1[1]-r0[1])>8,[round(r1[0]-r0[0]),round(r1[1]-r0[1])]);koll('ingen sväng när tummen landar',J("SPRANG.I.jx===0&&SPRANG.I.jy===0"))
q=P[1];dra(1,q[0]+50,q[1]);koll('svänger höger',J("SPRANG.I.jx")>.7,J("SPRANG.I.jx"));h0=J(G+'.sub.hd')
# andra tummen samtidigt
tryck('#sp3');koll('fart med andra tummen samtidigt',J(G+'.sub.order')==3 and J("SPRANG.I.jx")>.7,J(G+'.sub.order'));steg(60);koll('ubåten svänger',abs(J(G+'.sub.hd')-h0)>.02,round(J(G+'.sub.hd')-h0,3));tryck('#decoy');koll('skenmål samtidigt',J(G+'.sub.decoys')==2);tryck('#chartbox');koll('öppna kartan med tummen på spaken',J('SPRANG.hud.big'));tryck('#chartx');koll('stäng den också',not J('SPRANG.hud.big')) if W<H else tryck('#tempo');upp(1);koll('spaken går tillbaka',J("SPRANG.I.jx")==0 and abs(box('#stick .bas')[0]-r0[0])<1)
# rakt på spaken
mx,my=r0[0]+r0[2]/2,r0[1]+r0[3]/2;ner(1,mx,my+50);koll('tryck på Dyk dyker',J("SPRANG.I.jy")<-.7,J("SPRANG.I.jy"));upp(1)
# dra i fartskenan
a=mitt('#sp0');z=mitt('#sp4');ner(2,*a);koll('Stopp',J(G+'.sub.order')==0);dra(2,*z,12);koll('dra till Full',J(G+'.sub.order')==4);dra(2,*mitt('#sp1'),12);upp(2);koll('dra till Smyg',J(G+'.sub.order')==1)
# djupet i mätaren
x,y,w,h=box('#tape');ner(1,x+50,y+h*.2);dra(1,x+50,y+h*.42);steg(3);d=J(G+'.sub.dOrder');koll('djup i mätaren',80<d<120,round(d));upp(1)
# ljudbilden
tryck('#ljudbox');pg.wait_for_timeout(120);koll('ljudbilden öppnas utan att ändra djupet',J("SPRANG.hud.ljudBig") and J(G+'.sub.dOrder')==d);x,y,w,h=box('#ljud');ner(1,x+w/2,y+h*.3);dra(1,x+w/2,y+h*60/256);steg(4);pg.screenshot(path='f1.jpg',type='jpeg',quality=88);koll('djup i ljudbilden',abs(J(G+'.sub.dOrder')-60)<3,round(J(G+'.sub.dOrder')));upp(1);tryck('#ljudx');koll('ljudbilden stängs',not J("SPRANG.hud.big"))
tryck('#chartbox');pg.wait_for_timeout(120);koll('kartan öppnas',J("SPRANG.hud.big&&!SPRANG.hud.ljudBig"));steg(4);x,y,w,h=box('#chart');ner(1,x+w*.8,y+h*.3);upp(1);pg.wait_for_timeout(80);koll('kurs i kartan',J(G+'.sub.hdOrder')!=None,J(G+'.sub.hdOrder'));tryck('#chartx');koll('kartan stängs',not J("SPRANG.hud.big"))
tryck('#kind');steg(4);koll('byter torped',J("SPRANG.hud.kind")=='light' and J("document.getElementById('kt2').className")=='vald');tryck('#kind')
J("for(const s of SPRANG.G.ships){s.q=1;s.known=true;s.heard=true;s.ex=s.x;s.ez=s.z}");steg(4);m=J("SPRANG.hud.target&&SPRANG.hud.target.name");syns=J("document.getElementById('nastam').offsetWidth")>0;koll('Byt mål syns på allt utom de lägsta skärmarna',syns==(H>=700 or W>H))
if syns: tryck('#nastam');steg(3);koll('byter mål',J("SPRANG.hud.target.name")!=m,[m,J("SPRANG.hud.target.name")])
m=J("SPRANG.hud.target.name");q=J("(()=>{const G=SPRANG.G,v=SPRANG.view,hd=Math.atan2(-v.cam.matrixWorld.elements[8],v.cam.matrixWorld.elements[10]),p=innerWidth/innerHeight<1.05,cw=p?innerWidth-24:Math.min(560,innerWidth*.42);let b=null;for(const s of G.ships){if(s===SPRANG.hud.target||s.hp<=0)continue;let d=G.bearingTo(s)-hd;d=Math.atan2(Math.sin(d),Math.cos(d));const x=innerWidth/2+d/(p?1.5:1.9)*cw;if(x>12&&x<innerWidth-12)b=[x,s.name]}return b})()")
if q: ner(1,q[0],30);upp(1);pg.wait_for_timeout(80);koll('välj mål på kompassen',J("SPRANG.hud.target.name")!=m,[m,J("SPRANG.hud.target.name")])
n=J(G+'.torps.length');tryck('#fire');steg(3);koll('eld',J(G+'.torps.length')>n);steg(6);J("SPRANG.view.render()");pg.screenshot(path='f2.jpg',type='jpeg',quality=88)
tryck('#scope');J("SPRANG.G.sub.d=11;SPRANG.G.sub.dOrder=11");steg(150);J("SPRANG.view.render()");pg.screenshot(path='f3.jpg',type='jpeg',quality=88);koll('periskop',J("SPRANG.view.scopeOn()"));yp=H*(.44 if H<600 and W<H else .35);q=J("SPRANG.view.look.yaw");ner(1,W*.5,yp);dra(1,W*.7,yp);upp(1);koll('vrid periskopet',J("SPRANG.view.look.yaw")!=q)
tryck('#pause');koll('paus',J("SPRANG.mode")=='pause');[tryck(f'#installn button:nth-child({i})') for i in (3,)];koll('vänsterhänt',J("document.body.classList.contains('vanster')"));tryck('#res');steg(5);J("SPRANG.view.render()");pg.screenshot(path='f4.jpg',type='jpeg',quality=88);koll('spaken till höger',mitt('#stick .bas')[0]>W/2 and mitt('#fire')[0]<W/2)
tryck('#pause');tryck('#installn button:nth-child(3)');koll('tillbaka till höger',not J("document.body.classList.contains('vanster')"));x,y=mitt('#quit');ner(1,x,y);upp(1);pg.wait_for_timeout(500)
def bana(i): pg.locator(f'#lvl button:nth-child({i})').scroll_into_view_if_needed();pg.tap(f'#lvl button:nth-child({i})');pg.wait_for_timeout(500);pg.wait_for_function("!document.getElementById('go').disabled",timeout=60000);pg.tap('#go')
bana(3);pg.wait_for_function("!document.getElementById('kp1').disabled",timeout=90000);pg.tap('#kp1');steg(10);R='SPRANG.kust.run'
x,y,w,h=box('#kratt');ner(1,x+30,y+h-8);dra(1,x+92,y+h-8);koll('ratten höger',J("SPRANG.kust.I.ratt")>.8,J("SPRANG.kust.I.ratt"));tryck('#kg2');koll('full gas samtidigt',J(R+'.b.gas')==2);ner(2,*mitt('#kbroms'));koll('broms hålls',J("SPRANG.kust.I.broms"));upp(2);koll('broms släpps, ratten kvar',not J("SPRANG.kust.I.broms") and J("SPRANG.kust.I.ratt")>.8);upp(1);tryck('#krok');koll('rök',J(R+'.b.rok')==2);tryck('#kbyt');pg.wait_for_timeout(200);steg(5);koll('byter plats',J(R+'.plats')=='ksp')
q=J(R+'.aim.yaw');ner(1,*mitt('#keld'));koll('eld hålls',J("SPRANG.kust.I.eld"));dra(1,P[1][0]-40,P[1][1]);steg(3);koll('sikta med samma tumme',J(R+'.aim.yaw')!=q);J("SPRANG.kust.render()");pg.screenshot(path='f5.jpg',type='jpeg',quality=88);upp(1)
J("(()=>{let n=0;while(SPRANG.kust.fas==='run'&&n++<9000)SPRANG.step(1/20);for(let i=0;i<200;i++)SPRANG.step(1/20)})()");K='SPRANG.kust'
if J(K+'.fas')=='raid':
    # välj en ruta genom att trycka på skärmen, gå med knappen
    t=J("(()=>{const k=SPRANG.kust,D=k.raid.reach(k.sel);for(const [key,v] of D){if(!(v.c>3&&v.c<=k.sel.c.mob))continue;const i=key%KUST.W,j=key/KUST.W|0,p=k.KV.skarm(KUST.X(i),KUST.hT[j][i],KUST.Z(j)),x=p.x*innerWidth,y=p.y*innerHeight;if(x>30&&x<innerWidth-90&&y>(innerHeight<480?70:160)&&y<innerHeight*.55&&document.elementFromPoint(x,y).id==='gl'){let nara=0;for(const s of k.KV.folk.values()){const q=k.KV.skarm(s.x,s.y+1,s.z);if(Math.hypot(q.x*innerWidth-x,q.y*innerHeight-y)<48)nara=1}if(!nara)return [x,y,i,j]}}return null})()")
    print('     ruta',t)
    if t:
        ner(1,t[0],t[1]);upp(1);pg.wait_for_timeout(150);steg(3);g=J("(document.querySelector('#kknap .ga')||{}).innerText");J("SPRANG.kust.render()");pg.screenshot(path='f6.jpg',type='jpeg',quality=88);koll('Gå hit visas',bool(g),g);u=J("[SPRANG.kust.sel.i,SPRANG.kust.sel.j]")
        if g: tryck('#kknap .ga');steg(120);koll('soldaten gick',J("SPRANG.kust.raid.units[0].i+','+SPRANG.kust.raid.units[0].j")!=f'{u[0]},{u[1]}')
J(K+".stang();document.getElementById('kehem').click()");pg.wait_for_timeout(500)
bana(4);pg.wait_for_function("!document.getElementById('jgo').disabled",timeout=90000);pg.tap('#jgo');steg(10);Q='SPRANG.jakt.G'
x,y,w,h=box('#jratt');ner(1,x+w*.5+30,y+4);dra(1,x+w*.5-32,y+4);koll('korvettens ratt',J("SPRANG.jakt.I.ratt")<-.8,J("SPRANG.jakt.I.ratt"));ner(2,*mitt('#jg0'));dra(2,*mitt('#jg3'),10);upp(2);koll('dra till Full',J(Q+'.b.gas')==3);ner(2,*mitt('#jkan'));koll('kanon hålls medan man styr',J("SPRANG.jakt.I.kanon") and J("SPRANG.jakt.I.ratt")<-.8);upp(2);upp(1);tryck('#jrob');koll('luckor',J(Q+'.b.oppen'));tryck('#jska');koll('skenmål',J(Q+'.b.ska')==4);tryck('#jkbox');pg.wait_for_timeout(150);x,y,w,h=box('#jkarta');steg(3);ner(1,x+w*.2,y+h*.5);upp(1);pg.wait_for_timeout(100);koll('kurs i kortet',bool(J(Q+'.kurs')));tryck('#jkx');koll('kortet stängs',J("document.getElementById('jkbox').className")=='');tryck('#jpaus');koll('paus',J("SPRANG.mode")=='pause')
print('FEL:',fel if fel else 'inga');b.close();p.stop()
