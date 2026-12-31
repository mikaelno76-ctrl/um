/* ───────────────────────── KUSTJÄGARNA: LANDSTIGNINGEN ─────────────────────────
   Strid i omgångar på Stora Vakten. Allt avgörs här, i rutor och slantsinglingar.
   Bilden får en lista händelser och spelar upp dem i lugn och ro efteråt.
   Procenten som visas är den som gäller. Ingen tummar på tärningen. */
const KUST = (() => {
  const W = 26, H = 30, T = 2, MAP = [      // norr är uppåt, stranden längst ner
    'RRtRtRRtRRtR.RRtRRtRtRRRtR',
    'Rt..s....t....s....t..s.tR',
    't......WWWWWWWWWWWW.....tR',
    'R.s....WFFFFFFFFFFW....s.R',
    't......WFFTTTTFFFFW......t',
    'R..t...WFFTTTTFFFFw...t..R',
    't......wFFTTTTFFbFw......R',
    'R.r....wFFTTTTFFFF.....r.t',
    't.......FFFFbFFFFFw......R',
    'R..bb..wwwWW..WWwww..BB..t',
    't..b.................BB..R',
    'R......s...r....b.......tR',
    'tt...................s...R',
    'R.wwww..wwww..wwww..wwww.t',
    't........................R',
    'R..t..r....t....r...t..s.t',
    't......s.......s......t..R',
    'R.R..t....RR.......t.....t',
    't..r......RR..r..R....r..R',
    'R....t.s.......t....s..t.t',
    't.R......t..s......R.....R',
    'R...r..t.....xxx.t....r..R',
    't.s......R..........s..t.t',
    'R....d.......RR.....d....R',
    '~R.d...d.r...RR..d...d..R~',
    '~~.......s..RRRR........~~',
    '~~..d......RRRRRR...d...~~',
    '~~~.......RRRRRRRR......~~',
    '~~~~......~RRRRRR~.....~~~',
    '~~~~~....~~~RRR~~~....~~~~'];
  const KIND = { r: 1, R: 2, t: 2, s: 1, d: 1, w: 1, W: 2, b: 1, B: 2, T: 2, x: 1, '~': 3 }, SOFT = 'sbx';
  const X = i => (i - (W - 1) / 2) * T, Z = j => (j - (H - 1) / 2) * T, I = x => Math.round(x / T + (W - 1) / 2), J = z => Math.round(z / T + (H - 1) / 2);
  const at = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? 'R' : MAP[j][i], zone = (i, j) => i >= 8 && i <= 17 && j >= 3 && j <= 8;

  /* Skären på vägen in. Samma varje gång, så att man kan lära sig dem. */
  const skerries = []; { let n = 0; for (let k = 0; k < 400 && skerries.length < 34; k++) { const z = 118 + SEA.hash(k, 11) * 930, x = (SEA.hash(k, 23) - .5) * 620, r = 7 + SEA.hash(k, 37) ** 2 * 34; if (skerries.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 27) || (z > 1000 && Math.abs(x) < 60) || (z < 175 && Math.abs(x) < 46 + r)) continue; skerries.push({ x, z, r, rz: r * (.62 + SEA.hash(k, 5) * .6), a: SEA.hash(k, 71) * 3, h: r < 11 ? .7 + SEA.hash(k, 3) * .8 : 1.6 + r * .2 * (.6 + SEA.hash(k, 3)), n: n++ }); } }
  const prof = [[-420, 2], [-90, 9.5], [-45, 9], [-27, 7.7], [-10, 7.5], [-6, 6.5], [-1, 5.4], [6, 4.6], [14, 3.2], [22, 1.6], [27.5, .62], [30.5, .05], [35, -1.1], [60, -5], [140, -14], [1600, -22]];
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const wet = (x, z) => { const u = clamp(x / T + (W - 1) / 2, 0, W - 1), v = clamp(z / T + (H - 1) / 2, 0, H - 1), i = Math.min(W - 2, u | 0), j = Math.min(H - 2, v | 0), f = u - i, g = v - j, q = (a, b) => MAP[b][a] === '~' ? 1 : 0; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); };
  function island(x, z) {
    const ax = Math.abs(x), out = smooth(25, 42, ax); let zz = z + out * (Math.pow(ax / 235, 2.2) * 235 + (SEA.noise(x / 46 + 9, 4.2) - .4) * 26 - 6);
    let h = prof[prof.length - 1][1]; for (let i = 1; i < prof.length; i++) if (zz < prof[i][0]) { const a = prof[i - 1], b = prof[i], t = clamp((zz - a[0]) / (b[0] - a[0]), 0, 1); h = lerp(a[1], b[1], t); break; }
    if (h > -.6) { const flat = z < -9 && z > -28 && ax < 13 ? .06 : 1; h += out * smooth(-.2, 1.4, h) * (2.4 + 5.5 * SEA.noise(x / 31 + 3, z / 31)) + (SEA.noise(x / 9 + 40, z / 9) - .5) * .9 * flat * smooth(0, 1.4, h) + (SEA.noise(x / 3.1, z / 3.1 + 60) - .5) * .28 * flat * smooth(.2, 1.4, h); }
    if (ax < 44 && z > 10 && z < 38) h -= wet(x + (SEA.noise(x / 3.7, z / 3.7 + 9) - .5) * 3, z + (SEA.noise(x / 3.7 + 30, z / 3.7) - .5) * 3) * (2.3 + 5 * smooth(24, 34, ax)) * smooth(38, 31, z) * smooth(10, 19, z) * smooth(44, 30, ax); return h;
  }
  function skerry(x, z) { let h = -99; for (const q of skerries) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.r * 1.9 + 8 || Math.abs(dz) > q.r * 1.9 + 8) continue; const c = Math.cos(q.a), s = Math.sin(q.a), u = (dx * c + dz * s) / q.r, v = (dz * c - dx * s) / q.rz, e = Math.hypot(u, v) * (1 + (SEA.noise(x / 11 + q.n, z / 11) - .5) * .5); const m = e < 1 ? q.h * Math.pow(1 - e * e, .6) * (.7 + .6 * SEA.noise(x / 7 + 3, z / 7)) : -(e - 1) * q.r * .34; if (m > h) h = m; } return h; }
  const ground = (x, z) => Math.max(z < 200 ? island(x, z) : -12, z > 60 ? skerry(x, z) : -99);
  // Rutnät för snabba frågor under båtfärden
  let grid = null; const GX0 = -354, GZ0 = 54, GN = 237, GM = 392;
  function snabb(x, z) { if (z < 60 || x < -350 || x > 350 || z > 1220) return ground(x, z); if (!grid) { grid = new Float32Array(GN * GM); for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) grid[j * GN + i] = ground(GX0 + i * 3, GZ0 + j * 3); } const u = (x - GX0) / 3, v = (z - GZ0) / 3, i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * GN + i; return (grid[k] * (1 - f) + grid[k + 1] * f) * (1 - g) + (grid[k + GN] * (1 - f) + grid[k + GN + 1] * f) * g; }
  const hT = Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => island(X(i), Z(j))));

  /* ── Folket ── */
  const VAPEN = {
    ak5: { namn: 'Ak 5', dmg: [3, 5], mag: 4, crit: 10, mod: d => d < 5 ? (5 - d) * 4 : d > 10 ? -(d - 10) * 3 : 0 }, ksp: { namn: 'Ksp 90', dmg: [4, 6], mag: 5, crit: 5, mod: d => d > 12 ? -(d - 12) * 3 : 0 },
    psg: { namn: 'Psg 90', dmg: [5, 7], mag: 3, crit: 25, mod: d => d < 6 ? -(6 - d) * 6 : 0 }, kort: { namn: 'Ak 5D', dmg: [3, 5], mag: 4, crit: 15, mod: d => d < 7 ? (7 - d) * 5 : -(d - 7) * 5 },
    fak: { namn: 'Automatkarbin', dmg: [2, 4], mag: 4, crit: 8, mod: d => d < 5 ? (5 - d) * 4 : d > 10 ? -(d - 10) * 3 : 0 }, fkp: { namn: 'Kulsprutepistol', dmg: [2, 4], mag: 4, crit: 12, mod: d => d < 7 ? (7 - d) * 5 : -(d - 7) * 5 }, fks: { namn: 'Kulspruta', dmg: [3, 5], mag: 6, crit: 5, mod: d => d > 13 ? -(d - 13) * 3 : 0 }
  };
  const ROLL = {
    chef: { namn: 'Plutonchef', hp: 7, aim: 72, mob: 6, v: 'ak5', kan: ['order'], granat: 1 }, ksp: { namn: 'Kulspruteskytt', hp: 8, aim: 66, mob: 5, v: 'ksp', kan: ['nedhall'], granat: 0 }, skytt: { namn: 'Prickskytt', hp: 6, aim: 84, mob: 5, v: 'psg', kan: [], granat: 0 },
    sjv: { namn: 'Sjukvårdare', hp: 7, aim: 66, mob: 7, v: 'ak5', kan: ['vard', 'rok'], granat: 0, vard: 3, rok: 2 }, min: { namn: 'Minör', hp: 7, aim: 66, mob: 6, v: 'ak5', kan: ['spräng'], granat: 2, bom: 1 }, spa: { namn: 'Spanare', hp: 6, aim: 70, mob: 8, v: 'kort', kan: ['kniv'], granat: 1 },
    dyk: { namn: 'Attackdykare', hp: 4, aim: 60, mob: 6, v: 'fak', kan: [], granat: 0, fi: 1 }, kpi: { namn: 'Attackdykare', hp: 4, aim: 60, mob: 7, v: 'fkp', kan: [], granat: 1, fi: 1 }, fks: { namn: 'Kulspruteskytt', hp: 5, aim: 56, mob: 4, v: 'fks', kan: ['nedhall'], granat: 0, fi: 1 }, off: { namn: 'Gruppchef', hp: 6, aim: 68, mob: 6, v: 'fak', kan: [], granat: 1, fi: 1 }
  };
  const GRUPP = {
    adam: [['chef', 'Sara Kling', 'Löjtnant', 'Säger aldrig ett ord för mycket.'], ['ksp', 'Nils Ekman', 'Korpral', 'Bär kulsprutan som andra bär en matkasse.'], ['skytt', 'Elin Sandberg', 'Sergeant', 'Räknar vinden högt när hon tror att ingen hör.'], ['sjv', 'Samir Haddad', 'Korpral', 'Har plåster till allt utom stoltheten.'], ['min', 'Johan Lindqvist', 'Furir', 'Tycker att alla dörrar är öppna, bara olika snabbt.'], ['spa', 'Amanda Nyström', 'Korpral', 'Har smugit upp på sin egen mamma.']],
    bertil: [['chef', 'Oskar Lund', 'Fänrik', 'Skämtsam även när det är olämpligt.'], ['ksp', 'Maja Forsman', 'Korpral', 'Döpte kulsprutan till Ingrid efter farmor.'], ['skytt', 'Petter Åkerblom', 'Sergeant', 'Blinkar ungefär en gång i kvarten.'], ['sjv', 'Linnea Holm', 'Korpral', 'Läser till läkare och övar på er.'], ['min', 'Dragan Petrović', 'Furir', 'Har två fingrar kvar att vara försiktig med. Per hand.'], ['spa', 'Isak Sarri', 'Korpral', 'Uppvuxen på fjället. Tycker att det här är trångt.']]
  };
  // Vapnen och kunskaperna, så som knapparna beskriver dem
  const KAN = {
    skjut: ['Skjut', 'Avslutar soldatens tur.'], bevaka: ['Bevaka', 'Skjuter på den första som rör sig i synfältet.'], skydd: ['Ta skydd', 'Hukar sig. Skyddet räknas dubbelt.'], ladda: ['Ladda om', 'Kostar en handling.'], granat: ['Handgranat', 'Träffar alla inom två rutor. Bryr sig inte om skydd.'],
    order: ['Framåt', 'Ger en annan soldat en handling till. Går varannan runda.'], nedhall: ['Nedhållande eld', 'Målet siktar mycket sämre och får inte bevaka. Rör det sig skjuter kulsprutan.'], vard: ['Förbandsväska', 'Läker fyra, eller räddar den som ligger nere.'], rok: ['Rökhandgranat', 'Den som står i röken är svår att träffa i två rundor.'],
    'spräng': ['Sprängladdning', 'Stor laddning, tre rutor åt varje håll. Bara en.'], kniv: ['Kniv', 'Tyst och nästan säkert. Målet måste stå intill.'], stoppa: ['Stoppa blödningen', 'Räddar den som ligger nere bredvid.']
  };

  const E8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.5], [1, -1, 1.5], [-1, 1, 1.5], [-1, -1, 1.5]], N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function createRaid(o, emit, rnd = Math.random) {
    const S = o.season || { skill: .8, night: .5 }, def = o.kind === 'forsvara', R = (a, b) => a + Math.floor(rnd() * (b - a + 1)), cov = MAP.map(r => [...r].map(c => KIND[c] || 0)), kind = MAP.map(r => [...r]), smoke = new Map();
    const G = { o, def, units: [], round: 1, turn: 'vi', over: null, cov, kind, smoke, hidden: !def && !o.seen, sight: S.night > .9 ? 11 : S.night > .6 ? 12 : 14, log: [], next: def ? 2 : 7, waves: 0 }; let id = 1;
    const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !cov[j][i] && !G.units.some(u => u.i === i && u.j === j && !u.dead), d2 = (a, b) => Math.hypot(a.i - b.i, a.j - b.j), key = (i, j) => j * W + i, fiend = u => G.units.filter(q => q.fi !== u.fi && !q.dead && !q.nere && !q.borta), egna = () => G.units.filter(u => !u.fi && !u.dead);
    function spot(i, j, r = 6) { for (let k = 0; k <= r; k++) for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) if (Math.max(Math.abs(a), Math.abs(b)) === k && free(i + a, j + b)) return [i + a, j + b]; return [i, j]; }
    function add(rk, i, j, x = {}) { const c = ROLL[rk], p = spot(i, j); const u = { id: id++, roll: rk, c, fi: c.fi ? 1 : 0, namn: c.namn, kort: c.namn, i: p[0], j: p[1], hp: c.hp, max: c.hp, aim: c.aim + (c.fi ? Math.round((S.skill - .86) * 46) : 0), ap: 2, am: VAPEN[c.v].mag, v: VAPEN[c.v], granat: c.granat || 0, vard: c.vard || 0, rok: c.rok || 0, bom: c.bom || 0, kills: 0, face: c.fi ? 2 : 0, alert: false, vis: !c.fi, ...x }; G.units.push(u); return u; }

    /* ── Uppställning ── */
    const g = GRUPP[o.pluton || 'adam'], vast = o.sida !== 'o', start = def ? [[12, 8], [10, 14], [15, 7], [9, 8], [15, 14], [5, 14]] : vast ? [[6, 26], [5, 25], [8, 27], [7, 28], [8, 25], [6, 24]] : [[20, 26], [21, 25], [19, 27], [20, 28], [19, 25], [21, 24]];
    g.forEach(([rk, namn, grad, om], n) => { const u = add(rk, start[n][0], start[n][1], { namn, kort: namn.split(' ').pop(), grad, om, n }); const w = (o.sar || []).filter(k => k === n).length * 2; if (w) { u.hp = Math.max(1, u.hp - w); u.sarad = true; } });
    const pod = (l, x = {}) => { const p = { id: id++, walk: x.walk || null, k: 0 }; return l.map(([rk, i, j]) => add(rk, i, j, { pod: p, ...x.u })); };
    if (!def) {
      const nest = pod([['fks', 14, 20], ['dyk', 12, 19]]); if (o.nest) { nest[0].hp = 0; nest[0].dead = true; nest[0].borta = true; } pod([['kpi', 5, 17], ['dyk', 7, 18]], { walk: [[5, 17], [9, 15], [4, 14]] }); pod([['kpi', 19, 16]].concat(S.skill > .7 ? [['dyk', 21, 15]] : []), { walk: [[19, 16], [16, 18], [21, 14]] });
      pod([['off', 12, 12], ['dyk', 9, 12]], { walk: [[12, 12], [16, 12], [8, 11]] }); pod([['dyk', 15, 8], ['kpi', 9, 7]]);
      if (o.seen) for (const u of G.units) if (u.fi && u.j > 13) { u.alert = true; }
    }
    // Fler på väg. Vid försvar är det hela poängen, vid storm är det klockan som tickar
    const VAG = def ? [[['kpi', 5, 27], ['dyk', 7, 27], ['dyk', 9, 25], ['dyk', 20, 27], ['kpi', 21, 26]], [['fks', 13, 19], ['kpi', 4, 26], ['off', 20, 25], ['dyk', 22, 23]], [['kpi', 1, 14], ['dyk', 1, 11], ['off', 24, 14], ['dyk', 6, 27], ['kpi', 21, 27]]] : [[['kpi', 1, 14], ['dyk', 2, 16], ['dyk', 1, 18]], [['kpi', 24, 14], ['dyk', 23, 16], ['off', 24, 18]]];
    function wave() { const l = VAG[G.waves++]; if (!l) return; const p = { id: id++, k: 0 }, nya = l.map(([rk, i, j]) => add(rk, i, j, { pod: p, alert: true, ny: true })); emit({ t: 'vag', n: nya.length, ids: nya.map(u => u.id), text: def ? ['De kommer upp ur vattnet. Fem stycken.', 'Fler vid stranden. De har kulspruta med sig.', 'Sista gruppen. De går runt kanterna.'][G.waves - 1] : ['Förstärkning från väster. De hade visst bråttom.', 'Nu kommer de från öster också.'][G.waves - 1] }); G.next = def ? [0, 4, 6, 99][G.waves] : G.waves < 2 ? 11 : 99; see(); }

    /* ── Sikt och skydd ── */
    function line(a, b, c, d) { const n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)) * 4); for (let k = 1; k < n; k++) { const x = Math.round(a + (c - a) * k / n), y = Math.round(b + (d - b) * k / n); if ((x === a && y === b) || (x === c && y === d)) continue; if (cov[y][x] === 2) return false; } return true; }
    function peeks(i, j) { const l = [[i, j]]; for (const [a, b] of N4) if (i + a >= 0 && j + b >= 0 && i + a < W && j + b < H && cov[j + b][i + a] === 2) for (const s of [1, -1]) { const x = i + (b ? s : 0), y = j + (a ? s : 0); if (x >= 0 && y >= 0 && x < W && y < H && !cov[y][x]) l.push([x, y]); } return l; }
    const peekC = new Map(); const pk = (i, j) => { const k = key(i, j); let q = peekC.get(k); if (!q) peekC.set(k, q = peeks(i, j)); return q; };
    function los(i0, j0, i1, j1, max = G.sight) { if (Math.hypot(i1 - i0, j1 - j0) > max) return false; for (const p of pk(i0, j0)) for (const q of pk(i1, j1)) if (line(p[0], p[1], q[0], q[1])) return true; return false; }
    function skydd(ti, tj, si, sj) { const dx = si - ti, dy = sj - tj; if (Math.hypot(dx, dy) < 1.6) return 0; let c = 0; const q = (a, b) => { const x = ti + a, y = tj + b; if (x >= 0 && y >= 0 && x < W && y < H && cov[y][x] < 3) c = Math.max(c, cov[y][x]); }; if (dx && Math.abs(dx) >= Math.abs(dy) * .5) q(Math.sign(dx), 0); if (dy && Math.abs(dy) >= Math.abs(dx) * .5) q(0, Math.sign(dy)); return c; }
    const bast = (i, j) => { let c = 0; for (const [a, b] of N4) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H && cov[y][x] < 3) c = Math.max(c, cov[y][x]); } return c; };
    const rokig = (i, j) => (smoke.get(key(i, j)) || 0) > 0;
    // Chansen att träffa, med alla delar redovisade så att man kan läsa varför
    function chans(u, t, i = u.i, j = u.j, react) {
      const d = Math.hypot(t.i - i, t.j - j), c = skydd(t.i, t.j, i, j), rows = [['Siktar', u.aim]], rm = Math.round(u.v.mod(d)), dh = hT[j][i] - hT[t.j][t.i]; if (rm) rows.push([rm > 0 ? 'Nära' : 'Avstånd', rm]); if (c) rows.push([c > 1 ? 'Helt skydd' : 'Halvt skydd', c > 1 ? -40 : -20]); if (t.hunk && c) rows.push(['Hukar', -20]);
      if (dh > 1.1) rows.push(['Ovanifrån', 10]); else if (dh < -1.6) rows.push(['Uppåt', -5]); if (rokig(t.i, t.j) || rokig(i, j)) rows.push(['Rök', -25]); if (u.ned) rows.push(['Nedhållen', -30]); if (react) rows.push(['Snabbskott', -14]); if (S.night > .9 && d > 8) rows.push(['Mörker', -6]);
      const p = clamp(rows.reduce((a, q) => a + q[1], 0), 3, 97), k = t.hunk && c ? 0 : clamp(u.v.crit + (c ? 0 : 30), 0, 100); return { p, crit: react ? 0 : k, rows, c, d, dmg: u.v.dmg };
    }
    const ser = (a, b) => los(a.i, a.j, b.i, b.j);

    /* ── Upptäckt ── */
    // Oupptäckta syns man bara på nära håll, och lite längre om man står öppet
    const lukt = (u, i, j) => (u.roll === 'spa' ? 3.2 : 5.2) + (bast(i, j) ? 0 : 2.6);
    G.syns = (u, i, j) => !G.hidden || G.units.some(e => e.fi && !e.dead && e.vis && Math.hypot(e.i - i, e.j - j) < lukt(u, i, j) && los(e.i, e.j, i, j));
    function reveal(why) { if (!G.hidden) return; G.hidden = false; emit({ t: 'rojd', text: why }); }
    function wake(p, src) { const l = G.units.filter(u => u.pod === p && !u.dead && !u.alert); if (!l.length) return; for (const u of l) u.alert = true; for (const u of l) { if (src && u.vis) emit({ t: 'syn', u: u.id }); } for (const u of l) scamper(u); }
    function scamper(u) { const r = reach(u, u.c.mob * .8), e = fiend(u); let b = null, bs = -1e9; for (const [k, q] of r) { const i = k % W, j = k / W | 0; let s = -q.c * .15; for (const f of e) if (d2(f, u) < 16) s += skydd(i, j, f.i, f.j) * 3 + (los(i, j, f.i, f.j) ? 1 : 0); if (s > bs) { bs = s; b = k; } } if (b != null && b !== key(u.i, u.j)) walk(u, trail(r, b), true); }
    function see() { for (const e of G.units) if (e.fi) { const v = !e.dead && egna().some(u => !u.nere && ser(u, e)); if (v && !e.vis) { e.vis = true; emit({ t: 'sedd', u: e.id, i: e.i, j: e.j }); } else if (!v && e.vis && !e.dead) { e.vis = false; emit({ t: 'dold', u: e.id }); } } }
    function spotting() { // får de syn på oss?
      if (G.hidden) { for (const e of G.units) if (e.fi && !e.dead && !e.borta) for (const u of egna()) if (d2(e, u) < lukt(u, u.i, u.j) && ser(e, u)) { reveal(`${u.kort} är upptäckt.`); wake(e.pod, 1); return; } }
      else for (const e of G.units) if (e.fi && !e.dead && !e.alert && egna().some(u => !(u.roll === 'spa' && !u.skott && d2(e, u) > 4.5) && ser(e, u))) wake(e.pod, 1);
    }
    function noise(i, j, r) { for (const e of G.units) if (e.fi && !e.dead && !e.alert && Math.hypot(e.i - i, e.j - j) < r) wake(e.pod); }

    /* ── Gå ── */
    function reach(u, max) { const D = new Map([[key(u.i, u.j), { c: 0, f: -1 }]]), Q = [[0, u.i, u.j]]; while (Q.length) { let m = 0; for (let k = 1; k < Q.length; k++) if (Q[k][0] < Q[m][0]) m = k; const [c, i, j] = Q.splice(m, 1)[0]; if (c > D.get(key(i, j)).c) continue; for (const [a, b, w] of E8) { const x = i + a, y = j + b; if (!free(x, y) || (a && b && (cov[j][x] > 0 || cov[y][i] > 0))) continue; const n = c + w; if (n > max + .01) continue; const k = key(x, y), q = D.get(k); if (!q || n < q.c) { D.set(k, { c: n, f: key(i, j) }); Q.push([n, x, y]); } } } return D; }
    function trail(D, k) { const p = []; while (k !== -1) { p.push([k % W, k / W | 0]); k = D.get(k).f; } return p.reverse(); }
    G.reach = u => reach(u, u.ap > 1 ? u.c.mob * 2 : u.ap ? u.c.mob : 0); G.trail = trail; G.key = key;
    // Gå ruta för ruta. Den som bevakar får skjuta längs vägen
    function walk(u, p, quiet) {
      let seg = [[u.i, u.j, u.vis]]; const flush = () => { if (seg.length > 1) emit({ t: 'gar', u: u.id, p: seg, quiet }); seg = [[u.i, u.j, u.vis]]; }; u.hunk = false; u.bev = false; if (u.ned && u.ned.ap !== -1) { const k = u.ned; if (!k.dead && !k.nere && ser(k, u)) { emit({ t: 'reaktion', u: k.id }); skott(k, u, true); } u.ned = null; if (u.dead || u.nere) return false; }
      for (let n = 1; n < p.length; n++) {
        u.face = Math.atan2(p[n][0] - u.i, -(p[n][1] - u.j)); u.i = p[n][0]; u.j = p[n][1]; if (u.fi) { const v = egna().some(q => !q.nere && ser(q, u)); u.vis = v; } seg.push([u.i, u.j, u.vis]);
        if (!u.fi) { const v0 = G.units.filter(e => e.fi && !e.vis && !e.dead).some(e => ser(u, e)); if (v0) { flush(); see(); } const h = G.hidden, al = G.units.filter(e => e.fi && e.alert).length; if (h || G.units.some(e => e.fi && !e.alert && !e.dead)) { flush(); spotting(); if (h !== G.hidden || al !== G.units.filter(e => e.fi && e.alert).length) { see(); u.stopp = true; } } }
        if (!G.hidden) for (const e of fiend(u)) if (e.bev && e.am > 0 && (u.fi ? u.vis : true) && ser(e, u) && d2(e, u) < 13) { flush(); e.bev = false; emit({ t: 'reaktion', u: e.id }); skott(e, u, true); if (u.dead || u.nere) return false; }
        if (u.stopp && !u.fi) { u.stopp = false; break; }   // man stannar när någon dyker upp, precis som i verkligheten
      } flush(); if (!quiet) see(); return true;
    }

    /* ── Skada ── */
    function hurt(t, dmg, by, how) {
      if (t.dead) return; t.hp -= dmg; if (t.hp > 0) { emit({ t: 'skada', u: t.id, hp: t.hp, dmg, how }); return; }
      if (!t.fi && !t.nere && rnd() < (t.hp < -3 ? .35 : .68)) { t.hp = 0; t.nere = 3; t.ap = 0; t.bev = t.hunk = false; emit({ t: 'nere', u: t.id, dmg, how }); if (by) by.kills++; }
      else { t.hp = 0; t.dead = true; t.nere = 0; emit({ t: 'dod', u: t.id, dmg, how, by: by && by.id }); if (by && by !== t) by.kills++; for (const u of G.units) if (u.ned === t) u.ned = null; }
      check();
    }
    function skott(u, t, react, ned) {
      const q = chans(u, t, u.i, u.j, react), hit = rnd() * 100 < q.p, crit = hit && rnd() * 100 < q.crit, dmg = hit ? Math.round(R(q.dmg[0], q.dmg[1]) * (crit ? 1.5 : 1)) : 0; u.am = Math.max(0, u.am - 1); u.skott = true; u.face = Math.atan2(t.i - u.i, -(t.j - u.j)); u.shots = (u.shots || 0) + 1; if (hit) u.hits = (u.hits || 0) + 1;
      if (!u.fi) reveal(''); emit({ t: 'skott', u: u.id, m: t.id, hit, crit, dmg, p: q.p, react, c: q.c, ned }); if (hit) hurt(t, dmg, u); noise(u.i, u.j, u.roll === 'skytt' ? 9 : 13); return hit;
    }
    function small(i, j, r, dm, by, big) { // explosion
      if (by && !by.fi) reveal(''); emit({ t: 'small', i, j, r, big }); const l = G.units.filter(u => !u.dead && !u.borta && Math.hypot(u.i - i, u.j - j) <= r + .2);
      for (let b = Math.floor(j - r); b <= j + r; b++) for (let a = Math.floor(i - r); a <= i + r; a++) if (a >= 0 && b >= 0 && a < W && b < H && Math.hypot(a - i, b - j) <= r && (SOFT.includes(kind[b][a]) || big && 'twr'.includes(kind[b][a]))) { cov[b][a] = 0; const k = kind[b][a]; kind[b][a] = '.'; peekC.clear(); emit({ t: 'krossad', i: a, j: b, k }); }
      for (const u of l) { const d = Math.hypot(u.i - i, u.j - j), k = R(dm[0], dm[1]) - (d > r * .6 ? 1 : 0); if (u.fi !== (by ? by.fi : 1) || by === u || true) hurt(u, Math.max(1, k), by, 'sprang'); } noise(i, j, 17); see();
    }

    /* ── Det spelaren kan göra ── */
    const end = u => { u.ap = 0; };
    G.mal = u => u.nere || u.dead || u.am <= 0 || (u.roll === 'skytt' && u.gatt) ? [] : fiend(u).filter(e => e.vis && ser(u, e) && d2(u, e) <= (u.roll === 'skytt' ? 30 : G.sight)); G.chans = chans; G.skydd = skydd; G.bast = bast; G.los = los; G.ser = ser; G.zone = zone;
    G.move = (u, i, j) => { const D = G.reach(u), k = key(i, j), q = D.get(k); if (!q || q.c <= 0) return false; u.ap -= q.c > u.c.mob + .01 ? 2 : 1; u.gatt = true; u.stopp = false; walk(u, trail(D, k)); after(); return true; };
    const TARG = { granat: ['ruta', 7, 1.6], rok: ['ruta', 8, 2], 'spräng': ['ruta', 4, 3], nedhall: ['fi'], kniv: ['nara'], vard: ['var'], stoppa: ['var'], order: ['var'], skjut: ['fi'] }; G.TARG = TARG;
    // Vad kan den här soldaten göra just nu, och varför inte
    G.val = u => {
      const l = [], p = (k, ok, why) => l.push({ k, namn: KAN[k][0], om: KAN[k][1], ok: !!ok && u.ap > 0, why: u.ap > 0 ? why : 'Inga handlingar kvar' }), m = G.mal(u), ner = egna().filter(q => q !== u && q.nere && d2(q, u) < 1.6 && !q.stabil);
      p('skjut', m.length, u.am <= 0 ? 'Magasinet är tomt' : u.roll === 'skytt' && u.gatt ? 'Kan inte skjuta efter att ha gått' : 'Ser ingen'); if (ner.length && u.roll !== 'sjv') p('stoppa', 1, ''); p('bevaka', u.am > 0 && !(u.roll === 'skytt' && u.gatt), u.am > 0 ? 'Behöver stå still' : 'Magasinet är tomt'); if (u.am < u.v.mag) p('ladda', 1, '');
      for (const k of u.c.kan) if (k === 'order') p(k, !(u.vila > 0) && egna().some(q => q !== u && !q.nere), 'Går nästa runda'); else if (k === 'nedhall') p(k, m.length && u.am > 1, u.am > 1 ? 'Ser ingen' : 'För lite ammunition'); else if (k === 'vard') p(k, u.vard > 0 && egna().some(q => d2(q, u) < 1.6 && (q.hp < q.max || q.nere && !q.stabil)), u.vard ? 'Ingen skadad intill' : 'Förbanden är slut'); else if (k === 'rok') p(k, u.rok > 0, 'Röken är slut'); else if (k === 'spräng') p(k, u.bom > 0, 'Laddningen är använd'); else if (k === 'kniv') p(k, fiend(u).some(e => e.vis && d2(e, u) < 1.6), 'Ingen intill');
      if (u.c.granat) p('granat', u.granat > 0, 'Granaterna är slut'); p('skydd', bast(u.i, u.j), 'Inget att huka bakom'); return l;
    };
    G.gor = (u, k, t) => {
      if (G.over || u.ap <= 0) return false; const near = q => q && d2(q, u) < 1.6;
      if (k === 'skjut') { if (!t || !G.mal(u).includes(t)) return false; end(u); skott(u, t); }
      else if (k === 'bevaka') { if (u.am <= 0) return false; u.bev = true; end(u); emit({ t: 'bevakar', u: u.id }); }
      else if (k === 'skydd') { if (!bast(u.i, u.j)) return false; u.hunk = true; end(u); emit({ t: 'hukar', u: u.id }); }
      else if (k === 'ladda') { u.am = u.v.mag; u.ap--; emit({ t: 'laddar', u: u.id }); }
      else if (k === 'granat' || k === 'rok' || k === 'spräng') { const [, r, rad] = TARG[k]; if (!t || Math.hypot(t.i - u.i, t.j - u.j) > r + .3) return false; u[k === 'spräng' ? 'bom' : k]--; end(u); u.face = Math.atan2(t.i - u.i, -(t.j - u.j)); emit({ t: 'kast', u: u.id, i: t.i, j: t.j, k }); if (k === 'rok') { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.hypot(a, b) <= rad + .3) smoke.set(key(t.i + a, t.j + b), 2); emit({ t: 'rok', i: t.i, j: t.j, r: rad }); } else small(t.i, t.j, rad, k === 'granat' ? [3, 4] : [6, 8], u, k !== 'granat'); }
      else if (k === 'nedhall') { if (!t || u.am < 2 || !G.mal(u).includes(t)) return false; u.am -= 1; end(u); t.ned = u; t.bev = false; skott(u, t, false, true); if (!t.dead) emit({ t: 'nedhallen', u: t.id }); }
      else if (k === 'order') { if (!t || t === u || t.fi || t.nere || t.dead) return false; u.ap--; u.vila = 2; t.ap = Math.min(2, t.ap + 1); emit({ t: 'order', u: u.id, m: t.id }); }
      else if (k === 'vard' || k === 'stoppa') { if (!near(t) && t !== u) return false; if (k === 'vard') { if (u.vard <= 0) return false; u.vard--; u.ap--; } else end(u); if (t.nere) { t.stabil = true; emit({ t: 'stabil', u: t.id, by: u.id }); } else { t.hp = Math.min(t.max, t.hp + 4); emit({ t: 'lakt', u: t.id, hp: t.hp, by: u.id }); } }
      else if (k === 'kniv') { if (!near(t) || !t.fi) return false; end(u); u.face = Math.atan2(t.i - u.i, -(t.j - u.j)); const hit = rnd() < .9; emit({ t: 'kniv', u: u.id, m: t.id, hit }); if (hit) hurt(t, 9, u, 'kniv'); else { reveal(`${u.kort} missade.`); wake(t.pod, 1); } }
      else return false; after(); return true;
    };
    function after() { see(); if (!G.over) spotting(); see(); check(); }

    /* ── Vinst och förlust ── */
    const levF = () => G.units.filter(u => u.fi && !u.dead), stand = () => egna().filter(u => !u.nere);
    function check(slut) {
      if (G.over) return; if (!stand().length) return fin(false, 'slagna'); const f = levF();
      if (!f.length && (!def || G.waves >= VAG.length)) return fin(true, 'rensat'); if (!slut) return;
      const inne = stand().some(u => zone(u.i, u.j)), hot = f.some(e => zone(e.i, e.j) || G.units.some(u => !u.fi && !u.dead && !u.nere && zone(u.i, u.j) && d2(u, e) < 4.5));
      if (!def && inne && !hot) return fin(true, 'fortet'); if (def && f.some(e => zone(e.i, e.j)) && !inne) { G.tapp = (G.tapp || 0) + 1; if (G.tapp > 1) return fin(false, 'fortet'); } else G.tapp = 0; if (def && G.round >= 9 && !f.some(e => zone(e.i, e.j))) return fin(true, 'hollut'); if (def && G.round >= 14) return fin(inne, inne ? 'hollut' : 'fortet');
    }
    function fin(win, how) { const l = G.units.filter(u => !u.fi); for (const u of l) if (u.nere && (win || u.stabil)) { u.raddad = true; } G.over = { win, how, rundor: G.round, kvar: l.filter(u => !u.dead && (!u.nere || u.raddad)).length, stupade: l.filter(u => u.dead || u.nere && !u.raddad), sarade: l.filter(u => !u.dead && (u.nere ? u.raddad : u.hp < u.max)), fi: G.units.filter(u => u.fi && u.dead && !u.borta).length }; emit({ t: 'slut', win, how }); }
    G.ge = () => { if (!G.over) fin(false, 'retratt'); };

    /* ── Hur fienden (och provspelaren) tänker ── */
    function think(u) {
      if (u.dead || u.nere || u.borta) return; const e = fiend(u).filter(q => u.fi ? !(G.hidden) : q.vis || q.alert && d2(q, u) < 15); const grab = def ? !u.fi : u.fi, goal = { i: 13, j: 8 };
      if (u.am <= 0) { u.am = u.v.mag; u.ap--; if (u.vis) emit({ t: 'laddar', u: u.id }); }
      // Granat om den når minst två, eller en som sitter bra
      if (u.granat > 0 && u.ap > 0 && rnd() < .7) { let b = null, bs = 1.2; for (const t of e) if (d2(t, u) <= 7 && ser(u, t)) { const h = G.units.filter(q => !q.dead && Math.hypot(q.i - t.i, q.j - t.j) <= 1.8), s = h.reduce((a, q) => a + (q.fi === u.fi ? -2 : q.nere ? 0 : 1), 0) + (skydd(t.i, t.j, u.i, u.j) > 1 ? .5 : 0); if (s > bs) { bs = s; b = t; } } if (b) { G.gor(u, 'granat', { i: b.i, j: b.j }); return; } }
      const max = u.roll === 'skytt' ? 0 : u.ned ? 0 : u.c.mob, D = reach(u, u.ap > 0 ? max : 0); let best = key(u.i, u.j), bs = -1e9, bt = null;
      for (const [k, q] of D) {
        const i = k % W, j = k / W | 0; let s = -q.c * .05, hot = 0, bp = 0, tt = null; for (const t of e) { const d = Math.hypot(t.i - i, t.j - j), v = los(i, j, t.i, t.j); if (v) { const c = chans(u, t, i, j), val = c.p / 100 * (1 + (c.c ? 0 : .5)) * (t.hp <= u.v.dmg[0] ? 1.5 : 1); if (val > bp) { bp = val; tt = t; } const m = skydd(i, j, t.i, t.j); hot += [1, .55, .28][m] * clamp(1.4 - d / 14, .2, 1); } }
        s += bp * 3 - hot * (u.fi ? 1.15 : 1.5) * (u.hp < u.max * .5 ? 1.5 : 1); if (!tt) { const t = e.slice().sort((a, b) => d2(a, u) - d2(b, u))[0], g2 = grab || !t ? goal : t; s -= Math.hypot(g2.i - i, g2.j - j) * (grab ? .16 : .11); s += bast(i, j) * .3; } else if (!grab) s -= Math.hypot(goal.i - i, goal.j - j) * .05; else s -= Math.max(0, Math.hypot(goal.i - i, goal.j - j) - 9) * .06; if (u.roll === 'fks' && !def && u.fi) s -= q.c * .5; s += rnd() * .25; if (s > bs) { bs = s; best = k; bt = tt; }
      }
      if (best !== key(u.i, u.j)) { u.ap--; u.gatt = true; if (!walk(u, trail(D, best))) return; }
      if (u.ap <= 0 || G.over || u.dead || u.nere) return; const T2 = fiend(u).filter(t => (u.fi ? !G.hidden : t.vis) && ser(u, t)).map(t => ({ t, c: chans(u, t) })).sort((a, b) => b.c.p * (b.t.hp < 4 ? 1.3 : 1) - a.c.p * (a.t.hp < 4 ? 1.3 : 1)), q = T2[0];
      if (q && u.c.kan.includes('nedhall') && u.am > 1 && q.c.p < 45 && rnd() < .55) { u.am -= 1; u.ap = 0; q.t.ned = u; q.t.bev = false; skott(u, q.t, false, true); if (!q.t.dead) emit({ t: 'nedhallen', u: q.t.id }); return; }
      if (q && q.c.p >= 22) { u.ap = 0; skott(u, q.t); return; } if (u.hp < 3 && bast(u.i, u.j) && q) { u.hunk = true; u.ap = 0; if (u.vis || !u.fi) emit({ t: 'hukar', u: u.id }); return; }
      if (!q && u.ap > 0 && (!e.length || d2(e.slice().sort((a, b) => d2(a, u) - d2(b, u))[0], u) > 11) && (!grab || !zone(u.i, u.j))) { const D2 = reach(u, u.c.mob), t = grab || !e.length ? goal : e.slice().sort((a, b) => d2(a, u) - d2(b, u))[0]; let b = null, s0 = 1e9; for (const [k] of D2) { const i = k % W, j = k / W | 0, s = Math.hypot(t.i - i, t.j - j) - bast(i, j) * .8; if (s < s0) { s0 = s; b = k; } } if (b != null && b !== key(u.i, u.j)) { u.ap = 0; walk(u, trail(D2, b)); return; } }
      if (u.am > 0) { u.bev = true; u.ap = 0; if (u.vis || !u.fi) emit({ t: 'bevakar', u: u.id }); }
    } G.think = think;
    function patrol(p) { const l = G.units.filter(u => u.pod === p && !u.dead && !u.alert); if (!l.length || !p.walk) return; p.k = (p.k + 1) % p.walk.length; const [i, j] = p.walk[p.k]; l.forEach((u, n) => { const D = reach(u, 4); let b = null, s0 = 1e9; for (const [k] of D) { const s = Math.hypot(i + n * 1.6 - k % W, j + n - (k / W | 0)); if (s < s0) { s0 = s; b = k; } } if (b != null && b !== key(u.i, u.j)) walk(u, trail(D, b)); }); }
    G.endTurn = () => {
      if (G.over) return; for (const u of egna()) { u.gatt = false; } G.turn = 'de'; emit({ t: 'tur', vem: 'de' });
      for (const u of G.units) if (u.fi) { u.ap = 2; u.bev = false; u.hunk = false; }
      const pods = new Set(G.units.filter(u => u.fi && !u.dead && !u.alert && u.pod).map(u => u.pod)); for (const p of pods) { patrol(p); if (!G.over) spotting(); }
      for (const u of G.units.slice()) if (u.fi && u.alert && !u.dead && !G.over) { think(u); see(); }
      if (G.over) return; for (const u of G.units) if (!u.fi && u.nere && !u.stabil && !u.dead) { u.nere--; if (u.nere <= 0) { u.dead = true; emit({ t: 'dod', u: u.id, how: 'blod' }); check(); } else emit({ t: 'bloder', u: u.id, n: u.nere }); } if (G.over) return;
      check(true); if (G.over) return; for (const [k, v] of smoke) if (v <= 1) smoke.delete(k); else smoke.set(k, v - 1); emit({ t: 'rokkvar' }); for (const u of G.units) if (u.fi) u.ned = null;
      G.round++; if (G.round >= G.next) wave(); for (const u of egna()) { u.ap = u.nere ? 0 : 2; u.bev = false; u.hunk = false; u.gatt = false; if (u.vila) u.vila--; } G.turn = 'vi'; emit({ t: 'tur', vem: 'vi', round: G.round });
    };
    // Nedhållna skyttar släpper när deras egen tur är slut
    const e0 = G.endTurn; G.endTurn = () => { const l = egna().filter(u => u.ned); e0(); for (const u of l) if (u.ned && (u.ned.dead || true)) u.ned = u.ned && u.ned.dead ? null : u.ned; };
    // Kvar till förstärkningen
    G.eta = () => G.next < 90 ? G.next - G.round : 0; if (def) { wave(); G.next = 3; for (const u of G.units) if (u.fi) u.vis = false; } see(); return G;
  }
  return { W, H, T, MAP, X, Z, I, J, at, zone, ground, snabb, island, skerries, hT, KAN, ROLL, VAPEN, GRUPP, createRaid };
})();
