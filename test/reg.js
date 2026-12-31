// Regressionstest: bana ett ska bete sig exakt som förut
const fs=require('fs'),vm=require('vm'),dir=process.argv[2]||'src';
const ctx={console,Math,Float32Array,Float64Array,Int32Array,Uint8Array,Date:class extends Date{constructor(...a){a.length?super(...a):super('2026-12-24T20:00:00')}}};vm.createContext(ctx);
for(const f of fs.readdirSync(__dirname+'/../'+dir).filter(f=>/^(1|2)\d-/.test(f)).sort())vm.runInContext(fs.readFileSync(__dirname+'/../'+dir+'/'+f,'utf8')+(f[0]=='1'?';this.SEA=SEA':f=='20-sim.js'?';this.createSim=createSim;this.bearing=bearing':''),ctx);
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
for(const se of ['juli','februari']){let h=0,n=0;const G=ctx.createSim(se,e=>{n++;const j=e.t+(e.text||'');for(const c of j)h=(h*31+c.charCodeAt(0))|0},rng(42));const s=G.sub;
 while(!G.over&&G.t<330){const t=G.ships.filter(q=>q.type==='land'&&q.hp>0).sort((a,b)=>a.r-b.r)[0];if(t){s.hdOrder=G.bearingTo(t);s.dOrder=G.alert?100:30;s.order=G.alert?1:2;if(t.r<1900&&t.q>.5&&s.reload<=0)G.fire(s.heavy?'heavy':'light',t)}G.step(1/20)}
 console.log(se,G.t.toFixed(2),n,h,s.x.toFixed(6),s.z.toFixed(6),s.hull.toFixed(6),G.sunk,JSON.stringify(G.over),G.ships.map(q=>q.x.toFixed(4)).join(' '))}
