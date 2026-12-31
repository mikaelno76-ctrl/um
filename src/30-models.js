/* ───────────────────────── MODELLER ─────────────────────────
   Alla fartyg byggs av kod. Föröver är alltid −Z, vattenlinjen y = 0
   (för ubåten är y = 0 skrovets mittlinje). */
const MODELS = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  // Samlar många former i en enda geometri med färg per hörn
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
    add(g, color, m) {
      g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m);
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new T.Color(color), own = g.attributes.color;
      for (let i = 0; i < p.count; i++) {
        this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i));
        this.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); own ? this.c.push(own.getX(i), own.getY(i), own.getZ(i)) : this.c.push(c.r, c.g, c.b);
      }
      return this;
    }
    box(w, h, l, x, y, z, color, tx = 1, tz = 1, rx = 0, ry = 0, rz = 0) {   // avsmalnande låda, y = underkant
      const g = new T.BoxGeometry(w, h, l), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tx); p.setZ(i, p.getZ(i) * tz); }
      g.computeVertexNormals(); g.translate(0, h / 2, 0);
      return this.add(g, color, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1)));
    }
    cyl(r0, r1, h, x, y, z, color, rx = 0, rz = 0, seg = 14) {
      const g = new T.CylinderGeometry(r1, r0, h, seg); g.translate(0, h / 2, 0);
      return this.add(g, color, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), V(1, 1, 1)));
    }
    geo() {
      const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n);
      g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2)); return g;
    }
  }
  // Yta mellan tvärsnitt: rings[i] är en lista punkter
  function loft(rings, closed, col, want) {
    const p = [], u = [], c = [], idx = [], m = rings[0].length, k = new T.Color();
    rings.forEach((r, i) => r.forEach((q, j) => { p.push(q.x, q.y, q.z); u.push(i / (rings.length - 1), j / (m - 1)); if (col) { k.set(col(q, i / (rings.length - 1), j / (m - 1))); c.push(k.r, k.g, k.b); } }));
    const mm = closed ? m : m - 1;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < mm; j++) { const a = i * m + j, b = i * m + (j + 1) % m, d = a + m, e = b + m; idx.push(a, b, d, b, e, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    if (col) g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
    // Se till att ytan vänder utsidan utåt (eller mot riktningen want)
    let s = 0; const nn = g.attributes.normal; rings.forEach((r, i) => { let cx = 0, cy = 0, cz = 0; r.forEach(q => { cx += q.x / m; cy += q.y / m; cz += q.z / m; }); r.forEach((q, j) => { const a = i * m + j; s += want ? nn.getX(a) * want[0] + nn.getY(a) * want[1] + nn.getZ(a) * want[2] : nn.getX(a) * (q.x - cx) + nn.getY(a) * (q.y - cy) + nn.getZ(a) * (q.z - cz); }); });
    if (s < 0) flipWind(g); return g;
  }
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // Propeller med skeva blad
  function prop(r, blades, color) {
    const k = new Kit(); k.cyl(r * .2, r * .13, r * .55, 0, 0, 0, color, Math.PI / 2);
    for (let b = 0; b < blades; b++) {
      const rings = []; for (let i = 0; i <= 7; i++) {
        const t = i / 7, rr = r * (.14 + .86 * t), sk = t * t * 1.05 + b * 6.2832 / blades, w = r * .34 * Math.sin(Math.PI * (.18 + .8 * t)) + .01, pit = 1.05 - t * .5, ring = [];
        for (let j = 0; j <= 4; j++) { const s = (j / 4 - .5) * w, a = sk + s * Math.cos(pit) / rr; ring.push(V(Math.cos(a) * rr, Math.sin(a) * rr, s * Math.sin(pit) + r * .1 + t * t * r * .1)); }
        rings.push(ring);
      }
      k.add(loft(rings), color);
    }
    return k.geo();
  }

  /* ── Gotlandsklassen: droppformat skrov, torn med dykroder, X-roder ── */
  function submarine() {
    const L = 60.4, Rr = 3.1, dark = '#2b3436', rings = [], N = 64, M = 40;
    for (let i = 0; i <= N; i++) {
      let t = i / N; t = t < .16 ? t * t / .16 * .5 + t * .5 : t; const z = -L / 2 + t * L;
      let r = t < .15 ? Math.sqrt(Math.max(0, 1 - ((.15 - t) / .15) ** 2.3)) : t > .66 ? 1 - .86 * Math.pow((t - .66) / .34, 1.75) : 1; r = Math.max(.012, r * Rr);
      const casing = smooth(.05, .16, t) * (1 - smooth(.74, .92, t)), ring = [];
      for (let j = 0; j < M; j++) {
        const a = j / M * Math.PI * 2; let x = Math.sin(a) * r, y = Math.cos(a) * r; const up = Math.max(0, Math.cos(a));
        y += casing * .72 * Math.pow(up, 2.2); if (up > .8) y = Math.min(y, r + casing * .62); x *= 1 + casing * .05 * up;
        ring.push(V(x, y, z));
      }
      rings.push(ring);
    }
    const hull = loft(rings, true); { const uv = hull.attributes.uv, p = hull.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getZ(i) / L + .5) * 6, Math.atan2(p.getX(i), p.getY(i)) / 6.2832 * 2 + .5); }
    // Tornet: vingprofil som smalnar av uppåt
    const foil = (y, k, len, z0, w) => { const r = []; for (let j = 0; j < 28; j++) { const a = j / 28 * 6.2832, c = Math.cos(a), s = Math.sin(a), u = (1 - c) / 2; r.push(V(Math.sign(s) * w * k * Math.pow(Math.abs(s), .8) * (1.18 - .75 * u * u), y, z0 + u * len)); } return r; };
    const sr = []; for (let i = 0; i <= 10; i++) { const t = i / 10, k = t > .8 ? Math.sqrt(1 - ((t - .8) / .2) ** 2 * .9) : 1; sr.push(foil(2.7 + t * 5.3, k * (1 - t * .1), 10.6 - t * .9, -12.2 + t * .45, 1.25)); }
    sr.push(foil(8.02, .05, 8.6, -11, 1)); const sail = loft(sr, true);
    const k = new Kit(); k.add(sail, dark);
    { const g = new T.CylinderGeometry(1.7, 2.6, .7, 28); g.scale(.55, 1, 2.6); k.add(g, dark, new T.Matrix4().makeTranslation(0, 3.25, -7)); }
    // Dykroder på tornet
    const fin = (span, c0, c1, th, sweep) => { const r = []; for (let i = 0; i <= 6; i++) { const t = i / 6, c = c0 + (c1 - c0) * t, h = th * (1 - .55 * t) * (i === 6 ? .3 : 1), ring = []; for (let j = 0; j < 14; j++) { const a = j / 14 * 6.2832, u = (1 - Math.cos(a)) / 2; ring.push(V(t * span, Math.sin(a) * h * (1 - .7 * u), sweep * t + u * c)); } r.push(ring); } const g = loft(r, true); g.scale(1, 1, 1); return g; };
    const place = (g, x, y, z, rz, flip) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)), V(flip ? -1 : 1, 1, 1));
    const finK = new Kit();
    for (const f of [0, 1]) { const g = fin(4.1, 2.4, 1.7, .2, .5); if (f) { g.scale(-1, 1, 1); flipWind(g); } finK.add(g, dark, place(g, f ? -1.05 : 1.05, 5.7, -9.4, 0)); }
    // X-rodret
    for (let i = 0; i < 4; i++) { const g = fin(3.7, 3.4, 2.2, .24, .9); finK.add(g, dark, place(g, Math.cos(.785 + i * 1.5708) * .8, Math.sin(.785 + i * 1.5708) * .8, 21.6, .785 + i * 1.5708)); }
    // Detaljer: luckor, pollare, däckslinje, flankantenn
    const line = '#1d2526';
    for (const z of [-21, -3.2, 6.5, 14]) k.cyl(.52, .52, .06, 0, 3.72 - (z > 10 ? .28 : 0), z, line, 0, 0, 20);
    for (const s of [-1, 1]) { k.box(.1, .34, 19, s * 3.05, -.3, -1, '#242e30'); for (const z of [-19, -1, 11]) k.box(.16, .14, .5, s * 1.25, 3.5, z, line); for (let i = 0; i < 16; i++) k.box(.03, .16, .55, s * 1.72, 3.12, -20 + i * 2.1, '#141a1b'); }
    // Master: periskop och snorkel
    const mast = new Kit(); mast.cyl(.16, .16, 7.6, 0, 0, 0, '#6d7779', 0, 0, 10); mast.box(.42, .75, .42, 0, 7.4, 0, '#39434a', .8, .8); mast.cyl(.13, .13, .1, 0, 7.8, -.2, '#a9d8e6', Math.PI / 2, 0, 12);
    return { hull, parts: k.geo(), fins: finK.geo(), prop: prop(1.9, 7, '#8d7443'), mast: mast.geo(), L };
  }
  function flipWind(g) { const i = g.index.array; for (let a = 0; a < i.length; a += 3) { const t = i[a]; i[a] = i[a + 1]; i[a + 1] = t; } g.computeVertexNormals(); }

  /* ── Ytfartyg ── */
  function shipHull(k, o, cTop, cDeck) {
    const { len: L, beam: B, draft: D } = o, F = o.free, rings = [], S = 34, half = 11;
    const deckAt = t => F * (1 + o.sheer * Math.pow(1 - Math.min(1, t / .45), 2));
    for (let i = 0; i <= S; i++) {
      const t = i / S, wl = Math.min(1, Math.pow(t / o.fine, .72)) * (1 - o.stern * smooth(.7, 1, t)), dk = Math.min(1, Math.pow((t + .035) / (o.fine * .78), .55)) * (1 - o.stern * .6 * smooth(.75, 1, t));
      const keel = D * smooth(-.02, .1, t) * (1 - .82 * smooth(.72, 1, t)), ring = [], dy = deckAt(t);
      const pts = [[dk, dy], [lerp(wl, dk, .75), dy * .68], [lerp(wl, dk, .4), dy * .34], [lerp(wl, dk, .1), .55], [wl, .02], [wl * .985, -.02], [wl * .95, -keel * .45], [wl * .78, -keel * .82], [wl * .42, -keel * .98], [.02, -keel]];
      const rake = y => y > 0 ? -o.rake * (y / F) * (1 - smooth(0, .16, t)) : 0, z = q => -L / 2 + t * L + rake(q);
      for (const [x, y] of pts) ring.push(V(-x * B / 2, y, z(y))); for (let j = pts.length - 1; j >= 0; j--) ring.push(V(pts[j][0] * B / 2, pts[j][1], z(pts[j][1])));
      rings.push(ring);
    }
    const col = q => q.y > .5 ? cTop : q.y > 0 ? '#15191b' : '#5b2720';
    k.add(loft(rings, false, col), cTop);
    // Däck och akterspegel
    const dr = rings.map(r => [r[0].clone(), r[r.length - 1].clone()].map(v => { v.y -= .25; return v; })); k.add(loft(dr, false, null, [0, 1, 0]), cDeck);
    const st = rings[S], m = st.length, sg = [st.slice(0, m / 2), st.slice(m / 2).reverse()]; k.add(loft(sg, false, col, [0, 0, 1]), cTop);
    return { deckAt };
  }
  const rig = (k, o, n, x) => { for (let i = 0; i < n; i++) { const s = n === 1 ? 0 : i ? 1 : -1; k.cyl(.22, .22, 15, s * x, -o.draft * .72, o.len * .31, '#4a3a30', Math.PI / 2 + .05); k.box(.34, 2.6, 2.4, s * x, -o.draft * .98, o.len * .455, '#5b2720', 1, .8); } for (const s of [-1, 1]) k.box(.12, .7, o.len * .3, s * o.beam * .4, -o.draft * .78, 0, '#4d211b', 1, 1, 0, 0, s * .6); };
  const windows = (k, w, y, z, n, dz = 0) => { for (let i = 0; i < n; i++) k.box(w / n * .72, .75, .08, (i - (n - 1) / 2) * w / n, y, z + dz, '#0c1418'); };

  function frigate() {
    const o = { len: 118, beam: 14, draft: 5, free: 6.2, sheer: .45, fine: .42, stern: .22, rake: 7 }, g = '#6b7779', g2 = '#7d898b', d = '#4a5355', k = new Kit(), h = shipHull(k, o, g, d); rig(k, o, 2, 3.4);
    k.box(12.6, 3.4, 50, 0, 6, -6, g2, .9, .98); k.box(11, 3.2, 15, 0, 9.3, -22, g2, .84, .88); k.box(9.6, 3, 10, 0, 12.4, -22, g, .82, .84); windows(k, 8.6, 13.4, -26.7, 9);
    k.box(5.4, 13, 6.4, 0, 12.2, -14, g2, .32, .34); k.box(4.6, .3, 1.2, 0, 19, -14, d); k.box(6.8, .26, .7, 0, 22, -14, d); k.cyl(.14, .06, 9, 0, 25, -14, d);
    { const s = new T.SphereGeometry(1.7, 18, 12); k.add(s, '#c3ccca', new T.Matrix4().makeTranslation(0, 16.8, -19.5)); }
    k.box(7, 5.6, 9, 0, 9.2, 4, g, .7, .74); for (const s of [-1, 1]) k.box(1.4, 1.3, 4, s * 1.5, 14.6, 4, '#1c2122'); k.box(4.4, 8, 4.4, 0, 9.2, 13.5, g2, .4, .4);
    k.box(11.6, 6.2, 14, 0, 9.3 - 3.3, 26, g2, .94, .98); k.box(8.4, 4.4, .2, 0, 6.6, 33.1, '#2b3335');
    k.box(13, .16, 24, 0, 6.05, 46, '#333c3e'); k.box(.3, .05, 18, 0, 6.24, 46, '#cfd6d2'); { const r = new T.RingGeometry(3.6, 3.95, 32); r.rotateX(-Math.PI / 2); k.add(r, '#cfd6d2', new T.Matrix4().makeTranslation(0, 6.26, 45)); }
    k.box(3.8, 2.2, 5, 0, h.deckAt(.16) - .2, -41, g2, .72, .6); k.cyl(.17, .13, 7, 0, h.deckAt(.16) + 1.2, -43, '#2c3334', -Math.PI / 2 + .12);
    for (const s of [-1, 1]) { k.box(1.8, 1.6, 1.6, s * 2.6, 9.4, -31, d); for (let i = 0; i < 6; i++) k.cyl(.17, .17, 2, s * 2.6 + (i % 3 - 1) * .5, 10.6 + (i / 3 | 0) * .5, -31, '#23292a', -Math.PI / 2 + .5, 0, 8); k.box(1.5, 1.5, 6, s * 4.4, 9.4, 18, d); k.cyl(.5, .5, 5.4, s * 5.2, 9.8, 2, g2, -Math.PI / 2 + .25); }
    k.box(6, .5, 9, 0, 9.4, -34.5 + 1.2, d); return { geo: k.geo(), radar: [0, 25.4, -14, 5.2], lights: [[0, 27, -14, '#fff6d8'], [-6, 10, -22, '#ff3020'], [6, 10, -22, '#30ff70'], [0, 7.5, 58, '#fff6d8']], bridge: [0, 13.8, -26.9, 8], top: 33 };
  }
  function corvette() {
    const o = { len: 72, beam: 10.5, draft: 3.4, free: 4.6, sheer: .55, fine: .45, stern: .16, rake: 5 }, g = '#626e6f', g2 = '#75817f', d = '#434c4d', k = new Kit(), h = shipHull(k, o, g, d); rig(k, o, 2, 2.6);
    k.box(9.2, 2.8, 32, 0, 4.4, -2, g2, .88, .97); k.box(7.8, 2.8, 9.5, 0, 7.1, -11, g2, .84, .84); windows(k, 6.6, 8.4, -15.3, 7);
    k.box(3.4, 9, 4, 0, 9.6, -7, g2, .35, .35); k.box(5, .22, .6, 0, 16, -7, d); k.cyl(.1, .05, 6, 0, 18, -7, d); { const s = new T.SphereGeometry(1.15, 16, 10); k.add(s, '#bcc6c3', new T.Matrix4().makeTranslation(0, 11.4, -11.4)); }
    k.box(4.6, 3.6, 6, 0, 7, 6, g, .7, .72); for (const s of [-1, 1]) { k.box(1.1, 1, 3, s * 1.1, 10.4, 6, '#1c2122'); for (let i = 0; i < 2; i++) k.cyl(.45, .45, 6, s * (3.2 + i * .1), 7.4 + i * 1, 1 + i, g2, -Math.PI / 2 + .3); }
    k.box(2.8, 1.8, 3.6, 0, h.deckAt(.16) - .2, -25, g2, .7, .6); k.cyl(.13, .1, 5, 0, h.deckAt(.16) + .9, -26.4, '#2c3334', -Math.PI / 2 + .1);
    for (const s of [-1, 1]) { k.box(1.4, 1.3, 1.3, s * 1.9, 7.1, -18, d); for (let i = 0; i < 6; i++) k.cyl(.14, .14, 1.7, s * 1.9 + (i % 3 - 1) * .4, 8.1 + (i / 3 | 0) * .4, -18, '#23292a', -Math.PI / 2 + .5, 0, 8); }
    k.box(3.4, 2.4, 4, 0, 4.4, 20, g2, .7, .7); k.cyl(.1, .08, 3, 0, 6, 22, '#2c3334', Math.PI / 2 - .2); return { geo: k.geo(), radar: [0, 18.4, -7, 3.6], lights: [[0, 20, -7, '#fff6d8'], [-4.6, 7.6, -11, '#ff3020'], [4.6, 7.6, -11, '#30ff70']], bridge: [0, 8.8, -15.4, 6], top: 24 };
  }
  function landing(old) {
    const o = { len: 112, beam: 15, draft: 4.2, free: 7.6, sheer: .32, fine: .2, stern: .1, rake: 5 }, g = old ? '#5a3b28' : '#66716f', g2 = old ? '#6a4630' : '#7a8582', d = old ? '#3e2c20' : '#465052', k = new Kit(), h = shipHull(k, o, g, d); rig(k, o, 2, 4);
    if (!old) for (const s of [-1, 1]) k.box(.14, 6.4, 7, s * 2.6, 1.4, -56.5, '#3c4547', 1, 1, -.42, s * .5);
    k.box(13.4, 3.6, 34, 0, 7.3, 32, g2, .94, .97); k.box(12, 3.2, 24, 0, 10.8, 31, g2, .93, .94); k.box(10.6, 3, 11, 0, 13.9, 25, g, .86, .84); windows(k, 9.4, 15.2, 19.8, 9);
    k.box(3.2, 8, 3.4, 0, 16.8, 27, g2, .4, .4); k.cyl(.12, .06, 7, 0, 23.6, 27, d); k.box(4.6, .22, .6, 0, 22, 27, d); k.box(6, 5.2, 7, 0, 13.8, 38, g, .74, .72); for (const s of [-1, 1]) k.box(1.2, 1, 3.4, s * 1.4, 18.8, 38, '#1a1f20');
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { k.box(1.7, 1.4, 6.6, s * 7, 11.6, 27 + i * 8, old ? d : '#a1482d', .7, .92); k.box(.2, 2.4, .3, s * 6.4, 10.6, 25 + i * 8, d); }
    for (const z of [-30, 2]) { k.cyl(.5, .4, 8, z < 0 ? -5.4 : 5.4, 7, z, g2); k.box(.6, .6, 17, z < 0 ? -5.4 : 5.4, 14, z - 7, g2, 1, 1, .16); }
    if (!old) for (let i = 0; i < 9; i++) { const z = -36 + i * 5.6, x = i % 2 ? 2.6 : -2.6; k.box(2.7, 1.5, 5, x, 7.6, z, i % 3 ? '#4a5238' : '#3f4633', .95, .92); k.box(2.3, 1, 2.6, x, 9.1, z + .8, '#525a40', .8, .8); k.cyl(.08, .07, 3, x, 9.5, z - .8, '#2b301f', -Math.PI / 2 + .06, 0, 6); }
    k.box(2.6, 1.8, 3.2, 0, h.deckAt(.1) - .1, -45, g2, .7, .65); for (const s of [-1, 1]) k.cyl(.09, .07, 3.4, s * .4, h.deckAt(.1) + .9, -46, '#2c3334', -Math.PI / 2 + .2);
    return { geo: k.geo(), radar: [0, 23.8, 27, 4.2], lights: [[0, 30, 27, '#fff6d8'], [-7, 13, 24, '#ff3020'], [7, 13, 24, '#30ff70']], bridge: [0, 15.6, 19.7, 8.6], top: 30 };
  }
  function helicopter() {
    const k = new Kit(), g = '#6c7876', body = new T.SphereGeometry(1, 20, 14); body.scale(1.35, 1.6, 4.4); k.add(body, g, new T.Matrix4().makeTranslation(0, 0, -1));
    k.cyl(.75, .22, 8.4, 0, .4, 2, g, Math.PI / 2 - .04); k.box(.18, 2.8, 1.5, 0, .5, 10, g, 1, .6, -.3); k.box(3, .12, .9, 0, .7, 9.4, g); k.box(1.6, 1, 3.4, 0, 1.2, -.6, '#59645f', .7, .7); k.cyl(.2, .2, 1.1, 0, 2, -.6, '#2b3133');
    k.box(1.9, .9, 1.4, 0, .1, -4.4, '#0d1519', .7, .5); for (const s of [-1, 1]) { k.cyl(.09, .09, 1.1, s * 1.1, -2.2, -2, '#2b3133'); k.cyl(.3, .3, .24, s * 1.1, -2.2, -2, '#15191b', 0, Math.PI / 2); }
    const r = new Kit(); for (let i = 0; i < 4; i++) { const b = new T.BoxGeometry(.42, .05, 8.4); b.translate(0, 0, -4.4); b.rotateY(i * Math.PI / 2); r.add(b, '#22282a'); } return { body: k.geo(), rotor: r.geo() };
  }
  function torpedo(own) {
    const k = new Kit(), c = own ? '#2f4a3a' : '#3a3f45', n = own ? '#e8b72c' : '#b3382a';
    k.cyl(.5, .5, 7, 0, 0, 3.4, c, -Math.PI / 2, 0, 18); { const s = new T.SphereGeometry(.5, 18, 12); s.scale(1, 1, 1.5); k.add(s, n, new T.Matrix4().makeTranslation(0, 0, -3.6)); } k.cyl(.505, .505, .6, 0, 0, -2.2, n, -Math.PI / 2, 0, 18); k.cyl(.5, .18, 1.6, 0, 0, 3.4, c, Math.PI / 2, 0, 18);
    for (const a of [0, 1]) k.box(a ? 1.9 : .06, a ? .06 : 1.9, .7, 0, a ? -.03 : -.95, 4.2, c); return k.geo();
  }
  function rock(seed) {
    const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = SEA.noise(x * 1.7 + seed * 9 + z * .8, y * 1.7 + z * 1.3 + 40) * .8 + SEA.noise(x * 4 + seed, z * 4 + y * 3 + 9) * .25; const s = .55 + n * .62; p.setXYZ(i, x * s * 1.2, Math.max(-.35, y * s * .8), z * s); } g.computeVertexNormals(); return g;
  }
  /* ── Bana två: Visbyklassen, Stridsbåt 90, fortet och skogen ── */
  // Slät yta mellan hörn, med hårda kanter som på ett smygfartyg
  function facets(k, rings, color, cap = true) { const g = [], c = Array.isArray(color) ? color : [color]; const quad = (a, b, d, e, i) => { const p = new T.BufferGeometry(); p.setAttribute('position', new T.Float32BufferAttribute([a, b, d, b, e, d].flatMap(v => [v.x, v.y, v.z]), 3)); p.computeVertexNormals(); k.add(p, c[i % c.length]); }; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < rings[i].length - 1; j++) quad(rings[i][j], rings[i][j + 1], rings[i + 1][j], rings[i + 1][j + 1], i * 3 + j); return g; }
  function block(k, base, top, y0, y1, color) { // base/top: [halvbredd fram, halvbredd bak, z fram, z bak]
    const r = (q, y) => [V(-q[0], y, q[2]), V(q[0], y, q[2]), V(q[1], y, q[3]), V(-q[1], y, q[3]), V(-q[0], y, q[2])], a = r(base, y0), b = r(top, y1), tri = (p, q, s, c) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([p, q, s].flatMap(v => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); k.add(g, c); };
    const c = Array.isArray(color) ? color : [color]; for (let i = 0; i < 4; i++) { tri(a[i], b[i], a[i + 1], c[i % c.length]); tri(a[i + 1], b[i], b[i + 1], c[i % c.length]); } tri(b[0], b[3], b[1], c[0]); tri(b[1], b[3], b[2], c[0]);
  }
  function visby() {
    const k = new Kit(), L = 73, B = 5.2, g = ['#59645f', '#4c5753', '#626d66'], hull = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, z = -L / 2 + t * L, w = Math.min(1, Math.pow(t / .5, .7)), s = t > .8 ? 1 - (t - .8) * .5 : 1, bow = Math.max(0, 1 - t / .3), kn = B * w * s, y = 4.6 + bow * 1.6, rk = -bow * 3.4; const half = [[.02, -2.4 * Math.min(1, t * 8 + .15) * (t > .75 ? 1 - (t - .75) * 2.6 : 1)], [kn * .84, 0], [kn, 1.9 + bow * .8], [kn * .7 + .05, y]]; const pts = [...half.slice().reverse().map(([x, q]) => V(-x, q, z + (q > 0 ? rk * q / y : 0))), ...half.map(([x, q]) => V(x, q, z + (q > 0 ? rk * q / y : 0)))]; hull.push(pts); }
    const raw = new Kit(); facets(raw, hull, g); { const c = raw.c, p = raw.p; for (let i = 0; i < p.length; i += 9) { const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3; if (y < -.05) { const q = new T.Color(y < -.9 ? '#4c2521' : '#15191a'); for (let j = 0; j < 9; j += 3) { c[i + j] = q.r; c[i + j + 1] = q.g; c[i + j + 2] = q.b; } } } } { const a = raw.geo(), n = a.attributes.normal, p = a.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) + p.getX(i + 1) + p.getX(i + 2); if (x * n.getX(i) < 0) { for (const at of [p, n]) { const t = [at.getX(i), at.getY(i), at.getZ(i)]; at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)); at.setXYZ(i + 1, ...t); } for (let j = 0; j < 3; j++) n.setXYZ(i + j, -n.getX(i + j), -n.getY(i + j), -n.getZ(i + j)); } } k.add(a, g[0]); }
    { const d = hull.map(r => [r[0].clone(), r[r.length - 1].clone()]); const dg = loft(d, false, null, [0, 1, 0]); k.add(dg, '#414b48'); const s = hull[12]; block(k, [s[3].x, s[3].x, L / 2 - .1, L / 2], [Math.abs(s[0].x), Math.abs(s[0].x), L / 2 - .1, L / 2], 0, 4.6, g[1]); }
    block(k, [3.1, 3.5, -13, 14], [1.9, 2.2, -8.6, 11], 4.55, 9.6, g); block(k, [1.95, 1.9, -7.8, 1.5], [1.15, 1.1, -5.4, -.6], 9.6, 12.6, g); block(k, [1.1, 1.05, -5, -1.2], [.28, .28, -3.3, -2.4], 12.6, 21, [g[2], g[1]]); k.cyl(.07, .03, 5, 0, 21, -2.8, '#4c5753', 0, 0, 6);
    for (let i = 0; i < 7; i++) k.box(.46, .55, .06, (i - 3) * .56, 10.9, -6.95, '#0b1316', 1, 1, -.62); block(k, [1.5, 1.7, -25.6, -20.4], [.55, .8, -24, -21.2], 5, 7.4, [g[2], g[0]]); k.cyl(.16, .12, 4.6, 0, 6.3, -24.4, '#2d3535', -Math.PI / 2 + .1, 0, 8);
    k.box(7, .08, 17, 0, 4.62, 26, '#353e3d'); k.box(.22, .05, 12, 0, 4.72, 26, '#c9d2cc'); for (const s of [-1, 1]) { k.box(.5, .5, 3, s * 1.6, -2.2, 33, '#4c2521'); k.box(.09, 1, 12, s * 3.2, 4.6, 24, '#424c49', 1, 1, 0, 0, s * .3); }
    k.box(2.6, .9, .1, 0, 3, 36.55, '#2c3432'); return { geo: k.geo(), top: 26, lights: [[0, 21.5, -2.8, '#fff6d8']], bridge: [0, 11, -7.2, 3.6] };
  }
  function strb90() {
    const k = new Kit(), L = 15.9, g = ['#46523f', '#3a4536', '#525c47'], rings = []; for (let i = 0; i <= 10; i++) { const t = i / 10, z = -L / 2 + t * L, w = 1.9 * Math.min(1, Math.pow(t / .45 + .02, .75)), bow = Math.max(0, 1 - t / .4); const half = [[.02, -.9 + bow * .75], [w * .86, .05 + bow * .35], [w, 1.35 + bow * .3]]; rings.push([...half.slice().reverse().map(([x, y]) => V(-x, y, z - bow * y * .5)), ...half.map(([x, y]) => V(x, y, z - bow * y * .5))]); }
    k.add(loft(rings, false, null), g[0]); k.add(loft(rings.map(r => [r[0].clone(), r[5].clone()]), false, null, [0, 1, 0]), g[1]); const s = rings[10]; k.box(3.5, 1.3, .1, 0, .05, L / 2 - .05, g[1]);
    block(k, [1.35, 1.6, -3.6, 4.6], [1.1, 1.35, -2.1, 4.3], 1.35, 3, g); block(k, [1.1, 1.3, -1.8, 1.8], [.85, 1.05, -1, 1.5], 3, 4.1, g); for (let i = 0; i < 4; i++) k.box(.46, .5, .06, (i - 1.5) * .54, 3.3, -1.55, '#0c1416', 1, 1, -.6); k.cyl(.08, .05, 3.4, 0, 4.1, 1.6, '#2c332c', 0, 0, 6); k.box(.9, .26, .12, 0, 5.9, 1.6, '#59624f'); k.cyl(.07, .05, 1.5, .6, 4.3, -.4, '#202620', -Math.PI / 2, 0, 6); k.box(.4, .4, .4, .6, 4.1, -.2, '#2c332c');
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) k.box(.42, .75, .4, x * .95, 1.4, 5.3 + i * .62, i % 2 ? '#3b4531' : '#4a5140', .8, .8); return { geo: k.geo() };
  }
  function fortress() {
    const k = new Kit(), c = '#7c7d74', d = '#5e6059'; const dome = new T.SphereGeometry(1, 22, 9, 0, 6.2832, 0, 1.45); dome.scale(8.5, 3.6, 8.5); k.add(dome, c, new T.Matrix4().makeTranslation(0, 0, 0)); k.cyl(4.4, 3.6, 2.2, 0, 3, 0, d, 0, 0, 18); const t = new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.5); t.scale(3.7, 1.5, 3.7); k.add(t, '#69705f', new T.Matrix4().makeTranslation(0, 5, 0)); k.cyl(.3, .22, 11, 0, 5.4, -2, '#3a413b', -Math.PI / 2 + .12, 0, 10);
    k.box(16, 3.2, 7, -17, -.6, 9, c, .92, .8); k.box(5, .6, .3, -17, 1.2, 5.5, '#14191a'); k.box(9, 2.6, 6, 15, -.4, 11, c, .9, .8); k.box(3, .5, .3, 15, 1, 7.9, '#14191a'); k.cyl(.35, .3, 17, -8, 0, 13, '#6a6f68', 0, 0, 8); k.box(2.4, .16, 1.2, -8, 15, 13, '#565b55'); for (let i = 0; i < 9; i++) k.box(1.8, .75, .9, -9 + i * 2, 0, -9.4 + Math.abs(i - 4) * .5, '#7b7459', .9, .8, 0, (i - 4) * -.1); return k.geo();
  }
  function tree(kind) { const k = new Kit(), d = kind ? ['#2f4a33', '#37553a', '#3d5c3e'] : ['#1f3a2a', '#26442f', '#2b4a33']; k.cyl(.16, .1, 2, 0, 0, 0, '#4b4034', 0, 0, 5); for (let i = 0; i < 3; i++) { const g = new T.ConeGeometry((kind ? 1.9 : 1.5) * (1 - i * .26), kind ? 2.6 : 3.4, 7); k.add(g, d[i], new T.Matrix4().makeTranslation(0, 2.4 + i * (kind ? 1.4 : 2), 0)); } return k.geo(); }
  function lighthouse() { const k = new Kit(); k.cyl(2.1, 1.4, 13, 0, 0, 0, '#e4e4da', 0, 0, 16); k.cyl(1.86, 1.72, 3, 0, 4.4, 0, '#b23a2b', 0, 0, 16); k.cyl(1.9, 1.9, .4, 0, 13, 0, '#3a3f40', 0, 0, 16); k.cyl(1.2, 1.2, 2, 0, 13.4, 0, '#d8c88a', 0, 0, 12); k.cyl(1.5, .1, 1.5, 0, 15.4, 0, '#b23a2b', 0, 0, 12); k.box(5, 3, 4, 4.6, 0, 2.6, '#a34a35', 1, 1); k.box(5.6, 1.7, 4.6, 4.6, 3, 2.6, '#3c4142', 1, .05); return k.geo(); }
  return { visby, strb90, fortress, tree, lighthouse, submarine, frigate, corvette, landing, helicopter, torpedo, rock, Kit, smooth };
})();
