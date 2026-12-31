/* Spelar webbsidan inifrån, i telefonens egen Safari, och rapporterar till test/iphone.py. Läggs bara in av provet. */
(async () => {
  let rutor = 0; (function r() { rutor++; requestAnimationFrame(r); })();
  const fel = [], sov = ms => new Promise(r => setTimeout(r, ms)), sag = t => fetch('/rapport', { method: 'POST', body: t }), $ = q => document.querySelector(q);
  addEventListener('error', e => { fel.push(e.message); sag('FEL   ' + e.message + ' ' + e.lineno); }); addEventListener('unhandledrejection', e => sag('FEL   ' + e.reason));
  const kolla = async (ok, vad, v = '') => { if (!ok) fel.push(vad); await sag((ok ? 'OK    ' : 'FEL   ') + vad + ' ' + v); };
  const bild = async n => { await sov(900); await fetch('/bild?' + n); };
  const vanta = async (f, sek, vad) => { const t = performance.now(); while (performance.now() - t < sek * 1000) { try { if (f()) { await kolla(true, vad, ((performance.now() - t) / 1000).toFixed(1) + ' s'); return true; } } catch (e) { } await sov(200); } await kolla(false, vad); return false; };
  // Ett finger på det som faktiskt ligger överst på punkten, inte på elementet vi hoppas på
  const finger = async (...vag) => { const [x, y] = vag[0], m = document.elementFromPoint(x, y), s = (t, x, y) => m.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y })); s('pointerdown', x, y); await sov(60); for (const [a, b] of vag.slice(1)) { s('pointermove', a, b); await sov(120); } const [a, b] = vag[vag.length - 1]; finger.mitt && finger.mitt(); s('pointerup', a, b); if (vag.length === 1) m.click(); await sov(350); return m; };
  const mitt = q => { const r = $(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tryck = async q => { const m = await finger(mitt(q)), e = $(q); if (!(m === e || e.contains(m) || m.contains(e))) await kolla(false, q + ' är täckt av ' + (m.id || m.tagName)); };
  try {
    await vanta(() => window.SPRANG && !$('#go').disabled, 120, 'sidan laddad'); await sag('skärm ' + [innerWidth, innerHeight, devicePixelRatio, document.body.className, navigator.userAgent].join(' | ')); await kolla($('#go').getBoundingClientRect().bottom <= innerHeight, 'startknappen syns'); await kolla(document.body.classList.contains('tum'), 'fingerläget är på');
    const f0 = rutor; await sov(4000); await sag('bilder per sekund i menyn ' + ((rutor - f0) / 4).toFixed(1)); await bild('0-start');
    await tryck('#go'); await kolla(SPRANG.mode === 'play', 'Lägg ut'); const t0 = SPRANG.G.t, f1 = rutor; await sov(4000); await kolla(SPRANG.G.t > t0, 'spelets klocka går', ((rutor - f1) / 4).toFixed(1) + ' bilder per sekund'); await bild('1-ubaten');
    await tryck('#sp3'); await kolla(SPRANG.G.sub.order === 3, 'fartskenan: tryck'); await finger(mitt('#sp3'), mitt('#sp1'), mitt('#sp0')); await kolla(SPRANG.G.sub.order === 0, 'fartskenan: dra'); await tryck('#sp1');
    { const [x, y] = mitt('#stick .bas'); let m = 0; finger.mitt = () => m = SPRANG.I.jx; await finger([x, y], [x + 30, y], [x + 55, y]); finger.mitt = null; await kolla(m > .7 && SPRANG.I.jx === 0, 'spaken svänger och går tillbaka', m.toFixed(2)); }
    await tryck('#ljudbox'); await kolla(SPRANG.hud.ljudBig, 'ljudbilden blir stor'); await sov(400); { const r = $('#ljud').getBoundingClientRect(), x = r.left + r.width / 2; await finger([x, r.top + r.height * .3], [x, r.top + r.height * .27], [x, r.top + r.height * 60 / 256]); await kolla(Math.abs(SPRANG.G.sub.dOrder - 60) < 6, 'djupet dras i ljudbilden', SPRANG.G.sub.dOrder.toFixed(0)); } await bild('2-ljudbilden'); await tryck('#ljudx');
    history.back(); await sov(900); await kolla(SPRANG.mode === 'pause', 'bakåt pausar'); await bild('3-paus'); await sag('inställningar ' + $('#installn').innerText.replace(/\n/g, ' ')); await tryck('#quit'); await sov(1200);
    for (const [nr, namn, knapp, klar] of [[2, 'sparren', '#ogo', () => { SPRANG.setMode('pause'); $('#quit').click(); }], [3, 'vakten', '#kp1', () => { SPRANG.kust.stang(); $('#kehem').click(); }], [4, 'korvetten', '#jgo', () => { SPRANG.jakt.stang(); $('#jehem').click(); }], [5, 'dygnen', '#vgo', null]]) {
      $(`#lvl button:nth-child(${nr})`).scrollIntoView({ block: 'center' }); await sov(500); $(`#lvl button:nth-child(${nr})`).click(); await sov(900); await vanta(() => !$('#go').disabled, 60, namn + ' vald'); await tryck('#go'); if (await vanta(() => $(knapp).offsetParent && !$(knapp).disabled, 120, namn + ' byggd')) { await tryck(knapp); await sov(3500); await kolla(SPRANG.mode === (nr === 2 ? 'play' : 'kust'), namn + ' startar'); await bild(nr + 2 + '-' + namn); } if (klar) { klar(); await sov(1200); }
    }
  } catch (e) { fel.push(e.message); await sag('FEL   ' + e.message + ' ' + (e.stack || '')); }
  await sag('RESULTAT ' + (fel.length ? fel.join('; ') : 'alla prov gick bra'));
})();
