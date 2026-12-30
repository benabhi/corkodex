/* Lupa: se agarra de la repisa y se pasa por el corcho; lo de abajo del vidrio se lee en grande sin mover el zoom. Al soltarla vuelve a la repisa.
   Con un toque (o la L) queda en la mano: sigue al mouse, o se la lleva con el dedo, y mientras tanto el corcho se mueve y se acerca como siempre. */
'use strict';
let LUPA = null;
function lupaOn(X, Y, dedo, fija){
  if (LUPA) return LUPA; endEdit(); closeMenu(); if (DIB) dejarDibujo(); const D = Math.round(Math.min(330, innerWidth * .78, innerHeight * .56)), e = mk('' + (dedo ? 'dedo' : ''), '<i class="mango"></i><i class="arete"></i><div class="vidrio"><div class="lw"><div class="a"></div><div class="b"></div><div class="d"></div><svg></svg><div class="c"></div></div></div><i class="reflejo"></i>');
  e.id = 'lupa'; e.inert = true; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--d', D + 'px'); e.style.setProperty('--orden', 0); document.body.append(e); document.body.classList.add('lupa');
  LUPA = {e, D, dedo, fija, x:X, y:Y, W:e.querySelector('.lw'), v:e.querySelector('.vidrio'), c:null, m:new Map(), l:null, raf:0, t:0}; if (fija && dedo) e.classList.add('fija'); lupaVe(); suena('papel'); return LUPA;
}
/* el centro del vidrio: con el mouse va en el cursor; con el dedo, arriba, para que la mano no tape */
const lupaCentro = () => [LUPA.x, LUPA.y - (LUPA.dedo ? LUPA.D / 2 + 64 : 0)];
function lupaVe(){ if (LUPA) LUPA.raf ||= requestAnimationFrame(lupaPinta); }
function lupaLista(){
  const l = [], th = []; for (const [id, x] of EL){ const o = x.o, [a, b] = pos(o), [w, h] = dim(o), m = o.k === 'l' ? sag(o.w) + HANG : 26; l.push([id, x, [a - 26, b - 40, a + w + 26, b + h + m], o]); }
  for (const [id, x] of TH) th.push([id, x, tpath(x.o).bb]); LUPA.l = l; LUPA.th = th; LUPA.seen = seen;
}
function lupaPinta(){
  const L = LUPA; if (!L) return; L.raf = 0; if (L.seen !== seen || !L.l) lupaLista(); const {D} = L, [cx, cy] = lupaCentro(), z = Math.max(.82, Math.min(2.2, V.s * 1.7)), p = toWorld(cx, cy);
  /* el vidrio va justo donde va la mano. De muy lejos un píxel de mano son muchos adentro: el dibujo se desliza hasta su lugar, sin escalones, y nunca se acomoda solo */
  const t = performance.now(), k = z / V.s > 1.8 && L.c && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 - Math.exp(-Math.min(50, t - L.t) / 38) : 1; L.t = t; L.c = L.c ? L.c.map((v, i) => v + (p[i] - v) * k) : p;
  const sigue = Math.hypot(p[0] - L.c[0], p[1] - L.c[1]) * z > .3; if (!sigue) L.c = p; const [x, y] = L.c;
  L.e.style.transform = `translate(${cx - D / 2}px,${cy - D / 2}px)`; L.W.style.transform = `translate(${D / 2 - x * z}px,${D / 2 - y * z}px) scale(${z})`; L.v.style.backgroundSize = 400 * z + 'px'; L.v.style.backgroundPosition = `${(D / 2 - x * z) % (400 * z)}px ${(D / 2 - y * z) % (400 * z)}px`;
  const r = D / 2 / z + 12, B = [x - r, y - r, x + r, y + r], cruza = b => b[0] < B[2] && b[1] < B[3] && b[2] > B[0] && b[3] > B[1], va = new Set(), [ca, cb, cd, , cc] = L.W.children, sv = L.W.children[3];
  for (const [id, q, b, o] of L.l) if (cruza(b)){ va.add(id); const v = L.m.get(id); if (v?.de === q.el) continue; v?.n.forEach(n => n.remove()); const n = q.el.cloneNode(true); if (n.classList.contains('anda')){ n.classList.remove('anda', 'pausa'); n.querySelector('video')?.remove(); } n.classList.remove('chiquita', 'sel', 'brilla'); n.querySelectorAll('.gar.va').forEach(g => g.classList.remove('va')); (o.k === 'g' || o.k === 'l' ? ca : cb).append(n); L.m.set(id, {de:q.el, n:[n]}); }
  for (const [id, q, b] of L.th) if (cruza(b)){ va.add(id); const v = L.m.get(id); if (v?.de === q.g) continue; v?.n.forEach(n => n.remove()); const n = [q.g.cloneNode(true)]; n[0].style.mask = ''; n[0].classList.remove('sel'); sv.append(n[0]); if (q.tag){ n[1] = q.tag.cloneNode(true); (conPin(q.o) ? cd : cc).append(n[1]); } L.m.set(id, {de:q.g, n}); }
  for (const [id, v] of L.m) if (!va.has(id)){ v.n.forEach(n => n.remove()); L.m.delete(id); }
  if (sigue) lupaVe();
}
/* el centro nunca sale del corcho: así no se pierde, y se llega a todos los rincones */
function lupaVa(X, Y){ const L = LUPA; if (!L) return; const s = L.dedo ? L.D / 2 + 64 : 0; L.x = Math.max(0, Math.min(innerWidth, X)); L.y = Math.max(s, Math.min(innerHeight - shelfH() + s, Y)); lupaVe(); }
function lupaOff(){
  const L = LUPA; if (!L) return; LUPA = null; suena('apoya'); cancelAnimationFrame(L.raf); document.body.classList.remove('lupa'); let b = $('.ob[data-o=u]'); if (b && !b.offsetWidth) b = b.closest('.gru')?.firstChild;
  if (!b || matchMedia('(prefers-reduced-motion:reduce)').matches) return L.e.remove(); const r = b.getBoundingClientRect(), q = L.e.getBoundingClientRect(); L.e.classList.add('vuelve');
  L.e.animate([{}, {transform:`translate(${r.x + r.width / 2 - L.D / 2}px,${r.y + r.height / 2 - L.D / 2}px) scale(.1)`, opacity:.5}], {duration:230, easing:'cubic-bezier(.5,0,.8,.6)', fill:'forwards'}).finished.then(() => L.e.remove(), () => L.e.remove());
}
/* desde la repisa: arrastrando se usa mientras se sostiene; con un toque queda en la mano. Un clic en el que la mano se corre un poco, o muy rápido, sigue siendo un toque */
function lupaAgarra(e){
  if (e.button || LUPA) return; const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, src = e.currentTarget, dedo = e.pointerType === 'touch', t0 = performance.now(); let va = false, lejos = 0;
  const mv = v => { if (v.pointerId !== id) return; lejos = Math.max(lejos, Math.hypot(v.clientX - x0, v.clientY - y0)); if (!va){ if (Math.hypot(v.clientX - x0, v.clientY - y0) < (dedo ? 9 : 5)) return; va = true; try{ src.setPointerCapture(id); }catch(_){} lupaOn(v.clientX, v.clientY, dedo); cerrarBandeja(); } lupaVa(v.clientX, v.clientY); v.preventDefault(); };
  const end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!va) return; const come = c => c.stopPropagation(); addEventListener('click', come, {capture:true, once:true}); setTimeout(() => removeEventListener('click', come, true), 60);
    const L = LUPA; if (!L || v.type !== 'pointerup' || lejos > 60 && performance.now() - t0 > 250) return lupaOff(); if (!dedo) return void (L.fija = true); cancelAnimationFrame(L.raf); L.e.remove(); LUPA = null; lupaMano(true); };
  addEventListener('pointermove', mv, {passive:false}); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
function lupaMano(dedo){
  if (LUPA) return lupaOff(); const c = innerHeight - shelfH(); if (dedo) return void lupaOn(innerWidth / 2, Math.min(c - 20, c / 2 + Math.min(330, innerWidth * .78, innerHeight * .56) / 2 + 64), true, true);
  const p = lastXY && overMesa(...lastXY) ? lastXY : [innerWidth / 2, c / 2]; lupaOn(...p, false, true);
}
addEventListener('pointermove', e => { if (LUPA?.fija && !LUPA.dedo && e.pointerType !== 'touch') lupaVa(e.clientX, e.clientY); });
/* con la lupa a la vista: agarrándola se la lleva; el resto de la pantalla mueve el corcho, y con dos dedos se acerca y se aleja.
   Las cosas no se corren sin querer. Un toque afuera la devuelve, y ese toque no hace nada más */
const DL = new Map(); let lupaPar = null;
const lupaDos = () => { const [a, b] = [...DL.values()]; return {d:Math.hypot(a.x - b.x, a.y - b.y), x:(a.x + b.x) / 2, y:(a.y + b.y) / 2}; };
const come_ = c => { c.stopPropagation(); c.preventDefault(); }, COME = ['click', 'dblclick', 'contextmenu'], lupaCome = si => { for (const t of COME) (si ? addEventListener : removeEventListener)(t, come_, true); };
addEventListener('pointerdown', e => {
  const L = LUPA; if (!L || !L.fija && !L.dedo) return; e.preventDefault(); e.stopPropagation(); if (DL.size > 1) return; stopFly(); lupaCome(true); const [cx, cy] = lupaCentro();
  const suya = L.dedo && L.fija && (Math.hypot(e.clientX - cx, e.clientY - cy) < L.D / 2 + 14 || Math.abs(e.clientX - cx) < 34 && e.clientY > cy && e.clientY < cy + L.D / 2 + 190);
  DL.set(e.pointerId, {x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, suya, juego:!L.dedo && e.clientY > innerHeight - shelfH() ? 60 : 7, va:DL.size > 0}); if (DL.size === 2){ for (const q of DL.values()) q.va = true; lupaPar = lupaDos(); }
}, true);
addEventListener('pointermove', e => {
  const q = DL.get(e.pointerId), L = LUPA; if (!q || !L) return; e.stopPropagation(); if (!q.va){ if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < q.juego) return; q.va = true; q.x = e.clientX; q.y = e.clientY; return; }
  const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  if (DL.size === 2){ const n = lupaDos(), p = lupaPar; V.x += n.x - p.x; V.y += n.y - p.y; zoomAt(n.x, n.y, n.d / Math.max(20, p.d)); lupaPar = n; } else if (q.suya) lupaVa(L.x + dx, L.y + dy); else { V.x += dx; V.y += dy; viewSoon(); if (!L.dedo) lupaVa(e.clientX, e.clientY); }
}, true);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const q = DL.get(e.pointerId); if (!q) return; e.stopPropagation(); DL.delete(e.pointerId); lupaPar = null; if (!DL.size) setTimeout(() => DL.size || lupaCome(false), 60); if (!q.va && !q.suya && t === 'pointerup' && LUPA?.fija) lupaOff(); }, true);
addEventListener('keydown', e => { if (LUPA && e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); lupaOff(); } }, true);
addEventListener('resize', () => lupaOff()); addEventListener('blur', () => lupaOff());
{ const antes = window.onView; window.onView = () => { antes?.(); lupaVe(); }; }
