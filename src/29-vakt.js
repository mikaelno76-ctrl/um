/* ───────────────────────── INGENTING STULET: REGLERNA ─────────────────────────
   Tio dygn före Spärren. Fienden har en hemlig plan som lämnar riktiga spår.
   Runt spåren ligger allt det vanliga: sill, stockar, svågrar. Allt sparas som
   rena data, så att man kan lägga ner telefonen och fortsätta i morgon. */
const VAKT = (() => {
  const LEDER = { N: { namn: 'Furusundsleden', mot: 'från norr', spar: 'Furusund', lon: 18.93, lat: 59.665 }, M: { namn: 'Sandhamnsleden', mot: 'från öster', spar: 'Kanholmsfjärden', lon: 18.79, lat: 59.335 }, S: { namn: 'Landsortsleden', mot: 'från söder', spar: 'Mysingen', lon: 18.27, lat: 58.985 }, I: { namn: 'Vaxholm', mot: 'i mitten', spar: 'Vaxholm', lon: 18.37, lat: 59.40 } };
  const o = (id, namn, vid, led, lon, lat, roll, vittnen, ljus = 1) => ({ id, namn, vid, led, lon, lat, roll: roll.split(','), vittnen: vittnen.split(','), ljus });
  const ORTER = [
    o('furusund', 'Furusund', 'vid Furusund', 'N', 18.915, 59.662, 'vatten,brygga', 'ingemar,vilgot', 2), o('kapellskar', 'Kapellskär', 'utanför Kapellskär', 'N', 19.085, 59.715, 'redd,vatten', 'petra,ingemar', 2), o('arholma', 'Arholma', 'på Arholma', 'N', 19.11, 59.85, 'mast,o,brygga', 'vilgot'), o('soderarm', 'Söderarm', 'vid Söderarm', 'N', 19.405, 59.752, 'vatten', 'vilgot,ingemar', 0), o('norrtalje', 'Norrtälje', 'i Norrtälje', 'N', 18.70, 59.76, 'el', 'hassan', 4), o('blido', 'Blidö', 'på Blidö', 'N', 18.89, 59.61, 'o,brygga', 'ingemar'), o('rodloga', 'Rödlöga', 'på Rödlöga', 'N', 19.17, 59.60, 'o,vatten', 'vilgot,tore', .5),
    o('sandhamn', 'Sandhamn', 'utanför Sandhamn', 'M', 18.915, 59.288, 'redd,brygga,vatten', 'petra,gunbritt', 2), o('kanholm', 'Kanholmsfjärden', 'på Kanholmsfjärden', 'M', 18.77, 59.34, 'vatten', 'gunbritt', 0), o('moja', 'Möja', 'på Möja', 'M', 18.895, 59.43, 'o,brygga,vatten', 'gunbritt'), o('stavsnas', 'Stavsnäs', 'i Stavsnäs', 'M', 18.69, 59.29, 'mast,brygga', 'gunbritt', 1.5), o('gustavsberg', 'Gustavsberg', 'i Gustavsberg', 'M', 18.39, 59.327, 'el', 'hassan', 4), o('runmaro', 'Runmarö', 'på Runmarö', 'M', 18.77, 59.275, 'o,brygga', 'gunbritt'), o('hogarna', 'Svenska Högarna', 'vid Svenska Högarna', 'M', 19.505, 59.443, 'vatten,o', 'tore', .3),
    o('landsort', 'Landsort', 'utanför Landsort', 'S', 17.865, 58.742, 'redd,vatten', 'petra,tore', 1), o('nynas', 'Nynäshamn', 'i Nynäshamn', 'S', 17.95, 58.905, 'el,brygga', 'hassan,birgitta', 4), o('uto', 'Utö', 'på Utö', 'S', 18.31, 58.965, 'mast,o,brygga', 'nadja'), o('mysingen', 'Mysingen', 'på Mysingen', 'S', 18.27, 59.005, 'vatten', 'nadja,birgitta', 0), o('dalaro', 'Dalarö', 'vid Dalarö', 'S', 18.41, 59.133, 'brygga,vatten', 'birgitta', 2), o('orno', 'Ornö', 'på Ornö', 'S', 18.44, 59.05, 'o,brygga', 'birgitta,nadja'), o('huvudskar', 'Huvudskär', 'vid Huvudskär', 'S', 18.57, 58.963, 'vatten,o', 'tore,nadja', .3),
    o('vaxholm', 'Vaxholm', 'vid Vaxholm', 'I', 18.345, 59.403, 'brygga,vatten', 'kent', 3), o('rindo', 'Rindö', 'vid Rindö', 'I', 18.42, 59.40, 'o,brygga,vatten', 'sture', 1.5), o('oxdjupet', 'Oxdjupet', 'vid Oxdjupet', 'I', 18.455, 59.387, 'vatten', 'sture,kent', .5)
  ], ORT = Object.fromEntries(ORTER.map(q => [q.id, q])), T = VTEXT;
  // Vad varje förberedelse lämnar efter sig
  const SPAR = { matning: ['ljud', 'periskop', 'foremal'], sista: ['huvud', 'ljud', 'foremal'], dykare: ['ljus', 'stuga', 'bat', 'huvud'], el: ['stangsel', 'dronare'], mast: ['avbrott', 'dronare'], minor: ['plask', 'foremal'], fartyg: ['fartyg', 'dronare', 'fraga'] }, ROLL = { matning: 'vatten', sista: 'vatten', dykare: 'o', el: 'el', mast: 'mast', minor: 'vatten', fartyg: 'redd' };
  // Hur bra varje enhet är på varje sorts händelse, och vem som kan stoppa vad
  const PA = { vatten: { gotland: .82, visby: .92, heli: .5, jagare: .2, utredare: .42 }, land: { gotland: .12, visby: .12, heli: .42, jagare: .92, utredare: .84 }, redd: { gotland: .4, visby: .45, heli: .55, jagare: .72, utredare: .85 } }, SORT = { ljud: 'vatten', foremal: 'vatten', periskop: 'vatten', plask: 'vatten', huvud: 'land', fartyg: 'redd' }, sort = t => SORT[t] || 'land';
  const STOPPAR = { matning: 'visby', sista: 'visby', minor: 'visby', dykare: 'jagare', el: 'jagare', mast: 'jagare', fartyg: 'jagare' };

  function skapa(season, seed) {
    const S = { v: 1, r: seed >>> 0, fro: seed % 997, season, d: 0, D: 0, typ: '', led: '', forst: '', prep: [], ev: [], svar: [], tid: [], dagbok: [], vet: 0, vet0: 0, fortro: 3, sparr: 'I', flytt: null, hojd: 0, bytt: 0, skyndat: 0, sken: 0, avbrott: 0, ut: {}, samtal: 2, syn: [], slut: null, uid: 1, nsyn: 0, sture: 0 };
    const q = rnd(S); S.typ = q < .74 ? 'anfall' : q < .9 ? 'prov' : 'inget'; S.led = S.forst = 'NMS'[rnd(S) * 3 | 0]; S.D = rnd(S) < .5 ? 9 : 10; if (S.typ !== 'inget') lagg(S, 1);
    S.dagbok.push({ d: 0, val: 'borjan', text: S.typ === 'inget' ? T.DAGBOK.inget[0] : ta(S, T.DAGBOK.borjan) }); gryning(S); return S;
  }
  function rnd(S) { let t = S.r = S.r + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const R = (S, a, b) => a + (b - a) * rnd(S), ta = (S, l) => l[rnd(S) * l.length | 0], blanda = (S, l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(S) * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Planen: vad som ska göras, var och när
  function lagg(S, d1) {
    const plats = (roll, led) => ta(S, ORTER.filter(q => q.led === led && q.roll.includes(roll))).id, P = S.prep, har = id => P.some(p => p.id === id && p.st !== 'borta'), b = d1 - 1;
    const ny = (id, led, dagar) => { if (!har(id)) P.push({ id, ort: plats(ROLL[id], led), led, dagar: dagar.map(x => x + b), klar: dagar[dagar.length - 1] + b + 1, st: 'pa', funnen: 0, n: 0 }); }, prov = S.typ === 'prov';
    ny('matning', S.led, [1 + (rnd(S) * 2 | 0), 3, 5].slice(0, prov ? 2 : 3)); ny('fartyg', S.led, [3, 5, 7]); if (prov) { ny('el', S.led, [4, 6]); return; }
    const val = blanda(S, ['dykare', 'el', 'mast', 'minor']).slice(0, rnd(S) < .45 ? 4 : 3); if (val.includes('dykare')) ny('dykare', S.led, [2, 4, 6, 8]); if (val.includes('el')) ny('el', S.led, [4, 6]); if (val.includes('mast')) ny('mast', S.led, [5, 7]); if (val.includes('minor')) ny('minor', S.led, [6, 8]); ny('sista', 'I', [5, 7]);
  }
  const klock = (S, a, b) => Math.round(R(S, a, b) * 12) * 5; // minuter
  const VATTEN = ['ljud', 'foremal', 'periskop', 'huvud', 'plask', 'bat'], fyll = (S, t, ort, x = {}) => t.replace(/\{p\}/g, VATTEN.includes(x.t) && ort.roll.length > 1 ? ort.vid.replace(/^(på|i) /, 'vid ') : ort.vid).replace(/\{g\}/g, { juli: 'sexton', november: 'sju', februari: 'en och en halv' }[S.season] || 'åtta').replace(/\{f\}/g, x.f || 'Oriana');

  function handelse(S, typ, ort, x) {
    const D = T.TYP[typ], O = ORT[ort], sant = x.sant, or = sant || x.sken ? null : ta(S, D.o), sv = {}; for (const k in D.fr) sv[k] = ta(S, (sant || x.sken ? D.s : or)[k]);
    const v = typ === 'stangsel' || (typ === 'avbrott' && rnd(S) < .6) ? 'hassan' : typ === 'fartyg' ? (O.vittnen.includes('petra') ? 'petra' : ta(S, O.vittnen)) : ta(S, O.vittnen.filter(q => q !== 'petra' && q !== 'hassan').length ? O.vittnen.filter(q => q !== 'petra' && q !== 'hassan') : O.vittnen);
    const natt = ['ljus', 'plask', 'huvud', 'ljud', 'stangsel', 'avbrott', 'bat'].includes(typ), kl = natt && rnd(S) < .75 ? klock(S, 4.6, 7.5) : klock(S, 7.5, 21.5);
    const e = { id: S.uid++, d: S.d, kl, typ, ort, led: O.led, v, text: fyll(S, ta(S, D.rap), O, { f: x.f, t: typ }), sv, sant: sant ? 1 : 0, prep: x.prep || null, sken: x.sken ? 1 : 0, or: or ? or.id : null, st: 'ny', tror: null, fragat: [], ut: null }; if (v === 'sture') S.sture++; S.ev.push(e); return e;
  }
  /* Ett nytt dygn: riktiga spår först, sedan allt annat som händer i en skärgård */
  function gryning(S) {
    S.d++; S.ut = {}; S.samtal = 2; S.svar = []; S.nsyn = 0; if (S.flytt) { S.sparr = S.flytt; S.flytt = null; }
    const nu = []; for (const p of S.prep) if (p.st === 'pa' && p.dagar.includes(S.d) && nu.length < 2 + (S.d > 6)) { const s = SPAR[p.id], typ = s[Math.min(p.n, s.length - 1)], ort = typ === 'fraga' || typ === 'huvud' || typ === 'bat' ? (ORT[p.ort].roll.includes('brygga') ? p.ort : ta(S, ORTER.filter(q => q.led === p.led && q.roll.includes('brygga'))).id) : p.ort; p.n++; nu.push(handelse(S, typ, ort, { sant: 1, prep: p.id, f: S.skepp || (S.skepp = ta(S, T.SKEPP)) })); }
    if (S.sken > 0) { S.sken--; const led = S.skenled || (S.skenled = ta(S, ['N', 'M', 'S'].filter(l => l !== S.led))); nu.push(handelse(S, ta(S, ['ljud', 'periskop']), ta(S, ORTER.filter(q => q.led === led && q.roll.includes('vatten'))).id, { sken: 1 })); }
    const mal = Math.min(4, S.d === 1 ? 3 : 3 + (rnd(S) < .45 ? 1 : 0)), nyss = S.ev.filter(e => e.d >= S.d - 2).map(e => e.typ); let vakt = 0;
    while (nu.length < mal && vakt++ < 60) { const s = S.sture < Math.ceil(S.d / 3) && !nu.some(e => e.v === 'sture'), O = s ? ORT[rnd(S) < .6 ? 'rindo' : 'oxdjupet'] : ta(S, ORTER), typ = ta(S, Object.keys(T.TYP).filter(t => T.TYP[t].roll.split(',').some(q => O.roll.includes(q)))); if (!typ || nu.some(e => e.typ === typ || e.ort === O.id) || nyss.includes(typ) && rnd(S) < .7) continue; nu.push(handelse(S, typ, O.id, { f: ta(S, T.SKEPP.filter(q => q !== S.skepp)) })); }
    nu.sort((a, b) => a.kl - b.kl); return S;
  }
  const dagens = S => S.ev.filter(e => e.d === S.d), antal = S => S.fortro < 1.2 ? 2 : 3, kvar = S => antal(S) - Object.keys(S.ut).length, oppna = S => S.ev.filter(e => e.st !== 'lost' && !e.ut && e.d >= S.d - 3);
  function skicka(S, enh, id) { const e = S.ev.find(q => q.id === id); if (!e || S.ut[enh] || kvar(S) <= 0 || e.ut) return null; S.ut[enh] = id; e.ut = enh; if (enh === 'heli') { const r = prova(S, enh, e); S.svar.push(r); r.sedd = 1; e.ut = null; return r; } return true; }
  function kalla(S, enh) { const id = S.ut[enh]; if (!id || enh === 'heli') return; delete S.ut[enh]; const e = S.ev.find(q => q.id === id); if (e) e.ut = null; }

  // Vad hittar den som skickas dit?
  function prova(S, enh, e) {
    const D = T.TYP[e.typ], O = ORT[e.ort], p = e.prep && S.prep.filter(q => q.id === e.prep && q.st !== 'borta').pop(), alder = S.d - e.d, k = PA[sort(e.typ)][enh] * (alder > 1 ? .72 : 1), tr = rnd(S), tyst = T.ENH[enh].tyst, r = { enh, ev: e.id, d: S.d, text: '', typ: 'tomt' }; if (!tyst) { S.vet += e.sant ? 1 : .35; S.nsyn++; S.syn.push({ d: S.d, enh, ort: e.ort, led: e.led }); }
    const kan = p && STOPPAR[p.id] === enh && p.st === 'pa';
    if (e.sant) {
      const sakrat = e.st === 'fynd'; if (tr < (sakrat ? .97 : k)) {
        if (kan && (p.id !== 'fartyg' || sakrat || rnd(S) < .4)) { p.st = 'stopp'; p.funnen = 1; e.st = 'lost'; r.typ = 'stopp'; r.text = T.STOPP[p.id]; S.vet += 1.6; S.fortro = Math.min(5, S.fortro + .9); S.nystopp = (S.nystopp || []).concat(p.id); for (const q of S.ev) if (q.prep === p.id && q.sant) q.st = 'lost'; }
        else { e.st = 'fynd'; if (p) p.funnen = 1; r.typ = 'fynd'; r.text = D.fynd; S.fortro = Math.min(5, S.fortro + (sakrat ? .1 : .5)); }
      } else { r.text = ta(S, T.TOMT[enh]); if (!tyst) S.fortro -= .2; }
    } else if (e.sken && tr < k) { e.st = 'lost'; r.typ = 'sken'; r.text = T.SKEN.svar; S.fortro = Math.min(5, S.fortro + .3); S.skenkand = e.led; }
    else if (tr < k) { const or = D.o.find(q => q.id === e.or); e.st = 'lost'; r.typ = 'falskt'; r.text = or.svar; r.or = or.id; r.kort = or.kort; if (!tyst) S.fortro -= .38; else S.fortro -= .04; }
    else { r.text = ta(S, T.TOMT[enh]); if (!tyst) S.fortro -= .26; }
    S.fortro = clamp(S.fortro, 0, 5); return r;
  }
  const bevis = S => new Set(S.prep.filter(p => p.funnen).map(p => p.id)).size;
  function ring(S, id, nyckel) { const e = S.ev.find(q => q.id === id); if (!e) return null; if (!e.ringt) { if (S.samtal <= 0) return null; S.samtal--; e.ringt = 1; } if (nyckel && !e.fragat.includes(nyckel)) e.fragat.push(nyckel); return nyckel ? e.sv[nyckel] : T.VITTNEN[e.v].hej; }
  function flytta(S, led) { S.flytt = led === S.sparr ? null : led; }
  function hoj(S) { if (S.hojd) return; S.hojd = S.d; S.fortro = clamp(S.fortro - (bevis(S) >= 2 ? .1 : .7), 0, 5); S.vet += 1; }

  /* Natten, del ett: styrkorna svarar */
  function kvall(S) { S.vet0 = S.vet; S.nystopp = []; const ut = []; for (const enh in S.ut) if (enh !== 'heli') { const e = S.ev.find(q => q.id === S.ut[enh]); e.ut = null; const r = prova(S, enh, e); S.svar.push(r); ut.push(r); } if (S.flytt) { S.vet += .8; } if (S.hojd && bevis(S) < 2) S.fortro = clamp(S.fortro - .12, 0, 5); S.fortro = clamp(S.fortro + (S.nsyn ? 0 : .05), 0, 5); return ut; }
  /* Del två: fienden tänker om. Reglerna säger vad som är möjligt, någon annan får välja. */
  function mojligt(S) {
    if (S.typ === 'inget' || S.avbrott) return []; const stopp = S.prep.filter(p => p.st === 'stopp').length, dv = S.vet - S.vet0, l = [['fortsatt', 5]]; if (S.typ === 'prov') return l; if (dv >= 1.5) l.push(['ligg_lagt', 2]); if (S.vet >= 2 && S.sken === 0 && !S.skenled && S.d < 9) l.push(['skenmanover', 2.4]); if (S.d <= 5 && !S.bytt && (stopp >= 2 || (S.flytt || S.sparr) === S.led && S.vet >= 3)) l.push(['byt_led', 3]); if (S.vet >= 5 && S.d >= 6 && !S.skyndat && S.D > S.d + 1) l.push(['skynda', 2.6]); if (S.d >= 6 && stopp >= 4) l.push(['avbryt', stopp >= 5 ? 3 : 1]); return l;
  }
  function valj(S) { const l = mojligt(S); if (!l.length) return null; let q = rnd(S) * l.reduce((a, b) => a + b[1], 0); for (const [n, w] of l) if ((q -= w) <= 0) return n; return l[0][0]; }
  function fienden(S, val, text) {
    if (S.typ === 'inget') { return; } if (S.avbrott) return; if (!mojligt(S).some(q => q[0] === val)) val = valj(S);
    if (val === 'ligg_lagt') for (const p of S.prep) if (p.st === 'pa') { p.dagar = p.dagar.map(d => d > S.d ? d + 1 : d); if (p.klar > S.d) p.klar++; }
    if (val === 'skenmanover') { S.sken = 2; } if (val === 'skynda') { S.skyndat = S.d; S.D = Math.max(S.d + 1, S.D - 1); }
    if (val === 'byt_led') { S.bytt = S.d; S.led = ta(S, ['N', 'M', 'S'].filter(l => l !== S.led)); for (const p of S.prep) if (p.st === 'pa' && p.led !== 'I') p.st = 'borta'; lagg(S, S.d + 1); for (const p of S.prep) if (p.st === 'pa' && p.led === S.led) p.dagar = p.dagar.map(d => d > S.d + 2 ? d - 1 : d); }
    if (val === 'avbryt') { S.avbrott = S.d; S.sken = 0; for (const p of S.prep) if (p.st === 'pa') p.st = 'borta'; }
    const st = (S.nystopp || []).map(id => T.DAGBOK.stopp[id]); S.dagbok.push({ d: S.d, val, text: text || `Natt ${S.d + 1}. ` + (st.length ? st.join(' ') + ' ' : '') + (() => { const l = T.DAGBOK[S.typ === 'prov' && val === 'fortsatt' ? 'prov' : val], n = l.filter(q => !S.dagbok.some(d => d.text.includes(q))); return ta(S, n.length ? n : l); })(), stopp: S.nystopp || [] });
  }
  const klarnat = (S, p) => p.st === 'pa' && p.klar <= S.D + 1;
  /* Är det i natt? */
  function gor_slut(S) {
    if (S.typ === 'anfall' && !S.avbrott && S.d >= S.D) { const lag = S.flytt || S.sparr, P = id => { const p = S.prep.filter(q => q.id === id && q.st !== 'borta').pop(); return !p ? 'nej' : p.st === 'stopp' ? 'stopp' : 'klar'; }; S.slut = { how: 'anfall', d: S.d, led: S.led, sparr: lag, lage: lag === S.led ? 'ratt' : lag === 'I' ? 'mitt' : 'fel', hojd: S.hojd ? 1 : 0, matning: P('matning'), sista: P('sista'), dykare: P('dykare'), el: P('el'), mast: P('mast'), minor: P('minor'), fartyg: P('fartyg'), season: S.season }; return S.slut; }
    if (S.d >= 10) { S.slut = { how: 'lugnt', d: S.d, season: S.season }; return S.slut; } return null;
  }
  function rakna(S) { const r = S.ev.filter(e => e.sant || e.sken), f = S.ev.filter(e => !e.sant && !e.sken), stopp = S.prep.filter(p => p.st === 'stopp'); return { riktiga: S.ev.filter(e => e.sant).length, falska: f.length, sken: S.ev.filter(e => e.sken).length, trodd: S.ev.filter(e => e.sant && e.tror === 'allvar').length, sillar: f.filter(e => e.tror === 'allvar').length, markta: S.ev.filter(e => e.tror).length, stoppade: stopp.length, alla: new Set(S.prep.filter(p => p.st !== 'borta' || p.led === S.led).map(p => p.id)).size, jagade: S.ev.filter(e => !e.sant && !e.sken && e.st === 'lost').length }; }

  /* ── Tidningen ── gårdagens rapporter och det folk har sett av oss */
  function tidning(S) {
    const d = S.d, ig = S.ev.filter(e => e.d === d - 1), syn = S.syn.filter(q => q.d === d - 1), sv = S.ev.filter(e => e.st === 'lost' && e.or && S.sistsvar && S.sistsvar.some(r => r.ev === e.id && !T.ENH[r.enh].tyst)), tung = ['fartyg', 'foremal', 'periskop', 'stangsel', 'avbrott', 'ljus', 'dronare', 'huvud', 'plask', 'ljud', 'stuga', 'fraga', 'bat'];
    let N = { d, typ: 'lugn', rub: '', ing: '', bild: 'person', v: null, vikt: 0 }; const L = T.BLAD.lugn[S.season] || T.BLAD.lugn.juli, e = ig.slice().sort((a, b) => tung.indexOf(a.typ) - tung.indexOf(b.typ))[0], sattj = (q, ort, t) => q.map(s => fyll(S, s, ort || ORT.vaxholm, { t })), blad = (e, k = 0) => sattj(T.BLAD[e.typ][(e.id + (S.fro || 0) + k) % 3], ORT[e.ort], e.typ);
    if (d === 1 || !e) { const q = L[S.fro & 1]; N.rub = q[0]; N.ing = q[1]; N.bild = S.fro & 1 ? 'person' : 'lugn'; if (S.fro & 1) N.v = { juli: 'gunbritt', november: 'birgitta', februari: 'ingemar' }[S.season]; }
    else if (sv.length && (S.fro + d) % 4 < 3) { const f = sv[0], q = sattj(T.PUTS[f.or] || T.PUTS.alla, ORT[f.ort], f.typ); N.typ = 'puts'; N.rub = q[0]; N.ing = q[1]; N.bild = { sill: 'visby', stock: 'visby', sal: 'sal', skarv: 'periskop', alg: 'stangsel' }[f.or] || 'person'; N.v = f.v; N.ev = f.id; }
    else if (d >= 8 && (S.fro + d) % 2) { const q = T.SVART[Math.min(2, d - 8)]; N.typ = 'svart'; N.rub = q[0]; N.ing = q[1]; N.bild = 'ljus'; }
    else { const q = blad(e); N.typ = e.typ; N.rub = q[0]; N.ing = q[1]; N.ev = e.id; N.v = e.v; N.bild = { fartyg: 'fartyg', foremal: 'farja', stangsel: 'stangsel', ljus: 'ljus', stuga: 'ljus', periskop: 'periskop', huvud: 'sal', dronare: 'person', plask: 'person' }[e.typ] || 'person'; if (e.v === 'sture') N.bild = 'person'; }
    N.vikt = d === 1 ? 0 : d >= 8 ? 2 : d >= 4 || N.typ === 'svart' ? 1 : 0; const sm = []; if (syn.length && N.typ !== 'puts') { const q = syn[0]; sm.push(sattj(T.MARIN[q.enh], ORT[q.ort], q.enh === 'jagare' ? '' : 'ljud')); } const e2 = ig.filter(q => q !== e && q.id !== N.ev)[0]; if (e2 && d > 1) sm.push(blad(e2)); N.sma = sm.slice(0, 2); const nn = T.NOTIS.length, f0 = S.fro || 0; N.notis = [T.NOTIS[(f0 + d * 7) % nn], T.NOTIS[(f0 + d * 7 + 11) % nn]]; return brod(S, N);
  }
  const SLUT = ['Polisen vill gärna ha tips, men inte fler teckningar.', 'Marinen svarar att den inte kommenterar det den inte kommenterar.', 'Grannen har sett samma sak, men från andra hållet.', 'Handlaren har fått frågan elva gånger och säljer nu kaffe till.', 'Tidningen har sökt kommunen, som har sökt någon annan.', 'Hunden vägrar gå dit.', 'En insamling till bättre belysning har fått in fyrtio kronor.'];
  function brod(S, N) { const e = S.ev.find(q => q.id === N.ev); if (!e || N.typ === 'puts') { N.brod = N.typ === 'puts' ? 'Försvarsministern läste nyheten till frukosten. Hon har bett om en förklaring, helst en kort.' : N.typ === 'svart' ? 'Tidningen utkommer som vanligt så länge det finns papper. Papperet kommer med båten.' : SLUT[S.fro % SLUT.length]; return N; } const k = Object.keys(e.sv)[(e.id + S.fro) % Object.keys(e.sv).length], W = T.VITTNEN[e.v]; N.citat = e.sv[k]; N.brod = `"${e.sv[k].replace(/"/g, '').replace(/\.$/, '')}", säger ${W.namn}, ${W.ar}, till tidningen. ${SLUT[(S.fro + S.d) % SLUT.length]}`; return N; }
  const minister = S => T.MINISTER.find(q => S.fortro >= q[0])[1];
  /* Stabens löjtnant räknar högt. Hon vet inget som du inte vet. */
  function moa(S) {
    const all = S.ev.filter(e => e.tror === 'allvar' || e.st === 'fynd' || e.st === 'lost' && e.sant), n = { N: 0, M: 0, S: 0 }; for (const e of all) if (n[e.led] != null) n[e.led]++; const s = Object.entries(n).sort((a, b) => b[1] - a[1]), ob = S.ev.filter(e => e.st === 'fynd' && e.sant); if (S.d === 1) return 'Allting ser likadant ut på papper. Ring dem om du är osäker, folk berättar mer när man frågar.'; if (ob.length) { const e = ob[ob.length - 1], p = e.prep; return `${T.TYP[e.typ].rub} ${ORT[e.ort].vid} är bekräftat. ${STOPPAR[p] === 'visby' ? 'Korvetten kan stoppa det.' : 'Kustjägarna kan stoppa det.'}`; } if (S.skenkand) return `Någon lade ut en högtalare åt oss vid ${LEDER[S.skenkand].namn}. Då vill de väl att vi är där.`; if (s[0][1] >= 2 && s[0][1] > s[1][1]) return `${s[0][1]} av dem vi tror på ligger längs ${LEDER[s[0][0]].namn}. Det behöver inte betyda något.`; if (S.sparr === 'I' && !S.flytt && S.d > 5) return 'Spärren ligger kvar i Vaxholm. Därifrån når vi alla leder, men ingen av dem i tid.'; if (!S.ev.some(e => e.tror)) return 'Du kan märka rapporterna som Allvar eller Sill. Det hjälper när de blir många.'; return 'Jag ser inget mönster än. Det kan bero på att det inte finns något.';
  }
  /* Det här följer med in i Spärren, i ord */
  function foljder(F) {
    const r = [], a = (bra, t) => r.push([bra, t]); a(F.lage === 'ratt' ? 1 : F.lage === 'mitt' ? 0 : -1, F.lage === 'ratt' ? `De kommer genom ${LEDER[F.led].namn}, precis där du står. Du hinner först.` : F.lage === 'mitt' ? `De kommer genom ${LEDER[F.led].namn}. Du låg i Vaxholm och hinner nästan.` : `De kommer genom ${LEDER[F.led].namn}. Du låg vid ${LEDER[F.sparr].namn}. De är nära när du kommer fram.`);
    if (F.minor === 'stopp') a(1, 'Deras minor är dina nu. Plutonerna har två laddningar var.'); else if (F.minor === 'klar') a(-1, 'HMS Härnösand gick på en mina i natt. Hon flyter, men inte rakt.'); if (F.dykare === 'stopp') a(1, 'Dykarna sitter i förvar. Färre kommer mot fortet.'); else if (F.dykare === 'klar') a(-1, 'Dykarna var redan på plats. Fortet på Stora Vakten är taget.'); if (F.el === 'stopp') a(1, 'Strömmen är kvar.'); else if (F.el === 'klar') a(-1, 'Strömmen är borta. Fortets kanon måste vevas för hand.'); if (F.mast === 'stopp') a(1, 'Radion fungerar, och deras låda i masten ljuger för dem.'); else if (F.mast === 'klar') a(-1, 'Masten är tyst. Dina order når fram långsamt.'); if (F.fartyg === 'stopp') a(1, 'Ett landstigningsfartyg mindre. Det ligger i förvar bland potatisen.'); else if (F.fartyg === 'klar') a(-1, 'Lastfartyget öppnade luckan. Den andra gruppen kommer tätt efter den första.'); if (F.matning === 'stopp' || F.sista === 'stopp') a(1, 'De har aldrig fått mäta klart leden, så de går sakta.'); a(F.hojd ? 1 : -1, F.hojd ? 'Beredskapen var höjd. Alla är på plats med full last.' : 'Beredskapen var normal. Hälften av robotarna ligger kvar i förrådet.'); return r;
  }
  return { LEDER, ORTER, ORT, STOPPAR, PA, sort, skapa, rnd, gryning, dagens, antal, kvar, oppna, skicka, kalla, ring, flytta, hoj, kvall, mojligt, valj, fienden, gor_slut, rakna, tidning, minister, moa, foljder, bevis, fyll, klocka: m => `${String(m / 60 | 0).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}` };
})();
