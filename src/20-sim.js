/* ───────────────────────── SPELETS REGLER ─────────────────────────
   Allt som händer i vattnet, utan en enda pixel. Resten av spelet läser
   härifrån och ritar. emit() skickar händelser till ljud, bild och logg. */
const KN = 2.06;                       // 1 knop i spelets (förtätade) meter per sekund
const SPEEDS = [
  { kn: 0, name: 'Stopp' }, { kn: 3, name: 'Smyg' }, { kn: 6, name: 'Sakta' }, { kn: 11, name: 'Halv' }, { kn: 20, name: 'Full' }
];
const PERI = 13, SAFE = 165, TORP_FLOOR = 176;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const bearing = (x0, z0, x1, z1) => Math.atan2(x1 - x0, -(z1 - z0));   // 0 = norr, medurs
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Sannolikhet att skrovet redan gett sig vid ett visst djup (påhittade siffror)
const CRUSH = [[0, 0], [SAFE, 0], [175, .05], [185, .13], [195, .24], [205, .38], [215, .53], [225, .68], [235, .8], [249, .92], [400, 1]];
const crushP = d => { for (let i = 1; i < CRUSH.length; i++) if (d <= CRUSH[i][0]) { const a = CRUSH[i - 1], b = CRUSH[i]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); } return 1; };

const ROUTE = [[4300, 150], [2700, -150], [900, 280], [-1100, -160], [-2900, 120], [-4700, 0]];
const TYPES = {
  land: { len: 112, beam: 15, draft: 4.2, sl: 139, hp: 100, max: 11, turn: .055, label: 'Landstigningsfartyg' },
  freg: { len: 118, beam: 14, draft: 5, sl: 135, hp: 120, max: 19, turn: .1, label: 'Fregatt', sonar: 3 },
  korv: { len: 72, beam: 10.5, draft: 3.4, sl: 133, hp: 70, max: 20, turn: .14, label: 'Korvett', sonar: 0 }
};

// Banorna: vilken karta, vilka fiender och vad som krävs
const SCENES = {
  gotland: { id: 'gotland', name: 'Gotland', need: 2, lose: 2, total: 3, goalX: -4330 },
  sparren: { id: 'sparren', name: 'Spärren', need: 4, lose: 3, total: 6, goalX: -4230, land: true }
};

function createSim(seasonId, emit, rnd = Math.random, sceneId = 'gotland', fs = null) {
  const scene = SCENES[sceneId]; SEA.build(sceneId);
  const season = SEA.setSeason(seasonId), R = (a, b) => a + (b - a) * rnd();
  const G = { t: 0, scene, season, over: null, noiseUntil: 0, sunk: 0, landed: 0, alert: 0, datum: null, spooked: false, canLeave: false, leaveT: 0, hiddenT: 0, hunted: false };

  const sub = G.sub = {
    x: -620, z: 1060, d: 38, hd: .82, v: 6, order: 1, rud: 0, pitch: 0, roll: 0, stickX: 0, stickY: 0, dOrder: 38, hdOrder: null,
    hull: 100, limit: rnd(), deepest: 0, deepestEff: 0, heavy: 4, light: 2, decoys: 3, reload: 0, bottomed: false, scope: 0, scopeUp: false,
    noise: 88, dead: null, stress: 0, risked: 0, vy: 0
  };
  const ships = G.ships = [], torps = G.torps = [], charges = G.charges = [], decoys = G.decoys = [], wrecks = G.wrecks = [];
  const say = (who, text, key, cool = 20, pri = 1) => {
    if (key) { if ((sayT[key] || -99) + cool > G.t) return; sayT[key] = G.t; }
    emit({ t: 'say', who, text, pri });
  }, sayT = {};

  if (scene.land) Object.assign(sub, { x: 120, z: 1010, d: 34, dOrder: 34, hd: .55 });
  let uid = 1;
  const mk = (type, name, along, side, grp = 0) => {
    const T = TYPES[type], s = {
      id: uid++, type, name, T, along, side, grp, x: 0, z: 0, hd: -1.6, v: 9 * KN, vo: 9, hp: T.hp, state: 'skarm', tr: 0, trT: -99, nextPing: R(3, 14), stateT: 0,
      q: 0, heard: false, se: -20, ea: R(0, 6), ex: 0, ez: 0, evx: 0, evz: 0, seenT: -999, field: null, r: 9999, tl: 90, margin: -60, salvoT: 0, vds: null, evade: 0, sink: 0, roll: 0, pit: 0, y: 0, fire: 0, orbit: rnd() < .5 ? -1 : 1
    };
    ships.push(s); return s;
  };
  if (!scene.land) {
  mk('freg', 'Fregatten', 820, 0);
  mk('korv', 'Korvett 1', 80, -900); mk('korv', 'Korvett 2', -120, 900);
  mk('land', 'Landstigare 1', 0, -110); mk('land', 'Landstigare 2', -520, 130); mk('land', 'Landstigare 3', -1040, -90);
  } else for (const g of [0, 1]) {
    mk('freg', `Fregatt ${g + 1}`, 700, 0, g); mk('korv', `Korvett ${g * 2 + 1}`, 60, -620, g); mk('korv', `Korvett ${g * 2 + 2}`, -160, 620, g);
    for (let i = 0; i < 3; i++) { if (fs && fs.fartyg === 'stopp' && g && i === 2) { G.sunk = 1; continue; } mk('land', `Landstigare ${g * 3 + i + 1}`, -i * 430, [-90, 100, -70][i], g); }
  }

  // Konvojens ledarpunkt längs rutten
  // Efter de tio dygnen: hur nära de är beror på var Spärren låg och vad som hann bli klart
  const f0 = fs ? { ratt: -560, mitt: 0, fel: 560 }[fs.lage] || 0 : 0, f1 = f0 + (fs ? (fs.fartyg === 'klar' ? 520 : 0) - (fs.mast === 'stopp' ? 260 : 0) : 0), fkn = fs && (fs.matning === 'stopp' || fs.sista === 'stopp') ? 8.3 : 9; G.fs = scene.land ? fs : null; G.fsT = -f0 / (fkn * KN);
  const groups = G.groups = (scene.land ? [[ROUTE_A, f0], [ROUTE_A, -2050 + f1]] : [[ROUTE, 0]]).map(([route, conv]) => track({ conv, kn: fkn }, route));
  function track(q, route) { q.route = route; q.segs = []; let total = 0; for (let i = 1; i < route.length; i++) { const L = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); q.segs.push([total, L, i]); total += L; } return q; }
  const onRoute = (q, s) => {
    const segs = q.segs, R0 = q.route, g = segs.find(q => s < q[0] + q[1]) || segs[segs.length - 1], a = R0[g[2] - 1], b = R0[g[2]], t = (s - g[0]) / g[1];
    return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), hd: bearing(a[0], a[1], b[0], b[1]) };
  };
  const station = s => { const g = groups[s.grp], p = onRoute(g, g.conv + s.along), side = scene.land ? s.side * clamp((p.x + 250) / 1100, .3, 1) : s.side; return { x: p.x + Math.cos(p.hd) * side, z: p.z + Math.sin(p.hd) * side, hd: p.hd }; };
  for (const s of ships) { const p = station(s); s.x = p.x; s.z = p.z; s.hd = p.hd; s.ex = s.x; s.ez = s.z; }

  const helo = G.helo = { on: false, x: 0, z: 0, y: 40, tx: 0, tz: 0, hd: 0, state: 'borta', t: 0, dip: 0, dipTo: 0, field: null, tr: 0, nextPing: 0, torps: 2, dips: 0, v: 0 };

  /* ── Ubåten ── */
  function subNoise() {
    const kn = sub.v / KN, tab = [[0, 80], [3, 87], [6, 96], [11, 111], [20, 129]];
    let n = 80; for (let i = 1; i < tab.length; i++) if (kn <= tab[i][0] || i === tab.length - 1) { const a = tab[i - 1], b = tab[i]; n = a[1] + (b[1] - a[1]) * clamp((kn - a[0]) / (b[0] - a[0]), 0, 1); break; }
    const cav = 7.5 + sub.d * .085; sub.cav = kn > cav;    // propellern kokar vattnet när man går fort och grunt
    if (sub.cav) n += (kn - cav) * 2.2;
    if (sub.bottomed) n = 75;
    n += (100 - sub.hull) * .06;
    return n;
  }
  const effD = () => sub.d + (100 - sub.hull) * .5;
  G.riskAt = d => { const e = d + (100 - sub.hull) * .5, a = crushP(sub.deepestEff); return clamp((crushP(e) - a) / (1 - a + 1e-6), 0, 1); };
  G.safeDepth = () => Math.max(SAFE - (100 - sub.hull) * .5, sub.deepestEff - (100 - sub.hull) * .5);

  function hurt(dmg, cause) {
    if (sub.dead) return;
    sub.hull -= dmg; emit({ t: 'hurt', dmg });
    if (sub.hull <= 0) { sub.hull = 0; die(cause); return; }
    if (dmg > 14) say('Maskin', ['Vatten i maskinrummet. Vi täpper.', 'Läcka akter. Vi har den, men skrovet är försvagat.', 'Lamporna är tillbaka. Skrovet tål mindre djup nu.'][R(0, 3) | 0], 'skada', 6, 2);
    else if (dmg > 4) say('Maskin', ['Allt håller.', 'Vi förlorade porslinet. Resten håller.'][R(0, 2) | 0], 'skada', 9);
  }
  function die(cause) { sub.dead = cause; G.over = { win: false, cause }; emit({ t: 'dead', cause }); }

  function stepSub(dt) {
    const s = sub, kn = SPEEDS[s.order].kn;
    if (s.scopeUp && s.order > 2) { s.order = 2; say('Rorgängare', 'Vi kan inte gå fortare med periskopet uppe.', 'pfart', 15); }
    const vt = SPEEDS[s.order].kn * KN;
    s.v += clamp(vt - s.v, -4.2 * dt, 3.4 * dt);
    // Kurs
    let want = s.stickX;
    if (Math.abs(s.stickX) > .08) s.hdOrder = null;
    else if (s.hdOrder != null) { const e = wrap(s.hdOrder - s.hd); want = clamp(e * 3, -1, 1); }
    s.rud += clamp(want - s.rud, -1.6 * dt, 1.6 * dt);
    const rate = s.v < .4 ? 0 : s.v / 165 + .012;
    s.hd = wrap(s.hd + s.rud * rate * dt);
    s.roll = lerp(s.roll, -s.rud * Math.min(1, s.v / 30) * .16, 1 - Math.exp(-dt * 1.2));
    // Djup: spaken styr direkt, annars håller autopiloten beordrat djup
    const floor = SEA.bottom(s.x, s.z) - 5.2;
    const climb = 1.7 + s.v * .33;                         // m/s som mest
    let vy;
    if (Math.abs(s.stickY) > .1) { vy = -s.stickY * climb; s.dOrder = clamp(s.d + s.vy * 1.2, PERI, 245); s.manual = true; }
    else { const to = Math.min(s.dOrder, floor - (s.dOrder > floor - 14 && s.order === 0 ? -3 : 9)); vy = clamp((to - s.d) * .55, -climb, climb); s.manual = false; }
    s.vy += clamp(vy - s.vy, -3.2 * dt, 3.2 * dt);
    let nd = s.d + s.vy * dt;
    if (nd < PERI) { nd = PERI; s.vy = Math.min(0, s.vy) * .5; }
    if (nd > floor) {
      const hit = s.vy > 2.5 || s.v > 7.5 * KN;
      if (hit && (s.scrape || -9) < G.t - 5) { s.scrape = G.t; emit({ t: 'scrape' }); hurt(s.v / KN * .9, 'botten'); noiseBurst(14, 'Vi slog i bottnen'); if (!s.dead) say('Rorgängare', 'Bottenkänning!', 'bott', 4, 2); }
      nd = Math.max(PERI, floor); s.vy = Math.min(0, s.vy);
    }
    s.d = nd;
    const wasB = s.bottomed;
    s.bottomed = s.v < 1.2 && s.order === 0 && s.d > floor - 1.6;
    if (s.bottomed && !wasB) { emit({ t: 'silt', x: s.x, z: s.z, d: s.d }); say('Rorgängare', 'Vi ligger på botten.', 'botten', 12); }
    s.pitch = lerp(s.pitch, s.bottomed ? 0 : -Math.atan2(s.vy, Math.max(6, s.v)) * .75, 1 - Math.exp(-dt * 1.6));
    s.x += Math.sin(s.hd) * s.v * dt; s.z -= Math.cos(s.hd) * s.v * dt;
    if (scene.land) shoals(s, dt);
    // Operationsområdets kant
    if (Math.abs(s.x) > SEA.W / 2 || Math.abs(s.z) > SEA.H / 2) {
      s.x = clamp(s.x, -SEA.W / 2, SEA.W / 2); s.z = clamp(s.z, -SEA.H / 2, SEA.H / 2);
      s.hdOrder = bearing(s.x, s.z, 0, 0); say('Rorgängare', 'Vi är vid gränsen för vårt område. Jag vänder in oss.', 'kant', 20);
    }
    s.noise = subNoise();
    if (s.cav) say('Sonar', 'Propellern kaviterar. Vi hörs över halva Östersjön.', 'cav', 30, 2);
    s.reload = Math.max(0, s.reload - dt);
    // Tryck mot skrovet
    if (s.d > s.deepest) s.deepest = s.d;
    const e = effD();
    if (e > s.deepestEff) {
      const p0 = crushP(s.deepestEff), p1 = crushP(e);
      if (p1 > s.limit && !s.dead) { s.d = Math.min(s.d, 249); die('implosion'); return; }
      s.risked = p1; s.deepestEff = e;
      if (p0 < .001 && p1 >= .001) say('Maskin', 'Nu är vi djupare än papperen lovar.', 'papper', 60, 2);
      if (p0 < .2 && p1 >= .2) say('Maskin', 'En på fem att skrovet redan borde ha gett sig. Bara så att du vet.', 'femtedel', 60, 2);
      if (p0 < .5 && p1 >= .5) say('Maskin', 'Singla slant, i princip. Fast med en ölburk.', 'slant', 60, 2);
    }
    s.stress = clamp(crushP(e) / Math.max(.05, s.limit), 0, 1) * (crushP(e) > .002 ? 1 : 0);
    if (s.stress > .82) say('Maskin', 'Hör du? Så lät det inte förut. Inte djupare!', 'knak', 25, 2);
    // Periskop
    if (s.scopeUp && s.d > PERI + 2.4) { s.scopeUp = false; say('Rorgängare', 'Periskopet nere, vi är för djupt.', 'pdjup', 10); }
    s.scope = clamp(s.scope + (s.scopeUp && s.d < PERI + 1.6 ? 1 : -1) * dt / 1.3, 0, 1);
    if (s.wantRadio && s.d < PERI + 1.4) { s.wantRadio = false; emit({ t: 'radioready' }); }
    if (s.wantScope && s.d < PERI + 1.4) { s.wantScope = false; s.scopeUp = true; emit({ t: 'scope', up: true }); }
  }

  // Skärgård: rorgängaren viker undan för grund, men går man för fort så smäller det
  function shoals(s, dt) {
    const need = PERI + 6.5, ok = (h, r) => SEA.bottom(s.x + Math.sin(h) * r, s.z - Math.cos(h) * r) > need, far = 90 + s.v * 7;
    if (SEA.bottom(s.x + Math.sin(s.hd) * 34, s.z - Math.cos(s.hd) * 34) < PERI + 4.6) {
      s.x -= Math.sin(s.hd) * s.v * dt * 1.02; s.z += Math.cos(s.hd) * s.v * dt * 1.02;
      if (s.v > 2 && (s.scrape || -9) < G.t - 5) { s.scrape = G.t; emit({ t: 'scrape' }); hurt(s.v / KN * .6, 'botten'); noiseBurst(14); if (!s.dead) say('Rorgängare', 'Grundkänning!', 'bott', 4, 2); }
      s.v *= Math.exp(-dt * 5); s.hd = wrap(s.hd + (s.shoalSide || 1) * .35 * dt); return;
    }
    if (!ok(s.hd, far) || !ok(s.hd, far * .55)) { let b = null; for (const o of [.4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6]) if (ok(s.hd + o, far) && ok(s.hd + o, far * .5)) { b = o; break; } if (b != null) { s.shoalSide = Math.sign(b); if (Math.abs(s.stickX) < .08) { s.hdOrder = wrap(s.hd + b); say('Rorgängare', 'Grund förut. Jag girar.', 'grund', 14, 2); } else say('Rorgängare', 'Grund förut!', 'grund2', 8, 2); } }
  }

  // Ett kort, högt ljud från oss: alla som kan höra det får en ungefärlig position
  function noiseBurst(db, why) {
    for (const s of ships) if (s.type !== 'land' && s.hp > 0) {
      const m = 88 + db + 22 - s.tl - nl(s);
      if (m > 0) spot(s, clamp(.16 + m * .011, 0, .42), 480, false);
    }
  }

  /* ── Vem hör vem ── */
  const deaf = () => G.t < G.noiseUntil ? 20 : 0;
  function nl(s) {
    const kn = s.v / KN; let n = 40 + Math.max(0, kn - 8) * .9 - (kn < 6 ? 3 : 0) + deaf() - (season.skill - 1) * 14 - (s.T ? s.T.sonar || 0 : 0);
    if (s.T && Math.abs(wrap(bearing(s.x, s.z, sub.x, sub.z) - s.hd)) > 2.7) n += 11;      // rakt akterut hör de bara sin egen propeller
    return n;
  }
  function spot(s, add, err, active) {
    s.tr = clamp(s.tr + add, 0, 1); s.trT = G.t; if (G.dbg) { const k = (s.type || 'helo') + (active ? 'A' : 'P'); G.dbg[k] = (G.dbg[k] || 0) + 1; }
    if (s.tr < .3) return;
    const a = R(0, 6.283), e = R(.3, 1) * err * (1.15 - s.tr * .6);
    G.datum = { x: sub.x + Math.cos(a) * e, z: sub.z + Math.sin(a) * e, d: active ? sub.d + R(-14, 14) : null, t: G.t, err: e, conf: s.tr, vx: Math.sin(sub.hd) * sub.v, vz: -Math.cos(sub.hd) * sub.v, active };
    if (G.alert < 1) { G.alert = 1; say('Sonar', 'De har hört något. En av dem svänger hitåt.', 'miss', 25, 2); }
    if (s.tr > .62 && G.alert < 2) { G.alert = 2; emit({ t: 'alarm' }); say('Sonar', 'De har oss. Gå under skiktet eller byt plats, nu!', 'jagad', 25, 3); }
  }

  let rr = 0, fieldT = 0, job = null; const order = ships.slice();
  function stepAcoustics(dt) {
    fieldT -= dt; if (job && SEA.advance(job.f, 34)) { if (job.k === 'vfield') job.s.vfield = job.f; else job.s.field = job.f; job = null; }
    if (!job && fieldT <= 0) {                                       // ett ljudfält i taget, runt i tur och ordning
      fieldT = .13;
      const live = ships.filter(s => s.hp > 0); if (helo.on && helo.dip > 4) live.push(helo);
      const s = live[rr++ % Math.max(1, live.length)];
      if (s) {
        const r = Math.max(60, dist2(s, sub)), src = s === helo ? helo.dip : s.vds && s.vds.d > 10 && rr % 2 ? s.vds.d : 5;
        const k = src > 5 && s !== helo ? 'vfield' : 'field'; job = { s, k, f: SEA.begin(s.x, s.z, src, sub.x, sub.z, clamp(r * 1.3, 1100, 6800), s[k], true) };
      }
    }
    let worst = -99; G.listener = null;
    const own = [46, 47, 55, 72, 92], kn = sub.v / KN;
    let i = 0; while (i < 3 && kn > SPEEDS[i + 1].kn) i++;
    const nlOwn = lerp(own[i], own[i + 1], clamp((kn - SPEEDS[i].kn) / (SPEEDS[i + 1].kn - SPEEDS[i].kn), 0, 1)) + deaf() * .7;
    if (G.t > 18 && !ships.some(s => s.heard) && sub.d > season.layers[0].z && !G.over) say('Sonar', 'Det är tyst här under skiktet. Gå upp en bit om du vill höra dem bättre.', 'dov', 70);
    G.deaf = nlOwn > 74 || deaf() > 0;
    for (const s of ships) {
      s.r = dist2(s, sub); if (s.hp <= 0 || !s.field) continue;
      s.tl = SEA.loss(s.field, s.r, sub.d);
      const tlv = s.vds && s.vds.d > 10 && s.vfield ? SEA.loss(s.vfield, s.r, sub.d) : 999;
      s.tlBest = Math.min(s.tl, tlv + 5); s.usesVds = tlv + 5 < s.tl;
      // Vi lyssnar på dem
      s.se = s.T.sl + Math.max(0, s.v / KN - 9) * .8 - s.tl - nlOwn; const was = s.heard; s.heard = s.se > 0;
      if (s.heard) {
        s.q = Math.max(s.q - dt * .002, s.q + dt * (.006 + s.se * .0011) * Math.max(0, clamp(1.12 - s.r / 4800, .3, .97) - s.q) * 1.15); s.seenT = G.t;
        if (!was && s.q < .06) say('Sonar', `Ny kontakt, bäring ${deg(bearing(sub.x, sub.z, s.x, s.z))}.`, 'ny' + s.id, 60);
      } else s.q = Math.max(0, s.q - dt * .007);
      if (s.q > .3 && !s.known) { s.known = true; say('Sonar', s.type === 'land' ? `Bäring ${deg(bearing(sub.x, sub.z, s.x, s.z))}: tunga, långsamma propellrar. Landstigningsfartyg.` : `Bäring ${deg(bearing(sub.x, sub.z, s.x, s.z))}: snabba varv. ${s.T.label}.`, 'typ' + s.id, 60); }
      if (s.heard || s.q > .9) estimate(s, dt); else { s.ex += s.evx * dt; s.ez += s.evz * dt; }
      // De lyssnar på oss
      if (s.type !== 'land') {
        const m = s.margin = sub.noise - s.tlBest - nl(s);
        if (m > worst) { worst = m; G.listener = s; }
        if (m > 0) spotSlow(s, m, dt); else s.tr = Math.max(0, s.tr - dt * .022);
      }
    }
    if (helo.on && helo.dip > 4 && helo.field) { helo.r = dist2(helo, sub); helo.tl = SEA.loss(helo.field, helo.r, sub.d); const m = helo.margin = sub.noise - helo.tl - 48 - deaf(); if (m > worst) { worst = m; G.listener = helo; } if (m > 0) spotSlow(helo, m, dt); }
    G.margin = worst;
  }
  const deg = b => String(Math.round((b * 180 / Math.PI + 360) % 360)).padStart(3, '0'); G.deg = deg;
  function spotSlow(s, m, dt) {
    s.acc = (s.acc || 0) + dt * (.035 + m * .014) * season.skill;
    if (s.acc > .12) { spot(s, s.acc, 520, false); s.acc = 0; }
  }
  function estimate(s, dt) {
    s.ea += dt * .05; const b = bearing(sub.x, sub.z, s.x, s.z), k = (1 - s.q), er = Math.sin(s.ea * 1.3 + s.id) * k * Math.min(1500, s.r * .42), eb = Math.cos(s.ea + s.id * 2) * k * Math.min(260, s.r * .06);
    const tx = s.x + Math.sin(b) * er + Math.cos(b) * eb, tz = s.z - Math.cos(b) * er + Math.sin(b) * eb;
    const f = 1 - Math.exp(-dt * 1.5); s.ex = lerp(s.ex, tx, f); s.ez = lerp(s.ez, tz, f);
    const vk = clamp((s.q - .25) / .5, 0, 1); s.evx = Math.sin(s.hd) * s.v * vk; s.evz = -Math.cos(s.hd) * s.v * vk; s.err = k * Math.min(1100, s.r * .34) + 20;
  }

  // Aktiv sonar: ett "ping" som sveper fram genom vattnet
  function ping(s, d, power, isHelo) {
    emit({ t: 'ping', x: s.x, z: s.z, d, r: dist2(s, sub), tl: Math.min(s.tl || 80, s.tlBest || 80), helo: isHelo });
    const f = isHelo ? helo.field : d > 10 ? s.vfield : s.field; if (!f) return;
    pend.push({ at: G.t + dist2(s, sub) / 750, s, d, power, isHelo });
  }
  const pend = [];
  function stepPings() {
    for (let i = pend.length - 1; i >= 0; i--) {
      const p = pend[i]; if (G.t < p.at) continue; pend.splice(i, 1);
      const s = p.s, f = p.isHelo ? helo.field : p.d > 10 ? s.vfield : s.field; if (!f || (s.hp != null && s.hp <= 0)) continue;
      const r = dist2(s, sub), tl = SEA.loss(f, r, sub.d), asp = Math.abs(Math.sin(bearing(s.x, s.z, sub.x, sub.z) - sub.hd));
      let ts = 1 + 11 * asp; const h = SEA.bottom(sub.x, sub.z) - sub.d;
      if (sub.bottomed) ts -= 15; else if (h < 16) ts -= 6;
      let ee = 99 + p.power + (season.skill - 1) * 14 - 2 * tl + ts - deaf();
      for (const c of decoys) if (c.life > 0) ee -= 6;
      G.lastPing = { t: G.t, ee, s };
      emit({ t: 'pinghit', ee, tl });
      if (ee > 0) spot(s, clamp(.3 + ee * .025, 0, .8), 45 + 60 / (1 + ee * .2), true);
      else if (ee > -8) say('Sonar', 'Pinget strök förbi oss. Nära.', 'nara', 40);
    }
  }

  /* ── Fientliga fartyg ── */
  // Fiendens fartyg håller sig också på djupt vatten
  function safe(s, hd) {
    const need = s.T.draft + 4, ok = h => { for (const r of [70, 150, 250, 360]) if (SEA.bottom(s.x + Math.sin(h) * r, s.z - Math.cos(h) * r) < need) return false; return true; };
    if (ok(hd)) return hd; const k = s.av || 1; for (const o of [.3, .6, .9, 1.25, 1.6, 2, 2.5]) { if (ok(hd + o * k)) return hd + o * k; if (ok(hd - o * k)) { s.av = -k; return hd - o * k; } } return hd + 3;
  }
  function steer(s, hd, kn, dt, k = 1) {
    if (scene.land) { hd = safe(s, hd); if (Math.abs(wrap(hd - s.hd)) > .8) { kn = Math.min(kn, 9); k *= 1.7; } }
    s.vo = clamp(kn, 0, s.T.max * (.35 + .65 * s.hp / s.T.hp)); s.v += clamp(s.vo * KN - s.v, -2.4 * dt, 1.8 * dt);
    const e = wrap(hd - s.hd), rate = s.T.turn * k * clamp(s.v / (8 * KN), .3, 1.6); s.hd = wrap(s.hd + clamp(e * 1.2, -rate, rate) * dt);
    s.roll = lerp(s.roll, clamp(e, -.6, .6) * .09, 1 - Math.exp(-dt)); if (scene.land && SEA.bottom(s.x + Math.sin(s.hd) * (s.v * dt + 40), s.z - Math.cos(s.hd) * (s.v * dt + 40)) < s.T.draft + 1) { s.v *= Math.exp(-dt * 2); s.hd = wrap(s.hd + .5 * (s.av || 1) * dt); return; }
    s.x += Math.sin(s.hd) * s.v * dt; s.z -= Math.cos(s.hd) * s.v * dt;
  }
  function stepShips(dt) {
    for (const g of groups) g.conv += g.kn * KN * dt; if (scene.land) choose();
    const D = G.datum, age = D ? G.t - D.t : 999;
    // Skicka närmaste ledig eskort mot misstanken
    if (D && age < 1 && !D.sent) {
      D.sent = true; const free = ships.filter(s => s.hp > 0 && s.type !== 'land' && !s.lure).sort((a, b) => dist2(a, D) - dist2(b, D));
      free.slice(0, G.alert > 1 ? 2 : 1).forEach(s => { if (s.state !== 'jaga') { s.state = G.alert > 1 ? 'jaga' : 'kolla'; s.stateT = G.t; } });
    }
    for (const s of ships) {
      if (s.hp <= 0) { sinkStep(s, dt); continue; }
      s.fire = Math.max(0, s.fire - dt * .004);
      // Torped i vattnet nära? Gira undan.
      let threat = null; for (const p of torps) if (p.own && p.life > 0 && Math.hypot(p.x - s.x, p.z - s.z) < 760) threat = p;
      if (threat && !s.evade) { s.evade = G.t; if (s.type === 'freg' && rnd() < .3) { threat.fooled = G.t + 7; emit({ t: 'soft', x: s.x, z: s.z }); } }
      if (threat) { const b = bearing(threat.x, threat.z, s.x, s.z); steer(s, b + .25 * s.orbit, s.T.max, dt, 1.2); continue; } else if (s.evade && G.t - s.evade > 6) s.evade = 0;

      if (G.fleet && G.fleet.drive(s, dt, steer)) continue;
      const convKn = groups[s.grp].kn;
      if (s.type === 'land') {
        const p = station(s), d = dist2(s, p), ahead = Math.cos(wrap(bearing(s.x, s.z, p.x, p.z) - p.hd)) * d;
        const zig = G.spooked ? Math.sin(G.t * .11 + s.id) * .4 : Math.sin(G.t * .05 + s.id) * .1;
        steer(s, d > 60 ? bearing(s.x, s.z, p.x + Math.sin(p.hd) * 420, p.z - Math.cos(p.hd) * 420) + zig : p.hd + zig, convKn + clamp(ahead * .02, -3, 3), dt);
        if (s.x < scene.goalX) { s.hp = -1; s.gone = true; G.landed++; emit({ t: 'landed' }); say('Sonar', scene.land ? `${s.name} är igenom spärren.` : `${s.name} är framme vid kusten.`, null, 0, 3); if (G.fleet) G.fleet.note(`${s.name} kom igenom`); }
        continue;
      }
      const hunting = s.state !== 'skarm';
      if (G.retreat) steer(s, 1.4 + s.orbit * .3, 16, dt); else if (s.state === 'skarm') {
        const p = station(s), d = dist2(s, p), lead = 380, ahead = Math.cos(wrap(bearing(s.x, s.z, p.x, p.z) - p.hd)) * d;
        steer(s, bearing(s.x, s.z, p.x + Math.sin(p.hd) * lead, p.z - Math.cos(p.hd) * lead) + Math.sin(G.t * .09 + s.id * 2) * .22, clamp(convKn + ahead * .025, 5, s.T.max), dt);
      } else if (D) {
        const px = D.x + D.vx * clamp(age, 0, 10) * .4, pz = D.z + D.vz * clamp(age, 0, 10) * .4, d = Math.hypot(px - s.x, pz - s.z), b = bearing(s.x, s.z, px, pz);
        const grow = 260 + clamp(age - 8, 0, 60) * 9;
        if (d > grow + 160) steer(s, b, s.state === 'jaga' ? 15 : 12, dt);
        else steer(s, b + s.orbit * (Math.PI / 2 + clamp((d - grow) / 260, -.8, .8) * -1), s.state === 'jaga' && age < 14 ? 10 : 6.5, dt);
        const give = s.state === 'kolla' ? 42 : 66 + (G.spooked ? 24 : 0);
        if (age > give) { s.state = 'skarm'; s.tr = 0; s.stateT = G.t; if (!ships.some(q => q.hp > 0 && q.state !== 'skarm' && q.type !== 'land')) { G.alert = 0; if (!sub.dead) say('Sonar', 'De vänder tillbaka. De har tappat oss.', 'tappat', 20, 2); } }
        if (s.state === 'kolla' && G.alert > 1) s.state = 'jaga';
        if (s.state === 'jaga' && age < 9 && D.conf > .55 && d < 850 && d > 130 && G.t > s.salvoT) salvo(s, D, age);
      }
      // Fregattens släpsonar kan sänkas under skiktet
      if (s.type === 'freg') {
        s.huntT = hunting ? (s.huntT || 0) + dt : 0; const want = s.huntT > 26 && s.v < 13 * KN ? season.layers[season.layers.length - 1].z + 20 : 0;
        s.vds = s.vds || { d: 0 }; s.vds.d += clamp(want - s.vds.d, -4 * dt, 2.6 * dt);
        if (want && s.vds.d > season.layers[0].z && !s.vdsSaid && s.r < 2600) { s.vdsSaid = true; say('Sonar', 'Fregatten sänker en släpsonar under skiktet. Nu hjälper det mindre att ligga djupt.', null, 0, 2); }
      }
      s.nextPing -= dt;
      if (s.nextPing <= 0) {
        const quiet = s.type === 'korv' && !hunting;
        s.nextPing = hunting ? (s.state === 'jaga' ? 6.5 : 9) : 15 + R(0, 4);
        if (!quiet) { const deep = s.vds && s.vds.d > 25 && (s.pc = !s.pc); ping(s, deep ? s.vds.d : 5, deep ? -3 : s.T.sonar, false); }
      }
    }
  }
  function salvo(s, D, age) {
    s.salvoT = G.t + 21; const tof = 2.3, dd = D.d != null ? D.d : [26, 48, 70, 95][R(0, 4) | 0], err = 40 + age * 10 + 150 * (1 - D.conf) + sub.d * .16;
    const lead = tof + dd / 27, a = R(0, 6.28), e = R(0, 1) * err, cx = D.x + D.vx * lead * R(.35, .9) + Math.cos(a) * e, cz = D.z + D.vz * lead * R(.35, .9) + Math.sin(a) * e;
    emit({ t: 'salvo', x: s.x, z: s.z, tx: cx, tz: cz });
    say('Sonar', 'Plask i vattnet! Raketbomber!', 'plask', 9, 3);
    for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + a, r = i ? R(24, 46) : 0; charges.push({ x: cx + Math.cos(q) * r, z: cz + Math.sin(q) * r, d: -1, set: clamp(dd + R(-11, 11), 14, 246), at: G.t + tof + i * .16, wet: false }); }
  }
  function stepCharges(dt) {
    for (let i = charges.length - 1; i >= 0; i--) {
      const c = charges[i]; if (G.t < c.at) continue;
      if (!c.wet) { c.wet = true; c.d = 0; emit({ t: 'splash', x: c.x, z: c.z, small: true }); }
      c.d += 27 * dt; const b = SEA.bottom(c.x, c.z);
      if (c.d >= c.set || c.d >= b) { charges.splice(i, 1); blast(c.x, c.z, c.d, 30, 40); }
    }
  }
  function hullDist(x, z, d) {                               // avstånd till ubåtens skrov, inte bara mittpunkten
    const ux = Math.sin(sub.hd), uz = -Math.cos(sub.hd), k = clamp((x - sub.x) * ux + (z - sub.z) * uz, -28, 28);
    return Math.hypot(x - sub.x - ux * k, z - sub.z - uz * k, d - sub.d) - 3;
  }
  function blast(x, z, d, dmg, rad) {
    const r = hullDist(x, z, d); emit({ t: 'boom', x, z, d, r, size: dmg / 30 });
    G.noiseUntil = Math.max(G.noiseUntil, G.t + 8.5);
    if (r < rad) { const k = G.t - (sub.blastT || -9) < 2.5 ? (sub.blastK = (sub.blastK || 1) * .45) : (sub.blastK = 1); sub.blastT = G.t; hurt(dmg * (1 - r / rad) * k, 'bomber'); }
    else if (r < 170 && !sub.dead) say('Rorgängare', ['Skaka mig inte så där.', 'Den var bättre riktad än den förra.', 'Nu hör de ingenting på en stund. Byt plats!'][R(0, 3) | 0], 'skak', 11);
  }

  /* ── Helikopter med sänksonar ── */
  function stepHelo(dt) {
    const h = helo; if (!h.on) return; h.t -= dt; const D = G.datum, age = D ? G.t - D.t : 999;
    const base = ships.find(s => s.type === 'freg' && s.hp > 0);
    if (h.state === 'flyg') {
      const b = bearing(h.x, h.z, h.tx, h.tz), d = Math.hypot(h.tx - h.x, h.tz - h.z);
      h.hd = wrap(h.hd + clamp(wrap(b - h.hd), -1.1 * dt, 1.1 * dt)); h.v += clamp(Math.min(64, d * .5 + 4) - h.v, -26 * dt, 18 * dt);
      h.x += Math.sin(b) * h.v * dt; h.z -= Math.cos(b) * h.v * dt; h.y += clamp(52 - h.y, -8 * dt, 8 * dt);
      if (d < 14) {
        h.state = 'dopp'; h.t = 25; h.v = 0; h.dips++; h.nextPing = 4; h.tr = 0; h.field = null; h.margin = -60;
        const L = season.layers[season.layers.length - 1].z, bo = SEA.bottom(h.x, h.z);
        h.dipTo = Math.min(bo - 6, h.dips % 3 === 2 ? 14 : L + R(12, 45));
        if (dist2(h, sub) < 1500) say('Sonar', h.dipTo > L ? 'Helikoptern hovrar. Den sänker en sonar djupt, under skiktet.' : 'Helikoptern hovrar. Sonaren hänger grunt den här gången.', 'dopp', 8, 2);
      }
    } else if (h.state === 'dopp') {
      h.y += clamp(16 - h.y, -9 * dt, 9 * dt); h.dip += clamp((h.t > 4 ? h.dipTo : 0) - h.dip, -30 * dt, 16 * dt);
      h.nextPing -= dt; if (h.nextPing <= 0 && h.t > 4 && Math.abs(h.dip - h.dipTo) < 2 && h.field) { h.nextPing = 7; ping(h, h.dip, -3, true); }
      if (h.tr > .5 && h.torps > 0 && age < 4 && dist2(h, sub) < 1300) {
        h.torps--; h.tr = 0; const a = bearing(h.x, h.z, sub.x, sub.z) + R(-.3, .3);
        torps.push({ own: false, id: uid++, x: h.x + Math.sin(a) * 40, z: h.z - Math.cos(a) * 40, d: 0, hd: a, v: 20, life: 62, on: G.t + 2.5, lock: null, decoyed: {}, pitch: 0 });
        emit({ t: 'splash', x: h.x, z: h.z }); say('Sonar', `Torped i vattnet! Den går inte djupare än ${TORP_FLOOR} meter. Skenmål eller dyk!`, 'torp', 4, 3); emit({ t: 'alarm' });
      }
      if (h.t <= 0 && h.dip < 1) pick();
    }
    function pick() {
      h.state = 'flyg'; const src = D && age < 90 ? D : base || h, sp = 220 + Math.min(age, 90) * 11, a = R(0, 6.28), r = R(.35, 1) * sp;
      h.tx = clamp(src.x + Math.cos(a) * r, -4300, 4300); h.tz = clamp(src.z + Math.sin(a) * r, -3000, 3000);
    }
    h.pick = pick;
  }
  function launchHelo() {
    if (helo.on || helo.shot) return; const f = ships.find(s => s.type === 'freg' && s.hp > 0); if (!f) return;
    Object.assign(helo, { on: true, x: f.x, z: f.z, y: 10, state: 'flyg', hd: f.hd }); const D = G.datum || f; helo.tx = D.x; helo.tz = D.z;
    say('Sonar', 'Fregattens helikopter lyfter. Den kan sänka en sonar var den vill.', null, 0, 2);
  }

  /* ── Torpeder, våra och deras ── */
  G.fire = (kind, target) => {
    if (sub.dead || G.over) return false;
    if (sub[kind] <= 0) { say('Vapenofficer', kind === 'heavy' ? 'De tunga torpederna är slut.' : 'De lätta torpederna är slut.', 'slut' + kind, 3); return false; }
    if (sub.reload > 0) { say('Vapenofficer', 'Nästa tub är inte klar än.', 'tub', 3); return false; }
    if (!target || target.hp <= 0) { say('Vapenofficer', 'Jag behöver ett mål.', 'mal', 3); return false; }
    sub[kind]--; sub.reload = 4;
    torps.push({ own: true, kind, id: uid++, target, x: sub.x + Math.sin(sub.hd) * 36, z: sub.z - Math.cos(sub.hd) * 36, d: sub.d, hd: sub.hd, v: Math.max(sub.v, 16), max: (kind === 'heavy' ? 44 : 38) * KN, life: kind === 'heavy' ? 95 : 62, wire: true, lock: null, pitch: 0, man: 0, sx: sub.x, sz: sub.z, fooled: 0 });
    if (G.fleet) G.fleet.signal('ubat_skjuter'); emit({ t: 'launch', torp: torps[torps.length - 1] }); noiseBurst(13); say('Vapenofficer', `Torped i vattnet mot ${target.name}.`, null, 0, 2);
    return true;
  };
  G.decoy = () => {
    if (sub.dead || sub.decoys <= 0) { say('Vapenofficer', 'Skenmålen är slut.', 'sken', 3); return false; }
    sub.decoys--; decoys.push({ x: sub.x - Math.sin(sub.hd) * 30, z: sub.z + Math.cos(sub.hd) * 30, d: sub.d, life: 26, id: uid++ }); emit({ t: 'decoy' }); say('Vapenofficer', 'Skenmål ute. Byt kurs!', null, 0, 1); return true;
  };
  function stepTorps(dt) {
    for (let i = torps.length - 1; i >= 0; i--) {
      const p = torps[i]; p.life -= dt; let want = p.hd, wd = p.d, turn = p.own ? .42 : .3;
      if (p.own) {
        p.v += (p.max - p.v) * Math.min(1, dt * .9); const T = p.target;
        if (p.wire && (sub.v > 14.5 * KN || sub.dead)) { p.wire = false; if (!sub.dead) say('Vapenofficer', 'Styrtråden gick av. Torpeden klarar sig själv nu.', null, 0, 1); }
        if (p.wire && T.hp > 0) { p.ax = T.ex; p.az = T.ez; p.avx = T.evx; p.avz = T.evz; } else { p.ax += (p.avx || 0) * dt; p.az += (p.avz || 0) * dt; }
        const dA = Math.hypot(p.ax - p.x, p.az - p.z);
        if (G.t > p.fooled) {
          // Målsökaren vaknar nära den beräknade platsen
          if (!p.lock && dA < 720 && p.life > 0) {
            let best = 700; for (const s of ships) if (s.hp > 0) { const r = Math.hypot(s.x - p.x, s.z - p.z), off = Math.abs(wrap(bearing(p.x, p.z, s.x, s.z) - p.hd)); if (r < best && off < 1.05) { best = r; p.lock = s; } }
            if (p.lock) say('Vapenofficer', p.lock === T ? 'Målsökaren har låst.' : `Målsökaren har låst på ${p.lock.name.toLowerCase()} i stället.`, 'las' + p.id, 9);
          }
          if (p.lock && (p.lock.hp <= 0 || Math.hypot(p.lock.x - p.x, p.lock.z - p.z) > 1000)) p.lock = null;
        } else p.lock = null;
        if (p.man) want = p.hd + p.man * .6;
        else if (p.lock) { const s = p.lock, r = Math.hypot(s.x - p.x, s.z - p.z), k = r / p.v; want = bearing(p.x, p.z, s.x + Math.sin(s.hd) * s.v * k, s.z - Math.cos(s.hd) * s.v * k); }
        else { const k = dA / p.v; want = bearing(p.x, p.z, p.ax + (p.avx || 0) * k, p.az + (p.avz || 0) * k); if (dA < 90) { p.past = true; } if (p.past) want = p.hd + .3; }
        wd = p.lock ? p.lock.T.draft + 2.2 : Math.min(p.d, 16);
        for (const s of ships) if (s.hp > 0 && p.d < 24) {
          const ux = Math.sin(s.hd), uz = -Math.cos(s.hd), k = clamp((p.x - s.x) * ux + (p.z - s.z) * uz, -s.T.len / 2, s.T.len / 2);
          if (Math.hypot(p.x - s.x - ux * k, p.z - s.z - uz * k) < s.T.beam * .5 + 5) { strike(s, p); p.life = -1; break; }
        }
      } else {
        // Fientlig målsökande torped
        const b = SEA.bottom(p.x, p.z); p.v += (76 - p.v) * Math.min(1, dt * .7);
        if (G.t > p.on) {
          for (const c of decoys) if (c.life > 0 && !p.decoyed[c.id] && Math.hypot(c.x - p.x, c.z - p.z) < 700) { p.decoyed[c.id] = 1; if (rnd() < .74) { p.lock = c; say('Sonar', 'Den går mot skenmålet!', 'biter', 5, 2); } else say('Sonar', 'Den brydde sig inte om skenmålet!', 'biterej', 5, 3); }
          const layer = season.layers.some(L => (L.z - p.d) * (L.z - sub.d) < 0), r = Math.hypot(sub.x - p.x, sub.z - p.z, sub.d - p.d);
          const off = Math.abs(wrap(bearing(p.x, p.z, sub.x, sub.z) - p.hd));
          if (p.lock && p.lock !== sub && (p.lock.life <= 0 || Math.hypot(p.lock.x - p.x, p.lock.z - p.z) < 26)) p.lock = null, p.on = G.t + 3.2;
          else if (!p.lock && r < (layer ? 420 : 1100) * (sub.bottomed ? .35 : 1) && off < 1.15) { p.lock = sub; say('Sonar', 'Den har låst på oss.', 'lastoss', 6, 3); }
          else if (p.lock === sub && (off > 1.7 || r > (layer ? 700 : 1500))) { p.lock = null; say('Sonar', 'Den tappade oss. Den söker igen.', 'tappt', 6, 2); }
          if (p.lock) { const k = p.lock === sub ? r / p.v * .8 : 0; want = bearing(p.x, p.z, p.lock.x + (p.lock === sub ? Math.sin(sub.hd) * sub.v * k : 0), p.lock.z - (p.lock === sub ? Math.cos(sub.hd) * sub.v * k : 0)); wd = p.lock.d; }
          else { want = p.hd + .32; wd = p.d + (p.d < 70 ? 14 : 0); }
          if (sub.d > TORP_FLOOR + 6 && p.lock === sub && p.d > TORP_FLOOR - 4) say('Sonar', 'Den cirklar ovanför oss. Den kommer inte ner hit.', 'ovan', 20, 2);
        } else wd = 30;
        wd = Math.min(wd, TORP_FLOOR, b - 8);
        if (p.d > b - 3) p.life = Math.min(p.life, 0);
        const hr = hullDist(p.x, p.z, p.d); p.r = hr;
        if (hr < 6 && G.t > p.on) { p.life = -1; emit({ t: 'boom', x: p.x, z: p.z, d: p.d, r: 0, size: 1.6 }); G.noiseUntil = G.t + 8; hurt(64, 'torped'); }
      }
      const e = wrap(want - p.hd); p.hd = wrap(p.hd + clamp(e * 3, -turn, turn) * dt);
      const vy = clamp((wd - p.d) * .8, -p.v * .32, p.v * .32); p.d = Math.max(1, p.d + vy * dt); p.pitch = lerp(p.pitch, -Math.atan2(vy, p.v), 1 - Math.exp(-dt * 4));
      p.x += Math.sin(p.hd) * p.v * dt; p.z -= Math.cos(p.hd) * p.v * dt;
      if (scene.land && p.life > 0 && SEA.bottom(p.x, p.z) < p.d + 1.5) { if (p.own && !p.lock && p.d > 7) p.d = Math.max(5, p.d - 14 * dt); if (SEA.bottom(p.x, p.z) < p.d + .5) { p.life = -.1; emit({ t: 'boom', x: p.x, z: p.z, d: p.d, r: Math.max(80, hullDist(p.x, p.z, p.d)), size: 1 }); if (p.own) say('Vapenofficer', 'Torpeden gick på grund. Öarna ligger i vägen.', null, 0, 2); torps.splice(i, 1); emit({ t: 'torpend', id: p.id }); continue; } }
      if (p.life <= 0) {
        torps.splice(i, 1); emit({ t: 'torpend', id: p.id, hit: p.life < -.5 });
        if (p.life > -.5) say(p.own ? 'Vapenofficer' : 'Sonar', p.own ? 'Torpeden är död i vattnet. Bom.' : 'Deras torped har slut på bränsle. Andas.', null, 0, 2);
      }
    }
    for (let i = decoys.length - 1; i >= 0; i--) if ((decoys[i].life -= dt) <= 0) decoys.splice(i, 1);
  }
  function strike(s, p) {
    const dmg = p.kind === 'heavy' ? 125 : s.type === 'land' ? 55 : 82; s.hp -= dmg; if (G.fleet) { G.fleet.signal('forsta_traff'); if (s.lure) s.lure.shock = 2; } s.fire = 1; s.hitX = p.x; s.hitZ = p.z;
    G.hits = (G.hits || 0) + 1; emit({ t: 'hit', ship: s, x: p.x, z: p.z, torp: p, kill: s.hp <= 0 }); G.noiseUntil = Math.max(G.noiseUntil, G.t + 9);
    G.spooked = true; G.alert = 2; for (const g of groups) g.kn = 10.5; s.q = Math.max(s.q, .8);
    G.datum = { x: lerp(p.sx, p.x, .12) + R(-560, 560), z: lerp(p.sz, p.z, .12) + R(-560, 560), d: null, t: G.t, err: 380, conf: .4, vx: 0, vz: 0 };
    if (scene.land) ships.filter(e => e.hp > 0 && e.type !== 'land' && !e.lure && dist2(e, G.datum) < 2600).sort((a, b) => dist2(a, G.datum) - dist2(b, G.datum)).slice(0, 3).forEach(e => { e.state = 'jaga'; e.stateT = G.t; });
    else for (const e of ships) if (e.hp > 0 && e.type !== 'land') { e.state = 'jaga'; e.stateT = G.t; } const far = ships.filter(e => e.hp > 0 && e.type !== 'land').sort((a, b) => dist2(b, G.datum) - dist2(a, G.datum)); if (far.length > 2 && !scene.land) far[0].state = 'skarm';
    if (s.hp <= 0) {
      sinkShip(s); if (G.fleet) { G.fleet.kills.sub = (G.fleet.kills.sub || 0) + 1; G.fleet.note(`Ubåten sänkte ${s.name}`); }
      if (s.type === 'land') { say('Sonar', scene.land ? `Träff. Jag hör skott som brister. ${s.name} går under.` : [`Träff. Jag hör skott som brister. ${s.name} går under.`, `Träff. ${s.name} är borta. Skeppsbrutna i vattnet.`, `Träff. Sista landstigaren går under.`][Math.min(2, G.sunk - 1)], null, 0, 3); }
      else say('Sonar', `Träff. ${s.name} går under.`, null, 0, 3);
    } else say('Sonar', `Träff på ${s.name.toLowerCase()}, men den flyter.`, null, 0, 3);
    heloAt = Math.min(heloAt, G.t + 24);
  }
  function sinkShip(s) { s.hp = 0; s.sinkT = 0; s.side0 = rnd() < .5 ? -1 : 1; s.bow = rnd() < .5 ? -1 : 1; wrecks.push(s); if (s.type === 'land') G.sunk++; }
  // Andra gruppen väljer farled efter vad som hänt den första. Den kan luras.
  function choose() {
    const b = groups[1]; if (b.chosen || onRoute(b, b.conv + 700).x > 1900) return; b.chosen = true; const F = G.fleet, sg = G.sig || {}, lostA = ships.filter(s => s.grp === 0 && s.type === 'land' && s.sinkT != null).length;
    let north = .5; if (F.fort.who === 'se' || sg.fort_skjuter) north -= .3; if (lostA) north -= .25 * lostA; if (F.fort.who === 'fi') north += .35; for (const u of F.units) if (F.alive(u) && G.t - u.seen < 30) north += u.z < -350 ? -.22 : .22; if (F.decoy && G.t - F.decoy.t < 60) north += F.decoy.z < -350 ? -.35 : .35;
    if (rnd() > north) { const p = onRoute(b, b.conv); track(b, [[p.x, p.z], [Math.min(p.x - 300, 1200), 480], ...ROUTE_B.slice(1)]); b.conv = 0; b.south = true; } F.note(b.south ? 'Andra gruppen valde Kattsundet' : 'Andra gruppen valde Storrännan'); G.routeT = G.t + 14;
  }
  let heloAt = Infinity;
  function sinkStep(s, dt) {
    if (s.gone || s.rest) return; s.sinkT += dt; const t = s.sinkT, b = SEA.bottom(s.x, s.z);
    s.v = Math.max(0, s.v - 1.6 * dt); s.x += Math.sin(s.hd) * s.v * dt; s.z -= Math.cos(s.hd) * s.v * dt;
    s.roll = lerp(s.roll, s.side0 * .75, dt * .05); s.pit = lerp(s.pit, s.bow * .42, dt * .06);
    const vy = t < 9 ? .28 * t * .35 : Math.min(9, 1 + (t - 9) * .75); s.y -= vy * dt;
    if (t > 12 && !s.under) { s.under = true; emit({ t: 'under', ship: s }); }
    if (-s.y > b - 5) { s.y = -(b - 5); s.pit *= .4; s.rest = true; emit({ t: 'seabed', ship: s, x: s.x, z: s.z, d: b }); if (dist2(s, sub) < 2600) say('Sonar', 'Det där var bottnen. Skrovet har lagt sig.', null, 0, 1); }
  }

  /* ── Periskopet ── */
  function stepScope(dt) {
    if (sub.scope < .9) { sub.expo = Math.max(0, (sub.expo || 0) - dt); return; }
    sub.expo = (sub.expo || 0) + dt; const look = G.look == null ? sub.hd : G.look, half = G.lookHalf || .3; G.inSight = null; let bs = 9;
    for (const s of ships) if (s.hp > 0 && s.r < 4600) {
      const o = Math.abs(wrap(bearing(sub.x, sub.z, s.x, s.z) - look));
      if (o < half) { s.q = Math.min(.99, s.q + dt * .05); s.known = true; s.seenT = G.t; }
      if (o < .07 && o < bs) { bs = o; G.inSight = s; }
      if (s.type !== 'land') { const see = 1900 * (1.25 - season.night * .7) * (1 - season.sea * .25), k = 1 - s.r / see; if (k > 0 && sub.expo > 3) { s.acc = (s.acc || 0) + dt * k * .16 * (1 + sub.v / KN * .12); if (s.acc > .12) { spot(s, s.acc, 260, false); s.acc = 0; say('Sonar', 'De kan ha sett periskopet.', 'sett', 25, 2); } } }
    }
    if (G.inSight) { const s = G.inSight; s.q = Math.min(.99, s.q + dt * .55); if (s.q > .93 && !s.marked) { s.marked = true; emit({ t: 'mark', ship: s }); say('Fartygschef', `${s.T.label}, avstånd ${Math.round(s.r / 50) * 50} meter. Märkt.`, null, 0, 1); } estimate(s, dt * 4); }
  }
  G.toggleScope = () => {
    if (sub.scopeUp || sub.wantScope) { sub.scopeUp = false; sub.wantScope = false; emit({ t: 'scope', up: false }); return; }
    if (sub.d > PERI + 1.4) { sub.wantScope = true; sub.dOrder = PERI; if (sub.order === 0) sub.order = 1; if (sub.order > 2) sub.order = 2; say('Rorgängare', 'Går upp till periskopdjup.', 'upp', 4); } else { sub.scopeUp = true; emit({ t: 'scope', up: true }); }
  };

  // Radio kräver att masten är över ytan, och sändningen går att pejla
  G.askRadio = () => { if (sub.dead || G.over) return; if (sub.wantRadio) { sub.wantRadio = false; return; } if (sub.d < PERI + 1.4) { emit({ t: 'radioready' }); return; } sub.wantRadio = true; sub.dOrder = PERI; if (sub.order === 0) sub.order = 1; if (sub.order > 2) sub.order = 2; say('Rorgängare', 'Går upp till sändningsdjup.', 'upp', 4); };
  G.transmit = () => { let n = 0; for (const s of ships) if (s.hp > 0 && s.type !== 'land' && !s.lure && s.r < 2600 && n < 2) { n++; spot(s, clamp(.42 - s.r / 9000, .12, .36), 620, false); } if (n) say('Sonar', 'De kan ha pejlat sändningen. Vi bör inte ligga kvar här.', 'pejl', 20, 2); };

  /* ── Uppdragets gång ── */
  function stepGoal(dt) {
    if (G.over) return; const esc = ships.filter(s => s.hp > 0 && s.type !== 'land'), D = G.datum, age = D ? G.t - D.t : 999, near = Math.min(9999, ...esc.map(s => s.r));
    G.hunted = G.alert > 1 && age < 45;
    G.hiddenT = !esc.some(s => s.margin > 0) && age > 22 ? G.hiddenT + dt : 0;
    if (G.t > heloAt) { heloAt = Infinity; launchHelo(); }
    if (scene.land && G.t > 210 && heloAt === Infinity && !helo.on && !helo.shot) heloAt = G.t;
    if (G.routeT && G.t > G.routeT) { G.routeT = 0; say('Sonar', groups[1].south ? 'Den andra gruppen viker av söderut, mot Kattsundet.' : 'Den andra gruppen följer den första, mot Storrännan.', null, 0, 3); }
    if (G.landed >= scene.lose) { G.over = { win: false, cause: 'landstigning' }; emit({ t: 'end' }); return; }
    const left = ships.filter(s => s.type === 'land' && s.hp > 0).length, ownRun = torps.some(p => p.own);
    if (!scene.land && G.sunk < 2 && sub.heavy + sub.light === 0 && !ownRun) { G.over = { win: false, cause: 'tomt' }; emit({ t: 'end' }); return; }
    if (scene.land && !left && G.sunk >= scene.need) { G.doneT = G.doneT || G.t; if (G.t - G.doneT > 9) { if (!G.retreat) { G.retreat = true; say('Sonar', 'Eskorterna vänder. De har inget kvar att skydda.', null, 0, 3); } G.datum = null; G.alert = 0; for (const s of ships) { s.tr = 0; s.lure = null; if (s.type !== 'land') s.state = 'skarm'; } } if (G.t - G.doneT > 24) { G.leave(); return; } }
    if (G.sunk >= scene.need) {
      if (!G.goal) { G.goal = true; say('Fartygschef', scene.land ? 'Fyra borta. Resten räcker inte till en landstigning. Vi kan smyga hem när vi vill.' : left ? 'Två borta. Landstigningen är bruten. Ta den sista om det går, annars smyger vi härifrån.' : 'Uppgiften är löst. Nu ska vi bara hem också.', null, 0, 3); }
      G.canLeave = near > 900 && G.hiddenT > 6;
      if (!left && G.canLeave && G.hiddenT > 14) G.leave();
    }
    if (G.sub.scope > .9 && G.fleet && G.t > 30) say('Fartygschef', 'Masten är uppe. Nu kan vi sända nya order.', 'mast', 9999);
    if (G.t > 22) say('Vapenofficer', 'Fyra tunga torpeder, två lätta. Sedan är vi en mycket dyr sten.', 'intro2', 9999);
    if (G.t > 75 && G.alert === 0) say('Maskin', XMAS ? 'Kaffet är slut. Och god jul, förresten.' : 'Kaffet är slut. Jag tänkte att du ville veta det nu och inte sedan.', 'kaffe', 9999);
  }
  const now = new Date(), XMAS = now.getMonth() === 11 && now.getDate() > 22 && now.getDate() < 27;
  G.leave = () => { if (!G.over && G.sunk >= scene.need) { G.over = { win: true, cause: 'undan' }; emit({ t: 'end' }); } };

  G.step = dt => {
    G.t += dt; if (G.alert > 0) G.alertTime = (G.alertTime || 0) + dt; if (!sub.dead) stepSub(dt); else { const b = SEA.bottom(sub.x, sub.z) - 3; if (sub.d < b) sub.d = Math.min(b, sub.d + Math.min(8, 1 + (sub.deadT = (sub.deadT || 0) + dt)) * dt); sub.v *= Math.exp(-dt * .4); sub.x += Math.sin(sub.hd) * sub.v * dt; sub.z -= Math.cos(sub.hd) * sub.v * dt; sub.pitch = lerp(sub.pitch, -.35, dt * .2); sub.roll = lerp(sub.roll, .5, dt * .2); }
    stepShips(dt); if (!sub.dead) { stepAcoustics(dt); stepPings(); stepScope(dt); } stepTorps(dt); stepCharges(dt); stepHelo(dt); if (G.fleet) G.fleet.step(dt); stepGoal(dt);
  };
  if (scene.land) G.fleet = createFleet(G, { sub, ships, say, emit, R, rnd, sink: sinkShip });
  G.say = say; G.bearingTo = s => bearing(sub.x, sub.z, s.ex, s.ez);
  return G;
}
