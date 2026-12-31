/* ───────────────────────── AI:N I STABEN ─────────────────────────
   Claude skriver rapporterna och tidningen, svarar i telefonen och väljer hur
   fienden tänker om. Reglerna bestämmer vad som är sant, och skribenten får
   aldrig veta det. Utan Claude används de färdiga texterna. */
const VAKTAI = (() => {
  const T = VTEXT, V = VAKT, FORM = 'Skriv på svenska med korta, vardagliga meningar. Torr humor är välkommen, slapstick är det inte. Fienden har inget namn och inget land. Nämn aldrig verkliga personer, företag, tidningar eller stater. Inget blod.';
  const text = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '', ok = v => v.length > 7;
  async function fraga(p, ms, signal) { const s = ORDERS.sample; if (!s) return null; const c = new AbortController(), t = setTimeout(() => c.abort(), ms); if (signal) signal.addEventListener('abort', () => c.abort()); try { return await s.json(p, { cache: false, effort: 'low', signal: c.signal }); } catch (e) { ORDERS.tappa(e); return null; } finally { clearTimeout(t); } }
  const tid = S => ({ juli: 'juli, ljusa nätter', november: 'november, mörkt och blåsigt', februari: 'februari, is och polarkyla' }[S.season]);

  /* Dygnets rapporter och tidningens förstasida */
  async function skriv(S, N, signal) {
    const E = V.dagens(S), led = S.ev.find(e => e.id === N.ev), W = led && T.VITTNEN[led.v], tyst = S.d < 4 ? 'vardagligt, nästan mysigt, med något litet som skaver' : S.d < 8 ? 'oroligt, folk pratar om det i butiken' : 'spänt, folk hamstrar och sover dåligt, men låtsas inte om det';
    const j = await fraga(`Du skriver texterna i ett svenskt spel om de tio dygnen före ett möjligt anfall mot Stockholms skärgård. Mest är det falska alarm. Känslan ska krypa fram ur vardagliga detaljer. Det är dygn ${S.d} av 10, ${tid(S)}. Tonen nu: ${tyst}.
${FORM}

RAPPORTER ATT SKRIVA OM. Var och en ska låta som just det vittnet, i första eller tredje person, 1–2 meningar och högst 32 ord. Behåll sakinnehållet exakt. Lägg inte till någon ny iakttagelse, inget mått, inget klockslag och inget som antyder om det är farligt eller ofarligt. Spelaren ska själv ta reda på det.
${E.map(e => `${e.id}: ${V.klocka(e.kl)}, ${V.ORT[e.ort].namn}. "${e.text}" Vittne: ${T.VITTNEN[e.v].namn}, ${T.VITTNEN[e.v].ar}, ${T.VITTNEN[e.v].yrke}. ${T.VITTNEN[e.v].drag}`).join('\n')}

TIDNINGEN heter Farledsposten och är påhittad. Skriv dagens förstasida.
Huvudnyhetens innehåll: "${N.rub}. ${N.ing}"${W ? ` Vittnet heter ${W.namn}, ${W.ar}, ${W.yrke}.` : ''}
${N.citat ? `Det här citatet ska stå med ordagrant i brödtexten: "${N.citat}"` : ''}
Rubriken får högst 7 ord. Ingressen högst 28 ord. Brödtexten 2–3 meningar, högst 45 ord. Hitta inte på nya iakttagelser. Skriv också två notiser om vardagen på öarna, med högst 20 ord var. De ska vara roliga och ha något litet oroande i sig, mer ju längre dygnen går.

Svara med ENBART detta JSON-objekt:
{"rapporter":{"<id>":"text"},"rubrik":"","ingress":"","brod":"","notiser":[{"rubrik":"","text":""},{"rubrik":"","text":""}]}`, 45000, signal);
    if (!j || typeof j !== 'object') return false; for (const e of E) { const t = text(j.rapporter && j.rapporter[e.id], 260); if (ok(t)) e.ai = t; } const a = text(j.rubrik, 80), b = text(j.ingress, 260), c = text(j.brod, 420); if (ok(a) && ok(b)) { N.rub = a.replace(/[.]$/, ''); N.ing = b; if (ok(c)) N.brod = c; const n = (Array.isArray(j.notiser) ? j.notiser : []).map(q => [text(q && q.rubrik, 40), text(q && q.text, 170)]).filter(q => q[0] && ok(q[1])).slice(0, 2); if (n.length === 2) N.notis = n; } return true;
  }
  /* Fiendens chef väljer bland det som är möjligt i natt */
  const VAL = { fortsatt: 'fortsätt enligt planen', ligg_lagt: 'ligg still ett dygn och låt dem tröttna', skenmanover: 'lägg ut falska spår i en annan farled', byt_led: 'överge den här farleden och börja om i en annan', skynda: 'gå till anfall ett dygn tidigare', avbryt: 'avbryt allt och åk hem' };
  async function fienden(S, signal) {
    const l = V.mojligt(S).map(q => q[0]); if (!l.length) return null; const syn = S.syn.filter(q => q.d === S.d).map(q => `${T.ENH[q.enh].namn} ${V.ORT[q.ort].vid}`), st = (S.nystopp || []).map(id => T.PREP[id]), kvar = S.prep.filter(p => p.st === 'pa').map(p => T.PREP[p.id]), prov = S.typ === 'prov';
    const j = await fraga(`Du är kapten på en liten främmande ubåt i Stockholms skärgård, i ett svenskt spel. Du för dagbok. Du är trött, torr och yrkeskunnig. Dina största problem är sill, svenska farbröder på bryggor som vinkar, och dina egna överordnade.
${FORM}

LÄGET, natt ${S.d + 1}. ${prov ? 'Ni ska aldrig anfalla. Ni är här för att se hur svenskarna reagerar.' : `Anfallet är planerat till dygn ${S.D}. Ni använder ${V.LEDER[S.led].namn}.`}
Kvar att göra: ${kvar.join(', ') || 'inget'}.
Stoppat av svenskarna i natt: ${st.join(', ') || 'inget'}.
Svenskar ni såg i dag: ${syn.join(', ') || 'inga alls'}.
Tidigare i dagboken: ${S.dagbok.slice(-2).map(q => '"' + q.text + '"').join(' ')}

VÄLJ ETT av: ${l.map(q => `"${q}" (${VAL[q]})`).join(', ')}. Ha ett skäl. Panik inte i onödan. Avbryt bara om det mesta har gått förlorat.
Skriv sedan dagbokens rader för natten: börja med "Natt ${S.d + 1}.", högst 45 ord, konkret och lite sorglustigt. Nämn det ni förlorade i natt om ni förlorade något.

Svara med ENBART detta JSON-objekt: {"val":"","dagbok":""}`, 22000, signal);
    if (!j || !l.includes(j.val)) return null; const t = text(j.dagbok, 420); return { val: j.val, text: ok(t) ? t : '' };
  }
  /* Samtalet: vittnet vet bara det vittnet har sett */
  async function svara(S, e, hist, q, onText, signal) {
    const s = ORDERS.sample, W = T.VITTNEN[e.v], D = T.TYP[e.typ]; if (!s) return null; const p = `Du spelar ${W.namn}, ${W.ar} år, ${W.yrke}, ${W.led === '*' ? 'som arbetar på' : 'som bor på eller vid'} ${W.bor}, i ett svenskt spel. ${W.drag} Det är ${tid(S)}. Någon från marinens stab ringer om det du har anmält. Vattnet håller ${{ juli: 16, november: 7, februari: 1 }[S.season]} grader.
${FORM}

DIN ANMÄLAN, ${V.klocka(e.kl)}, ${V.ORT[e.ort].vid}: "${e.ai || e.text}"
DET HÄR VET DU, OCH INGET MER:
${Object.entries(D.fr).map(([k, f]) => `- ${f} ${e.sv[k]}`).join('\n')}

Svara på frågan i rollen, 1–3 meningar och högst 45 ord. Ge bara det som frågan gäller, inte allt på en gång. Frågar de om något du inte vet, säg det på ditt eget sätt. Hitta aldrig på en ny iakttagelse som skulle kunna avgöra vad det var. Du får gärna ha en egen teori, men säg att det är en gissning. Vill de prata om annat får de det, kort. Bara repliken, utan citattecken.
${hist.length ? '\nSAMTALET HITTILLS\n' + hist.map(h => (h[0] ? 'Staben: ' : W.namn + ': ') + h[1]).join('\n') : ''}
Staben: ${q.slice(0, 400)}
${W.namn}:`;
    try { const { text: t } = await s(p, { cache: false, effort: 'low', signal, onText: ({ text }) => onText && onText(text) }); return text(t, 500).replace(/^["”]|["”]$/g, ''); } catch (er) { if (er && er.code === 'cancelled') throw er; ORDERS.tappa(er); return null; }
  }
  return { skriv, fienden, svara, get finns() { return !!ORDERS.sample; } };
})();
