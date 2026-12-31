/* ───────────────────────── FINGRARNA ─────────────────────────
   Allt som gör spelet lätt att spela med tummarna:
   – mått som räknas ut efter skärmen, så att inget blir för litet
   – en spak som flyttar sig dit tummen landar, så att man slipper titta efter den
   – en fartskena som man kan dra i
   – vibration, vänsterhänt läge, helskärm och en skärm som inte släcks */
const TUM = (() => {
  const minns = (k, d) => { try { return JSON.parse(localStorage.getItem('sprang.' + k)) ?? d; } catch (e) { return d; } }, spara = (k, v) => { try { localStorage.setItem('sprang.' + k, JSON.stringify(v)); } catch (e) { } };
  let finger = matchMedia('(pointer:coarse)').matches; const T = { pa: false, vib: minns('vibration', true), vanster: minns('vanster', false), f: 0, m: {} };

  /* Måtten. Allt som ska träffas med en tumme är minst 48 bildpunkter åt båda hållen. */
  T.mat = () => {
    const W = innerWidth, H = innerHeight, port = W / H < 1.05, B = document.body, c = (v, a, b) => Math.max(a, Math.min(b, v)); T.pa = finger || (port && W < 700); T.f = T.pa ? 15.5 : 0; B.classList.toggle('tum', T.pa); B.classList.toggle('vanster', T.pa && T.vanster); B.classList.toggle('lag', T.pa && !port); if (!T.pa) { B.classList.remove('trang', 'smal'); return; }
    const m = T.m = port ? { zon: c(H * .215, 160, 192), fh: H < 700 ? 50 : 56, inst: c(H * .172, 100, 164), kort: c(H * .205, 134, 186), c1: W < 380 ? 82 : 90, c2: W < 380 ? 102 : 112 } : { zon: c(H * .46, 150, 184), fh: 50, inst: c(H * .29, 92, 150), kort: c(H * .4, 128, 200), c1: 80, c2: 102, spv: 104, spw: 150 };
    // Låga skärmar: en liten telefon där webbläsarens fält tar plats
    const trang = port && H < 600, smal = !port && W < 720; B.classList.toggle('trang', trang); B.classList.toggle('smal', smal); if (trang) Object.assign(m, { zon: 150, fh: 50, inst: 88, kort: 124 }); if (smal) Object.assign(m, { c1: 72, c2: 94, spv: 96, spw: 132 });
    m.eld = Math.min(m.c2, m.zon - 60); for (const k in m) B.style.setProperty('--' + k, Math.round(m[k]) + 'px');
  };

  T.kann = p => { if (T.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };

  /* Spak eller ratt. Trycker man på själva spaken gäller den där den står.
     Trycker man bredvid flyttar den sig till tummen och räknar därifrån. */
  T.spak = (zon, { R = 52, dz = .12, ut, visa }) => {
    const bas = zon.querySelector('.bas'); let id = null, ox = 0, oy = 0; const d1 = v => Math.abs(v) < dz ? 0 : Math.sign(v) * (Math.abs(v) - dz) / (1 - dz);
    const mv = e => { let x = (e.clientX - ox) / R, y = (e.clientY - oy) / R; const l = Math.hypot(x, y); if (visa && l > 1) { x /= l; y /= l; } x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); if (visa) visa(x, y); ut(d1(x), d1(y)); };
    const upp = () => { if (id === null) return; id = null; zon.classList.remove('greppad'); bas.style.transform = ''; if (visa) visa(0, 0); ut(0, 0); };
    zon.addEventListener('pointerdown', e => {
      if (id !== null) return; id = e.pointerId; bas.style.transform = ''; try { zon.setPointerCapture(id); } catch (x) { } const b = bas.getBoundingClientRect(); ox = b.left + b.width / 2; oy = b.top + b.height / 2;
      const inne = Math.hypot((e.clientX - ox) / b.width, (e.clientY - oy) / b.height) < .5; if (T.pa && !inne) { ox = e.clientX; oy = e.clientY; const hx = b.width / 2 + 4, hy = b.height / 2 + 4, vx = Math.max(hx, Math.min(innerWidth - hx, ox)), vy = Math.max(hy, Math.min(innerHeight - hy, oy)); bas.style.transform = `translate(${vx - b.left - b.width / 2}px,${vy - b.top - b.height / 2}px)`; }
      zon.classList.add('greppad'); T.kann(8); mv(e);
    });
    zon.addEventListener('pointermove', e => e.pointerId === id && mv(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zon.addEventListener(n, e => e.pointerId === id && upp()); return upp;
  };

  /* Fartskenan: tryck eller dra. Barnen bär data-i, och gapen mellan dem räknas till närmaste. */
  T.skena = (el, valj) => {
    let id = null, sist = null; el.dataset.skena = '1'; const mv = (e, forsta) => { let b = null, bd = 90; for (const q of el.children) { const r = q.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < bd) { bd = d; b = q; } } if (!b || b.dataset.i === sist) return; sist = b.dataset.i; if (!forsta) T.kann(8); valj(+sist); };
    el.addEventListener('pointerdown', e => { id = e.pointerId; sist = null; try { el.setPointerCapture(id); } catch (x) { } mv(e, true); }); el.addEventListener('pointermove', e => e.pointerId === id && mv(e)); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => id = null);
  };

  /* Webbläsaren skickar inget klick när en annan finger redan ligger på skärmen, till exempel tummen på spaken.
     Då skickar vi klicket själva. Kommer det riktiga efteråt räknas det inte en gång till. */
  { const ner = new Map(); let akta = null, eget = null; const mal = e => e.target.closest && e.target.closest('#hud button,#kust button,#jakt button,#vakt button,#menu button,#chartbox,#ljudbox,#jkbox');
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const m = mal(e); if (m) ner.set(e.pointerId, { m, t: e.target, x: e.clientX, y: e.clientY }); }, true); addEventListener('pointercancel', e => ner.delete(e.pointerId), true);
    addEventListener('pointerup', e => { const q = ner.get(e.pointerId), t0 = performance.now(); ner.delete(e.pointerId); if (!q || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 16) return; setTimeout(() => { if (akta && akta.m === q.m && akta.t >= t0 || !q.t.isConnected || q.m.disabled) return; eget = { m: q.m, t: performance.now() }; q.t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: q.x, clientY: q.y })); }, 50); }, true);
    addEventListener('click', e => { if (!e.isTrusted) return; const m = mal(e); if (!m) return; if (eget && eget.m === m && performance.now() - eget.t < 500) { e.stopPropagation(); e.preventDefault(); return; } akta = { m, t: performance.now() }; }, true); }

  /* Skärmen ska inte slockna medan man ligger tyst och väntar */
  let las = null, vill = false; const lasa = async () => { if (!vill || las || document.hidden || !navigator.wakeLock) return; try { las = await navigator.wakeLock.request('screen'); las.addEventListener('release', () => las = null); if (!vill) las.release(); } catch (e) { } };
  T.vaken = v => { vill = v && T.pa; if (vill) lasa(); else if (las) { try { las.release(); } catch (e) { } las = null; } }; document.addEventListener('visibilitychange', lasa);

  /* När telefonens tangentbord är uppe ska skrivrutan och skicka-knappen synas ovanför det. I appen räknar Android ut höjden. */
  if (window.visualViewport && location.host !== 'appassets.androidplatform.net') visualViewport.addEventListener('resize', () => { const k = Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop), R = document.documentElement; R.classList.toggle('kb', T.pa && k > 120); R.style.setProperty('--kb', (k > 120 ? k : 0) + 'px'); });

  // … och rutan man skriver i flyttas upp så att hela syns
  new MutationObserver(() => { const a = document.activeElement; if (document.documentElement.classList.contains('kb') && a && a.id === 'otext') setTimeout(() => a.scrollIntoView({ block: 'start' }), 80); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* Inställningarna i pausmenyn */
  T.helskarm = () => location.host !== 'appassets.androidplatform.net' && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen); const helt = () => !!document.fullscreenElement;
  T.vaxlaHel = () => { try { const p = helt() ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  T.meny = (el, extra) => {
    const rad = [...extra, ['Vibration', () => T.vib, v => { T.vib = v; spara('vibration', v); if (v) T.kann(40); }, () => T.pa && !!navigator.vibrate], ['Vänsterhänt', () => T.vanster, v => { T.vanster = v; spara('vanster', v); dispatchEvent(new Event('resize')); }, () => T.pa], ['Helskärm', helt, T.vaxlaHel, () => T.helskarm()]];
    const rita = () => el.replaceChildren(...rad.filter(r => !r[3] || r[3]()).map(([n, las, satt]) => { const b = document.createElement('button'), s = document.createElement('small'), v = las(); s.textContent = v ? 'På' : 'Av'; b.append(n, s); b.className = v ? 'on' : ''; b.setAttribute('aria-pressed', v); b.onclick = () => { satt(!las()); setTimeout(rita, n === 'Helskärm' ? 250 : 0); }; return b; })); document.addEventListener('fullscreenchange', rita); return rita;
  };
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !finger) { finger = true; dispatchEvent(new Event('resize')); } const b = e.target.closest && e.target.closest('button'); if (b && T.pa && !b.disabled) T.kann(10); }, true);
  addEventListener('contextmenu', e => { if (T.pa && !/TEXTAREA|INPUT/.test(e.target.tagName)) e.preventDefault(); });
  T.mat(); return T;
})();
