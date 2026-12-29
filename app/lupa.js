/* Lupa: se agarra de la repisa y se pasa por el corcho; lo de abajo del vidrio se lee en grande sin mover el zoom. Al soltarla vuelve a la repisa.
   Con un toque (o la L) queda en la mano: sigue al mouse, o se arrastra con el dedo, hasta que se toca otra cosa. */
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
  for (const [id, q, b, o] of L.l) if (cruza(b)){ va.add(id); const v = L.m.get(id); if (v?.de === q.el) continue; v?.n.forEach(n => n.remove()); const n = q.el.cloneNode(true); n.classList.remove('chiquita', 'sel', 'brilla'); n.querySelectorAll('.gar.va').forEach(g => g.classList.remove('va')); (o.k === 'g' || o.k === 'l' ? ca : cb).append(n); L.m.set(id, {de:q.el, n:[n]}); }
  for (const [id, q, b] of L.th) if (cruza(b)){ va.add(id); const v = L.m.get(id); if (v?.de === q.g) continue; v?.n.forEach(n => n.remove()); const n = [q.g.cloneNode(true)]; n[0].style.mask = ''; n[0].classList.remove('sel'); sv.append(n[0]); if (q.tag){ n[1] = q.tag.cloneNode(true); (conPin(q.o) ? cd : cc).append(n[1]); } L.m.set(id, {de:q.g, n}); }
  for (const [id, v] of L.m) if (!va.has(id)){ v.n.forEach(n => n.remove()); L.m.delete(id); }
  if (sigue) lupaVe();
}
/* el centro nunca sale del corcho: así no se pierde, y se llega a todos los rincones */
function lupaVa(X, Y){ const L = LUPA; if (!L) return; const s = L.dedo ? L.D / 2 + 64 : 0; L.x = Math.max(0, Math.min(innerWidth, X)); L.y = Math.max(s, Math.min(innerHeight - shelfH() + s, Y)); lupaVe(); }
function lupaOff(){
  const L = LUPA; if (!L) return; LUPA = null; cancelAnimationFrame(L.raf); document.body.classList.remove('lupa'); let b = $('.ob[data-o=u]'); if (b && !b.offsetWidth) b = b.closest('.gru')?.firstChild;
  if (!b || matchMedia('(prefers-reduced-motion:reduce)').matches) return L.e.remove(); const r = b.getBoundingClientRect(), q = L.e.getBoundingClientRect(); L.e.classList.add('vuelve');
  L.e.animate([{}, {transform:`translate(${r.x + r.width / 2 - L.D / 2}px,${r.y + r.height / 2 - L.D / 2}px) scale(.1)`, opacity:.5}], {duration:230, easing:'cubic-bezier(.5,0,.8,.6)', fill:'forwards'}).finished.then(() => L.e.remove(), () => L.e.remove());
}
/* desde la repisa: arrastrando se usa mientras se sostiene; con un toque queda en la mano */
function lupaAgarra(e){
  if (e.button || LUPA) return; const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, src = e.currentTarget, dedo = e.pointerType === 'touch'; let va = false;
  const mv = v => { if (v.pointerId !== id) return; if (!va){ if (Math.hypot(v.clientX - x0, v.clientY - y0) < (dedo ? 9 : 5)) return; va = true; try{ src.setPointerCapture(id); }catch(_){} lupaOn(v.clientX, v.clientY, dedo); cerrarBandeja(); } lupaVa(v.clientX, v.clientY); v.preventDefault(); };
  const end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!va) return; const come = c => c.stopPropagation(); addEventListener('click', come, {capture:true, once:true}); setTimeout(() => removeEventListener('click', come, true), 60); lupaOff(); };
  addEventListener('pointermove', mv, {passive:false}); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
function lupaMano(dedo){
  if (LUPA) return lupaOff(); const c = innerHeight - shelfH(); if (dedo) return void lupaOn(innerWidth / 2, Math.min(c - 20, c / 2 + Math.min(330, innerWidth * .78, innerHeight * .56) / 2 + 64), true, true);
  const p = lastXY && overMesa(...lastXY) ? lastXY : [innerWidth / 2, c / 2]; lupaOn(...p, false, true);
}
addEventListener('pointermove', e => { if (LUPA?.fija && !LUPA.dedo && e.pointerType !== 'touch') lupaVa(e.clientX, e.clientY); });
/* en la mano: con el dedo se la lleva deslizando por cualquier parte de la pantalla, sin taparla; un toque afuera la devuelve, y ese toque no hace nada más */
addEventListener('pointerdown', e => {
  const L = LUPA; if (!L?.fija) return; e.preventDefault(); e.stopPropagation(); if (L.id !== undefined) return; const come = c => { c.stopPropagation(); c.preventDefault(); }, T = ['click', 'dblclick', 'contextmenu']; for (const t of T) addEventListener(t, come, true);
  const fin = () => setTimeout(() => { for (const t of T) removeEventListener(t, come, true); }, 60); if (!L.dedo || e.pointerType !== 'touch'){ lupaOff(); return addEventListener('pointerup', fin, {once:true}); }
  const id = L.id = e.pointerId, x0 = e.clientX, y0 = e.clientY, [cx, cy] = lupaCentro(), encima = Math.hypot(x0 - cx, y0 - cy) < L.D / 2 + 14 || Math.abs(x0 - cx) < 34 && y0 > cy && y0 < cy + L.D / 2 + 180; let ux = x0, uy = y0, va = false;
  const mv = v => { if (v.pointerId !== id) return; if (!va && Math.hypot(v.clientX - x0, v.clientY - y0) < 7) return; if (!va){ va = true; ux = v.clientX; uy = v.clientY; return; } lupaVa(L.x + v.clientX - ux, L.y + v.clientY - uy); ux = v.clientX; uy = v.clientY; };
  const up = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); L.id = undefined; fin(); if (!va && !encima && v.type === 'pointerup' && LUPA === L) lupaOff(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}, true);
addEventListener('keydown', e => { if (LUPA && e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); lupaOff(); } }, true);
addEventListener('resize', () => lupaOff()); addEventListener('blur', () => lupaOff());
{ const antes = window.onView; window.onView = () => { antes?.(); lupaVe(); }; }
