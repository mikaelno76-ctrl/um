/* ───────────────────────── SPELET ───────────────────────── */
{
  const audio = createAudio(), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sprang.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sprang.' + k, JSON.stringify(v)); } catch (e) { } } };
  let G = null, view = null, hud = null, mode = 'title', season = store.get('season', 'juli'), lvl = store.get('bana', 'gotland'), room = null, kust = null, jakt = null, vakt = null, forspel = null, sido = null, tempo = 1, lastT = 0, endT = 0, quality = 1, fpsA = 60, fpsT = 0, helpFrom = 'title', bearingRel = () => 0;
  if (!SEA.seasons[season]) season = 'juli'; if (!SCENES[lvl] && lvl !== 'vakten' && lvl !== 'la' && lvl !== 'dygn') lvl = 'gotland';
  const touch = matchMedia('(pointer:coarse)').matches, low = touch || (navigator.hardwareConcurrency || 4) < 5, maxQ = Math.min(devicePixelRatio || 1, touch ? 1.7 : 2); quality = Math.min(maxQ, touch ? 1.35 : 1.5);

  function build() {
    if (view) view.dispose(); const old = $('gl'), c = old.cloneNode(false); old.replaceWith(c); bindView(c);
    G = createSim(season, onEvent, Math.random, SCENES[lvl] ? lvl : 'sparren', lvl === 'sparren' ? forspel : null); view = createView(c, G, { low }); view.look.yaw = G.sub.hd; G.start = { x: G.sub.x, z: G.sub.z, hd: G.sub.hd, v: G.sub.v }; hud = createHud(G, view, audio); size(); view.warm(); audio.reset(); document.body.classList.toggle('many', G.ships.length > 6);
    bearingRel = o => clamp(Math.sin(bearing(G.sub.x, G.sub.z, o.x, o.z) - (view.scopeOn() ? view.look.yaw : G.sub.hd)), -1, 1) * .85;
  }
  function size() { TUM.mat(); if (!view) return; view.resize(innerWidth, innerHeight, quality); if (hud) hud.resize(); if (mode === 'brief') room.draw(); if (mode === 'kust') sido.resize(); }
  function onEvent(e) {
    if (view) view.on(e); audio.on(e, G, bearingRel);
    if (e.t === 'say' && hud) { hud.say(e); if (e.pri > 1) audio.say(e.text); if (e.pri >= 3) setTempo(1); }
    if (e.t === 'alarm' || e.t === 'hurt' || e.t === 'launch') setTempo(1);
    if (e.t === 'scope' && e.up) { const t = hud.target; view.look.yaw = t ? G.bearingTo(t) : G.sub.hd; view.look.pitch = .006; view.look.zoom = 1; setTempo(1); }
    if (e.t === 'kris') anrop(e); if (e.t === 'krisslut' || e.t === 'dead' || e.t === 'end') $('kris').classList.add('hide');
    if (e.t === 'radioready' && mode === 'play') { setTempo(1); setMode('brief'); }
    if (e.t === 'dead' || e.t === 'end') { endT = e.t === 'dead' ? 5.5 : 2.6; setTempo(1); if (hud.big) hud.setBig(false); if (e.t === 'dead') { $('hud').classList.add('hide'); view.follow = null; } }
    if (e.t === 'hurt' || e.t === 'dead') TUM.kann(e.t === 'dead' ? [80, 60, 300] : Math.min(200, 30 + e.dmg * 4)); if (e.t === 'launch') TUM.kann([25, 30, 60]); if (e.t === 'ping' && e.r < 1300) TUM.kann(14);
  }
  /* Kustjägarna ropar på hjälp: ett kort med brus, och slaget går vidare tills man svarar */
  let krisN = null, krisT = 0; function anrop(e) { krisT = performance.now(); const k = krisN = G.fleet.kris; if (!k) return; setTempo(1); kust.brus(); $('kriv').textContent = `${k.u.chef}, ${k.u.name}`; $('krit').textContent = k.text; const el = $('kris'); el.classList.remove('hide', 'brus'); void el.offsetWidth; el.classList.add('brus'); setTimeout(() => audio.say(k.text), 500); }
  const show = id => { for (const s of ['title', 'help', 'menu', 'end', 'brief']) $(s).classList.toggle('hide', s !== id); };
  function setMode(m) { mode = m; for (const q of [kust, jakt, vakt]) if (q) $(q.id).classList.toggle('hide', !(m === 'kust' && sido === q && q.live())); show({ title: 'title', pause: 'menu', end: 'end', help: 'help', brief: 'brief' }[m]); if (m === 'brief') room.open(G, !fresh && G.t > 0); $('hud').classList.toggle('hide', !(m === 'play' || m === 'pause')); { const i = m === 'pause' && sido && sido.fas; $('quit').textContent = i === 'raid' || i === 'jakt' || sido === vakt && i ? sido.gelabel : 'Avbryt uppdraget'; $('menut').textContent = i ? 'Allt ligger stilla. Till och med måsarna.' : 'Allt ligger stilla. Till och med fregatten.'; } if (m === 'pause' && sido && sido.fas) $('hud').classList.add('hide'); audio.hush(m === 'pause' || (m === 'brief' && G.t > 0) || (m === 'help' && helpFrom === 'pause')); if (view) { view.title = m === 'title' || m === 'end' || (m === 'brief' && !(G.t > 0)) || (m === 'help' && helpFrom !== 'pause'); } if (m === 'play' && hud) hud.resize(); if (m === 'pause') instr(); if (m !== 'play') stickUpp(); TUM.vaken(m === 'play' || m === 'kust'); }
  function setTempo(t) { if (tempo === t) return; tempo = t; $('tempo').textContent = t + '×'; $('tempo').style.color = t > 1 ? '#0a1a16' : ''; $('tempo').style.background = t > 1 ? '#ffd23f' : ''; }
  let fresh = true;
  // Bana två börjar i orderrummet
  function start() { audio.start(); if (!fresh) build(); if (lvl === 'vakten' || lvl === 'la' || lvl === 'dygn') { sido = lvl === 'la' ? jakt : lvl === 'dygn' ? vakt : kust; setMode('kust'); sido.brief(null); } else if (lvl === 'sparren') { fresh = true; setMode('brief'); } else play(); }
  function play() { audio.start(); if (!fresh) build(); fresh = false; if (!G.t) Object.assign(G.sub, G.start); setTempo(1); setMode('play'); view.title = false; view.orbit.az = .5; view.orbit.el = .13; view.orbit.d = 80; size(); audio.on({ t: 'scope', up: false }); const g0 = G; setTimeout(() => g0 === G && G.say('Fartygschef', lvl === 'sparren' ? 'De kommer från öster, sex stycken. Nu får vi se om de andra lyssnade.' : 'Konvojen kommer från öster. Vi lägger oss tyst och låter dem komma.', null, 0, 1), 900); setTimeout(() => mode === 'play' && G.t < 60 && G.say('Sonar', `Språngskikt på ${G.season.layers.map(l => l.z).join(' och ')} meter. Där under blir vi svåra att höra.`, null, 0, 1), 7000); }

  const ENDS = {
    undan: g => g.sunk === 3 ? ['Ni är hemma', 'Ingen av landstigarna nådde Gotland. Officiellt har ni aldrig varit där.'] : ['Ni är hemma', g.landed ? 'Två av tre ligger på botten. Den tredje nådde kusten men blev ensam där, och det är ingen landstigning. Det är en utflykt.' : 'Två av tre ligger på botten och den sista vände om. Officiellt har ni aldrig varit där.'],
    landstigning: g => ['De kom i land', `Två landstigningsfartyg nådde Gotland${g.sunk ? ', trots att ni tog ett' : ''}. Nu är det någon annans uppdrag, på land.`],
    tomt: g => ['Torpederna är slut', `Ni sänkte ${g.sunk === 1 ? 'ett' : 'inget'} av tre. Resten av kriget är ni en mycket dyr sten med kaffekokare.`],
    implosion: g => ['Skrovet gav sig', `Vid ${Math.round(g.sub.d)} meter vek det sig som en ölburk. Risken att det skulle ha hänt redan där var ${Math.round(crushP(g.sub.d + (100 - g.sub.hull) * .5) * 100)} procent. Det räckte.`],
    bomber: () => ['Raketbomberna tog er', 'De visste var ni var, och ni var kvar. Byt plats medan det dånar, det är då ingen hör er.'],
    torped: () => ['Torpeden träffade', 'Skenmål och en skarp gir brukar hjälpa. Går inte det finns alltid djupet, om man vågar.'],
    botten: () => ['Bottnen vann', 'Den har legat där i tiotusen år och hade förtur.']
  };
  const E2 = {
    undan: g => ['Spärren höll', `${['', '', '', '', 'Fyra', 'Fem', 'Alla sex'][g.sunk]} landstigningsfartyg stannade i skärgården. ${g.landed ? 'De som kom igenom har ingen att vänta på.' : 'Innerfjärden är lika tyst som i går.'}`],
    landstigning: g => ['Spärren brast', `Tre landstigningsfartyg nådde Innerfjärden. ${g.fleet.units.filter(u => g.fleet.alive(u)).length > 2 ? 'Flera av dina styrkor har ammunition kvar. Det är den tråkigaste sortens förlust.' : 'Det fanns inte många kvar som kunde hindra dem.'}`]
  };
  function finish() {
    G.sub.scopeUp = false; G.sub.scope = 0; const o = G.over, [h, t] = (G.fleet && E2[o.cause] || ENDS[o.cause])(G), s = G.sub, used = 6 - s.heavy - s.light, risk = Math.round(s.risked * 100), mm = v => `${Math.floor(v / 60)} min ${Math.floor(v % 60)} s`; $('eh').textContent = h; $('et').textContent = t;
    const rows = [[`${G.sunk} av 3`, 'landstigare sänkta'], [`${G.hits || 0} av ${used}`, 'torpeder träffade'], [`${Math.round(s.deepest)} m`, 'djupaste dyk'], [`${risk} %`, 'risk ni tog med skrovet'], [mm(G.t - (G.alertTime || 0)), 'oupptäckta'], [mm(G.t), 'hela uppdraget']];
    if (G.fleet) { const F = G.fleet, k = F.kills, n = (a, b) => (a || 0) + (b || 0); rows.splice(0, rows.length, [`${G.sunk} av 6`, 'landstigare sänkta'], [`${k.sub || 0}`, 'sänkta av ubåten'], [`${k.k || 0}`, 'sänkta av korvetterna'], [`${n(k.p, k.mina) + (k.fort || 0)}`, 'av kustjägare och minor'], [`${F.units.filter(F.alive).length} av 5`, 'egna styrkor kvar'], [mm(G.t), 'hela uppdraget']); $('eai').classList.add('hide'); $('judge').disabled = false; } $('judge').classList.toggle('hide', !G.fleet || !ORDERS.hasAI);
    $('stats').replaceChildren(...rows.map(([a, b]) => { const d = document.createElement('div'), k = document.createElement('b'); k.textContent = a; d.append(k, b); return d; }));
    if (o.win) { const wk = G.fleet ? 'won2' : 'won', w = store.get(wk, {}); w[season] = Math.max(w[season] || 0, G.sunk); store.set(wk, w); } seasons(); if (view.follow) view.follow = null; setMode('end');
  }
  const INTRO = {
    gotland: 'Öster om Gotland, före gryningen. Tre landstigningsfartyg är på väg mot kusten med en fregatt och två korvetter som skydd. Du är ensam, med sex torpeder och ett mörkt hav.',
    sparren: 'En större styrka ska tränga in i skärgården. Du styr ubåten och leder tre Visbykorvetter och två kustjägarplutoner med dina egna ord.',
    vakten: 'Fienden har tagit fortet på Stora Vakten. Kör in med Stridsbåt 90, ta land och led sex kustjägare uppför backen, en runda i taget.',
    la: 'En fregatt och två korvetter jagar dig bland öarna. Du har en Visbykorvett som nästan inte syns, så länge du vänder den rätt.',
    dygn: 'Tio dygn före Spärren. Någon har hört ett ljud, ett staket är uppklippt och ingenting är stulet. Är det fienden, eller är det sill?'
  };
  const reload = () => { $('go').disabled = true; $('go').textContent = 'Laddar'; setTimeout(() => { build(); fresh = true; $('go').disabled = false; goText(); }, 30); }, goText = () => { $('go').textContent = lvl === 'gotland' ? 'Lägg ut' : 'Till genomgången'; };
  function levels() { $('intro').textContent = INTRO[lvl]; $('lvl').classList.add('fyra'); $('lvl').replaceChildren(...[['gotland', 'Gotland', 'Ensam mot en konvoj'], ['sparren', 'Spärren', 'Led en hel styrka med ord'], ['vakten', 'Stora Vakten', 'Landstig med kustjägarna'], ['la', 'I lä', 'Göm dig med en Visbykorvett'], ['dygn', 'Ingenting stulet', 'Tio dygn före Spärren']].map(([id, n, s]) => { const b = document.createElement('button'), q = document.createElement('small'); q.textContent = s; b.append(n, q); b.className = id === lvl ? 'on' : ''; b.setAttribute('aria-pressed', id === lvl); b.onclick = () => { if (id === lvl) return; lvl = id; forspel = null; store.set('bana', id); levels(); seasons(); reload(); }; return b; })); }
  function seasons() { const V = lvl === 'vakten', J = lvl === 'la', Y = lvl === 'dygn', w = store.get(Y ? 'won5' : V ? 'won3' : J ? 'won4' : lvl === 'sparren' ? 'won2' : 'won', {}), tot = V ? 6 : J || Y ? 100 : SCENES[lvl].total; $('sea').replaceChildren(...Object.values(SEA.seasons).map(s => { const b = document.createElement('button'); b.textContent = s.name; const q = document.createElement('small'); q.textContent = w[s.id] ? Y ? w[s.id] : J ? `Vann, skrov ${w[s.id]} %` : `${w[s.id]} av ${tot} ${V ? 'kvar' : 'sänkta'}` : s.grade; b.append(q); b.className = s.id === season ? 'on' : ''; b.setAttribute('aria-pressed', s.id === season); b.onclick = () => { if (s.id === season) return; season = s.id; store.set('season', season); seasons(); reload(); }; return b; })); $('seat').textContent = Y ? { juli: 'Ljusa nätter, många ögon på bryggorna och nästan lika många teorier.', november: 'Tidigt mörker och blåst. Det är svårare att se, och lättare att inbilla sig.', februari: 'Is i vikarna och polarkyla. Den som är ute nu har ett skäl.' }[season] : V ? { juli: 'Ljus natt och torr mark. Fienden är trött och har inte väntat sig besök.', november: 'Mörkt, grov sjö och fler vakter runt fortet.', februari: 'Snö, polarnatt och fienden på sin vakt. Man ser kortare, åt båda hållen.' }[season] : J ? { juli: 'Lugn sjö och ljus natt. De ser dåligt, men helikoptern kommer förr eller senare.', november: 'Grov sjö som gömmer dig lite, och en fiende som är vaknare.', februari: 'Polarnatt. Deras radar är vass, och helikoptern är i luften tidigt.' }[season] : SEA.seasons[season].text; }

  /* Reglage */
  const I = { l: 0, r: 0, u: 0, d: 0, jx: 0, jy: 0 };
  $('tele').innerHTML = [4, 3, 2, 1, 0].map(i => `<button id="sp${i}" data-i="${i}">${SPEEDS[i].name}<small>${SPEEDS[i].kn}</small></button>`).join('');
  const press = (id, f) => $(id).addEventListener('click', e => { e.preventDefault(); audio.start(); f(e); });
  const speed = i => { if (!G || G.sub.dead) return; i = clamp(i, 0, 4); if (i !== G.sub.order) { G.sub.order = i; audio.on({ t: 'tele' }); } };
  for (let i = 0; i < 5; i++) $('sp' + i).addEventListener('pointerdown', () => speed(i));
  TUM.skena($('tele'), speed); $('nastam').addEventListener('pointerdown', () => hud.next());
  const fire = () => { if (mode !== 'play') return; if (G.fire(hud.kind, hud.target) && G.sub[hud.kind] === 0 && G.sub[hud.kind === 'heavy' ? 'light' : 'heavy'] > 0) hud.flip(); };
  const follow = () => { if (view.follow) { view.follow = null; return; } const p = G.torps.filter(p => p.own).pop(); if (p) view.follow = p; };
  $('fire').addEventListener('pointerdown', fire); $('decoy').addEventListener('pointerdown', () => G.decoy()); $('scope').addEventListener('pointerdown', () => G.toggleScope()); $('kind').addEventListener('pointerdown', () => { hud.flip(); audio.on({ t: 'click' }); });
  press('follow', follow); press('zoom', () => { view.look.zoom = view.look.zoom > 1.5 ? 1 : 2; audio.on({ t: 'click' }); }); press('leave', () => G.leave()); press('tempo', () => setTempo(tempo === 1 ? 2 : tempo === 2 ? 4 : 1));
  press('snd', () => { audio.muted = !audio.muted; $('snd').style.opacity = audio.muted ? .45 : 1; }); press('pause', () => setMode('pause')); press('res', () => setMode(sido.fas ? 'kust' : 'play')); press('quit', () => { if (sido.fas === 'raid' || sido.fas === 'jakt') { setMode('kust'); sido.ge(); return; } if (sido.fas) { const k = sido.kris; sido.stang(); if (k) { setMode('play'); size(); return; } } forspel = null; fresh = true; build(); setMode('title'); });
  const instr = TUM.meny($('installn'), [['Ljud', () => !audio.muted, v => { audio.muted = !v; for (const id of ['snd', 'ksnd', 'jsnd', 'vsnd']) $(id).style.opacity = v ? 1 : .45; }]]);
  const help = from => { helpFrom = from; setMode('help'); $('help').scrollTop = 0; }; press('how', () => help('title')); press('how2', () => help('pause')); press('helpx', () => setMode(helpFrom)); press('go', start); press('again', () => { fresh = false; start(); }); press('home', () => { forspel = null; build(); fresh = true; setMode('title'); });
  room = createRoom({ playing: () => mode === 'play' });
  kust = createKust({ audio, low, view: () => view, season: () => SEA.seasons[season], lage() { $('kris').classList.add('hide'); $('hud').classList.add('hide'); }, paus: () => setMode('pause'), hem() { build(); fresh = true; setMode('title'); }, spara(r) { if (r.win) { const w = store.get('won3', {}); w[season] = Math.max(w[season] || 0, r.kvar); store.set('won3', w); } seasons(); },
    klar(r, k) { if (r) G.fleet.landat(k, r); else G.fleet.kris = k.u.n > 0 ? { ...k, at: G.t } : null; fresh = false; setMode('play'); size(); if (!r && G.fleet.kris) $('kris').classList.remove('hide'); } });
  sido = kust; jakt = createJaktRum({ audio, low, view: () => view, season: () => SEA.seasons[season], lage() { $('kris').classList.add('hide'); $('hud').classList.add('hide'); }, paus: () => setMode('pause'), hem() { build(); fresh = true; setMode('title'); }, spara(r) { if (r.win) { const w = store.get('won4', {}); w[season] = Math.max(w[season] || 0, r.hp); store.set('won4', w); } seasons(); },
    klar(r, k) { if (r) G.fleet.jagat(k, r); else G.fleet.kris = k.u.hp > 0 ? { ...k, at: G.t } : null; fresh = false; setMode('play'); size(); if (!r && G.fleet.kris) $('kris').classList.remove('hide'); } });
  vakt = createVaktRum({ audio, low, view: () => view, season: () => SEA.seasons[season], store, lage() { $('kris').classList.add('hide'); $('hud').classList.add('hide'); }, paus: () => setMode('pause'), klar: () => seasons(), hem() { build(); fresh = true; setMode('title'); }, bytArstid(id) { season = id; store.set('season', id); seasons(); build(); fresh = true; },
    sparren(F) { forspel = F; lvl = 'sparren'; store.set('bana', lvl); levels(); seasons(); build(); fresh = true; setMode('brief'); } });
  // Kortet kan dyka upp under en tumme som redan är på väg ner. Tryck den första halvsekunden räknas inte.
  const tidigt = () => TUM.pa && !window.SPRANG_TEST && performance.now() - krisT < 700;
  press('krija', () => { const k = G.fleet.kris; if (!k || mode !== 'play' || tidigt()) return; I.l = I.r = I.u = I.d = I.jx = I.jy = 0; sido = k.kind === 'jakt' ? jakt : kust; setMode('kust'); sido.brief(k); }); press('krinej', () => { if (tidigt()) return; const k = G.fleet.kris; G.fleet.kris = null; $('kris').classList.add('hide'); if (k) G.say(k.u.name, k.u.kind === 'k' ? 'Uppfattat. Vi försöker skaka av dem.' : k.u.id === 'adam' ? 'Uppfattat. Vi löser det.' : 'Uppfattat. Vi gör som vi brukar, fast bättre.', null, 0, 2); });
  press('ogo', () => { if (G.t > 0) setMode('play'); else { if (!G.fleet.units.some(u => u.next)) G.say('Fartygschef', 'Ingen har fått någon order. Då gör de som de vill.', null, 0, 2); play(); } }); press('oback', () => { room.stop(); if (forspel) { forspel = null; build(); fresh = true; } setMode('title'); }); $('radio').addEventListener('pointerdown', () => G.askRadio());
  let judge = null; press('judge', async () => { if (judge) return; const g = G; judge = new AbortController(); $('judge').disabled = true; $('eai').classList.remove('hide'); $('eai').textContent = 'Staben läser loggen …'; try { await ORDERS.review(g, room.past, `${$('eh').textContent}. ${g.sunk} av 6 landstigningsfartyg sänkta, ${g.landed} kom igenom. ${g.sub.dead ? 'Ubåten gick förlorad (' + g.sub.dead + ').' : 'Ubåten klarade sig.'}`, t => { if (g === G) $('eai').textContent = t; }, judge.signal); } catch (e) { if (g === G) { $('eai').textContent = 'Staben svarar inte just nu.'; $('judge').disabled = false; } } judge = null; });
  press('voice', () => { audio.voice = !audio.voice; $('voice').textContent = audio.voice ? 'Röster på' : 'Röster av'; $('voice').setAttribute('aria-pressed', audio.voice); if (audio.voice) audio.say('Sonar klar.'); });
  { const chk = () => $('voice').classList.toggle('hide', !audio.hasVoice()); chk(); try { speechSynthesis.addEventListener('voiceschanged', chk); } catch (e) { } }
  $('chartbox').addEventListener('click', e => { if (e.target.id === 'chartx') { hud.setBig(false); return; } if (!hud.big || hud.ljudBig) { hud.setBig(true); return; } const b = $('chart').getBoundingClientRect(); hud.chartAt(e.clientX - b.left, e.clientY - b.top); });
  // Djupet: dra i mätaren, eller öppna ljudbilden och dra båten dit det är mörkt
  for (const [id, l] of [['tape', false], ['ljud', true]]) { const t = $(id); let on = null; const f = e => { hud.dra(e.clientY); hud.depthAt(clamp(e.clientY - t.getBoundingClientRect().top, 0, t.clientHeight), l); }, slut = e => { if (e.pointerId !== on) return; on = null; hud.dra(null); }; t.addEventListener('pointerdown', e => { if (l && !hud.ljudBig || on !== null) return; on = e.pointerId; try { t.setPointerCapture(on); } catch (x) { } f(e); }); t.addEventListener('pointermove', e => e.pointerId === on && f(e)); for (const n of ['pointerup', 'pointercancel']) t.addEventListener(n, slut); }
  let ljudT = 0; $('ljudbox').addEventListener('click', e => { if (e.target.id === 'ljudx') { hud.setBig(false); audio.on({ t: 'click' }); } else if (!hud.ljudBig) { hud.setBig(true, true); audio.on({ t: 'click' }); } });
  const stickUpp = TUM.spak($('stick'), { R: 52, visa: (x, y) => $('knob').style.transform = x || y ? `translate(${x * 40}px,${y * 40}px)` : '', ut: (x, y) => { I.jx = x; I.jy = -y; } });
  function bindView(c) {
    const P = new Map(); let moved = 0, pinch = 0; c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); moved = 0; pinch = 0; });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || !view) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) mode === 'kust' ? sido.nyp(pinch / d) : zoom(pinch / d); pinch = d; if (mode === 'kust') { const v = Math.atan2(b[1] - a[1], b[0] - a[0]); if (c.vv != null && Math.abs(wrap(v - c.vv)) < .5) sido.vrid(-wrap(v - c.vv)); c.vv = v; } return; } c.vv = null; if (mode === 'kust') { sido.dra(dx, dy); return; } turn(-dx, dy); });
    const up = e => { if (P.has(e.pointerId) && moved < 9 && mode === 'play') hud.tap(e.clientX, e.clientY); else if (P.has(e.pointerId) && moved < 9 && mode === 'kust' && P.size === 1) sido.tryck(e.clientX, e.clientY); P.delete(e.pointerId); pinch = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'kust') sido.nyp(Math.exp(e.deltaY * .001)); else zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  }
  function turn(dx, dy) { if (mode !== 'play') return; if (view.scopeOn()) { const k = (view.look.zoom > 1.5 ? .0007 : .0022); view.look.yaw = wrap(view.look.yaw + dx * k); view.look.pitch = clamp(view.look.pitch + dy * k * .7, -.08, .25); } else { view.orbit.az = wrap(view.orbit.az - dx * .006); view.orbit.el = clamp(view.orbit.el + dy * .005, -1.2, 1.3); } }
  function zoom(k) { if (view.scopeOn()) { if (k < .985) view.look.zoom = 2; else if (k > 1.015) view.look.zoom = 1; } else view.orbit.d = clamp(view.orbit.d * k, 44, 210); }
  const keys = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (mode === 'kust') { if (!sido.key(e, true) && k === 'Escape' && sido.live()) setMode('pause'); return; } if (mode !== 'play') { if (k === 'Escape' && mode === 'pause') setMode(sido.fas ? 'kust' : 'play'); return; } if (keys[k]) { I[keys[k]] = 1; e.preventDefault(); return; } if (e.repeat) return;
    if (k === 'w') speed(G.sub.order + 1); else if (k === 's') speed(G.sub.order - 1); else if (k === ' ') { e.preventDefault(); fire(); } else if (k === 'c') G.decoy(); else if (k === 'p') G.toggleScope(); else if (k === 'r' && G.fleet) { I.l = I.r = I.u = I.d = 0; G.askRadio(); } else if (k === 'e' || k === 'Tab') { e.preventDefault(); hud.next(); } else if (k === 't') hud.flip(); else if (k === 'f') follow(); else if (k === 'm') hud.setBig(!hud.big); else if (k === 'z') view.look.zoom = view.look.zoom > 1.5 ? 1 : 2; else if (k === 'x') setTempo(tempo === 1 ? 2 : tempo === 2 ? 4 : 1); else if (k === 'Escape') hud.big ? hud.setBig(false) : setMode('pause'); else if (k >= '1' && k <= '5') speed(+k - 1);
  }); addEventListener('keyup', e => { if (mode === 'kust') { sido.key(e, false); return; } const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (keys[k]) I[keys[k]] = 0; }); addEventListener('blur', () => { sido.slapp(); I.l = I.r = I.u = I.d = 0; });
  // Bakåtknappen i Android-appen: stänger det som är öppet, pausar eller backar. På startsidan lämnar man spelet.
  window.appBack = () => { if (mode === 'title') return false; if (mode === 'play' || mode === 'pause' || mode === 'kust' && sido.live()) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; } const b = ['helpx', 'kback', 'jback', 'vback', 'oback', 'kehem', 'jehem', 'home', 'keok', 'jeok', 'ogo'].map($).concat(...document.querySelectorAll('#vslut .alt')).find(q => q && q.offsetParent && !q.disabled); if (b) b.click(); return true; };
  // På webbsidan: telefonens bakåtgest pausar eller stänger det som är öppet, i stället för att kasta ut en ur spelet
  if (window.top === window && /^https?:$/.test(location.protocol) && location.host !== 'appassets.androidplatform.net') {
    let lagd = false; const lagg = () => { if (!lagd && mode !== 'title') { lagd = true; history.pushState({ spel: 1 }, ''); } };
    addEventListener('click', () => setTimeout(lagg, 0)); addEventListener('popstate', () => { lagd = false; if (window.appBack()) lagg(); });
  }
  // Handkontroll
  let gp = []; function pad(dt) {
    let p = null; try { p = [...navigator.getGamepads()].find(Boolean); } catch (e) { } if (!p) return [0, 0]; const b = p.buttons.map(q => q.pressed), hit = i => b[i] && !gp[i], dz = v => Math.abs(v) < .18 ? 0 : v;
    if (mode !== 'play') { if (hit(0) || hit(9)) { if (mode === 'pause') setMode(sido.fas ? 'kust' : 'play'); else if (mode === 'title' && !$('go').disabled) start(); else if (mode === 'end') $('again').click(); } gp = b; return [0, 0]; }
    if (hit(0)) fire(); if (hit(1)) G.decoy(); if (hit(3)) G.toggleScope(); if (hit(2)) hud.next(); if (hit(5)) speed(G.sub.order + 1); if (hit(4)) speed(G.sub.order - 1); if (hit(9)) setMode('pause'); if (hit(8)) hud.flip(); if (hit(11)) view.look.zoom = view.look.zoom > 1.5 ? 1 : 2; if (hit(10)) follow(); gp = b; turn(dz(p.axes[2] || 0) * dt * 420, dz(p.axes[3] || 0) * dt * 300); return [dz(p.axes[0]), -dz(p.axes[1])];
  }

  addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'play' || mode === 'kust' && sido.live())) setMode('pause'); });

  function step(real) {
    const [px, py] = pad(real); let sim = 0; if (mode === 'brief') return;   // orderrummet täcker hela bilden
    if (mode === 'kust' || mode === 'pause' && sido.fas) { if (mode === 'kust') sido.step(real); return; }
    if (mode === 'play' && G.fleet && G.fleet.kris) $('krist').style.transform = `scaleX(${clamp(1 - (G.t - G.fleet.kris.at) / 24, 0, 1).toFixed(3)})`;
    if (mode === 'play') {
      G.sub.stickX = clamp(I.r - I.l + I.jx + px, -1, 1); G.sub.stickY = clamp(I.u - I.d + I.jy + py, -1, 1); if (Math.abs(G.sub.stickY) > .1) G.sub.wantScope = G.sub.wantRadio = false;
      sim = real * tempo; const n = Math.max(1, Math.ceil(sim / .034)); for (let i = 0; i < n; i++) G.step(sim / n);
      if (G.over) { endT -= real; if (endT <= 0) { finish(); sim = 0; } }
    } else if (mode !== 'pause' && !(mode === 'help' && helpFrom === 'pause')) { sim = real; const s = G.sub; if (mode === 'title' || mode === 'help') { s.v = 5; s.hd = wrap(s.hd + real * .012); s.x += Math.sin(s.hd) * s.v * real; s.z -= Math.cos(s.hd) * s.v * real; } }
    view.update(mode === 'title' || mode === 'help' || mode === 'end' ? real : sim, real); if (mode === 'play' && !G.over) hud.draw(real); audio.update(G, real, bearingRel, view.scopeOn() && mode === 'play');
  }
  function frame(t) {
    requestAnimationFrame(frame); if (!view || !G) return; const raw = (t - lastT) / 1000; lastT = t; if (document.hidden) return; const real = clamp(raw, .001, .05);
    // Anpassa upplösningen så att bilden flyter
    fpsA = lerp(fpsA, 1 / Math.max(raw, .004), .05); fpsT += raw; if (fpsT > 2.2) { fpsT = 0; if (fpsA < 40 && quality > .55) { quality = Math.max(.55, quality * .84); size(); } else if (fpsA > 57 && quality < maxQ - .05 && (mode === 'play' || mode === 'kust')) { quality = Math.min(maxQ, quality * 1.08); size(); } }
    step(real); if (sido.fas && (mode === 'kust' || mode === 'pause')) sido.render(); else if (mode !== 'brief' && mode !== 'kust') view.render();
  }
  function boot() {
    levels(); seasons(); setMode('title'); if (typeof THREE === 'undefined') { $('go').textContent = 'Kunde inte ladda 3D-motorn'; $('seat').textContent = 'Kontrollera uppkopplingen och ladda om sidan.'; return; }
    try { build(); } catch (e) { console.error(e); $('go').textContent = 'Den här enheten klarar inte 3D'; $('seat').textContent = 'Spelet behöver WebGL 2. Prova en annan webbläsare.'; return; } $('go').disabled = false; goText(); if (!window.SPRANG_TEST) requestAnimationFrame(frame);
  }
  window.SPRANG = { step, get G() { return G; }, get view() { return view; }, get hud() { return hud; }, get mode() { return mode; }, get room() { return room; }, get kust() { return kust; }, get jakt() { return jakt; }, get vakt() { return vakt; }, get forspel() { return forspel; }, get lvl() { return lvl; }, start, play, setMode, I, size, q(v) { quality = v; size(); }, frameNo: 0 };
  setTimeout(boot, 30);
}
