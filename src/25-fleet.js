/* ───────────────────────── STYRKORNA (bana två) ─────────────────────────
   Tre Visbykorvetter och två kustjägarplutoner som inte styrs med spak utan
   med ord. En order blir en plan: en lista steg som styrkan utför själv.
   Hur det går avgörs av sikt, avstånd, öar, ammunition och tur, inte av texten. */
const UNITS = {
  helsingborg: { kind: 'k', name: 'HMS Helsingborg', chef: 'Örlogskapten Ylva Stenmark', drag: 'iskall, torr humor, gillar bakhåll', mod: .5, x: -2750, z: -1290 },
  harnosand: { kind: 'k', name: 'HMS Härnösand', chef: 'Kapten Jonas Ek', drag: 'ivrig, lite för modig, pratar snabbt', mod: .8, x: -3230, z: 420 },
  nykoping: { kind: 'k', name: 'HMS Nyköping', chef: 'Örlogskapten Lars-Erik Brodin', drag: 'försiktig grubblare, tre månader till pension', mod: .25, x: -3620, z: -760 },
  adam: { kind: 'p', name: 'Pluton Adam', chef: 'Löjtnant Sara Kling', drag: 'kort, hård, säger aldrig ett ord för mycket', mod: .6, x: -2780, z: 330 },
  bertil: { kind: 'p', name: 'Pluton Bertil', chef: 'Fänrik Oskar Lund', drag: 'skämtsam även när det är olämpligt', mod: .6, x: -3000, z: -640 }
};
const PLACES = [
  ...SEA.isles.filter(q => q.name).map(q => ({ name: q.name, x: q.x, z: q.z, isle: q })),
  { name: 'Storrännan', x: -1500, z: -960, info: 'norra farleden, bred, går rakt under fortet på Stora Vakten' },
  { name: 'Kattsundet', x: -1500, z: 235, info: 'södra farleden, smal, mellan Stora Vakten och Tistelön' },
  { name: 'Södra leden', x: -2350, z: 1590, info: 'bakvägen söder om Tistelön, för små fartyg' },
  { name: 'Djuphålan', x: 2500, z: -950, info: '249 meter djupt vatten öster om skärgården' },
  { name: 'Innerfjärden', x: -3950, z: -300, info: 'målet för fiendens landstigning, längst i väster' },
  { name: 'Utsjön', x: 1500, z: 100, info: 'öppet hav där konvojen kommer in' }
];
const ROUTE_A = [[4300, 100], [1500, -250], [-250, -820], [-1500, -960], [-2700, -1010], [-4500, -900]];
const ROUTE_B = [[1200, 480], [-300, 430], [-1500, 230], [-2600, 215], [-3400, 70], [-4500, -250]];
const GOR = {
  ga: 'går till', gom: 'gömmer sig vid', bakhall: 'ligger i bakhåll vid', lura: 'lockar fienden till', anfall: 'anfaller', skydda: 'skyddar', bullra: 'för oväsen vid', luftvarn: 'jagar helikoptern', vanta: 'avvaktar', retirera: 'drar sig undan till',
  ta_fort: 'tar fortet på', landstig: 'landstiger på', forsvara: 'försvarar', skjut: 'beskjuter', minera: 'minerar', spana: 'spanar från', avled: 'avleder fienden vid'
};
const GOR_K = ['ga', 'gom', 'bakhall', 'lura', 'anfall', 'skydda', 'bullra', 'luftvarn', 'vanta', 'retirera'], GOR_P = ['ga', 'landstig', 'ta_fort', 'forsvara', 'skjut', 'minera', 'spana', 'avled', 'gom', 'vanta', 'retirera'];
const MAL = { landstigare: 'landstigningsfartygen', eskorter: 'eskorterna', fregatter: 'fregatterna', korvetter: 'korvetterna', dykare: 'dykarna', helikopter: 'helikoptern', alla: 'allt fientligt', forsta: 'det första fartyget', sista: 'det sista fartyget' };

/* ── Tolkning: från fritt formulerad plan till något reglerna förstår ── */
const PLAN = (() => {
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
  function place(p) {
    if (!p) return null; if (Array.isArray(p) && p.length >= 2 && Number.isFinite(+p[0])) return { name: 'angiven plats', x: clamp(+p[0], -4300, 4300), z: clamp(+p[1], -3000, 3000) };
    if (typeof p === 'object') { if (Number.isFinite(+p.x) && Number.isFinite(+p.z)) return { name: p.namn || p.name || 'angiven plats', x: clamp(+p.x, -4300, 4300), z: clamp(+p.z, -3000, 3000) }; p = p.namn || p.name || ''; }
    const n = norm(p); if (!n) return null; let best = null, bl = 0; for (const q of PLACES) { const k = norm(q.name); for (const w of [k, k.replace(/(n|en|et|an|na)$/, '')]) if (w.length > 3 && (n.includes(w) || w.includes(n) && n.length > 4) && w.length > bl) { best = q; bl = w.length; } }
    if (!best) { if (/fort/.test(n)) best = PLACES[0]; else if (/norra|storr/.test(n)) best = PLACES.find(q => q.name === 'Storrännan'); else if (/sundet|sodra far/.test(n)) best = PLACES.find(q => q.name === 'Kattsundet'); }
    return best;
  }
  const target = m => { const n = norm(m); if (!n) return null; for (const k in UNITS) if (n.includes(norm(UNITS[k].name.split(' ').pop()))) return k; if (/ubat/.test(n)) return 'ubat'; if (/landstig|trupp|transport/.test(n)) return 'landstigare'; if (/fregatt/.test(n)) return 'fregatter'; if (/korvett/.test(n)) return 'korvetter'; if (/eskort|krigsfartyg|orlog/.test(n)) return 'eskorter'; if (/dyk|grodman/.test(n)) return 'dykare'; if (/heli/.test(n)) return 'helikopter'; if (/forsta|ledande/.test(n)) return 'forsta'; if (/sista|eftersta/.test(n)) return 'sista'; return 'alla'; };
  function cond(c) {
    if (c == null) return null; if (typeof c === 'number') return { typ: 'tid', s: clamp(c, 1, 600) }; if (typeof c === 'string') c = { typ: c }; if (typeof c !== 'object') return null;
    const t = norm(c.typ || c.type || c.nar || Object.keys(c)[0]).replace(/ /g, '_');
    if (/^tid|sek/.test(t)) return { typ: 'tid', s: num(c.s ?? c.sek ?? c.sekunder ?? c.varde ?? c.tid, 1, 600, 40) };
    if (/nar(a|h)|avstand|inom/.test(t)) return { typ: 'nara', mal: target(c.mal || c.vem) || 'alla', m: num(c.m ?? c.meter ?? c.avstand, 80, 5000, 1200), plats: place(c.plats) };
    if (/antal|kvar/.test(t)) return { typ: 'passerat', mal: target(c.mal) || 'landstigare', antal: num(c.antal, 1, 6, 1), plats: place(c.plats) };
    if (/passer/.test(t)) return { typ: 'passerat', mal: target(c.mal) || 'landstigare', antal: num(c.antal, 1, 6, 1), plats: place(c.plats) };
    for (const [re, k] of [[/ubat.*(skjut|avfyr|torped)/, 'ubat_skjuter'], [/traff|explosion|sank/, 'forsta_traff'], [/fort/, 'fort_taget'], [/upptack|sedd|avslojad/, 'upptackt'], [/skad|traffad/, 'skadad'], [/ammun|slut/, 'ammo_slut'], [/lockat|biter|foljer/, 'lockat'], [/bakhall|oppnar_eld|anfall|eld/, 'anfall_borjar'], [/dyk|grodman/, 'dykare'], [/heli/, 'helikopter'], [/framme/, 'framme'], [/klar|utfor/, 'klar']]) if (re.test(t)) { const v = norm(c.vem || c.enhet || c.styrka || ''); let vem = null; for (const k2 in UNITS) if (v.includes(norm(UNITS[k2].name.split(' ').pop()))) vem = k2; return { typ: k, vem }; }
    return null;
  }
  const alias = [[/bakhall|overfall|fallan/, 'bakhall'], [/lock|lura|lure|bete|flykt/, 'lura'], [/ta_?fort|inta/, 'ta_fort'], [/landst/, 'landstig'], [/forsvar|hall_?(on|fort|stall)/, 'forsvara'], [/miner|mina/, 'minera'], [/span|observ/, 'spana'], [/avled|distra|skenan/, 'avled'], [/luftv|helik/, 'luftvarn'], [/bull|ovas|storsonar|dana/, 'bullra'], [/gom|dolj/, 'gom'], [/anfall|attack|jaga/, 'anfall'], [/skjut|eld|beskjut/, 'skjut'], [/skydd|eskort/, 'skydda'], [/retir|dra_?sig|undan/, 'retirera'], [/vant|avvakt|stanna|hall/, 'vanta'], [/^ga|gar|forflytta|patrull/, 'ga']];
  function step(s, kind) {
    if (typeof s === 'string') s = { gor: s }; if (!s || typeof s !== 'object') return null; let a = norm(s.gor || s.gör || s.handling || s.action).replace(/ /g, '_'); const ok = kind === 'k' ? GOR_K : GOR_P;
    if (!GOR[a]) { const h = alias.find(q => q[0].test(a)); a = h ? h[1] : 'vanta'; }
    if (!ok.includes(a)) a = kind === 'k' ? ({ skjut: 'anfall', forsvara: 'skydda', ta_fort: 'skydda', landstig: 'ga', minera: 'bakhall', spana: 'gom', avled: 'lura' })[a] || 'vanta' : ({ bakhall: 'skjut', lura: 'avled', anfall: 'skjut', skydda: 'forsvara', bullra: 'avled', luftvarn: 'skjut' })[a] || 'vanta';
    const e = norm(s.eld), b = norm(s.bluff || s.stil); return { a, p: place(s.plats || s.plats_namn || s.mot), m: target(s.mal || s.mål), kn: s.fart == null ? null : num(s.fart, 2, 38, null), radar: s.radar == null ? null : /^(ja|pa|true|1)$/.test(norm(s.radar)) || s.radar === true, eld: /hall|tyst|inte|nej/.test(e) ? 'hall' : /sista/.test(e) ? 'sista' : /fri|ja/.test(e) ? 'fritt' : null, bluff: /ammo|ammun/.test(b) ? 'ammo' : /skad|brinn|rok/.test(b) ? 'skadad' : b ? 'flykt' : null, m0: s.avstand == null ? null : num(s.avstand, 150, 3000, null), salva: s.salva == null ? null : num(s.salva, 1, 4, null), till: cond(s.tills ?? s.till ?? s.until) };
  }
  // Rensar hela svaret. Okända delar faller bort i stället för att stoppa spelet
  function clean(j) {
    const out = {}; const src = (j && (j.enheter || j.styrkor || j.units)) || j || {}; for (const id in UNITS) {
      const key = Object.keys(src).find(k => norm(k).replace(/ /g, '').includes(norm(UNITS[id].name.split(' ').pop()))); const q = key && src[key]; if (!q || typeof q !== 'object') continue; const kind = UNITS[id].kind, pl = (Array.isArray(q) ? q : Array.isArray(q.plan) ? q.plan : []).slice(0, 10).map(s => step(s, kind)).filter(Boolean);
      const om = (Array.isArray(q.om) ? q.om : []).slice(0, 6).map(r => ({ nar: cond(r && (r.nar || r.när || r.om)), gor: (Array.isArray(r && (r.gor || r.gör)) ? (r.gor || r.gör) : r && (r.gor || r.gör) ? [r.gor || r.gör] : []).slice(0, 6).map(s => step(s, kind)).filter(Boolean) })).filter(r => r.nar && r.gor.length);
      const rop = {}; if (q.rop && typeof q.rop === 'object') for (const k in q.rop) if (typeof q.rop[k] === 'string') rop[norm(k).replace(/ /g, '_')] = q.rop[k].slice(0, 130);
      out[id] = { plan: pl, om, rop, svar: typeof q.svar === 'string' ? q.svar.slice(0, 320) : '' };
    } return { enheter: out, stab: j && typeof j.stab === 'string' ? j.stab.slice(0, 360) : '' };
  }
  /* Beskriv planen i ord, så att spelaren ser vad som faktiskt förstods */
  const gen = m => m && UNITS[m] ? UNITS[m].name : m === 'ubat' ? 'ubåten' : MAL[m] || 'fienden';
  function condText(c) { const w = c.vem ? UNITS[c.vem].name + ' ' : ''; return { tid: `efter ${Math.round(c.s)} s`, nara: `när ${gen(c.mal)} är inom ${c.m >= 1000 ? (c.m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(c.m) + ' m'}${c.plats ? ' från ' + c.plats.name : ''}`, passerat: `när ${c.antal > 1 ? c.antal + ' av ' : ''}${gen(c.mal)} har passerat${c.plats ? ' ' + c.plats.name : ''}`, ubat_skjuter: 'när ubåten skjuter', forsta_traff: 'vid första träffen', fort_taget: 'när fortet är taget', upptackt: c.vem ? `när ${w}är upptäckt` : 'vid upptäckt', skadad: c.vem ? `när ${w}är skadad` : 'vid skada', ammo_slut: 'när robotarna är slut', lockat: 'när fienden följer efter', anfall_borjar: c.vem ? `när ${w}öppnar eld` : 'när någon öppnar eld', dykare: 'när dykarna kommer', helikopter: 'när helikoptern kommer', framme: c.vem ? `när ${w}är framme` : 'framme', klar: c.vem ? `när ${w}är klar` : 'klart' }[c.typ] || ''; }
  function text(s) {
    const P = s.p ? s.p.name : ''; let t = GOR[s.a]; if (s.a === 'anfall') t += ' ' + gen(s.m || 'alla') + (P ? ' vid ' + P : ''); else if (s.a === 'skjut') t += ' ' + gen(s.m || 'landstigare') + (P ? ' från ' + P : ''); else if (s.a === 'skydda') t += ' ' + (s.m && (UNITS[s.m] || s.m === 'ubat') ? gen(s.m) : P || 'de andra'); else if (['vanta', 'luftvarn'].includes(s.a)) { if (P) t += ' vid ' + P; } else t += ' ' + (P || (s.a === 'ta_fort' ? 'Stora Vakten' : s.a === 'retirera' ? 'skydd' : 'närmaste ö'));
    if (s.a === 'lura' && s.bluff) t += { ammo: ', låtsas vara utan ammunition', skadad: ', låtsas vara skadad', flykt: ', låtsas fly' }[s.bluff]; if (s.a === 'bakhall') t += `, slår till mot ${gen(s.m || 'eskorter')}${s.till ? '' : ` inom ${Math.round(s.m0 || 1100)} m`}`; if (s.eld === 'hall') t += ', håller elden'; if (s.till) t += ' ' + (s.a === 'bakhall' ? '' : 'till dess: ') + condText(s.till); return t;
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const planText = o => { const a = o.plan.map(text); const r = o.om.map(q => `${cap(condText(q.nar))}: ${q.gor.map(text).join(', sedan ')}`); return { steg: a.map(cap), om: r }; };

  /* Enkel tolkning utan AI: letar nyckelord mening för mening */
  function simple(str) {
    const out = {}, parts = String(str).split(/[.!?\n;]+|,? (?:och )?(?:sen|sedan|därefter)(?: så)? |,? (?:och|medan) (?=(?:en|ena) (?:annan |av )?(?:visby|korvett|pluton|kustj)|(?:den andra|de andra|resten)\b)/i).map(s => s.trim()).filter(s => s.length > 2); let who = [];
    const names = Object.keys(UNITS).map(id => [id, norm(UNITS[id].name.split(' ').pop())]); let free = { k: ['helsingborg', 'harnosand', 'nykoping'], p: ['adam', 'bertil'] };
    for (const q of parts) {
      const n = norm(q); let w = names.filter(([, k]) => n.includes(k)).map(x => x[0]); if (!w.length) {
        const all = /\b(alla|samtliga|bada|tre)\b/.test(n), two = /\b(tva|andra tva|ovriga)\b/.test(n), one = /\b(en|ena|forsta|andra|tredje|sista)\b (annan |av )?(visby|korvett|de |kust|pluton)/.test(n), kv = /visby|korvett/.test(n.replace(/fiend\w* korvett\w*|korvett\w* fran fiend\w*/g, ' ')), pl = /kustjagar|pluton/.test(n);
        if (kv && !all && (one || two) && free.k.length) w = free.k.splice(0, two ? 2 : 1); else if (pl && !all && one && free.p.length) w = [free.p.shift()]; else if (kv && (all || /korvetterna/.test(n))) w = ['helsingborg', 'harnosand', 'nykoping']; else if (pl) w = ['adam', 'bertil']; } for (const id of w) { free.k = free.k.filter(k => k !== id); free.p = free.p.filter(k => k !== id); } if (w.length) who = w; if (!who.length) continue;
      const pl = place(PLACES.slice().sort((a, b) => b.name.length - a.name.length).find(p => n.includes(norm(p.name).replace(/(n|en|et|an|na)$/, '')))?.name || (/fort/.test(n) ? 'Stora Vakten' : null)), mal = target(names.reduce((a, [, k]) => a.split(k).join(' '), n).replace(/kustjagar\w*|visbykorvett\w*|korvetten\b/g, ' ')), hold = /hall (elden|eld)|skjut inte|tyst/.test(n), m = /(\d[\d ,.]*) ?(km|kilometer|m|meter)\b/.exec(q.toLowerCase()), dist = m ? parseFloat(m[1].replace(/ /g, '').replace(',', '.')) * (/k/.test(m[2]) ? 1000 : 1) : null;
      for (const id of who) {
        const kind = UNITS[id].kind, o = out[id] = out[id] || { plan: [], om: [], rop: {}, svar: '' }, cnd = /nar (jag|ubaten|vi) (skjut|avfyr|har skjut)|min forsta torped/.test(n) ? 'ubat_skjuter' : /nar (nagot|nagon|forsta).*(traff|exploder)/.test(n) ? 'forsta_traff' : /nar fortet ar/.test(n) ? 'fort_taget' : null, add = x => (cnd ? (o.om[o.om.length - 1] && o.om[o.om.length - 1].nar.typ === cnd ? o.om[o.om.length - 1] : (o.om.push({ nar: { typ: cnd, vem: null }, gor: [] }), o.om[o.om.length - 1])).gor : o.plan).push(step({ plats: pl && pl.name, mal: mal === 'alla' ? null : mal, eld: hold ? 'hall' : null, avstand: dist, ...x }, kind));
        if (kind === 'p') { if (/miner|minor/.test(n)) add({ gor: 'minera' }); if (/fort/.test(n) || /\bta\b.*\bo(n|ar)?\b/.test(n)) add({ gor: 'ta_fort', plats: pl && pl.isle ? pl.name : 'Stora Vakten' }); else if (/landst|\bta\b/.test(n)) add({ gor: 'landstig' }); if (/span|observ|rapport/.test(n)) add({ gor: 'spana' }); if (/avled|bluss|fyr|distra|lura|lock/.test(n)) add({ gor: 'avled' }); if (/skjut|eld|beskjut|dyk|grodman/.test(n) && !hold) add({ gor: /dyk|grodman/.test(n) ? 'forsvara' : 'skjut' }); else if (/forsvar|hall (on|fort|stall)|grav/.test(n)) add({ gor: 'forsvara' }); if (!o.plan.length && !o.om.length && pl) add({ gor: 'ga' }); }
        else { if (/lock|lura|bete|fly|flykt/.test(n)) add({ gor: 'lura', bluff: /ammun/.test(n) ? 'ammo' : /skad/.test(n) ? 'skadad' : 'flykt', mal: 'eskorter' }); else if (/bakhall|overfall/.test(n) || (/gom|dolj|vanta/.test(n) && /skjut|anfall|sla till/.test(n))) add({ gor: 'bakhall', mal: mal === 'alla' ? null : mal }); else if (/gom|dolj|bakom/.test(n)) add({ gor: 'gom' }); else if (/heli/.test(n)) add({ gor: 'luftvarn' }); else if (/bull|ovasen|stor|sjunkbomb/.test(n)) add({ gor: 'bullra' }); else if (/skydd/.test(n)) add({ gor: 'skydda' }); else if (/anfall|attack|skjut|sank|robot/.test(n)) add({ gor: 'anfall' }); else if (/vanta|avvakt/.test(n)) add({ gor: 'vanta' }); else if (/dra (dig|er|sig)|retir/.test(n)) add({ gor: 'retirera' }); else if (pl) add({ gor: 'ga' }); }
      }
    }
    for (const id in out) out[id].svar = out[id].plan.length || out[id].om.length ? 'Uppfattat.' : 'Det där förstod vi inte riktigt. Vi avvaktar.'; return { enheter: out, stab: '' };
  }
  return { clean, simple, text, planText, condText, place, norm, cap };
})();

/* ── Själva striden ── */
function createFleet(G, X) {
  const { sub, ships, say, emit, R, rnd } = X, S = G.season, units = [], byId = {}, sig = G.sig = {}, known = {}, robots = G.robots = [], mines = G.mines = [], divers = G.divers = [], fort = G.fort = { who: null, hp: 100, t: 0, gun: 0 };
  const F = { units, byId, known, tricks: 0, log: [], fort, kills: {} }; let acc = 0, uid = 1, helo = G.helo;
  const FI = PLACES[0]; fort.x = FI.x; fort.z = FI.z;
  const near = (x, z) => { let b = 1e9; for (const [a, c] of [[90, 0], [-90, 0], [0, 90], [0, -90], [150, 150], [-150, 150], [150, -150], [-150, -150]]) if (SEA.bottom(x + a, z + c) < 1) b = Math.min(b, Math.hypot(a, c)); return b; };
  const note = t => { F.log.push({ t: Math.round(G.t), text: t }); if (F.log.length > 80) F.log.shift(); };
  const fire = k => { if (sig[k] == null) sig[k] = G.t; };
  F.signal = fire; F.note = note;

  for (const id in UNITS) { const d = UNITS[id], u = { id, ...d, hd: 1.57, v: 0, hp: d.kind === 'k' ? 100 : 40, rb: 4, gun: 100, chaff: 3, bang: 6, mines: d.kind === 'p' ? 1 : 0, n: 18, on: null, dug: 0, land: 0, radar: false, plan: [], i: 0, om: [], rop: {}, t0: 0, st: {}, seen: -99, shot: -99, cd: 0, path: null, say: {}, status: 'Väntar på order', roll: 0, fire: 0, y: 0 }; units.push(u); byId[id] = u; }
  const alive = u => u.kind === 'k' ? u.hp > 0 : u.n > 0;
  const DEF = {
    framme: ['På plats.', 'Vi är framme.'], gomd: ['Radar av. Vi är en sten bland andra stenar.', 'Vi ligger still i skuggan av ön.'], lockar: ['Vi visar oss nu.', 'Vinkar åt dem.'], biter: ['De följer efter. De tror på det.', 'Vi har fått sällskap, precis som planerat.'], eld: ['Robotar iväg.', 'Eld!'], traff: ['Träff!', 'Träff, den brinner.'], sankt: ['Den går under.', 'Ett fartyg mindre.'], missat: ['Miss. De sköt ner den.', 'Bom, de hann med luftvärnet.'], upptackt: ['De har sett oss.', 'Vi är upptäckta.'], skadad: ['Vi är träffade, men flyter.', 'Brand ombord. Vi släcker.'], ammo: ['Robotarna är slut.', 'Tomma tuber.'], retirerar: ['Vi drar oss undan.', 'Det räcker. Vi backar ur.'], forlorad: ['…'], fort: ['Fortet är vårt.'], landat: ['Vi är i land.'], dykare: ['Dykare i vattenbrynet!'], dykare_slagna: ['Dykarna är borta. Stranden är vår.'], minerat: ['Minorna ligger. Kör inte här själva.'], spanar: ['Vi ser dem härifrån. Mål på länken.'], avleder: ['Vi tänder allt vi har.'], bullrar: ['Vi för ett herrans liv. Passa på.'], tappade: ['De vände om. Betet duger inte längre.'], helikopter: ['Helikoptern är nere.'], mina: ['En av dem gick på våra minor!']
  };
  function radio(u, key, pri = 1, cool = 25, ex) { if ((u.say[key] || -99) + cool > G.t) return; u.say[key] = G.t; const o = u.rop[key], d = DEF[key] || ['Uppfattat.'], used = u.say['_' + key]; const text = o && !used ? o : d[R(0, d.length) | 0]; if (o) u.say['_' + key] = 1; say(u.name, ex ? text + ' ' + ex : text, null, 0, pri); note(`${u.name}: ${text}`); emit({ t: 'radio' }); }
  F.radio = radio;

  /* Order in: ny plan ersätter den gamla för de styrkor som nämns */
  F.order = (o, at = 0) => { if (G.fs && G.fs.mast === 'klar') at += 14; for (const id in o.enheter) { const u = byId[id], q = o.enheter[id]; if (!u || !alive(u)) continue; if (q.plan.length || q.om.length) { u.next = { at: G.t + at, plan: q.plan, om: q.om }; } Object.assign(u.rop, q.rop); } };
  function begin(u, plan, om) { u.plan = plan; if (om) u.om = om.map(r => ({ ...r })); u.i = 0; newStep(u); }
  function newStep(u) { u.t0 = G.t; u.st = {}; u.path = null; const s = u.plan[u.i]; u.status = s ? PLAN.cap(PLAN.text(s)) : 'Avvaktar'; }
  const done = u => { u.last = u.plan[u.i]; u.i++; if (u.i >= u.plan.length) fire('klar:' + u.id); newStep(u); };

  /* ── Villkor ── */
  const isMal = (s, m) => m === 'landstigare' ? s.type === 'land' : m === 'fregatter' ? s.type === 'freg' : m === 'korvetter' ? s.type === 'korv' : m === 'eskorter' ? s.type !== 'land' : true;
  const foes = m => ships.filter(s => s.hp > 0 && !s.gone && isMal(s, m));
  function test(u, c) {
    if (!c) return false; const t = c.typ, v = c.vem || u.id;
    if (t === 'tid') return G.t - u.t0 > c.s;
    if (t === 'nara') { const x = c.plats ? c.plats.x : u.x, z = c.plats ? c.plats.z : u.z, m = c.m + (c.plats && c.plats.isle ? c.plats.isle.rx * .8 : 0); if (c.mal === 'ubat') return Math.hypot(sub.x - x, sub.z - z) < m; if (UNITS[c.mal]) return Math.hypot(byId[c.mal].x - x, byId[c.mal].z - z) < m; if (c.mal === 'dykare') return divers.some(d => d.n > 0 && Math.hypot(d.x - x, d.z - z) < m); if (c.mal === 'helikopter') return helo.on && Math.hypot(helo.x - x, helo.z - z) < m; return foes(c.mal).some(s => Math.hypot(s.x - x, s.z - z) < m); }
    if (t === 'passerat') { const x = c.plats ? c.plats.x : u.x; return ships.filter(s => isMal(s, c.mal) && !s.gone && s.x < x - 40).length >= c.antal; }
    if (t === 'framme') return sig['framme:' + v] > u.t0 - 1; if (t === 'klar') return sig['klar:' + v] != null; if (t === 'upptackt') return G.t - byId[v].seen < 2; if (t === 'skadad') return byId[v].hp < (byId[v].kind === 'k' ? 65 : 28) || byId[v].n < 12; if (t === 'ammo_slut') return byId[v].rb <= 0;
    if (t === 'dykare') return divers.some(d => d.n > 0 && d.spotted); if (t === 'helikopter') return helo.on; if (t === 'anfall_borjar' && c.vem) return G.t - byId[c.vem].shot < 6; return sig[t] != null;
  }

  /* ── Rörelse ── */
  function go(u, x, z, kn, dt, stop = 45) {
    const need = u.kind === 'k' ? 7 : 1.1, d = Math.hypot(x - u.x, z - u.z); if (d < stop) { u.v = Math.max(0, u.v - 60 * dt); drift(u, dt); return true; }
    if (!u.path || Math.hypot(u.px - x, u.pz - z) > 110 || G.t - u.pt > 14) { u.path = SEA.path(u.x, u.z, x, z, need); u.px = x; u.pz = z; u.pt = G.t; }
    let w = u.path[0]; while (u.path.length > 1 && Math.hypot(w[0] - u.x, w[1] - u.z) < 55) { u.path.shift(); w = u.path[0]; } if (u.path.length === 1 && Math.hypot(w[0] - u.x, w[1] - u.z) < stop) { u.v *= .9; return true; }
    const b = bearing(u.x, u.z, w[0], w[1]), e = wrap(b - u.hd), max = u.kind === 'k' ? 30 * clamp(.4 + u.hp / 130, .4, 1) : 38, vt = Math.min(kn, max) * KN * (Math.abs(e) > 1.2 ? .35 : 1) * clamp(d / 160, .25, 1); u.v += clamp(vt - u.v, -40 * dt, 22 * dt); const r = u.kind === 'k' ? .55 : 1.1; u.hd = wrap(u.hd + clamp(e * 2.4, -r, r) * dt); u.roll = lerp(u.roll, clamp(e, -.6, .6) * .2, dt * 2); drift(u, dt); return false;
  }
  function drift(u, dt) { const nx = u.x + Math.sin(u.hd) * u.v * dt, nz = u.z - Math.cos(u.hd) * u.v * dt; if (SEA.bottom(nx, nz) > (u.kind === 'k' ? 4.5 : .4)) { u.x = nx; u.z = nz; } else { u.hd = wrap(u.hd + 1.4 * dt); u.v *= .9; if (u.path) u.pt = -99; } }
  // Läget på andra sidan ön, sett från fienden
  function lee(p, need) { const c = foes('alla'); let tx = 3000, tz = 0; if (c.length) { let b = null, bd = 1e9; for (const s of c) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; b = s; } } tx = b.x; tz = b.z; } const a = bearing(tx, tz, p.x, p.z), i = p.isle; if (!i) return [p.x, p.z]; for (const o of [0, .35, -.35, .7, -.7]) for (let r = 60; r < 1100; r += 25) { const x = p.x + Math.sin(a + o) * r, z = p.z - Math.cos(a + o) * r; if (SEA.bottom(x, z) >= need + 3) { const q = r + 35; return [p.x + Math.sin(a + o) * q, p.z - Math.cos(a + o) * q]; } } return [p.x, p.z]; }
  function shore(u, p) { const b = bearing(p.x, p.z, u.x, u.z); for (let r = 30; r < 1100; r += 18) { const x = p.x + Math.sin(b) * r, z = p.z - Math.cos(b) * r; if (SEA.bottom(x, z) > 1.6) return [x, z]; } return [p.x, p.z]; }
  const nearestIsle = u => PLACES.filter(p => p.isle).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0];

  /* ── Se och synas ── */
  function look(dt) {
    for (const u of units) { if (!alive(u)) continue; const hill = u.on ? 1.25 : 1, r = (u.radar ? 5200 : 3300) * hill * (u.st.span ? 1.35 : 1) * (1 - S.sea * .08); for (const s of ships) if (s.hp > 0 && !s.gone && Math.hypot(s.x - u.x, s.z - u.z) < r && (u.on || SEA.los(u.x, u.z, s.x, s.z))) { if (known[s.id] == null) note(`${u.name} har fått syn på ${s.name}`); known[s.id] = G.t; } }
    for (const s of ships) if (s.hp > 0 && G.t - (known[s.id] ?? -99) < 3 && !sub.dead) { s.link = true; if (s.q < .5) { s.q = Math.min(.5, s.q + dt * .035); s.ex = lerp(s.ex, s.x, dt); s.ez = lerp(s.ez, s.z, dt); s.known = true; } }
    // Fienden letar efter våra
    for (const u of units) {
      if (!alive(u)) { continue; } let r = u.kind === 'k' ? 1250 : u.on ? 420 : 800; if (u.radar) r *= 2.2; if (G.t - u.shot < 10) r *= u.on ? 5 : 2.3; if (u.v > 24 * KN) r *= 1.25; if (!u.radar && G.t - u.shot > 10 && near(u.x, u.z) < 140) r *= .5; if (u.st.show) r = Math.max(r, 2600); r *= 1.08 - S.night * .12 - S.snow * .08;
      let by = null; for (const s of ships) if (s.hp > 0 && !s.gone && s.type !== 'land') { const d = Math.hypot(s.x - u.x, s.z - u.z); if (d < r && (u.on || SEA.los(s.x, s.z, u.x, u.z)) && (!by || d < by.d)) by = { s, d }; }
      if (by) { if (G.t - u.seen > 25 && !u.st.show) { radio(u, 'upptackt', 2, 40); } u.seen = G.t; u.by = by; if (!u.radar) fire('upptackt'); } else if (G.t - u.seen > 1) u.by = null;
    }
  }

  /* ── Vapen ── */
  const pickFoe = (u, m, p, r) => { let c = foes(m || 'alla').filter(s => G.t - (known[s.id] ?? -99) < 12); if (p) { const q = c.filter(s => Math.hypot(s.x - p.x, s.z - p.z) < 1500); if (q.length) c = q; } if (r) c = c.filter(s => Math.hypot(s.x - u.x, s.z - u.z) < r); if (m === 'forsta') c.sort((a, b) => a.x - b.x); else if (m === 'sista') c.sort((a, b) => b.x - a.x); else c.sort((a, b) => (Math.hypot(a.x - u.x, a.z - u.z) + (a.hp / a.T.hp) * 300 + (a.inc || 0) * 700) - (Math.hypot(b.x - u.x, b.z - u.z) + (b.hp / b.T.hp) * 300 + (b.inc || 0) * 700)); return c[0] || null; };
  function shoot(from, own, target, dmg, rad, x, z, y = 6) { robots.push({ id: uid++, own, x, z, y, t: target, v: 235, dmg, from, born: G.t, hd: bearing(x, z, target.x, target.z) }); if (own) { target.inc = (target.inc || 0) + 1; } emit({ t: 'robot', x, z, own }); }
  function volley(u, t, n) { n = Math.min(n, u.rb); for (let i = 0; i < n; i++) shoot(u, true, t, u.kind === 'k' ? 62 : 30, 0, u.x + R(-14, 14), u.z + R(-14, 14), u.on ? 16 : 6); u.rb -= n; u.shot = G.t; u.cd = u.kind === 'k' ? 9 : 7; fire('anfall_borjar'); radio(u, 'eld', 2, 22); if (!u.rb) { fire('ammo_slut'); } }
  function engage(u, t, dt, max) {                           // skjut på ett mål om det går, svara om vi sköt
    if (!t) return false; const d = Math.hypot(t.x - u.x, t.z - u.z), R0 = u.kind === 'k' ? 2700 : 1450, see = u.on || SEA.los(u.x, u.z, t.x, t.z);
    if (u.cd <= 0 && u.rb > 0 && d < R0 && (see || u.kind === 'k' && d > 500) && (t.inc || 0) < (t.type === 'land' ? 2 : 3)) { volley(u, t, max || (u.kind === 'k' ? (t.type === 'land' ? 1 : 2) : 1)); return true; }
    if (u.kind === 'k' && d < 1150 && see && u.gun > 0) { u.gun -= dt * 2.2; u.shot = G.t; hitShip(t, dt * (t.type === 'korv' ? 3 : 2.1), u); if (rnd() < dt * 2.5) emit({ t: 'gun', x: u.x, z: u.z, tx: t.x + R(-12, 12), tz: t.z + R(-12, 12), own: true }); return true; }
    return false;
  }
  const KILLER = { k: 'korvetterna', p: 'kustjägarna', fort: 'fortet', mina: 'minorna' };
  function hitShip(s, dmg, u, big) { const was = s.hp; s.hp -= dmg; if (big) { s.fire = 1; s.hitX = s.x; s.hitZ = s.z; } else s.fire = Math.max(s.fire, .25); if (was > 0 && s.hp <= 0) { const k = typeof u === 'string' ? u : u.kind; F.kills[k] = (F.kills[k] || 0) + 1; X.sink(s); G.noiseUntil = Math.max(G.noiseUntil, G.t + 6); note(`${s.name} sänktes av ${typeof u === 'string' ? KILLER[u] : u.name}`); if (typeof u === 'object') radio(u, 'sankt', 3, 5, `${s.name}.`); else say('Sonar', `${s.name} går under. Det var ${KILLER[u]}.`, null, 0, 3); if (s.lure && s.lure.f) { fire('lurad_sankt'); } } if (s.lure && big) s.lure.shock = (s.lure.shock || 0) + 1; }
  F.hitShip = hitShip;
  function hurtUnit(u, dmg, why) { if (!alive(u)) return; if (u.on) { const loss = dmg / 9; u.n = Math.max(0, u.n - loss * R(.4, 1.2)); if (u.n < 1) { u.n = 0; lost(u); } return; } u.hp -= dmg; u.fire = 1; if (u.kind === 'p') { u.n = Math.max(0, u.n - dmg / 4); } if (u.hp <= 0 || (u.kind === 'p' && u.n < 1)) { u.hp = 0; u.n = 0; lost(u); } else { radio(u, 'skadad', 2, 14); fire('skadad'); } }
  function lost(u) { u.lostT = G.t; u.status = 'Förlorad'; note(`${u.name} förlorad`); say('Sonar', u.kind === 'k' ? `${u.name} svarar inte. Jag hör vatten i ett skrov.` : `${u.name} svarar inte längre.`, null, 0, 3); emit({ t: 'losthit', x: u.x, z: u.z }); }

  function stepRobots(dt) {
    for (let i = robots.length - 1; i >= 0; i--) {
      const r = robots[i], t = r.t, d = Math.hypot(t.x - r.x, t.z - r.z); r.hd = bearing(r.x, r.z, t.x, t.z); const k = Math.min(d, r.v * dt); r.x += Math.sin(r.hd) * k; r.z -= Math.cos(r.hd) * k; const h = Math.max(0, -SEA.bottom(r.x, r.z)); r.y = lerp(r.y, Math.max(7, h + 14), dt * 3); if (d > 14 && G.t - r.born < 26) continue; robots.splice(i, 1);
      if (r.own) {
        t.inc = Math.max(0, (t.inc || 1) - 1); if (t.hp <= 0) continue; let p = { freg: .56, korv: .36, land: .1 }[t.type]; for (const e of ships) if (e !== t && e.type === 'freg' && e.hp > 0 && Math.hypot(e.x - t.x, e.z - t.z) < 900) p += .22; const u = r.from; if (Math.hypot(u.x - t.x, u.z - t.z) < 1600 && G.t - (u.seen0 ?? -99) > 0 && u.surprise) p *= .4; t.sat = G.t - (t.satT || -9) < 3 ? (t.sat || 0) + 1 : 0; t.satT = G.t; p *= Math.pow(.7, t.sat); if (r.dmg < 50) p *= .7;
        if (rnd() < p) { emit({ t: 'robotmiss', x: t.x + R(-60, 60), z: t.z + R(-60, 60), own: true }); radio(u, 'missat', 1, 20); } else { emit({ t: 'surfhit', ship: t, x: t.x, z: t.z }); fire('forsta_traff'); G.noiseUntil = Math.max(G.noiseUntil, G.t + 5); hitShip(t, r.dmg * R(.85, 1.15), u, true); if (t.hp > 0) radio(u, 'traff', 2, 10, `${t.name}.`); }
      } else {
        if (!alive(t)) continue; let p = .54; if (near(t.x, t.z) < 150) p *= .55; if (t.st.show) p *= .62; if (t.chaff > 0) { t.chaff--; p *= .55; } if (rnd() < p) { emit({ t: 'surfhit', x: t.x, z: t.z }); hurtUnit(t, r.dmg * R(.8, 1.15), 'robot'); } else emit({ t: 'robotmiss', x: t.x + R(-70, 70), z: t.z + R(-70, 70) });
      }
    }
  }
  /* Fiendens eskorter mot våra ytstyrkor */
  function foeGuns(dt) {
    for (const s of ships) {
      if (s.hp <= 0 || s.gone || s.type === 'land') continue; s.rbE = s.rbE ?? (s.type === 'freg' ? 5 : 3); s.cdE = (s.cdE ?? R(2, 8)) - dt; let best = null, bd = 1e9;
      for (const u of units) if (alive(u) && G.t - u.seen < 3) { const d = Math.hypot(u.x - s.x, u.z - s.z); if (d < bd && (u.on || SEA.los(s.x, s.z, u.x, u.z))) { bd = d; best = u; } }
      if (best) { const u = best; if (u.kind === 'k' && s.cdE <= 0 && s.rbE > 0 && bd < 2500 && bd > 260) { s.rbE--; s.cdE = R(13, 20) / S.skill ** .5; shoot(s, false, u, 52, 0, s.x, s.z); say(u.name, 'Robot mot oss!', 'rin' + u.id, 12, 2); } else if (bd < 1050) { const k = dt * (u.on ? 1.1 : 2.4) * S.skill; if (u.on && u.on === FI && fort.who === 'se') { fort.hp = Math.max(0, fort.hp - k * .8); if (rnd() < k * .06) hurtUnit(u, 9); } else hurtGun(u, k); if (rnd() < dt * 2) emit({ t: 'gun', x: s.x, z: s.z, tx: u.x + R(-20, 20), tz: u.z + R(-20, 20) }); } }
    }
  }
  function hurtGun(u, d) { u.ga = (u.ga || 0) + d; if (u.ga > 6) { hurtUnit(u, u.ga); u.ga = 0; } }

  /* ── Bete: vem biter på kroken ── */
  function lures(dt) {
    F.lt = (F.lt || 0) - dt; if (F.lt > 0) return; F.lt = 4; const chasing = ships.filter(s => s.lure && s.hp > 0).length;
    for (const u of units) {
      if (!alive(u) || !u.st.bait) continue; const sees = ships.filter(s => s.hp > 0 && !s.gone && s.type !== 'land' && !s.lure && s.state === 'skarm' && Math.hypot(s.x - u.x, s.z - u.z) < 2700 && (u.on || SEA.los(s.x, s.z, u.x, u.z))).sort((a, b) => dist2(a, u) - dist2(b, u)); if (chasing + (u.fol || 0) >= 3) continue;
      for (const s of sees.slice(0, 2)) { let p = s.type === 'korv' ? .5 : .26; p *= u.st.bait * Math.pow(.55, F.tricks) * (u.kind === 'p' ? .75 : 1); if (rnd() < p) { s.lure = { f: u, t0: G.t, seen: G.t, x0: s.x, z0: s.z, shock: 0 }; fire('lockat'); radio(u, 'biter', 3, 18, `${s.name}.`); note(`${s.name} lämnade konvojen och följde ${u.name}`); break; } }
    }
  }
  // Styr en eskort som jagar ett bete. Sant om fartyget var upptaget med det
  F.drive = (s, dt, steer) => {
    const L = s.lure; if (!L) return false; const u = L.f, d = Math.hypot(u.x - s.x, u.z - s.z), vis = alive(u) && G.t - u.seen < 3 && (u.on || SEA.los(s.x, s.z, u.x, u.z)); if (vis) L.seen = G.t; const away = Math.hypot(s.x - L.x0, s.z - L.z0);
    if (!alive(u) || G.t - L.seen > 48 || away > 5600 || G.t - L.t0 > 250 || L.shock >= 2 || s.hp < s.T.hp * .3 || (s.tr > .5 && G.t - s.trT < 8)) { s.lure = null; if (L.shock) F.tricks++; if (alive(u) && !L.shock) radio(u, 'tappade', 1, 20); return false; }
    if (!L.path || G.t - L.pt > 6) { L.path = SEA.path(s.x, s.z, u.x, u.z, 9); L.pt = G.t; } let w = L.path[0]; while (L.path.length > 1 && Math.hypot(w[0] - s.x, w[1] - s.z) < 90) { L.path.shift(); w = L.path[0]; }
    steer(s, bearing(s.x, s.z, w[0], w[1]), d < 420 ? 9 : s.T.max, dt, 1.5); return true;
  };

  /* ── Vad varje steg innebär ── */
  function act(u, dt) {
    if (u.next && G.t >= u.next.at) { const n = u.next; u.next = null; begin(u, n.plan.length ? n.plan : u.plan, n.om.length || n.plan.length ? n.om : null); }
    for (const r of u.om) if (!r.used && test(u, r.nar)) { r.used = true; note(`${u.name}: ${PLAN.condText(r.nar)}`); begin(u, r.gor, null); break; }
    if (u.kind === 'k' && u.hp < 34 && !u.flee && !(u.plan[u.i] && u.plan[u.i].eld === 'sista')) { u.flee = true; radio(u, 'retirerar', 2, 5); begin(u, [{ a: 'retirera', p: null, m: null, till: null }], []); }
    let s = u.plan[u.i]; u.cd -= dt; u.surprise = G.t - u.seen > 6; if (s && s.till && s.a !== 'bakhall' && test(u, s.till)) { done(u); s = u.plan[u.i]; }
    if (!s) { idle(u, dt); return; } const st = u.st, kn = s.kn; if (s.radar != null) u.radar = s.radar && s.eld !== 'hall';
    const p = s.p; if (u.kind === 'k') corvette(u, s, st, p, kn, dt); else platoon(u, s, st, p, kn, dt);
  }
  function idle(u, dt) { if (!u.on) { u.v = Math.max(0, u.v - 30 * dt); u.radar = false; const e = u.last && u.last.eld; if (u.kind === 'k' && e !== 'hall' && G.t - u.seen < 3 && u.by) engage(u, u.by.s, dt); } else { u.dug += dt; hold(u, dt, u.last || {}); } }
  function corvette(u, s, st, p, kn, dt) {
    const defend = () => { if (G.t - u.seen < 2.5 && u.by && s.eld !== 'hall') engage(u, u.by.s, dt); };
    switch (s.a) {
      case 'ga': case 'vanta': if (s.a === 'vanta' && !p) { u.v = Math.max(0, u.v - 30 * dt); defend(); if (!s.till && u.i < u.plan.length - 1 && G.t - u.t0 > 20) done(u); break; } if (!p) { done(u); break; } { const q = p.isle ? (st.q = st.q || lee(p, 8)) : [p.x, p.z]; if (go(u, q[0], q[1], kn || 18, dt)) { if (!st.f) { st.f = 1; fire('framme:' + u.id); radio(u, 'framme', 1, 30); } if (s.a === 'ga' && !s.till) done(u); } defend(); } break;
      case 'gom': case 'bakhall': {
        const h = p || nearestIsle(u); if (!st.q || G.t - st.qt > 3) { const q = lee(h, 8); if (!st.q || Math.hypot(q[0] - st.q[0], q[1] - st.q[1]) > 80) st.q = q; st.qt = G.t; } u.radar = !!s.radar; if (go(u, st.q[0], st.q[1], st.f ? 7 : kn || 20, dt, 40) && !st.f) { st.f = 1; fire('framme:' + u.id); radio(u, 'gomd', 1, 30); }
        if (s.a === 'bakhall') { const m = s.m || 'eskorter', r = s.m0 || 1100, t = foes(m).filter(q => Math.hypot(q.x - u.x, q.z - u.z) < r * (1 + (u.mod - .5) * .3)).sort((a, b) => dist2(a, u) - dist2(b, u))[0], c = s.till ? test(u, s.till) : t && (SEA.los(u.x, u.z, t.x, t.z) || Math.hypot(t.x - u.x, t.z - u.z) < r * .7); if (c && (t || s.till)) { u.surprise = true; u.plan.splice(u.i, 1, { a: 'anfall', p: null, m, kn: null, radar: true, eld: s.eld === 'sista' ? 'sista' : 'fritt', salva: s.salva || 2, till: null, amb: true }); newStep(u); note(`${u.name} slog till från bakhållet`); if (t) for (const q of ships) if (q.lure) q.lure.shock += .5; } else if (G.t - u.seen < 2 && u.by && u.by.d < 900 && s.eld !== 'hall') engage(u, u.by.s, dt); } else if (G.t - u.seen < 2.5 && u.by && u.by.d < 1000 && s.eld !== 'hall') engage(u, u.by.s, dt); if (s.a === 'gom' && !s.till && st.f && u.i < u.plan.length - 1) done(u); break;
      }
      case 'lura': {
        const near0 = foes('eskorter').filter(q => q.state === 'skarm' || q.lure).sort((a, b) => dist2(a, u) - dist2(b, u))[0], fol = ships.filter(q => q.lure && q.lure.f === u && q.hp > 0); u.fol = fol.length; const home = p || nearestIsle(u), H = st.h = st.h || (home.isle ? lee(home, 8) : [home.x, home.z]);
        if (!st.run) { if (!near0) { done(u); break; } const d = dist2(near0, u); u.radar = true; if (G.t - u.seen > 1.5 && d > 1500) go(u, near0.x, near0.z, kn || (d > 3200 ? 24 : 14), dt); else { st.show = true; st.bait = { ammo: 1.25, skadad: 1.35 }[s.bluff] || 1; radio(u, 'lockar', 2, 60); u.hd = wrap(u.hd + clamp(wrap(bearing(u.x, u.z, H[0], H[1]) - u.hd), -.5, .5) * dt); u.v = Math.max(9 * KN, u.v - 12 * dt); drift(u, dt); if (s.bluff !== 'ammo' && s.bluff !== 'skadad' && u.rb > 3 && u.cd <= 0 && !st.one) { st.one = 1; volley(u, near0, 1); } if (fol.length || d < 1300 || G.t - (st.t1 = st.t1 || G.t) > 14) st.run = G.t; } }
        else { st.show = true; st.bait = ({ ammo: 1.25, skadad: 1.35 }[s.bluff] || 1) * .8; const c = fol.sort((a, b) => dist2(a, u) - dist2(b, u))[0], d = c ? dist2(c, u) : 1200; const at = go(u, H[0], H[1], c ? clamp(21 + (900 - d) * .02, 10, 30) : kn || 17, dt, 70); if (at) { st.show = false; st.bait = 0; u.radar = false; fire('framme:' + u.id); if (!fol.length && G.t - st.run > 30 && !st.again && F.tricks < 2 && near0 && u.hp > 60) { st.again = 1; st.run = 0; st.t1 = 0; st.one = 1; } else if (fol.length && d < 1100 || !fol.length) { if (s.eld !== 'hall' && fol.length) { u.surprise = true; u.plan.splice(u.i + 1, 0, { a: 'anfall', p: null, m: 'eskorter', till: null, salva: 2 }); } done(u); } } } break;
      }
      case 'anfall': {
        const t = pickFoe(u, s.m, p) || pickFoe(u, s.m); if (!t) { if (p && !st.f) { if (go(u, p.x, p.z, kn || 22, dt, 260)) st.f = 1; } else if (!foes(s.m || 'alla').length || G.t - u.t0 > 60) done(u); else { u.radar = true; const q = foes(s.m || 'alla')[0]; if (q) go(u, q.x, q.z, 20, dt, 900); } break; }
        const d = dist2(t, u), want = u.rb > 0 ? 1900 : 950; u.radar = s.radar !== false && !s.amb; if (d > want || !SEA.los(u.x, u.z, t.x, t.z)) go(u, t.x, t.z, kn || 24, dt, 300); else { const side = u.id.length % 2 ? 1 : -1; go(u, u.x + Math.sin(bearing(t.x, t.z, u.x, u.z) + side) * 260, u.z - Math.cos(bearing(t.x, t.z, u.x, u.z) + side) * 260, 17, dt, 20); } engage(u, t, dt, s.salva); if (!u.rb && !st.am) { st.am = 1; radio(u, 'ammo', 1, 60); } if (!u.rb && (u.gun < 12 || u.hp < 60 && u.mod < .6)) done(u); break;
      }
      case 'skydda': { const v = byId[s.m] || (s.m === 'ubat' ? sub : null), q = v ? [v.x - 160, v.z + 130] : p ? (p.isle ? lee(p, 8) : [p.x, p.z]) : [byId.adam.x - 150, byId.adam.z + 200], t = pickFoe(u, 'eskorter', { x: q[0], z: q[1] }, 1900); go(u, q[0], q[1], kn || 22, dt, 120); if (t) engage(u, t, dt); if (helo.on) aa(u, dt); break; }
      case 'bullra': { const q = p ? (p.isle ? lee(p, 8) : [p.x, p.z]) : [u.x, u.z]; if (go(u, q[0], q[1], kn || 22, dt, 120)) { st.c = (st.c || 0) - dt; if (st.c <= 0 && u.bang > 0) { st.c = 5; u.bang--; G.noiseUntil = Math.max(G.noiseUntil, G.t + 6); u.st.show = true; st.bait = .5; emit({ t: 'boom', x: u.x + R(-60, 60), z: u.z + R(-60, 60), d: 22, r: Math.max(300, dist2(u, sub)), size: .8 }); radio(u, 'bullrar', 2, 60); } if (u.bang <= 0) done(u); } break; }
      case 'luftvarn': u.radar = true; if (helo.on) { if (!aa(u, dt)) go(u, helo.x, helo.z, kn || 26, dt, 500); } else { if (p) go(u, p.x, p.z, 16, dt, 200); else u.v *= .98; if (helo.shot) done(u); } break;
      case 'retirera': { const h = p || PLACES.filter(q => q.isle && q.x < -2200).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]; u.radar = false; const q = st.q = st.q || lee(h, 8); if (go(u, q[0], q[1], 30, dt, 60) && u.i < u.plan.length - 1) done(u); break; }
      default: done(u);
    } if (helo.on && s.eld !== 'hall' && (u.radar || G.t - u.seen < 5)) aa(u, dt);
  }
  function aa(u, dt) { if (!helo.on || helo.shot) return false; const d = Math.hypot(helo.x - u.x, helo.z - u.z); if (d > 1100) return false; u.shot = G.t; if (rnd() < dt * 3) emit({ t: 'gun', x: u.x, z: u.z, tx: helo.x, tz: helo.z, ty: helo.y, own: true }); if (rnd() < dt * .11) { helo.on = false; helo.shot = true; helo.dip = 0; emit({ t: 'heloned', x: helo.x, z: helo.z }); radio(u, 'helikopter', 3, 5); note(`${u.name} sköt ner helikoptern`); } return true; }
  function platoon(u, s, st, p, kn, dt) {
    const goto = (q, stop) => { if (u.on) { st.em = (st.em || 0) + dt; if (st.em < 5) return false; const b = shore(u, u.on); u.x = b[0]; u.z = b[1]; u.on = null; u.dug = 0; } return go(u, q[0], q[1], kn || 34, dt, stop); };
    const ashore = isle => { if (u.on === isle) { u.dug += dt; return true; } const q = st.sh = st.sh || shore(u, isle); if (goto(q, 40)) { st.la = (st.la || 0) + dt; u.v = 0; if (st.la > 7) { u.on = isle; u.dug = 0; u.x = isle.x; u.z = isle.z; fire('framme:' + u.id); if (isle !== FI || s.a !== 'ta_fort') radio(u, 'landat', 1, 20); } } return false; };
    const isle = p && p.isle ? p : null;
    switch (s.a) {
      case 'ga': if (!p) { done(u); break; } if (isle) { if (ashore(isle) && !s.till) done(u); } else if (goto([p.x, p.z], 60)) { if (!st.f) { st.f = 1; fire('framme:' + u.id); radio(u, 'framme', 1, 30); } if (!s.till) done(u); } break;
      case 'landstig': if (ashore(isle || nearestIsle(u)) && !s.till) done(u); break;
      case 'ta_fort': if (ashore(FI)) { hold(u, dt, s); if (fort.who === 'se' && !s.till) done(u); } break;
      case 'forsvara': if (ashore(isle || u.on || nearestIsle(u))) { u.ready = true; hold(u, dt, s); } break;
      case 'skjut': { const at = isle || u.on || nearestIsle(u); if (ashore(at)) { hold(u, dt, { ...s, eld: s.eld || 'fritt' }); if (u.rb <= 0 && !(at === FI && fort.who === 'se') && u.i < u.plan.length - 1) done(u); } break; }
      case 'spana': if (ashore(isle || u.on || nearestIsle(u))) { st.span = true; radio(u, 'spanar', 2, 9999); if (s.eld === 'fritt') hold(u, dt, s); } break;
      case 'minera': { if (u.mines <= 0) { done(u); break; } const q = p ? (p.isle ? shore(u, p) : [p.x, p.z]) : [PLACES.find(k => k.name === 'Storrännan').x, -960]; if (goto(q, 60)) { st.la = (st.la || 0) + dt; if (st.la > 8) { u.mines--; let best = null, bd = 1e9; for (const r of [ROUTE_A, ROUTE_B]) for (let i = 1; i < r.length; i++) for (let k = 0; k <= 1; k += .05) { const x = lerp(r[i - 1][0], r[i][0], k), z = lerp(r[i - 1][1], r[i][1], k), d = Math.hypot(x - q[0], z - q[1]); if (d < bd) { bd = d; best = bearing(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1]); } } for (let i = -3; i <= 3; i++) { const x = q[0] + Math.cos(best) * i * 62 + R(-14, 14), z = q[1] + Math.sin(best) * i * 62 + R(-14, 14); if (SEA.bottom(x, z) > 5) mines.push({ x, z, by: u, armed: G.t + 6 }); } radio(u, 'minerat', 2, 5); note(`${u.name} minerade vid ${p ? p.name : 'Storrännan'}`); done(u); } } break; }
      case 'avled': { const at = isle || u.on || (p ? null : nearestIsle(u)); const ok = at ? ashore(at) : goto([p.x, p.z], 60); if (ok) { st.show = true; st.bait = 1.1; F.decoy = { x: u.x, z: u.z, t: G.t }; radio(u, 'avleder', 2, 90); st.c = (st.c || 0) - dt; if (st.c <= 0) { st.c = 3.5; emit({ t: 'flare', x: u.x + R(-60, 60), z: u.z + R(-60, 60) }); } if (!s.till && G.t - u.t0 > 95) done(u); } break; }
      case 'gom': case 'vanta': if (p) { if (p.isle) { const q = st.q = st.q || lee(p, 1.5); if (goto(q, 45) && !st.f) { st.f = 1; fire('framme:' + u.id); radio(u, 'gomd', 1, 40); } } else if (goto([p.x, p.z], 60)) st.f = 1; } else { u.v *= .95; st.f = 1; if (u.on) { u.dug += dt; hold(u, dt, s); } } if (!s.till && st.f && u.i < u.plan.length - 1 && G.t - u.t0 > 12) done(u); break;
      case 'retirera': { const h = p || PLACES.find(q => q.name === 'Kalvholmen'), q = st.q = st.q || lee(h, 1.5); if (goto(q, 50) && u.i < u.plan.length - 1) done(u); break; }
      default: done(u);
    }
  }
  // Skytt från land: robotar och, om man har fortet, den gamla tornpjäsen
  function hold(u, dt, s) {
    if (u.on === FI) { if (fort.who !== 'se' && !divers.some(d => d.n > 0 && d.st === 'fort')) { fort.t += dt; if (fort.t > 9) { fort.who = 'se'; fort.t = 0; fire('fort_taget'); radio(u, 'fort', 3, 5); note(`${u.name} tog fortet`); } } }
    if (s.eld === 'hall') return; const t = pickFoe(u, s.m === 'dykare' ? 'landstigare' : s.m || 'landstigare', null, 1450) || pickFoe(u, 'alla', null, 1300); if (t) engage(u, t, dt, 1);
    if (u.on === FI && fort.who === 'se' && fort.hp > 5 && t) { fort.gun -= dt; const d = Math.hypot(t.x - FI.x, t.z - FI.z); if (fort.gun <= 0 && d < 1500) { fort.gun = G.fs && G.fs.el === 'klar' ? 6.8 : 3.4; u.shot = G.t; fire('fort_skjuter'); emit({ t: 'gun', x: FI.x, z: FI.z, ty0: 26, tx: t.x + R(-25, 25), tz: t.z + R(-25, 25), own: true, heavy: true }); if (rnd() < .42 - d / 6000) hitShip(t, 11, u, rnd() < .3); } }
  }

  /* ── Fiendens dykare vill ha samma fort ── */
  let wave = 0;
  // Det som hände under de tio dygnen före
  if (G.fs) { const f = G.fs; for (const u of units) { if (u.kind === 'k') { u.rb = f.hojd ? 4 : 2; u.chaff = f.hojd ? 4 : 3; } else { u.n = f.hojd ? 22 : 14; if (f.minor === 'stopp') u.mines = 2; } } if (f.minor === 'klar') { byId.harnosand.hp = 52; byId.harnosand.fire = .4; } if (f.dykare === 'stopp') wave = 1; else if (f.dykare === 'klar') { wave = 1; fort.who = 'fi'; divers.push({ id: uid++, x: FI.x, z: FI.z, n: 12, st: 'fort', spotted: true, v: 8.6, t: 0 }); } for (const [v, t] of VAKT.foljder(f)) note('Före slaget: ' + t); }
  function stepDivers(dt) {
    if ((wave === 0 && G.t > 55) || (wave === 1 && G.t > 285 && fort.who !== 'fi')) { wave++; divers.push({ id: uid++, x: 350, z: -240, n: wave === 1 ? 12 : 16, st: 'sim', spotted: false, v: wave === 1 ? 8.6 : 10 }); }
    for (const d of divers) {
      if (d.n <= 0) continue; const here = units.filter(u => u.on === FI && u.n > 0), r = Math.hypot(d.x - FI.x, d.z - FI.z);
      if (d.st === 'sim') { const b = bearing(d.x, d.z, FI.x, FI.z); d.x += Math.sin(b) * d.v * dt; d.z -= Math.cos(b) * d.v * dt; for (const u of units) if (alive(u) && !d.spotted && Math.hypot(u.x - d.x, u.z - d.z) < (u.st.span ? 900 : u.ready ? 620 : 360)) { d.spotted = true; radio(u, 'dykare', 3, 5); note(`${u.name} upptäckte dykare`); fire('dykare'); } if (SEA.bottom(d.x, d.z) < .5) { d.st = here.length ? 'strid' : 'upp'; d.t = 0; if (here.length && !d.spotted) { d.spotted = true; radio(here[0], 'dykare', 3, 5); d.surprise = 1; } } }
      else if (d.st === 'upp') { d.t += dt; if (here.length) d.st = 'strid'; else if (d.t > 14) { d.st = 'fort'; fort.who = 'fi'; note('Fiendens dykare tog fortet'); say('Sonar', 'Fientliga dykare har tagit fortet. Kanonen vrids mot våra.', null, 0, 3); } }
      else if (here.length) {
        // Närstrid: förberedda och nedgrävda förlorar få
        let nk = 0; for (const u of here) nk += u.n; const u0 = here[0], def = d.st === 'fort' ? .75 : (1 + Math.min(1.3, u0.dug / 22)) * (u0.ready ? 1.35 : 1) * (d.surprise ? .7 : 1); const a = .042 * d.n * 1.15 / def * dt, b = .042 * nk * (d.st === 'fort' ? .7 : 1.1) * dt; for (const u of here) u.n = Math.max(0, u.n - a * (u.n / nk)); d.n -= b; for (const u of here) if (u.n < 1) { u.n = 0; lost(u); } if (rnd() < dt * 1.4) emit({ t: 'smallarms', x: FI.x + 200, z: FI.z });
        if (d.n < 1) { d.n = 0; const v = here.find(u => u.n > 0); if (d.st === 'fort') fort.who = null; if (v) { radio(v, 'dykare_slagna', 3, 5, `Vi är ${Math.ceil(v.n)} kvar.`); fire('dykare_slagna'); note(`${v.name} slog tillbaka dykarna, ${Math.ceil(v.n)} man kvar`); } } else if (!here.some(u => u.n > 0)) { d.st = 'fort'; fort.who = 'fi'; note('Fiendens dykare tog fortet'); say('Sonar', 'Fortet är förlorat. Fienden har kanonen nu.', null, 0, 3); }
      } else if (d.st === 'strid') d.st = 'upp', d.t = 0;
      else if (d.st === 'fort') { d.g = (d.g || 4) - dt; if (d.g <= 0) { d.g = 4.5; const u = units.filter(u => alive(u) && !u.on && G.t - u.seen < 6 && Math.hypot(u.x - FI.x, u.z - FI.z) < 1500)[0]; if (u) { emit({ t: 'gun', x: FI.x, z: FI.z, ty0: 26, tx: u.x, tz: u.z, heavy: true }); if (rnd() < .4) hurtUnit(u, 13); } } for (const u of units) if (alive(u) && u.kind === 'k' && !u.on && Math.hypot(u.x - FI.x, u.z - FI.z) < 1100 && SEA.bottom(u.x, u.z) > 0) u.seen = G.t; }
    }
  }
  function stepMines() { for (let i = mines.length - 1; i >= 0; i--) { const m = mines[i]; if (G.t < m.armed) continue; for (const s of ships) if (s.hp > 0 && !s.gone) { const ux = Math.sin(s.hd), uz = -Math.cos(s.hd), k = clamp((m.x - s.x) * ux + (m.z - s.z) * uz, -s.T.len / 2, s.T.len / 2); if (Math.hypot(m.x - s.x - ux * k, m.z - s.z - uz * k) < 24) { mines.splice(i, 1); emit({ t: 'surfhit', ship: s, x: m.x, z: m.z, mine: true }); G.noiseUntil = Math.max(G.noiseUntil, G.t + 7); fire('forsta_traff'); if (alive(m.by)) radio(m.by, 'mina', 3, 5); hitShip(s, 88, 'mina', true); break; } } } }

  /* Knipa vid fortet: chefen ropar på radion och spelaren får ta över.
     Svarar ingen avgör reglerna ovan striden, precis som annars. */
  const ROP = {
    adam: { storma: ['Adam här. De har fortet, och en kulspruta över stranden. Det här blir en tuff nöt. Vill du ta befälet?', 'Adam. Fortet är deras. Vi går in nu, men jag säger inte nej till ett par ögon till.'], forsvara: ['Adam här. De kommer upp ur vattnet på två sidor. Jag behöver någon som ser hela bilden.', 'Adam. Dykare i vattenbrynet, fler än vi räknat med. Tar du över?'] },
    bertil: { storma: ['Bertil här. Vi skulle ha fort och fika. Fikat ordnar sig, men fortet är upptaget. Vill du ta befälet?', 'Bertil. De har grävt ner sig ordentligt där uppe. Jag har en plan, men den är dålig.'], forsvara: ['Bertil här. Vi har fått besök, och de har inte tagit av sig simfötterna. Tar du över?', 'Bertil. Det kliver upp folk ur havet. Jag hoppades på sälar.'] }
  }, KROP = {
    helsingborg: ['Helsingborg. De har hittat oss och jag har slut på goda idéer. Tar du bryggan?', 'Helsingborg här. Det här blir en tuff nöt att knäcka. Jag tar gärna emot en andra åsikt.'], harnosand: ['Härnösand! Det gick jättebra ända tills nu! Tar du över?', 'Härnösand här, de är efter oss allihop. Jag tror att jag var lite för snabb.'], nykoping: ['Nyköping här. Jag skulle gå i pension i mars. Vill du ta befälet, så att det blir så?', 'Nyköping. De är oss i hasorna. Jag lämnar gärna över ratten.']
  }, svarat = {}; let kRop = 0; F.kris = null;
  function kriser() {
    const k = F.kris; if (k) { if (!alive(k.u) || k.d && k.d.n <= 0 || G.t - k.at > 24) { F.kris = null; emit({ t: 'krisslut' }); } return; } if (sub.dead || G.over) return;
    for (const u of units) { if (u.kind !== 'p' || !alive(u)) continue; const s = u.plan[u.i], mot = s && (s.a === 'ta_fort' || ['landstig', 'forsvara', 'skjut', 'ga'].includes(s.a) && s.p === FI), d = divers.find(d => d.n > 0 && d.st !== 'sim'); if (!d) continue; const kind = u.on === FI && d.st === 'strid' ? 'forsvara' : !u.on && mot && Math.hypot(u.x - FI.x, u.z - FI.z) < 640 ? 'storma' : null; if (!kind || svarat[u.id + kind + d.id]) continue; svarat[u.id + kind + d.id] = 1; const l = ROP[u.id][kind], text = l[G.t * 7 % l.length | 0]; F.kris = { u, d, kind, at: G.t, text }; note(`${u.name} ropade på hjälp vid fortet`); emit({ t: 'kris', u, text }); return; }
  }
  function korvris() { // en korvett som är sedd och hårt ansatt
    if (F.kris || sub.dead || G.over || G.t < 40 || kRop >= 2) return; for (const u of units) { if (u.kind !== 'k' || !alive(u) || svarat[u.id] || G.t - u.seen > 2 || u.st.show) continue; const fi = ships.filter(s => s.hp > 0 && !s.gone && s.type !== 'land' && (dist2(s, u) < 1500 || dist2(s, u) < 2600 && SEA.los(s.x, s.z, u.x, u.z))).sort((a, b) => dist2(a, u) - dist2(b, u)).slice(0, 3); if (!fi.length || !(u.hp < 66 || fi.length > 1 && dist2(fi[1], u) < 1900 || u.rb <= 0)) continue; if (u.hp < 12) continue;
      svarat[u.id] = 1; kRop++; const l = KROP[u.id], text = l[G.t * 7 % l.length | 0], data = { x: u.x, z: u.z, hd: u.hd, v: u.v / 2.6, hp: u.hp, rob: u.rb, kan: u.gun, helo: helo.on, fi: fi.map(s => ({ type: s.type, namn: s.name, x: s.x, z: s.z, hp: s.hp, ref: s })) }; F.kris = { u, kind: 'jakt', at: G.t, text, data, fi: data.fi }; note(`${u.name} ropade på hjälp`); emit({ t: 'kris', u, text }); return; }
  }
  // Så gick det för korvetten. Fartygen står där de stod, för slaget har väntat.
  F.jagat = (k, res) => { const u = k.u; F.kris = null; let n = 0; for (const f of res.fi) { const s = f.ref; if (!s || s.hp <= 0) continue; s.lure = null; if (f.hp <= 0) { n++; hitShip(s, 999, u, true); } else if (f.hp < s.hp) { s.hp = f.hp; s.fire = Math.max(s.fire, .5); } } note(`Ubåtschefen tog befälet över ${u.name}: ${n} fiendefartyg sänkta, skrovet ${res.hp} %`); u.rb = res.rob; u.gun = res.kan; u.chaff = Math.max(1, Math.min(3, res.ska));
    if (res.how === 'sankt' || res.hp <= 0) { hurtUnit(u, 999); return; } u.hp = Math.max(8, res.win ? res.hp : Math.min(res.hp, u.hp)); u.v = 0; u.seen = -99; u.by = null; u.fire = 0; const q = Math.hypot(res.x - k.data.x, res.z - k.data.z) < 1300 && SEA.bottom(res.x, res.z) > 8 ? [res.x, res.z] : lee(nearestIsle(u), 8); u.x = q[0]; u.z = q[1]; u.hd = res.hd; const rest = u.plan.slice(u.i); begin(u, [{ a: 'gom', p: nearestIsle(u), m: null, kn: null, radar: false, eld: null, bluff: null, m0: null, salva: null, till: { typ: 'tid', s: 18 } }, ...rest], null); u.say.gomd = G.t; if (!n) radio(u, 'gomd', 2, 0, 'Tack för hjälpen.'); };
  // Så blev det i land. res kommer från landstigningen
  F.landat = (k, res) => {
    const { u, d } = k, del = res.kvar / 6; F.kris = null; note(`Ubåtschefen tog befälet över ${u.name}: ${res.win ? 'fortet är i våra händer' : 'fortet gick förlorat'}, ${res.kvar} av 6 i främsta gruppen kvar`);
    if (res.win) { for (const q of divers) if (q.st !== 'sim') q.n = 0; d.n = 0; u.on = FI; u.x = FI.x; u.z = FI.z; u.n = Math.max(2, Math.round(u.n * (.4 + .6 * del))); u.dug = 6; u.v = 0; fort.who = 'se'; fort.t = 0; fire('fort_taget'); fire('dykare_slagna'); u.say.fort = G.t; radio(u, 'dykare_slagna', 3, 0, `Fortet är vårt. Vi är ${Math.ceil(u.n)} kvar.`); }
    else { d.n = Math.max(3, d.n - (res.fi || 0)); d.st = 'fort'; d.t = 0; fort.who = 'fi'; fort.t = 0; u.n = Math.round(u.n * (res.kvar ? .45 : .2)); if (u.n < 1) { u.n = 0; lost(u); return; } if (u.on) { const b = shore(u, FI); u.x = b[0]; u.z = b[1]; u.on = null; u.dug = 0; } begin(u, [{ a: 'retirera', p: null, m: null, till: null }], []); radio(u, 'retirerar', 3, 0, `Vi är ${Math.ceil(u.n)}.`); }
  };

  F.step = dt => {
    acc += dt; if (acc < .1) { for (const u of units) if (u.lostT && u.kind === 'k') u.y = -Math.min(40, (G.t - u.lostT) * 1.1); stepRobots(dt); return; } const h = acc; acc = 0;
    look(h); for (const u of units) { u.fire = Math.max(0, u.fire - h * .03); if (alive(u)) act(u, h); else if (u.kind === 'k') u.y = -Math.min(40, (G.t - u.lostT) * 1.1); } stepRobots(dt); foeGuns(h); lures(h); stepDivers(h); stepMines(); kriser(); korvris();
  };
  /* Läget i klartext, till AI:n och till slutrapporten */
  F.report = () => units.map(u => `${u.name}: ${!alive(u) ? 'förlorad' : (u.kind === 'k' ? `skick ${Math.round(u.hp)} %, ${u.rb} robotar, ${u.bang} sjunkbomber` : `${Math.ceil(u.n)} man, ${u.rb} pansarrobotar mot fartyg, ${u.mines ? 'minor kvar' : 'inga minor'}`) + `, ${u.on ? 'i land på ' + u.on.name : `vid [${Math.round(u.x)}, ${Math.round(u.z)}]`}, gör nu: ${u.status.toLowerCase()}`}`).join('\n');
  F.alive = alive; return F;
}
