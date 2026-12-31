/* ───────────────────────── HAVET ─────────────────────────
   Bottenkarta, vattnets skiktning och ljudets väg genom vattnet.
   Koordinater: x öster (+), z söder (+), djup positivt nedåt, allt i meter.
   Ljudet beräknas på riktigt: strålar skickas ut och böjs av skillnader i
   ljudhastighet, som i sin tur kommer ur temperatur och salthalt. */
const SEA = (() => {
  const W = 9000, H = 6400, MAXD = 249;

  // Jämnt slumpbrus med samma resultat varje gång
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  // Djup längs öst–väst: Gotlands sluttning i väster, djuphålan i öster
  const prof = [[-5200, 16], [-4500, 27], [-3700, 44], [-2800, 68], [-1900, 108], [-1000, 158], [0, 205], [1100, 238], [2200, 244], [3200, 222], [4600, 186], [6000, 170]];
  const base = x => {
    if (x <= prof[0][0]) return prof[0][1];
    for (let i = 1; i < prof.length; i++) if (x < prof[i][0]) {
      const [x0, d0] = prof[i - 1], [x1, d1] = prof[i];
      let t = (x - x0) / (x1 - x0); t = t * t * (3 - 2 * t) * .5 + t * .5;
      return d0 + (d1 - d0) * t;
    }
    return 170;
  };
  const bump = (x, z, cx, cz, r, h) => { const d = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r); return d > 6 ? 0 : h * Math.exp(-d); };

  // Bottendjup i en punkt, bana ett: öppet hav öster om Gotland
  function depthGotland(x, z) {
    let d = base(x + 520 * (noise(z / 1500 + 7, 3.3) - .5) * 2);
    const k = .35 + d / 190;
    d += (noise(x / 820 + 11, z / 820 + 5) - .5) * 46 * k;
    const r = 1 - Math.abs(noise(x / 340 + 31, z / 340 + 17) * 2 - 1);
    d -= r * r * 17 * k;
    d += (noise(x / 120 + 3, z / 120 + 9) - .5) * 7;
    d += (noise(x / 38 + 51, z / 38 + 23) - .5) * 2.2;
    d -= bump(x, z, 420, -950, 560, 92) + bump(x, z, -520, 780, 430, 62) + bump(x, z, 2050, 1080, 480, 80) + bump(x, z, -2250, -450, 360, 20);
    if (d > 232) d = 232 + (MAXD - 232) * (1 - Math.exp(-(d - 232) / 17));
    return Math.max(12, d);
  }

  /* Bana två: en påhittad skärgård med djuphav utanför. Djup under noll är land. */
  const isles = [
    { name: 'Stora Vakten', x: -1500, z: -350, rx: 330, rz: 235, a: .15, h: 27, fort: true, wood: .35 },
    { name: 'Gubbskäret', x: -900, z: -1500, rx: 300, rz: 195, a: -.3, h: 19, wood: .5 },
    { name: 'Norrbådan', x: -2350, z: -1760, rx: 520, rz: 320, a: .1, h: 31, wood: .85 },
    { name: 'Kalvholmen', x: -3300, z: -450, rx: 265, rz: 190, a: .5, h: 17, wood: .7 },
    { name: 'Kråkharan', x: -650, z: 960, rx: 265, rz: 165, a: -.2, h: 14, wood: .1 },
    { name: 'Tistelön', x: -2500, z: 910, rx: 620, rz: 365, a: .06, h: 37, wood: .95 },
    { name: 'Långörarna', x: -1700, z: 2060, rx: 480, rz: 250, a: -.12, h: 21, wood: .6 },
    { name: 'Sälkobben', x: 260, z: 150, rx: 115, rz: 78, a: .4, h: 7, wood: 0, light: true },
    { x: -1180, z: 640, rx: 62, rz: 44, a: .3, h: 5, wood: 0 }, { x: -3720, z: 860, rx: 95, rz: 62, a: 0, h: 8, wood: .3 }, { x: -3850, z: -1620, rx: 130, rz: 84, a: .4, h: 10, wood: .5 },
    { x: 430, z: -1760, rx: 82, rz: 55, a: -.3, h: 6, wood: 0 }, { x: -420, z: -2400, rx: 150, rz: 92, a: .2, h: 11, wood: .4 }, { x: -3150, z: 2250, rx: 170, rz: 100, a: -.2, h: 13, wood: .6 }, { x: -120, z: 2150, rx: 90, rz: 60, a: .5, h: 6, wood: 0 }
  ];
  const profS = [[-5200, 34], [-4200, 40], [-3000, 47], [-1800, 53], [-800, 60], [0, 80], [700, 106], [1500, 140], [2400, 190], [3200, 208], [4600, 178], [6000, 160]];
  function depthSparren(x, z) {
    const wx = x + 380 * (noise(z / 1300 + 2, 8.1) - .5) * 2; let d = profS[0][1];
    for (let i = 1; i < profS.length; i++) if (wx < profS[i][0] || i === profS.length - 1) { const [x0, d0] = profS[i - 1], [x1, d1] = profS[i], t = Math.max(0, Math.min(1, (wx - x0) / (x1 - x0))); d = d0 + (d1 - d0) * t; break; }
    const k = .22 + d / 230; d += (noise(x / 760 + 71, z / 760 + 15) - .5) * 40 * k; const r = 1 - Math.abs(noise(x / 320 + 13, z / 320 + 37) * 2 - 1); d -= r * r * 14 * k;
    d -= bump(x, z, 2550, -950, 760, -66) + bump(x, z, 1250, 1500, 430, 52);
    let land = -99;
    for (const q of isles) {
      const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.rx * 2.4 + 200 || Math.abs(dz) > q.rx * 2.4 + 200) continue;
      const c = Math.cos(q.a), s = Math.sin(q.a), u = (dx * c + dz * s) / q.rx, v = (-dx * s + dz * c) / q.rz;
      const e = Math.sqrt(u * u + v * v) * (1 + (noise(x / 150 + q.rx, z / 150 + q.rz) - .5) * .55 + (noise(x / 52 + 5, z / 52 + 81) - .5) * .16), R = Math.sqrt(q.rx * q.rz);
      const m = e < 1 ? q.h * Math.pow(1 - e * e, .62) * (.72 + .56 * noise(x / 95 + 31, z / 95 + 7)) + .6 : -(e - 1) * R * .3; if (m > land) land = m;
    }
    d += (noise(x / 120 + 3, z / 120 + 9) - .5) * 5; d += (noise(x / 38 + 51, z / 38 + 23) - .5) * 2.2;
    if (d > 232) d = 232 + (MAXD - 232) * (1 - Math.exp(-(d - 232) / 17));
    if (land > -d) d = -land + (land < 0 ? (noise(x / 38 + 51, z / 38 + 23) - .5) * 1.6 : (noise(x / 17, z / 17) - .5) * 1.8);
    return d;
  }
  const depths = { gotland: depthGotland, sparren: depthSparren }, grids = {}; let map = 'gotland';
  const depth = (x, z) => depths[map](x, z);

  // Grovt rutnät för snabba uppslag under spelets gång
  const GS = 25, GX = Math.floor((W + 1600) / GS) + 1, GZ = Math.floor((H + 1600) / GS) + 1;
  const ox = -(W + 1600) / 2, oz = -(H + 1600) / 2;
  let grid = null;
  function build(id = 'gotland') {
    map = id; grid = grids[id]; if (grid) return;
    grid = grids[id] = new Float32Array(GX * GZ);
    for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) grid[j * GX + i] = depth(ox + i * GS, oz + j * GS);
  }
  function bottom(x, z) {
    let u = (x - ox) / GS, v = (z - oz) / GS;
    u = Math.max(0, Math.min(GX - 1.001, u)); v = Math.max(0, Math.min(GZ - 1.001, v));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, a = j * GX + i;
    return (grid[a] * (1 - fu) + grid[a + 1] * fu) * (1 - fv) + (grid[a + GX] * (1 - fu) + grid[a + GX + 1] * fu) * fv;
  }

  /* Fri sikt och farleder mellan öarna */
  function los(x0, z0, x1, z1, h = 3) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, L / 38 | 0); for (let i = 1; i < n; i++) if (bottom(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) < -h) return false; return true; }
  function clear(x0, z0, x1, z1, need) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, L / 24 | 0); for (let i = 0; i <= n; i++) if (bottom(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) < need) return false; return true; }
  // Kortaste väg på ett 80-metersrutnät, sedan uträtad. need = minsta vattendjup
  const PS = 80, PX = Math.floor(W / PS) + 1, PZ = Math.floor(H / PS) + 1;
  function path(x0, z0, x1, z1, need) {
    if (clear(x0, z0, x1, z1, need)) return [[x1, z1]];
    const cell = (x, z) => [Math.max(0, Math.min(PX - 1, Math.round((x + W / 2) / PS))), Math.max(0, Math.min(PZ - 1, Math.round((z + H / 2) / PS)))], pos = i => [(i % PX) * PS - W / 2, (i / PX | 0) * PS - H / 2];
    const free = (i, j) => bottom(i * PS - W / 2, j * PS - H / 2) >= need, near = ([i, j]) => { for (let r = 0; r < 14; r++) { let b = null, bd = 1e9; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue; const a = i + u, c = j + v; if (a < 0 || c < 0 || a >= PX || c >= PZ || !free(a, c)) continue; const d = u * u + v * v; if (d < bd) { bd = d; b = c * PX + a; } } if (b != null) return b; } return j * PX + i; };
    const s = near(cell(x0, z0)), g = near(cell(x1, z1)), G = new Float32Array(PX * PZ).fill(1e9), from = new Int32Array(PX * PZ).fill(-1), done = new Uint8Array(PX * PZ), heap = [], gi = g % PX, gj = g / PX | 0;
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (; ;) { let m = k; const a = 2 * k + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
    G[s] = 0; push(s, 0); let guard = 0;
    while (heap.length && guard++ < 14000) { const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === g) break; const a = i % PX, b = i / PX | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const c = a + u, e = b + v; if (c < 0 || e < 0 || c >= PX || e >= PZ || !free(c, e)) continue; const n = e * PX + c, w = bottom(c * PS - W / 2, e * PS - H / 2), q = G[i] + Math.hypot(u, v) * (1 + Math.max(0, need + 12 - w) * .05); if (q < G[n]) { G[n] = q; from[n] = i; push(n, q + Math.hypot(c - gi, e - gj)); } } }
    const raw = []; for (let i = g; i >= 0 && i !== s; i = from[i]) raw.push(pos(i)); raw.reverse(); if (bottom(x1, z1) >= need || !raw.length) raw.push([x1, z1]);
    const out = []; let cx = x0, cz = z0, k = 0; while (k < raw.length) { let m = k; for (let j = Math.min(raw.length - 1, k + 40); j > k; j--) if (clear(cx, cz, raw[j][0], raw[j][1], need)) { m = j; break; } out.push(raw[m]); cx = raw[m][0]; cz = raw[m][1]; k = m + 1; } return out;
  }

  /* Årstider. T = temperatur, S = salthalt (promille) på olika djup. */
  const seasons = {
    juli: {
      id: 'juli', name: 'Juli', grade: 'Lättast',
      text: 'Varmt ytvatten ovanpå kallt. Två språngskikt att gömma sig under, men natten är ljus och periskopet syns.',
      K: 2.2,
      T: [[0, 17], [13, 17], [25, 6], [45, 3.6], [66, 4], [84, 5.8], [250, 6.5]],
      S: [[0, 7], [66, 7.6], [84, 10.8], [250, 12.6]],
      layers: [{ z: 19, name: 'Temperatursprångskikt', short: 'Temperatur' }, { z: 75, name: 'Saltsprångskikt', short: 'Salt' }],
      night: .45, sea: .35, helo: 'first', skill: .66, snow: 0
    },
    november: {
      id: 'november', name: 'November', grade: 'Svårare',
      text: 'Stormarna har rört om. Temperatursprånget ligger på 45 meter och är svagt. Mörkt och grov sjö.',
      K: 3,
      T: [[0, 9.3], [40, 9.3], [52, 5], [66, 4.8], [84, 6], [250, 6.5]],
      S: [[0, 7.1], [66, 7.7], [84, 10.8], [250, 12.6]],
      layers: [{ z: 46, name: 'Temperatursprångskikt', short: 'Temperatur' }, { z: 75, name: 'Saltsprångskikt', short: 'Salt' }],
      night: .7, sea: 1, helo: 'first', skill: .86, snow: 0
    },
    februari: {
      id: 'februari', name: 'Februari', grade: 'Svårast',
      text: 'Iskallt och omblandat ner till 65 meter. Bara det djupa saltsprånget skyddar dig, och ljud bär långt ovanför det.',
      K: 3,
      T: [[0, 1.4], [62, 1.4], [84, 5.6], [250, 6.4]],
      S: [[0, 7.2], [64, 7.5], [84, 10.9], [250, 12.6]],
      layers: [{ z: 74, name: 'Saltsprångskikt', short: 'Salt' }],
      night: 1, sea: .65, helo: 'first', skill: 1, snow: 1
    }
  };
  const interp = (tab, z) => {
    for (let i = 1; i < tab.length; i++) if (z < tab[i][0]) {
      const a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]);
    }
    return tab[tab.length - 1][1];
  };
  let C = new Float32Array(262), season = seasons.juli;
  function setSeason(id) {
    season = seasons[id];
    for (let z = 0; z < 262; z++) { // Medwins formel för ljudhastighet i vatten
      const T = interp(season.T, z), S = interp(season.S, z);
      C[z] = 1449.2 + 4.6 * T - .055 * T * T + .00029 * T ** 3 + (1.34 - .01 * T) * (S - 35) + .016 * z;
    }
    // Spelet förstärker skillnaderna, så att skikten märks på några kilometers håll
    const c0 = C[60]; for (let z = 0; z < 262; z++) C[z] = c0 + (C[z] - c0) * season.K;
    return season;
  }
  const c = z => { z = z < 0 ? 0 : z > 260 ? 260 : z; const i = z | 0; return C[i] + (C[i + 1] - C[i]) * (z - i); };

  /* Ljudfält från en källa längs en linje mot (tx,tz).
     Ger ljudstyrka i ett rutnät avstånd × djup, och ett antal strålar att rita. */
  const NR = 90, NZ = 64, DZ = 4;
  const N = 130, A = .5;
  function begin(sx, sz, sd, tx, tz, range, out, wantRays) {
    const f = out || { I: new Float32Array(NR * NZ), acc: new Float32Array(NR * NZ), tmp: new Float32Array(NR * NZ), bot: new Float32Array(NR + 1), bot2: new Float32Array(NR + 1), T2: new Float32Array(NR), rays: [] };
    const L = Math.hypot(tx - sx, tz - sz) || 1, ux = (tx - sx) / L, uz = (tz - sz) / L, DR = range / NR, bot = f.bot2; f.acc.fill(0);
    for (let i = 0; i <= NR; i++) bot[i] = Math.min(255, bottom(sx + ux * i * DR, sz + uz * i * DR));
    for (let i = 0; i < NR; i++) f.T2[i] = Math.tan(2 * Math.atan((bot[i + 1] - bot[i]) / DR));
    f.job = { n: 0, sd, range, DR, wantRays, rays: [], dr: Math.max(8, range / 330) }; return f;
  }
  function advance(f, count) {
    const J = f.job, I = f.acc, bot = f.bot2, T2 = f.T2, { sd, range, DR, wantRays, dr } = J, steps = Math.floor(range / dr), idr = 1 / DR, end = Math.min(N, J.n + count);
    for (let n = J.n; n < end; n++) {
      const s = (n + .5) / N * 2 - 1;                    // tätare strålar nära vågrätt
      const th = A * (.45 * s + .55 * s * s * s), dth = A * (.45 + 1.65 * s * s) * 2 / N;
      const aim = Math.cos(th / A * 1.45);               // sonarn lyssnar mest vågrätt
      let e = Math.cos(th) * dth * aim * aim, z = sd, r = 0, t = Math.tan(th);
      const ray = wantRays && n % 5 === 2 ? [[0, z]] : null;
      for (let k = 0; k < steps; k++) {
        let z1 = z + t * dr; r += dr;
        if (z1 < 0) { z1 = -z1; t = -t; e *= .9; }
        const bi = r * idr, i0 = bi < NR - 1 ? bi | 0 : NR - 1, b = bot[i0] + (bot[i0 + 1] - bot[i0]) * (bi - i0); if (b < 5) break;
        if (z1 > b) {
          z1 = 2 * b - z1; if (z1 < .5) z1 = .5;
          t = (T2[i0] - t) / (1 + T2[i0] * t); e *= .16;  // mjuk lerbotten äter ljud
        }
        const dz = z1 - z, c1 = c(z1), dc = c1 - c(z), q = 1 + t * t;
        if (t > .3 || t < -.3) t -= dc / (1450 * t) * q;
        else t -= (dz > .05 || dz < -.05 ? dc / dz : c(z + .5) - c(z - .5)) * dr / 1450 * q;
        if (t > 3.5 || t < -3.5 || e < 1e-7) break;
        z = z1;
        if (ray && k % 3 === 0) ray.push([r, z]);
        const iz = z * .25 | 0;
        if (iz < NZ && i0 < NR) I[iz * NR + i0] += e * Math.sqrt(q);
      }
      if (ray) J.rays.push(ray);
    }
    J.n = end; if (end < N) return false;
    // Energi per ruta → styrka, lätt utsmetning och ett svagt spritt bakgrundsljud
    const tmp = f.tmp;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NR; i++) {
      const rr = (i + .5) * DR; I[j * NR + i] = I[j * NR + i] * dr / DR / (rr * DZ);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NR; i++) {
      let sum = 0, w = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const jj = j + b, ii = i + a; if (jj < 0 || jj >= NZ || ii < 0 || ii >= NR) continue;
        const k = (a ? 1 : 2) * (b ? 1 : 2); sum += I[jj * NR + ii] * k; w += k;
      }
      const rr = (i + .5) * DR; tmp[j * NR + i] = sum / w + .0016 / (rr * rr + 400);
    }
    f.tmp = f.I; f.I = tmp; f.bot2 = f.bot; f.bot = bot; f.rays = J.rays; f.range = range; f.sd = sd; f.ready = true;
    return true;
  }
  const field = (...a) => { const f = begin(...a); advance(f, N); return f; };
  // Hur mycket ljudet dämpats (dB) på avstånd r och djup z
  function loss(f, r, z) {
    const DR = f.range / NR; let u = r / DR - .5, v = z / DZ - .5;
    u = Math.max(0, Math.min(NR - 1.001, u)); v = Math.max(0, Math.min(NZ - 1.001, v));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, a = j * NR + i, I = f.I;
    const s = (I[a] * (1 - fu) + I[a + 1] * fu) * (1 - fv) + (I[a + NR] * (1 - fu) + I[a + NR + 1] * fu) * fv;
    return -10 * Math.log10(s + 1e-12) + .0006 * r;
  }
  return { isles, los, clear, path, get map() { return map; }, W, H, MAXD, NR, NZ, DZ, noise, hash, depth, build, bottom, seasons, setSeason, get season() { return season; }, c, field, begin, advance, loss, bump };
})();
