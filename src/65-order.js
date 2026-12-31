/* ───────────────────────── ORDERGIVNING ─────────────────────────
   Spelaren skriver eller talar fritt. Claude läser ordern, läget och kartan
   och svarar med en plan per styrka. Reglerna i 25-fleet.js utför planen.
   Går det inte att nå Claude tolkas nyckelord på plats i stället. */
const ORDERS = (() => {
  let sample = null, dict = null, state = 'letar', listeners = [];
  const tell = () => listeners.forEach(f => f());
  (async () => {
    try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { sample = null; } state = sample ? 'ai' : 'enkel'; tell();
  })();
  (async () => { try { dict = window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { dict = null; } tell(); })();

  const FEL = {
    not_granted: 'Spelet fick inte använda Claude. Ordern tolkades med den enkla tolken i stället.', sampling_disabled: 'Claude är inte tillgängligt för det här kontot. Den enkla tolken tog över.', rate_limited: 'Claude har fått för många frågor just nu. Den enkla tolken tog över.', session_expired: 'Du behöver logga in igen för att nå Claude. Den enkla tolken tog över.', refused: 'Claude ville inte tolka den ordern. Den enkla tolken tog över.', invalid_json: 'Svaret gick inte att läsa. Den enkla tolken tog över. Försök gärna igen.'
  };
  const off = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed']);

  function prompt(G, text, mid, past) {
    const F = G.fleet, foe = G.ships.filter(s => !s.gone && s.hp > 0 && (G.t - (F.known[s.id] ?? -99) < 30 || s.q > .4)).map(s => `${s.name} (${s.T.label.toLowerCase()}) vid ungefär [${Math.round((s.q > .4 ? s.ex : s.x) / 50) * 50}, ${Math.round((s.q > .4 ? s.ez : s.z) / 50) * 50}]${s.lure ? ', jagar ' + s.lure.f.name : ''}`);
    return `Du är staben i ett svenskt marinspel med en helt påhittad skärgård. Spelaren är ubåtschef och leder fem styrkor med vanligt språk. Gör spelarens order till planer som spelet kan utföra, och låt varje chef svara kort i sin egen ton. Svara med ENBART ett JSON-objekt.

KARTA. Koordinater [x, z] i meter, x växer österut, z växer söderut. Fienden kommer från öster och ska till Innerfjärden i väster.
${PLACES.map(p => `- ${p.name} [${p.x}, ${p.z}]: ${p.info || (p.isle.fort ? 'ö med ett nedlagt kustartillerifort. Kanonen når båda farlederna' : p.isle.light ? 'liten kobbe med fyr, ytterst mot havet' : `ö, ungefär ${Math.round(p.isle.rx * 2 / 50) * 50} m lång`)}`).join('\n')}
Öar skymmer sikt, radar och robotar. Den som ligger tätt intill en ö med radarn av är mycket svår att upptäcka.

STYRKOR (id: namn, chef, sätt)
${Object.entries(UNITS).map(([id, u]) => `- ${id}: ${u.name}, ${u.chef}, ${u.drag}`).join('\n')}
Läget nu:
${F.report()}
Ubåten (spelaren): vid [${Math.round(G.sub.x)}, ${Math.round(G.sub.z)}], ${G.sub.heavy + G.sub.light} torpeder.
Fortet på Stora Vakten: ${{ se: 'i svenska händer', fi: 'taget av fiendens dykare' }[G.fort.who] || 'tomt'}.

FIENDEN. Tid i spelet: ${Math.round(G.t)} s. Två grupper med vardera tre landstigningsfartyg, en fregatt och två korvetter. Första gruppen går genom Storrännan och passerar Stora Vakten ungefär vid 320 s. Den andra ligger ungefär 110 s efter och väljer farled när den närmar sig: den undviker den sida där den ser svenskt motstånd. Dykare är på väg mot Stora Vakten och når stranden ungefär vid 230 s. Fregatterna skjuter ner många robotar, färre om flera kommer samtidigt eller från bakhåll.
${foe.length ? 'Kända lägen:\n' + foe.join('\n') : 'Inga säkra lägen än.'}
${G.fs ? 'DET HÄR HÄNDE FÖRE SLAGET (gäller före uppgifterna ovan)\n' + VAKT.foljder(G.fs).map(q => '- ' + q[1]).join('\n') + `\nDen första gruppen är ungefär ${Math.abs(Math.round(G.fsT))} s ${G.fsT >= 0 ? 'senare' : 'tidigare'} än tiderna ovan.\n` : ''}Sänkta landstigningsfartyg: ${G.sunk} av 6. Igenom: ${G.landed}. Minst fyra måste stoppas.

STEG för korvetterna (gor):
ga (plats) · gom (plats: lägger sig i lä bakom ön, radar av) · bakhall (plats, mal, avstand i meter eller tills: ligger dold och slår till) · lura (plats dit fienden ska lockas, bluff: "flykt", "slut på ammunition" eller "skadad": visar sig för eskorterna och drar sig undan mot platsen, slår sedan till) · anfall (mal, plats, salva 1-4 robotar åt gången) · skydda (mal: en styrka eller "ubat") · bullra (plats: sjunkbomber som gör fiendens sonar döv, hjälper ubåten) · luftvarn (skjuter ner helikoptern) · vanta · retirera (plats)
STEG för plutonerna (gor):
ga (plats) · landstig (plats: ö) · ta_fort · forsvara (plats: gräver ner sig, bra mot dykare) · skjut (mal, plats: ö) · minera (plats: farled eller punkt, en gång per pluton) · spana (plats: ö, ger ubåten mållägen) · avled (plats: lysgranater och falsk radiotrafik som drar till sig eskorter och påverkar vilken farled andra gruppen väljer) · gom · vanta · retirera
Valfritt på varje steg: plats (namn eller [x, z]), mal ("landstigare", "eskorter", "fregatter", "korvetter", "dykare", "helikopter", "forsta", "sista", "alla" eller ett styrke-id), fart (knop, 5-35), radar (true/false), eld ("fritt", "hall" = håll elden, "sista" = kämpa till slutet), tills (villkor som avslutar steget).
VILLKOR: {"typ":"tid","s":60} · {"typ":"nara","mal":"eskorter","m":1200,"plats":"Kattsundet"} (plats får utelämnas, då räknas avståndet från styrkan) · {"typ":"passerat","mal":"landstigare","antal":1,"plats":"Stora Vakten"} · {"typ":"ubat_skjuter"} · {"typ":"forsta_traff"} · {"typ":"fort_taget"} · {"typ":"lockat"} (fienden följer betet) · {"typ":"anfall_borjar","vem":"harnosand"} · {"typ":"upptackt"} · {"typ":"skadad"} · {"typ":"ammo_slut"} · {"typ":"dykare"} · {"typ":"helikopter"} · {"typ":"framme","vem":"helsingborg"} · {"typ":"klar","vem":"adam"}

FORM
{"stab":"en mening från stabschefen om helheten","enheter":{"<id>":{"svar":"chefens svar, 1-2 meningar","plan":[{"gor":"...", ...}],"om":[{"nar":{villkor},"gor":[steg]}],"rop":{"framme":"...","biter":"..."}}}}
"plan" utförs i ordning. "om" är reaktioner som avbryter planen. "rop" är korta radiorop, högst 12 ord, som chefen säger när det händer. Nycklar: framme, gomd, lockar, biter, eld, traff, sankt, missat, upptackt, skadad, retirerar, fort, landat, dykare, dykare_slagna, minerat, spanar, avleder, bullrar, helikopter, mina. Ge 3-6 som passar planen.

SÅ TOLKAR DU
- Var trogen det spelaren menar, även när det är rörigt talat språk. Översätt fantasifulla idéer till den kombination av steg och villkor som kommer närmast. Samordna styrkorna i tid med villkor.
- Nämns en styrka inte: ta inte med den. Säger spelaren "en korvett" eller "två av dem" utan namn, välj den som passar bäst i läge och sätt.
- Går något inte att göra: gör det närmaste som går och låt chefen säga rakt ut vad som inte gick.
- Hitta inte på en bättre plan än spelaren gav. Har planen en tydlig svaghet får chefen påpeka den i sitt svar, men lyder ändå.
- Svara på svenska. Torr humor är välkommen, slapstick är det inte.
${past.length ? '\nTIDIGARE ORDER\n' + past.slice(-3).map(q => '- ' + q).join('\n') + '\n' : ''}${mid ? '\nStriden pågår. Planerna ska utgå från läget nu och ersätter det styrkorna håller på med.\n' : ''}
SPELARENS ORDER
"""${text.slice(0, 4000)}"""`;
  }
  // Plocka ut chefernas svar medan texten fortfarande skrivs
  const partial = t => { const m = {}; for (const id in UNITS) { const r = new RegExp('"' + id + '"\\s*:\\s*\\{\\s*"svar"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)').exec(t); if (r) try { m[id] = JSON.parse('"' + r[1].replace(/\\$/, '') + '"'); } catch (e) { m[id] = r[1]; } } return m; };

  async function ask(G, text, o = {}) {
    if (sample) try {
      const j = await sample.json(prompt(G, text, o.mid, o.past || []), { cache: false, effort: 'low', signal: o.signal, onText: ({ text }) => o.onPart && o.onPart(partial(text)) }), r = PLAN.clean(j);
      if (Object.keys(r.enheter).length) return { ...r, src: 'ai' }; return { ...PLAN.simple(text), src: 'enkel', note: 'Staben hittade ingen styrka i svaret. Den enkla tolken tog över.' };
    } catch (e) { const c = e && e.code; if (c === 'cancelled') throw e; if (off.has(c)) { sample = null; state = 'enkel'; tell(); } return { ...PLAN.simple(text), src: 'enkel', note: FEL[c] || 'Kontakten med Claude bröts. Den enkla tolken tog över.' }; }
    return { ...PLAN.simple(text), src: 'enkel' };
  }
  async function review(G, orders, res, onText, signal) {
    if (!sample) return null; const F = G.fleet;
    const { text } = await sample(`Du är stabschef i ett svenskt marinspel. Skriv en utvärdering av slaget till ubåtschefen på svenska, högst 90 ord, utan rubrik och utan punktlista. Var konkret: vad i spelarens taktik fungerade, vad som gick snett och varför, och ett råd till nästa gång. Torr humor går bra, smicker går bort.

SPELARENS ORDER
${orders.length ? orders.map(q => '- ' + q).join('\n') : '- Inga. Styrkorna fick klara sig själva.'}

RESULTAT: ${res}
SÄNKTA AV: ${Object.entries(F.kills).map(([k, v]) => `${{ sub: 'ubåten', k: 'korvetterna', p: 'kustjägarna', mina: 'minorna', fort: 'fortet' }[k] || k} ${v}`).join(', ') || 'ingen'}
STYRKORNA EFTERÅT
${F.report()}

HÄNDELSER (sekund, händelse)
${F.log.slice(-60).map(q => q.t + ' ' + q.text).join('\n')}`, { cache: false, signal, onText: ({ text }) => onText(text) }); return text;
  }
  return { ask, review, prompt, partial, get state() { return state; }, get hasAI() { return !!sample; }, get dict() { return dict; }, get sample() { return sample; }, tappa(e) { if (e && off.has(e.code)) { sample = null; state = "enkel"; tell(); } }, onChange(f) { listeners.push(f); } };
})();

/* Orderrummet: samma ruta före start och när man går upp för att sända */
function createRoom(cmd) {
  const past = [], got = {}; let G = null, mid = false, busy = null, map = null, listening = false, base = '';
  const IDEAS = [
    ['Betet', 'Härnösand visar sig för eskorterna, låtsas ha slut på ammunition och flyr in bakom Tistelön. Nyköping ligger redan där i bakhåll och slår till när de är inom en kilometer. Helsingborg gömmer sig bakom Norrbådan och tar landstigningsfartygen när eskorten har lurats bort.'],
    ['Låset', 'Pluton Adam tar fortet på Stora Vakten, gräver ner sig mot dykarna och håller elden tills första landstigningsfartyget är inom 800 meter. Pluton Bertil minerar Kattsundet och spanar sedan från Tistelön, så att jag får mållägen.'],
    ['Tyst till signal', 'Alla korvetter gömmer sig bakom var sin ö med radarn av och rör sig inte. När jag skjuter min första torped anfaller alla tre samtidigt mot landstigningsfartygen. Adam tar fortet under tiden.']
  ];
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  $('ideas').replaceChildren(...IDEAS.map(([n, t]) => { const b = el('button', '', n); b.type = 'button'; b.onclick = () => { $('otext').value = t; $('otext').focus({ preventScroll: true }); grow(); }; return b; }));
  const grow = () => { const t = $('otext'); t.style.height = 'auto'; t.style.height = Math.min(260, Math.max(104, t.scrollHeight + 4)) + 'px'; }; $('otext').addEventListener('input', grow); $('otext').addEventListener('keydown', e => e.stopPropagation()); $('otext').addEventListener('keyup', e => e.stopPropagation());

  function modeText() { $('omode').textContent = ORDERS.state === 'ai' ? 'Claude tolkar det du skriver, precis som du säger det.' : ORDERS.state === 'letar' ? 'Söker kontakt med staben …' : 'Claude går inte att nå här, så en enklare tolk läser nyckelord. Skriv en styrka, vad den ska göra och var, en mening i taget.'; const d = !!ORDERS.dict; $('omic').classList.toggle('hide', !d); $('omicn').classList.toggle('hide', d || !matchMedia('(pointer:coarse)').matches); }
  ORDERS.onChange(() => { modeText(); bindMic(); }); let bound = false;
  function bindMic() { const d = ORDERS.dict; if (!d || bound) return; bound = true; d.onFinal(({ text }) => { if ($('brief').classList.contains('hide')) return; const t = $('otext'); base = (base ? base : '') + (base ? text : text.trimStart()); t.value = base; grow(); }); d.onPartial(({ text }) => { if ($('brief').classList.contains('hide')) return; $('otext').value = base + (text ? (base && !/^\s/.test(text) ? ' ' : '') + text : ''); grow(); }); d.onState(({ state }) => { listening = state !== 'idle'; $('omic').classList.toggle('on', listening); $('omic').querySelector('span').textContent = listening ? 'Lyssnar, tryck för att sluta' : 'Tala in'; }); }
  $('omic').addEventListener('click', () => { const d = ORDERS.dict; if (!d) return; if (listening) { d.stop().catch(() => { }); return; } base = $('otext').value.trim(); d.start({ language: 'sv' }).catch(e => { if (e && e.code === 'unavailable') d.start().catch(() => stat('Det gick inte att lyssna här. Skriv ordern i stället.')); else if (e && e.code !== 'stopped' && e.code !== 'dismissed') stat('Mikrofonen är inte tillåten här. Skriv ordern i stället.'); }); });

  const ready = v => { $('ogo').classList.toggle('ready', v); $('ogo').textContent = v ? 'Lägg ut' : 'Lägg ut utan order'; $('owrite').classList.toggle('hide', v); }; $('owrite').addEventListener('click', () => { $('oh').scrollIntoView({ block: 'start' }); $('otext').focus({ preventScroll: true }); });
  const stat = s => { $('ostat').textContent = s; };
  function card(id, svar, plan) { const u = UNITS[id], d = el('div', 'svar'), h = el('b', '', u.chef); h.append(el('small', '', u.name)); d.append(h, el('p', '', svar || '…')); if (plan && (plan.plan.length || plan.om.length)) { const t = PLAN.planText(plan), o = el('ol'); t.steg.forEach(s => o.append(el('li', '', s))); if (t.steg.length) d.append(o); if (t.om.length) { const r = el('ul'); t.om.forEach(s => r.append(el('li', '', s))); d.append(r); } } else if (plan) d.append(el('p', 'nope', 'Ingen plan. Styrkan avvaktar.')); return d; }
  // På en telefon: fäll ner tangentbordet och visa svaret, som annars hamnar nedanför skärmen
  const visa = () => { if (!TUM.pa) return; $('otext').blur(); requestAnimationFrame(() => $('ostat').scrollIntoView({ block: 'start', behavior: 'smooth' })); };
  async function send() {
    const text = $('otext').value.trim(); if (!text) { stat('Skriv eller tala in en order först.'); $('otext').focus(); return; } if (busy) return; if (listening) ORDERS.dict.stop().catch(() => { });
    const g = G, wasMid = mid; busy = new AbortController(); $('osend').disabled = true; $('ostop').classList.remove('hide'); $('osvar').replaceChildren(); stat(ORDERS.hasAI ? 'Staben läser din order. Det kan ta en halv minut.' : 'Tolkar …'); visa(); if (mid) G.transmit();
    try {
      const r = await ORDERS.ask(g, text, { mid: wasMid, past, signal: busy.signal, onPart: p => { const ids = Object.keys(p); if (ids.length) { stat('Cheferna svarar.'); $('osvar').replaceChildren(...ids.map(id => card(id, p[id]))); } } });
      if (g !== G) return; past.push(text); g.fleet.note(`Order från ubåten: ${text.slice(0, 160)}`); for (const id in r.enheter) got[id] = r.enheter[id]; g.fleet.order(r, wasMid ? 2.5 : 0); const ids = Object.keys(r.enheter);
      $('osvar').replaceChildren(...(r.stab ? [el('p', 'stab', r.stab)] : []), ...ids.map(id => card(id, r.enheter[id].svar || 'Uppfattat.', r.enheter[id]))); stat(r.note || (ids.length ? wasMid ? 'Ordern är sänd.' : 'Så här förstod de dig. Ändra genom att skriva en ny order, eller lägg ut.' : 'Ingen styrka kände sig träffad. Nämn dem vid namn, eller säg "korvetterna" eller "plutonerna".'));
      if (ids.length) { $('otext').value = ''; grow(); } draw(); visa(); if (wasMid) { if (cmd.playing()) for (const id of ids) if (r.enheter[id].svar) g.say(UNITS[id].name, r.enheter[id].svar, null, 0, 2); } else if (ids.length) ready(true);
    } catch (e) { if (!(e && e.code === 'cancelled')) stat('Något gick fel. Försök igen.'); else stat('Ordern avbröts.'); } finally { busy = null; $('osend').disabled = false; $('ostop').classList.add('hide'); }
  }
  $('osend').addEventListener('click', send); $('ostop').addEventListener('click', () => busy && busy.abort());

  /* Kartan i orderrummet */
  function draw() {
    const c = $('bmap'), b = c.getBoundingClientRect(); if (!b.width || !G) return; const dpr = Math.min(2, devicePixelRatio || 1), w = b.width, h = b.height; c.width = w * dpr; c.height = h * dpr; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const x0 = -4400, x1 = 2900, k = w / (x1 - x0), z0 = -120 - h / k / 2, X = v => (v - x0) * k, Y = v => (v - z0) * k;
    if (!map) { map = document.createElement('canvas'); const n = map.width = 520, m = map.height = 420, q = map.getContext('2d'), im = q.createImageData(n, m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const wx = -5000 + i / n * 9000, wz = -3600 + j / m * 7200, d = SEA.bottom(wx, wz), a = (j * n + i) * 4, v = Math.min(1, Math.max(0, d) / 230); let r = lerp(52, 9, v ** .6), g = lerp(112, 36, v ** .6), l = lerp(104, 44, v ** .6); if (d < .5) { const e = d > -1.4, y = clamp(-d / 26, 0, 1); r = e ? 206 : 108 + 24 * y; g = e ? 194 : 116 + 12 * y; l = e ? 156 : 78 + 12 * y; } im.data[a] = r; im.data[a + 1] = g; im.data[a + 2] = l; im.data[a + 3] = 255; } q.putImageData(im, 0, 0); }
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#0a2a2a'; x.fillRect(0, 0, w, h); x.drawImage(map, X(-5000), Y(-3600), 9000 * k, 7200 * k);
    const line = (p, col, dash) => { x.strokeStyle = col; x.lineWidth = 2; x.setLineDash(dash || []); x.beginPath(); p.forEach(q => x.lineTo(X(q[0]), Y(q[1]))); x.stroke(); x.setLineDash([]); const a = p[p.length - 1], c = p[p.length - 2], an = Math.atan2(a[1] - c[1], a[0] - c[0]); x.fillStyle = col; x.beginPath(); x.moveTo(X(a[0]), Y(a[1])); for (const s of [2.6, -2.6]) x.lineTo(X(a[0]) + Math.cos(an + s) * 9, Y(a[1]) + Math.sin(an + s) * 9); x.fill(); };
    line([...ROUTE_A.slice(0, -1), [-4000, -940]], 'rgba(255,120,92,.85)', [7, 5]); line([[2700, -40], ...ROUTE_B.slice(0, -1), [-4000, -90]], 'rgba(255,120,92,.5)', [3, 6]);
    const LB = labeler(x, w, h), F2 = w < 480 ? 13 : 15; for (const u of G.fleet.units) LB.block(X(u.x), Y(u.z), 7); LB.block(X(G.sub.x), Y(G.sub.z), 9);
    // Planerna som pilar, så att man ser vad de förstod
    for (const id in got) { const u = G.fleet.byId[id]; if (!G.fleet.alive(u)) continue; let a = [u.x, u.z]; const pl = [...got[id].plan, ...got[id].om.flatMap(o => o.gor)]; x.strokeStyle = x.fillStyle = 'rgba(143,208,255,.8)'; x.lineWidth = 1.6; let n = 0; for (const s of pl) { const p = s.p || (s.a === 'ta_fort' ? PLACES[0] : null); if (!p || Math.hypot(p.x - a[0], p.z - a[1]) < 130 || n > 4) continue; n++; const e = [p.x, p.z], dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz), m = [(a[0] + e[0]) / 2 - dz / L * 130, (a[1] + e[1]) / 2 + dx / L * 130]; x.beginPath(); x.moveTo(X(a[0]), Y(a[1])); x.quadraticCurveTo(X(m[0]), Y(m[1]), X(e[0]), Y(e[1])); x.stroke(); const an = Math.atan2(e[1] - m[1], e[0] - m[0]); x.beginPath(); x.moveTo(X(e[0]), Y(e[1])); for (const s2 of [2.6, -2.6]) x.lineTo(X(e[0]) + Math.cos(an + s2) * 8, Y(e[1]) + Math.sin(an + s2) * 8); x.fill(); a = e; } }
    for (const u of G.fleet.units) { const a = X(u.x), b = Y(u.z); x.fillStyle = G.fleet.alive(u) ? '#8fd0ff' : '#7f8c88'; x.strokeStyle = '#07211d'; x.lineWidth = 1.5; x.beginPath(); if (u.kind === 'k') { x.moveTo(a + 9, b); x.lineTo(a - 6, b - 4.5); x.lineTo(a - 6, b + 4.5); x.closePath(); } else x.rect(a - 4, b - 4, 8, 8); x.fill(); x.stroke(); }
    LB.put('Du', X(G.sub.x), Y(G.sub.z), '#ffd23f', 14, { gap: 11 }); if (!mid) LB.put('Fienden', X(2250), Y(-150), '#ff9b86', 15); for (const u of G.fleet.units) LB.put(u.name.replace(/HMS |Pluton /, ''), X(u.x), Y(u.z), '#8fd0ff', F2); for (const p of PLACES) if (p.isle) LB.put(p.name, X(p.x), Y(p.z), '#fff3d0', F2, { mid: true }); for (const p of PLACES) if (['Storrännan', 'Kattsundet', 'Södra leden', 'Innerfjärden'].includes(p.name)) LB.put(p.name, X(p.x), Y(p.z), 'rgba(205,232,222,.85)', 13, { mid: true, gap: 6 });
    if (mid) for (const s of G.ships) if (s.hp > 0 && s.q > .3 && !s.gone) { x.fillStyle = '#ff6f52'; x.beginPath(); x.arc(X(s.ex), Y(s.ez), 3.4, 0, 7); x.fill(); }
    { const s = G.sub, a = X(s.x), b = Y(s.z); x.save(); x.translate(a, b); x.rotate(s.hd); x.fillStyle = '#ffd23f'; x.strokeStyle = '#07211d'; x.beginPath(); x.ellipse(0, 0, 3.8, 10, 0, 0, 7); x.fill(); x.stroke(); x.restore(); }
  }
  return {
    open(g, m) { if (G !== g) { G = g; past.length = 0; for (const k in got) delete got[k]; $('osvar').replaceChildren(); ready(false); stat(''); } mid = m; $('brief').classList.toggle('mid', m); { const f = !m && g.fs ? VAKT.foljder(g.fs) : []; $('ofolj').classList.toggle('hide', !f.length); $('ofolj').replaceChildren(...f.map(([v, t]) => el('li', v > 0 ? 'plus' : v < 0 ? 'minus' : 'noll', t))); } $('bh').textContent = m ? 'Nya order' : 'Spärren'; if (m) { $('ogo').textContent = 'Tillbaka till ubåten'; $('owrite').classList.add('hide'); } $('osend').textContent = m ? 'Sänd' : 'Ge order'; if (m) { stat(''); $('osvar').replaceChildren(); } modeText(); $('brief').scrollTop = 0; $('ostyrk').replaceChildren(...(m ? G.fleet.units.map(u => { const d = el('div', G.fleet.alive(u) ? '' : 'borta'); d.append(el('b', '', u.name), G.fleet.alive(u) ? u.status : 'Svarar inte'); return d; }) : [])); requestAnimationFrame(() => { draw(); grow(); }); },
    draw, past, stop() { if (busy) busy.abort(); if (listening && ORDERS.dict) ORDERS.dict.stop().catch(() => { }); }, get busy() { return !!busy; }
  };
}
