/* ───────────────────────── KUSTJÄGARNAS LJUD ─────────────────────────
   Dieslar och vattenjet, tolvmillimeterskulspruta, eldhandvapen, radiobrus. */
function kustLjud(audio) {
  const f = audio.fx, R = (a, b) => a + Math.random() * (b - a); let L = null;
  function start() { if (L || !f.ready) return; L = { d1: f.osc('sawtooth', 46, 0, 260), d2: f.osc('sawtooth', 48.5, 0, 340), d3: f.osc('triangle', 92, 0), jet: f.loop('bandpass', 1500, .5, 0), hav: f.loop('lowpass', 520, .6, 0), vind: f.loop('bandpass', 640, .4, 0), slag: f.loop('lowpass', 210, 1.1, 0) }; }
  const g = (n, v, t) => L && L[n] && f.set(L[n].g.gain, v, t || .15);
  function stopp() { if (L) for (const k in L) g(k, 0, .25); }
  function bat(G, S) { start(); if (!L) return; const b = G.b, n = clamp(b.v / 20, 0, 1.1), v = G.over ? .3 : 1, h = 44 + n * 52 + (b.broms ? 12 : 0); f.set(L.d1.o.frequency, h, .2); f.set(L.d2.o.frequency, h * 1.053, .2); f.set(L.d3.o.frequency, h * 2.02, .2); g('d1', v * (.08 + n * .045)); g('d2', v * (.065 + n * .04)); g('d3', v * (.035 + n * .025)); g('jet', v * n * n * .10 + (b.broms && b.v > 3 ? .2 : 0)); f.set(L.jet.f.frequency, 900 + n * 1500, .2); g('hav', .08 + n * .07); g('vind', .03 + n * .045 + S.sea * .03); g('slag', n * .13 * (.6 + .4 * Math.sin(G.t * 5.3))); }
  function land(S) { start(); for (const k of ['d1', 'd2', 'd3', 'jet', 'slag']) g(k, 0, .8); g('hav', .055, .8); g('vind', .035 + S.sea * .04, .8); }
  const vol = (d, k) => clamp(1.1 - d / k, .05, 1);
  function brus(d = 1.4, v = .42) { f.burst('bandpass', 1700, 2100, d, v, { q: .8, a: .02 }); f.burst('highpass', 3000, 2600, d * .8, v * .5, { a: .05 }); for (let i = 0; i < 7; i++) f.burst('bandpass', R(900, 3200), R(700, 2500), R(.03, .1), v * R(.8, 2), { q: 4, at: Math.random() * d }); f.tone('square', 980, 990, .06, v * .3, { lp: 2300 }); f.tone('square', 1240, 1235, .05, v * .3, { at: d * .92, lp: 2300 }); }
  function smallen(d, s) { const v = vol(d, 260) * s; f.burst('lowpass', 2600, 70, 1.5 * s, v * 1.2, { a: .003, wet: .35 }); f.tone('sine', 92, 26, .8, v * 1.1, { a: .003 }); f.burst('highpass', 2200, 1100, .16, v * .5, { a: .001 }); }
  const VAP = { ak5: [2400, 420, .075, .5, 170], kort: [2600, 480, .07, .46, 190], ksp: [2000, 300, .09, .6, 140], psg: [1900, 160, .34, 1, 105], fak: [2100, 380, .08, .44, 150], fkp: [2900, 620, .055, .36, 220], fks: [1800, 280, .09, .52, 125] };
  function on(e, G) {
    if (!f.ready) return; const b = G && G.b, D = b && e.x != null ? Math.hypot(e.x - b.x, e.z - b.z) : 0;
    if (e.t === 'ksp') { const k = G.plats === 'ksp' ? 1 : .55; f.burst('lowpass', R(2300, 2900), 190, .1, .95 * k, { a: .001 }); f.tone('triangle', R(125, 145), 48, .085, .75 * k, { a: .002 }); if (Math.random() < .3) f.tone('triangle', R(2600, 3600), 1900, .04, .03, { at: .05 }); }
    else if (e.t === 'fksp') { const v = vol(D, 720); f.burst('bandpass', R(900, 1300), 330, .11, v * .34, { q: .8, at: D / 900 }); if (Math.random() < .35) f.burst('bandpass', R(3500, 5200), 1300, .1, .16, { q: 5, at: .02, pan: R(-.8, .8) }); }
    else if (e.t === 'vissel') f.tone('sine', 1750, 620, 2.5, .055, { a: .5 });
    else if (e.t === 'nedslag') { smallen(D, e.stor ? 1.3 : .95); f.burst('bandpass', 900, 380, 1.7, vol(D, 200) * .5, { at: .12, a: .1 }); }
    else if (e.t === 'gnista') f.tone('triangle', R(1900, 3000), R(1200, 1700), .06, .07, {}); else if (e.t === 'plask') { if (Math.random() < .3) f.burst('bandpass', R(1300, 2200), 700, .09, .07 * vol(D, 200), {}); }
    else if (e.t === 'traffad') { if (e.how === 'kula') { f.burst('bandpass', R(1500, 2600), 700, .09, .42, { q: 3 }); f.tone('triangle', R(500, 800), 320, .13, .16, {}); } else { f.burst('lowpass', 900, 90, .7, .9, { a: .004 }); f.tone('sawtooth', 130, 60, .6, .3, { lp: 500 }); } }
    else if (e.t === 'slaget') smallen(D, .75); else if (e.t === 'larm') { for (let i = 0; i < 3; i++) f.tone('sawtooth', 380, 640, .8, .07, { at: i * 1.0, a: .25, lp: 1300, wet: .5 }); } else if (e.t === 'het') f.burst('highpass', 3800, 2600, 1.4, .13, { a: .05 }); else if (e.t === 'rokut') { for (let i = 0; i < 3; i++) f.burst('lowpass', 900, 200, .25, .5, { at: i * .09 }); f.burst('highpass', 2600, 3400, 1.6, .09, { at: .3, a: .3 }); }
    else if (e.t === 'rib') f.tone('sawtooth', 150, 240, 1.6, .05, { a: .6, lp: 900 }); else if (e.t === 'byt') f.burst('bandpass', 900, 500, .12, .2, {});
    else if (e.t === 'framme') { stopp(); f.burst('bandpass', 420, 200, 1.4, e.vrak ? .9 : .5, { q: 1.4, a: .03 }); f.tone('sine', 70, 34, .8, .5, { a: .02 }); }
    // Landstigningen
    else if (e.t === 'smatter') { const [f0, f1, d, v, t] = VAP[e.v] || VAP.ak5; f.burst('lowpass', f0 * R(.92, 1.08), f1, d * 1.5, v * 1.35, { a: .001, wet: .16 }); f.tone('triangle', t, 46, d, v * .5, { a: .002 }); if (e.v === 'psg') f.burst('bandpass', 700, 240, 1.3, .25, { at: .08, wet: .5 }); }
    else if (e.t === 'fot') { f.burst('bandpass', R(500, 900), 260, .05, .13, {}); if (Math.random() < .25) f.tone('triangle', R(1500, 2300), 1300, .03, .012, {}); } else if (e.t === 'small') smallen(0, e.big ? 1.25 : .9);
    else if (e.t === 'kast') f.tone('triangle', 2300, 1700, .05, .08, {}); else if (e.t === 'rok') f.burst('highpass', 2400, 3600, 1.5, .12, { a: .1 }); else if (e.t === 'laddar') { f.burst('bandpass', 1900, 1500, .05, .8, { q: 3 }); f.burst('bandpass', 1300, 900, .06, .9, { q: 3, at: .22 }); }
    else if (e.t === 'dod' || e.t === 'nere') { f.burst('lowpass', 420, 90, .3, .5, { at: .3 }); if (e.egen) f.tone('sine', 196, 92, 1.4, .16, { a: .1 }); } else if (e.t === 'kniv') f.burst('bandpass', 2600, 900, .18, .24, { q: 1.5 });
    else if (e.t === 'lakt' || e.t === 'stabil') { f.tone('sine', 520, 660, .22, .09, {}); f.tone('sine', 660, 880, .3, .08, { at: .16 }); } else if (e.t === 'syn') { f.tone('sawtooth', 220, 330, .28, .24, { lp: 1200 }); } else if (e.t === 'rojd') f.tone('sawtooth', 170, 118, .7, .26, { lp: 900 });
    else if (e.t === 'tur') { f.tone('sine', e.vem === 'vi' ? 98 : 73, e.vem === 'vi' ? 96 : 55, .6, .38, { a: .004 }); f.burst('lowpass', 300, 80, .3, .25, {}); if (e.vem === 'vi') f.tone('triangle', 392, 390, .22, .11, { at: .08 }); else f.tone('triangle', 196, 185, .3, .11, { at: .06 }); } else if (e.t === 'order') { f.tone('square', 1320, 1320, .09, .045, { lp: 2600 }); f.tone('square', 1580, 1580, .16, .045, { at: .11, lp: 2600 }); }
    else if (e.t === 'bevakar' || e.t === 'hukar') f.burst('bandpass', 1500, 800, .05, .16, { q: 2 }); else if (e.t === 'vag') brus(.7, .3); else if (e.t === 'krossad') f.burst('bandpass', 900, 260, .3, .3, {}); else if (e.t === 'val') f.tone('triangle', 720, 560, .04, .07, {}); else if (e.t === 'nej') f.tone('triangle', 210, 180, .1, .1, {});
  }
  return { on, bat, land, stopp, brus };
}
