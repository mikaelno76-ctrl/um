# Mobilexpertens mätverktyg: går igenom alla banor och mäter knappar, text, avstånd och överlapp.
# mobilkoll.py BREDD HÖJD [mapp för bilder]
from spel import *
import sys,json,os
W,H=int(sys.argv[1]),int(sys.argv[2]);UT=sys.argv[3] if len(sys.argv)>3 else None
KROK="""(()=>{const P=CanvasRenderingContext2D.prototype,d=Object.getOwnPropertyDescriptor(P,'font');window.__F={};for(const n of ['fillText'])(o=>P[n]=function(s,...a){const m=/([\\d.]+)px/.exec(this.font),t=this.getTransform();if(m&&this.canvas.id&&String(s).trim()){const r=this.canvas.getBoundingClientRect(),k=r.width/this.canvas.width||0,z=+m[1]*Math.hypot(t.a,t.b)*k;if(z>0){const q=__F[this.canvas.id]=__F[this.canvas.id]||{};const key=z.toFixed(1);(q[key]=q[key]||new Set()).add(String(s).slice(0,18))}}return o.call(this,s,...a)})(P[n])})()"""
p,b,pg=game(W,H,True,1,KROK)
MAT="""()=>{const syn=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();if(!(r.width>1&&r.height>1)||c.visibility==='hidden'||c.display==='none'||+c.opacity<.05)return false;for(let q=e;q;q=q.parentElement)if(getComputedStyle(q).display==='none')return false;return r.bottom>2&&r.top<innerHeight-2&&r.right>2&&r.left<innerWidth-2};
const over=e=>{const r=e.getBoundingClientRect(),q=document.elementFromPoint(Math.min(innerWidth-2,Math.max(1,r.left+r.width/2)),Math.min(innerHeight-2,Math.max(1,r.top+r.height/2)));return q&&(e===q||e.contains(q)||q.contains(e))};
const T=[...document.querySelectorAll('button,textarea,input,#stick,#tape,#chartbox,#kratt,#jratt,#jkbox,#keld,.tryck')].filter(e=>syn(e)&&over(e)),n=e=>(e.id||e.className||e.tagName)+(e.textContent&&e.textContent.length<26&&e.tagName==='BUTTON'?' "'+e.textContent.trim()+'"':'');
const liten=[],tatt=[],ute=[],kant=[];T.forEach((e,i)=>{const r=e.getBoundingClientRect(),m=Math.min(r.width,r.height);if(m<47.5)liten.push(n(e)+' '+Math.round(r.width)+'x'+Math.round(r.height));if(r.left<-1||r.right>innerWidth+1)ute.push(n(e));for(let j=i+1;j<T.length;j++){const f=T[j];if(e.contains(f)||f.contains(e)||(e.parentElement===f.parentElement&&(e.parentElement.dataset.skena||e.parentElement.className==='seg')))continue;const q=f.getBoundingClientRect(),dx=Math.max(0,q.left-r.right,r.left-q.right),dy=Math.max(0,q.top-r.bottom,r.top-q.bottom),d=Math.hypot(dx,dy);if(d<6)tatt.push(n(e)+' / '+n(f)+' '+d.toFixed(0))}});
const text={};const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const e=w.currentNode.parentElement;if(!e||!w.currentNode.data.trim()||/SCRIPT|STYLE/.test(e.tagName)||!syn(e))continue;const z=parseFloat(getComputedStyle(e).fontSize);if(z<15.9)(text[z]=text[z]||[]).push(w.currentNode.data.trim().slice(0,22))}
const duk={};for(const k in __F){const el=document.getElementById(k);if(!el||!syn(el))continue;for(const z in __F[k])if(+z<14.9)(duk[k]=duk[k]||{})[z]=[...__F[k][z]].slice(0,5)}
return {mal:T.length,liten,tatt,ute,text:Object.fromEntries(Object.entries(text).map(([k,v])=>[k,[...new Set(v)].slice(0,7)])),duk}}"""
SUM={};B=[]
def koll(namn,ren=None):
    pg.evaluate("window.__F={}")
    pg.wait_for_timeout(250)
    if ren: pg.evaluate(ren)
    r=pg.evaluate(MAT);SUM[namn]=(len(r['liten']),len(r['tatt']),sum(len(v) for v in r['text'].values()),sum(len(v) for q in r['duk'].values() for v in q.values()))
    print(f"\n== {namn}: {r['mal']} tryckbara");[print('  ',k+':',json.dumps(r[k],ensure_ascii=False)) for k in ('liten','tatt','ute','text','duk') if r[k]]
    if UT: pg.evaluate("(()=>{const m=SPRANG.mode;if(m==='kust'){const q=[SPRANG.kust,SPRANG.jakt,SPRANG.vakt].find(q=>q&&q.fas);if(q)q.render()}else SPRANG.view.render()})()");f=f'{UT}/{len(B)}.jpg';pg.screenshot(path=f,type='jpeg',quality=86);B.append(f)
ST="for(let i=0;i<8;i++)SPRANG.step(1/30)"
def bana(i): pg.evaluate(f"[...document.querySelectorAll('#lvl button')][{i}].click()");pg.wait_for_timeout(500);pg.wait_for_function("!document.getElementById('go').disabled",timeout=60000)
def hem(): pg.evaluate("SPRANG.setMode('pause');document.getElementById('quit').click()");pg.wait_for_timeout(300)
koll('titel')
pg.evaluate("document.getElementById('go').click()");pg.wait_for_timeout(200);pg.evaluate("for(let i=0;i<80;i++)SPRANG.step(1/30)");koll('ubåten',ST)
pg.evaluate("document.getElementById('chartbox').click()");koll('ubåten, stor karta',ST);pg.evaluate("document.getElementById('chartx').click()")
if pg.evaluate("!!document.getElementById('ljudx')"): pg.evaluate("document.getElementById('ljudbox').click()");koll('ubåten, stor ljudbild',ST);pg.evaluate("document.getElementById('ljudx').click()")
pg.evaluate("1");pg.evaluate("SPRANG.setMode('pause')");koll('paus');pg.evaluate("document.getElementById('quit').click()");pg.wait_for_timeout(300)
bana(1);pg.evaluate("document.getElementById('go').click()");pg.wait_for_timeout(200);koll('spärren, genomgång');pg.evaluate("document.getElementById('ogo').click()");pg.evaluate("for(let i=0;i<60;i++)SPRANG.step(1/30)");koll('spärren',ST);hem()
bana(2);pg.evaluate("document.getElementById('go').click()");pg.wait_for_function("!document.getElementById('kp1').disabled",timeout=90000);koll('stora vakten, genomgång');pg.evaluate("document.getElementById('kp1').click()");pg.evaluate("for(let i=0;i<60;i++)SPRANG.step(1/30)");koll('stridsbåten',ST)
pg.evaluate("(()=>{let n=0;while(SPRANG.kust.fas==='run'&&n++<9000)SPRANG.step(1/20);for(let i=0;i<120;i++)SPRANG.step(1/20)})()");print('   fas',pg.evaluate("SPRANG.kust.fas"))
if pg.evaluate("SPRANG.kust.fas")=='raid': koll('landstigningen',ST)
pg.evaluate("SPRANG.kust.stang&&SPRANG.kust.stang();document.getElementById('kehem').click()");pg.wait_for_timeout(400)
bana(3);pg.evaluate("document.getElementById('go').click()");pg.wait_for_function("!document.getElementById('jgo').disabled",timeout=90000);koll('korvetten, genomgång');pg.evaluate("document.getElementById('jgo').click()");pg.evaluate("for(let i=0;i<60;i++)SPRANG.step(1/30)");koll('korvetten',ST);pg.evaluate("document.getElementById('jkbox').click()");koll('korvetten, stor karta',ST);pg.evaluate("document.getElementById('jkx').click()");pg.evaluate("SPRANG.jakt.stang();document.getElementById('jehem').click()");pg.wait_for_timeout(400)
bana(4);pg.evaluate("document.getElementById('go').click()");pg.wait_for_function("!document.getElementById('vgo').disabled",timeout=90000);koll('tio dygn, genomgång');pg.evaluate("document.getElementById('vgo').click()");pg.wait_for_timeout(300);koll('tidningen');pg.evaluate("document.querySelector('#vtid .go').click();SPRANG.vakt.skippa();for(let i=0;i<60;i++)SPRANG.step(1/30)");koll('tio dygn',ST);pg.evaluate("document.getElementById('vstab').click()");koll('staben',ST);pg.evaluate("[...document.querySelectorAll('#vark button')].pop().click();[...document.querySelectorAll('.vkort.vald button')][0].click()");pg.wait_for_timeout(1900);koll('telefonen',ST)
print('\nSUMMA',W,H,'(små mål, för tätt, liten text, liten text i kartor)',json.dumps(SUM,ensure_ascii=False),'totalt',[sum(v[i] for v in SUM.values()) for i in range(4)])
b.close();p.stop()
if UT:
    from PIL import Image
    I=[Image.open(f) for f in B];w,h=I[0].size;n=7 if H>W else 3;im=Image.new('RGB',(n*(w+4),((len(I)+n-1)//n)*(h+4)))
    for i,q in enumerate(I): im.paste(q,(i%n*(w+4),i//n*(h+4)))
    im.save(UT+'/alla.jpg',quality=86)
