/* ───────────────────────── LJUDET ─────────────────────────
   Allt ljud skapas i webbläsaren, inga ljudfiler. Undervattensljud
   dämpas och får eko efter avstånd och skikt. */
function createAudio() {
  let ac = null, master, dry, wet, ext, muted = false, noiseBuf, voices = {}, own = {}, beat = 0, ready = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function start() {
    if (ac) { ac.resume && ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : .9; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = .35; master.connect(comp); comp.connect(ac.destination);
    const sr = ac.sampleRate, n = sr * 3; noiseBuf = ac.createBuffer(1, n, sr); { const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 3.2; } }
    // Rumsklang: långt, mörkt eko som i öppet vatten
    const L = sr * 4 | 0, ir = ac.createBuffer(2, L, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, k = .06 + .5 * Math.pow(1 - t, 3); y += (Math.random() * 2 - 1 - y) * k; d[i] = y * Math.pow(1 - t, 3.2) * (i < sr * .03 ? i / (sr * .03) : 1); } }
    const conv = ac.createConvolver(); conv.buffer = ir; const wg = ac.createGain(); wg.gain.value = .85; conv.connect(wg); wg.connect(master); wet = ac.createGain(); wet.connect(conv); dry = ac.createGain(); dry.connect(master);
    ext = ac.createBiquadFilter(); ext.type = 'lowpass'; ext.frequency.value = 6000; ext.connect(dry); const es = ac.createGain(); es.gain.value = .4; ext.connect(es); es.connect(wet);
    // Bakgrund: vattnets tyngd, ventilation, en låg ton som växer när faran gör det
    own.amb = loop('lowpass', 170, .8, .12); own.air = loop('bandpass', 700, .5, .03); own.wind = loop('bandpass', 520, .4, 0); own.swish = loop('bandpass', 240, .9, 0); own.cav = loop('highpass', 2200, .5, 0);
    own.hum = osc('triangle', 49, 0); own.hum2 = osc('sine', 98.6, 0); own.lfo = ac.createOscillator(); own.lfo.frequency.value = 1; const lg = own.lg = ac.createGain(); lg.gain.value = 0; own.lfo.connect(lg); lg.connect(own.swish.g.gain); own.lfo.start();
    own.d1 = osc('sawtooth', 36.7, 0, 130); own.d2 = osc('sawtooth', 38.9, 0, 150); own.d3 = osc('sine', 55, 0); own.foe = osc('sawtooth', 700, 0, 1500, 'bandpass'); own.run = osc('sawtooth', 260, 0, 700, 'bandpass');
    ready = true;
  }
  function loop(type, f, q, g) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random(); const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gn = ac.createGain(); gn.gain.value = g; s.connect(fl); fl.connect(gn); gn.connect(master); s.start(0, Math.random() * 2); return { s, f: fl, g: gn }; }
  function osc(type, f, g, lp, ft = 'lowpass') { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; const gn = ac.createGain(); gn.gain.value = g; let e = o; if (lp) { const fl = ac.createBiquadFilter(); fl.type = ft; fl.frequency.value = lp; if (ft === 'bandpass') fl.Q.value = 3; o.connect(fl); e = fl; } e.connect(gn); gn.connect(master); o.start(); return { o, g: gn }; }
  const set = (p, v, t = .12) => p.setTargetAtTime(v, ac.currentTime, t);
  function voice(id, fast) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fast ? 420 : 210; f.Q.value = .8; const am = ac.createGain(); am.gain.value = .55; const l = ac.createOscillator(); l.type = 'sawtooth'; l.frequency.value = fast ? 5.4 : 2.6; const lg = ac.createGain(); lg.gain.value = -.42; l.connect(lg); lg.connect(am.gain); const g = ac.createGain(); g.gain.value = 0; const p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.connect(f); f.connect(am); am.connect(g); if (p) { g.connect(p); p.connect(ext); } else g.connect(ext); s.start(0, Math.random() * 2); l.start(); return voices[id] = { g, p, l, f }; }

  // Enkla byggstenar för korta ljud
  function tone(type, f0, f1, dur, vol, o = {}) { const t = ac.currentTime + (o.at || 0), n = ac.createOscillator(), g = ac.createGain(); n.type = type; n.frequency.setValueAtTime(f0, t); n.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.a || .008)); g.gain.exponentialRampToValueAtTime(.0004, t + dur); let e = n; if (o.lp) { const f = ac.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 1; n.connect(f); e = f; } e.connect(g); out(g, o); n.start(t); n.stop(t + dur + .05); }
  function burst(type, f0, f1, dur, vol, o = {}) { const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = o.q || .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(f); f.connect(g); out(g, o); s.start(t, Math.random() * 2); s.stop(t + dur + .05); }
  function out(g, o) { let e = g; if (o.pan != null && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); e = p; } if (o.dry !== 0) { const d = ac.createGain(); d.gain.value = o.dry == null ? 1 : o.dry; e.connect(d); d.connect(master); } if (o.wet) { const w = ac.createGain(); w.gain.value = o.wet; e.connect(w); w.connect(wet); } }
  function groan(k) { const f = rnd(95, 260) * (1 + k * .7), d = rnd(.7, 2.2); tone('sawtooth', f, f * rnd(.72, 1.34), d, .34 + k * .55, { lp: f * rnd(3, 6), ft: 'bandpass', q: 5, a: d * .3, wet: .7, pan: rnd(-.7, .7) }); tone('triangle', f * 2.02, f * rnd(1.5, 2.5), d * .7, .07 + k * .16, { a: .1, wet: .5 }); if (Math.random() < .25 + k * .6) burst('bandpass', rnd(900, 2600), 300, .09, .6 + k * .9, { q: 4, wet: .6, pan: rnd(-.8, .8) }); }

  function on(e, G, rel) {
    if (!ready) return;
    if (e.t === 'pinghit') { const s = G.lastPing && G.lastPing.s, helo = s === G.helo, f = helo ? 2150 : s && s.type === 'freg' ? 1180 : 1560, v = Math.min(.6, Math.max(.03, Math.pow(10, (52 - e.tl) / 26) * .34)); tone('sine', f, f * .985, 1.1, v, { a: .012, wet: .95, dry: .6, pan: s ? rel(s) : 0 }); tone('sine', f * 1.5, f * 1.49, .5, v * .16, { wet: .5 }); if (e.ee > 0) { tone('triangle', f * .5, f * .497, .8, v * .7, { at: .03, wet: .8 }); burst('bandpass', f, f, .12, v * .8, { q: 14, at: .02, wet: .5 }); } }
    else if (e.t === 'boom') { const r = Math.max(5, e.r), v = Math.min(1.5, 46 / (r + 28)) * Math.min(1.7, e.size || 1) + .05, at = Math.min(2.2, r / 1500), lp = 240 + 5200 * Math.exp(-r / 220); burst('lowpass', lp, 60, 1.6 + Math.min(1.6, r / 700), v * 1.6, { at, wet: .8 }); tone('sine', 78, 24, 1.3, v * 1.3, { at, a: .004 }); if (r < 130) { burst('highpass', 1800, 900, .35, v * .5, { at }); for (let i = 0; i < 4; i++) burst('bandpass', rnd(1800, 5200), rnd(900, 2000), .07, v * .28, { q: 8, at: at + .12 + Math.random() * .7, pan: rnd(-.8, .8) }); } }
    else if (e.t === 'hit') { burst('lowpass', 900, 50, 3.2, .8, { at: .5, wet: 1 }); tone('sine', 62, 20, 2.4, .8, { at: .5, a: .01 }); for (let i = 0; i < 5; i++) tone('sawtooth', rnd(70, 150), rnd(40, 90), rnd(1.4, 3), .22, { at: 2 + i * 1.3 + Math.random(), lp: rnd(300, 600), ft: 'bandpass', q: 8, a: .5, wet: 1, dry: .3 }); }
    else if (e.t === 'under') for (let i = 0; i < 7; i++) tone('sawtooth', rnd(50, 130), rnd(30, 110), rnd(2, 4), .26, { at: i * 1.1, lp: rnd(280, 700), ft: 'bandpass', q: 6, a: .8, wet: 1, dry: .3 });
    else if (e.t === 'seabed') { burst('lowpass', 160, 40, 2.4, .6, { wet: 1, a: .06 }); tone('sine', 44, 22, 1.8, .5, { a: .03 }); }
    else if (e.t === 'splash') burst('bandpass', 1500, 380, e.small ? .28 : .6, e.small ? .4 : .9, { wet: .8, dry: .6, at: Math.random() * .1 });
    else if (e.t === 'salvo') for (let i = 0; i < 6; i++) burst('bandpass', 700, 260, .3, .07, { at: i * .16, wet: .8, dry: .2 });
    else if (e.t === 'launch') { burst('lowpass', 1500, 180, .9, .6, { wet: .5 }); tone('sine', 120, 46, .6, .5, {}); burst('bandpass', 400, 1300, 2.2, .16, { a: .4, wet: .5 }); }
    else if (e.t === 'decoy') { burst('highpass', 1400, 2600, 1.6, .2, { a: .05, wet: .5 }); tone('sine', 300, 90, .2, .3, {}); }
    else if (e.t === 'hurt') { burst('bandpass', 2600, 500, .5, Math.min(1.1, e.dmg / 26), { wet: .5, q: 1.1 }); for (let i = 0; i < 3; i++) setTimeout(() => ready && groan(.6), 300 + i * 500); }
    else if (e.t === 'scrape') { burst('bandpass', 240, 110, 1.4, .8, { q: 2, a: .06 }); groan(1); }
    else if (e.t === 'silt') { burst('lowpass', 300, 80, 1.1, .4, { a: .1 }); tone('sine', 58, 34, .7, .35, { a: .02 }); }
    else if (e.t === 'scope') { tone('sawtooth', e.up ? 92 : 128, e.up ? 128 : 88, 1.2, .15, { lp: 700, a: .1 }); burst('bandpass', 760, 840, 1.1, .16, { q: 3, a: .1 }); }
    else if (e.t === 'alarm') for (let i = 0; i < 3; i++) tone('square', 523, 520, .17, .13, { at: i * .25, lp: 1700, wet: .2 });
    else if (e.t === 'robot') { const r = Math.hypot(e.x - G.sub.x, e.z - G.sub.z), v = clamp(1.1 - r / 3600, .14, .8); burst('bandpass', 320, 900, 1.7, v * .5, { a: .25, wet: .8, dry: .3, at: r / 1500, pan: rel(e) }); }
    else if (e.t === 'surfhit') { const r = Math.hypot(e.x - G.sub.x, e.z - G.sub.z), v = clamp(1.15 - r / 3800, .16, 1); burst('lowpass', 1100, 60, 2.4, v * .9, { at: r / 1500, wet: 1, dry: .5, pan: rel(e) }); tone('sine', 66, 24, 1.6, v * .7, { at: r / 1500, a: .008 }); burst('bandpass', 620, 260, .9, v * .4, { at: r / 1500 + .05, wet: .8, dry: .3 }); }
    else if (e.t === 'gun') { const r = Math.hypot(e.x - G.sub.x, e.z - G.sub.z), v = clamp(1 - r / 3400, .05, .7) * (e.heavy ? 1.5 : .6); burst('bandpass', e.heavy ? 300 : 620, 180, .3, v * .4, { at: r / 1500, wet: .7, dry: .35, pan: rel(e) }); }
    else if (e.t === 'radio') { burst('bandpass', 1900, 1700, .16, .1, { q: 2 }); tone('square', 1040, 1040, .05, .025, { lp: 2200 }); }
    else if (e.t === 'heloned') { burst('lowpass', 1500, 60, 2.2, .6, { wet: 1, at: .4 }); }
    else if (e.t === 'mark') { tone('sine', 1320, 1320, .07, .08); tone('sine', 1760, 1760, .09, .08, { at: .09 }); }
    else if (e.t === 'click') tone('triangle', 740, 520, .04, .09);
    else if (e.t === 'tele') { tone('triangle', 1250, 1240, .28, .08, { wet: .1 }); tone('triangle', 1250, 1240, .28, .06, { at: .11, wet: .1 }); }
    else if (e.t === 'dead') {
      if (e.cause === 'implosion') { for (let i = 0; i < 9; i++) burst('bandpass', rnd(700, 3200), 240, .1, .3 + i * .07, { q: 6, at: i * .11, wet: .5 }); groan(1); burst('lowpass', 5200, 40, 3.4, 2, { at: 1, wet: 1 }); tone('sine', 90, 18, 2.6, 1.8, { at: 1, a: .003 }); }
      else { burst('lowpass', 2600, 50, 2.6, 1.2, { wet: 1 }); for (let i = 0; i < 8; i++) setTimeout(() => ready && groan(1), 500 + i * 650); }
      quiet = true;
    }
  }
  let quiet = false, creakT = 0;
  function update(G, dt, rel, scope) {
    if (!ready || !G) return; const s = G.sub, kn = s.v / KN, dead = !!s.dead, k = dead || quiet ? 0 : 1;
    set(own.hum.g.gain, k * (.018 + kn * .0042)); set(own.hum.o.frequency, 44 + kn * 2.6, .4); set(own.hum2.g.gain, k * (.008 + kn * .003)); set(own.hum2.o.frequency, 88.4 + kn * 5.2, .4);
    set(own.lfo.frequency, .7 + kn * .42); const sw = k * Math.min(.2, kn * .009); set(own.swish.g.gain, sw); set(own.lg.gain, sw * .7); set(own.swish.f.frequency, 160 + kn * 24); set(own.cav.g.gain, s.cav && k ? .06 : 0);
    set(own.wind.g.gain, scope ? .13 + G.season.sea * .16 : 0, .25); set(own.amb.g.gain, dead ? .2 : scope ? .06 : .12 + s.d * .0004); set(ext.frequency, scope ? 1500 : 5200, .3);
    const dg = dead ? 0 : clamp(G.alert * .3 + (G.hunted ? .3 : 0) + (G.margin > -8 ? .2 : 0) + s.stress * .35, 0, 1); set(own.d1.g.gain, .012 + dg * .1, 1.2); set(own.d2.g.gain, .01 + dg * .09, 1.2); set(own.d3.g.gain, dg * .07, 1.4);
    for (const q of G.ships) { let v = voices[q.id]; const on = q.hp > 0 && q.heard; if (!v) { if (!on) continue; v = voice(q.id, q.type !== 'land'); } set(v.g.gain, on ? clamp(Math.pow(10, (q.se - 44) / 24) * 1.6, 0, .8) : 0, .3); set(v.l.frequency, (q.type === 'land' ? .26 : .42) * q.v / KN + .4, .4); set(v.f.frequency, (q.type === 'land' ? 170 : 340) + 260 * clamp(1 - q.r / 1500, 0, 1), .4); if (v.p) set(v.p.pan, rel(q), .2); }
    let foe = null, run = null; for (const p of G.torps) p.own ? run = p : foe = p; if (foe && k) { const r = Math.max(5, foe.r || 900); set(own.foe.g.gain, clamp(60 / (r + 90), .02, .3)); set(own.foe.o.frequency, 560 + 420 * Math.exp(-r / 260)); } else set(own.foe.g.gain, 0);
    if (run) { const r = Math.hypot(run.x - s.x, run.z - s.z); set(own.run.g.gain, clamp(.07 * Math.exp(-r / 500), .004, .07)); } else set(own.run.g.gain, 0);
    // Skrovet pratar när det är för djupt
    creakT -= dt; if (s.stress > .03 && !dead && creakT <= 0) { groan(s.stress); creakT = lerp(6.5, .55, Math.pow(s.stress, 1.4)) * rnd(.6, 1.4); } else if (creakT <= 0 && s.d > 110 && !dead) { groan(.02); creakT = rnd(9, 18); }
    // Hjärtslag
    beat -= dt; if (!dead && (G.hunted || foe) && beat <= 0) { const rush = foe ? clamp(1 - (foe.r || 900) / 900, 0, 1) : 0, v = .2 + rush * .25; tone('sine', 58, 38, .16, v, { a: .01 }); tone('sine', 52, 34, .2, v * .75, { at: .19 - rush * .05, a: .01 }); tone('triangle', 150, 92, .09, v * .5, { a: .006, lp: 420 }); tone('triangle', 132, 84, .1, v * .36, { at: .19 - rush * .05, a: .006, lp: 380 }); beat = lerp(1.12, .52, rush); }
  }
  const say = (t => { try { const S = window.speechSynthesis; if (!S || !api.voice || muted) return; const v = S.getVoices().find(q => /^sv/i.test(q.lang)); if (!v) return; if (S.pending || S.speaking) S.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.volume = .8; u.rate = 1.04; u.pitch = .85; S.speak(u); } catch (e) { } });
  // Ubåtens egna slingor tystnar när man är i land
  function vila(v) { if (!ready) return; for (const k in own) if (own[k].g && own[k].g.gain) set(own[k].g.gain, v ? 0 : k === 'air' ? .03 : 0, .3); for (const k in voices) set(voices[k].g.gain, 0, .2); }
  const fx = { tone: (...a) => ready && tone(...a), burst: (...a) => ready && burst(...a), loop: (...a) => ready ? loop(...a) : null, osc: (...a) => ready ? osc(...a) : null, set, get ready() { return ready; } };
  const api = { fx, vila, start, on, update, say, voice: false, hasVoice: () => { try { return speechSynthesis.getVoices().some(q => /^sv/i.test(q.lang)); } catch (e) { return false; } }, reset() { quiet = false; if (!ready) return; for (const k in voices) { voices[k].g.gain.value = 0; } }, hush(v) { if (ready) set(master.gain, muted || v ? 0 : .9, .08); }, get muted() { return muted; }, set muted(m) { muted = m; if (ready) set(master.gain, m ? 0 : .9, .05); if (m) try { speechSynthesis.cancel(); } catch (e) { } } };
  return api;
}
