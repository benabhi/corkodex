/* Dibujar encima de un cartón o de una foto. Lo dibujado va en el objeto, en `ink`: trazos a mano {p}, figuras {k:'s'} y textos {k:'t'}.
   En el cartón se mide en px del corcho; en la foto, en milésimas del ancho de la foto entera, así acompaña al recorte y al tamaño.
   `z` es cuánto mide un px del corcho en esas unidades al momento de dibujar. */
'use strict';
const PLUMAS = {negro:['Negro', '#1c1a18'], rojo:['Rojo', '#c8261b'], azul:['Azul', '#1f4fa8'], verde:['Verde', '#1f7a3d'], blanco:['Tiza', '#f4efe6']}, GROSOR = {fino:['Fino', 2.6], grueso:['Grueso', 6.5], resaltador:['Resaltador', 16]};
const FIGURAS = {linea:['Línea', 'M4 19L20 5'], flecha:['Flecha', 'M4 19L19 6M11.5 5.500L19.500 5.500L19 13.500'], doble:['Flecha doble', 'M5 18.500L19 5.500M12.500 5L19.500 5L19 12M5 11.500L4.500 19L12 18.500'], recta:['Recuadro', 'M4 6.500L20 5.800L20.300 18L4.300 18.500Z'], ovalo:['Óvalo', 'M12 5.500C17.500 5.500 20.500 8.500 20.500 12S17.500 18.500 12 18.500S3.500 15.500 3.500 12S6.500 5.500 12 5.500Z'], triangulo:['Triángulo', 'M12 4.500L20.500 19L3.500 18.700Z']};
const r1 = v => Math.round(v * 10) / 10, esLinea = s => s.f === 'linea' || s.f === 'flecha' || s.f === 'doble', ancho = s => Math.round(GROSOR[s.s][1] * s.z * 100) / 100, letraDe = s => s.fs || (s.s === 'fino' ? 22 : 32) * s.z;
/* lo que llega de un archivo o de GitHub: solo números y nombres conocidos */
function limpiarTinta(l){
  const base = s => ({c:has(PLUMAS, s.c, 'negro'), s:has(GROSOR, s.s, 'grueso'), z:Math.max(.02, Math.min(40, N(s.z, 1) || 1)), ...(s.d ? {d:1} : {})}), nums = (s, ...k) => Object.fromEntries(k.map(k => [k, r1(N(s[k]))]));
  return (Array.isArray(l) ? l : []).slice(0, 1500).filter(s => s && typeof s === 'object').map(s => s.k === 't' ? {k:'t', ...base(s), ...nums(s, 'x', 'y'), v:T(s.v, 60), ...(s.fs ? {fs:Math.max(1, Math.min(900, N(s.fs, 32)))} : {}), ...(s.rot ? {rot:N(s.rot)} : {})}
    : s.k === 's' ? {k:'s', ...base(s), f:has(FIGURAS, s.f, 'linea'), ...nums(s, 'x1', 'y1', 'x2', 'y2'), ...(Array.isArray(s.cv) ? {cv:[N(s.cv[0]), N(s.cv[1])]} : {})}
    : {...base(s), p:(Array.isArray(s.p) ? s.p : []).slice(0, 5000).filter(Array.isArray).map(q => [r1(N(q[0])), r1(N(q[1]))])}).filter(s => s.k || s.p.length);
}
function curva(p){ if (p.length < 3){ const [a, b] = [p[0], p[1] || p[0]]; return `M${a[0]},${a[1]} L${b[0] + .1},${b[1] + .1}`; } let d = `M${p[0][0]},${p[0][1]}`; for (let i = 1; i < p.length - 1; i++) d += ` Q${p[i][0]},${p[i][1]} ${r1((p[i][0] + p[i + 1][0]) / 2)},${r1((p[i][1] + p[i + 1][1]) / 2)}`; return d + ` L${p.at(-1)[0]},${p.at(-1)[1]}`; }
/* cv guarda el medio de una línea curva en proporción al largo, así acompaña al mover las puntas */
const medio = s => { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, [t, n] = s.cv || [0, 0]; return [(s.x1 + s.x2) / 2 + dx * t - dy * n, (s.y1 + s.y2) / 2 + dy * t + dx * n]; };
function curvar(s, [x, y]){ const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = dx * dx + dy * dy || 1, ux = x - (s.x1 + s.x2) / 2, uy = y - (s.y1 + s.y2) / 2, n = (uy * dx - ux * dy) / L, r = v => Math.round(v * 1000) / 1000; return {cv:Math.abs(n) * Math.sqrt(L) < 6 * s.z ? undefined : [r((ux * dx + uy * dy) / L), r(n)]}; }
/* figuras apenas irregulares, como hechas a mano */
function figura(s, w){
  const {x1:a, y1:b, x2:c, y2:d} = s, L = Math.hypot(c - a, d - b) || 1, q = Math.min(L * .02, w * .9), P = (...p) => p.map(r1).join(','), x = Math.min(a, c), y = Math.min(b, d), X = Math.max(a, c), Y = Math.max(b, d), mx = (x + X) / 2, my = (y + Y) / 2;
  if (s.f === 'recta') return [`M${P(x, y)} L${P(X + q * .5, y - q * .7)} L${P(X - q * .4, Y + q * .4)} L${P(x + q * .7, Y - q * .3)} Z`]; if (s.f === 'triangulo') return [`M${P(mx, y)} L${P(X, Y)} L${P(x, Y - q * .8)} Z`];
  if (s.f === 'ovalo'){ const k = .5523, rx = (X - x) / 2, ry = (Y - y) / 2; return [`M${P(mx, y)} C${P(mx + rx * k + q, y - q * .4, X, my - ry * k, X, my)} S${P(mx + rx * k, Y, mx, Y)} S${P(x, my + ry * k + q * .5, x, my)} S${P(mx - rx * k, y + q * .4, mx, y)} Z`]; }
  const nx = -(d - b) / L, ny = (c - a) / L, bow = Math.min(L * .018, w * 1.2), m = s.cv && medio(s), qx = m ? 2 * m[0] - (a + c) / 2 : (a + c) / 2 + nx * bow, qy = m ? 2 * m[1] - (b + d) / 2 : (b + d) / 2 + ny * bow, out = [`M${P(a, b)} Q${P(qx, qy)} ${P(c, d)}`], H = Math.min(L * .45, 9 * s.z + w * 2.6), u = Math.min(.4, H * .7 / L), en = t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * qx + t * t * c, (1 - t) ** 2 * b + 2 * t * (1 - t) * qy + t * t * d], [ex, ey] = en(1 - u), [sx, sy] = en(u);
  const punta = (px, py, t) => out.push(`M${P(px - Math.cos(t - .5) * H, py - Math.sin(t - .5) * H)} L${P(px, py)} L${P(px - Math.cos(t + .46) * H * .96, py - Math.sin(t + .46) * H * .96)}`); if (s.f !== 'linea') punta(c, d, Math.atan2(d - ey, c - ex)); if (s.f === 'doble') punta(a, b, Math.atan2(b - sy, a - sx)); return out;
}
function trazo(s, i){
  const w = ancho(s), col = PLUMAS[s.c][1], cl = 'tr' + (s.s === 'resaltador' ? ' res' : ''), dash = s.d ? ` stroke-dasharray="${r1(w * 1.7 + 2 * s.z)} ${r1(w * 2.1 + 4 * s.z)}"` : '';
  if (s.k === 't') return `<text class="toca" data-i="${i}" x="${s.x}" y="${s.y}" fill="${col}" font-size="${r1(letraDe(s))}"${s.rot ? ` transform="rotate(${s.rot} ${s.x} ${s.y})"` : ''}>${esc(s.v)}</text>`;
  const ps = s.k === 's' ? figura(s, w) : [curva(s.p)]; return `<g class="toca" data-i="${i}">${ps.map((d, j) => `<path class="${cl}" d="${d}" stroke="${col}" stroke-width="${w}"${j ? '' : dash}/>`).join('')}<path class="agarra" d="${ps.join(' ')}" stroke-width="${Math.max(w, 14 * s.z)}"/></g>`;
}
/* medidas del dibujo: en la foto, la foto entera aunque esté recortada */
const lienzo = o => { if (o.k === 'g') return {W:o.w, H:o.h, z:1}; const c = o.crop || TODA, W = (o.w - 18) / c.w, H = (o.h - 9 - pieH(o)) / c.h; return {W:1000, H:r1(1000 * H / W), z:1000 / W}; };
const tinta = (o, entera) => { const l = o.ink || [], d = DIB?.id === o.id; if (!l.length && !d) return ''; const {W, H} = lienzo(o); return `<svg class="tinta" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"${o.crop && !entera ? ` style="${corte(o.crop)}"` : ''}><g class="ts">${l.map(trazo).join('')}</g></svg>`; };

/* ---------- mientras se dibuja ---------- */
let DIB = null, BR = null; const BARRA = $('#pinceles'), hojaDe = () => DIB && (DIB.v ? DIB.v.querySelector('.hojita') : EL.get(DIB.id)?.el), svgDe = () => hojaDe()?.querySelector('.tinta'), tintas = () => S.get(DIB.id)?.ink || [];
/* cuánto mide un px de la pantalla en unidades del dibujo; en la foto ampliada se dibuja más fino */
const porPx = () => { const m = svgDe()?.getScreenCTM(); return m ? 1 / (Math.hypot(m.a, m.b) || 1) : 1; }, zNueva = () => DIB.v ? porPx() : lienzo(S.get(DIB.id)).z;
const enSvg = e => { const m = svgDe()?.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [r1(p.x), r1(p.y)]; };
function dibujar(id, v = null){
  const o = S.get(id); if (!o) return; endEdit(); if (DIB) dejarDibujo(); select([]); const g = store('pluma') || {}; DIB = {id, v, h:'mano', c:has(PLUMAS, g.c, o.mat === 'negro' ? 'blanco' : 'negro'), s:has(GROSOR, g.s, 'grueso'), f:has(FIGURAS, g.f, 'flecha'), d:g.d ? 1 : 0, sel:null}; if (o.mat === 'negro' && DIB.c === 'negro') DIB.c = 'blanco';
  const e = EL.get(id); if (e) e.o = null; sync(); v?.tinta(); document.body.classList.add('dibujando'); BARRA.classList.toggle('alto', !!v); BARRA.hidden = false; barra(); pintarDib();
}
function dejarDibujo(){ if (!DIB) return; document.querySelector('.tletra')?.blur(); const {id, v} = DIB; hojaDe()?.classList.remove('dibuja'); DIB = BR = null; v?.tinta(); document.body.classList.remove('dibujando'); BARRA.hidden = true; const e = EL.get(id); if (e) e.o = null; sync(); }
/* la foto no se vuelve a armar en cada trazo: solo cambia lo dibujado */
function guardarTinta(ink){ act(() => { up(DIB.id, {ink}); const e = EL.get(DIB.id); if (e && !DIB.v) e.o = S.get(DIB.id); }); pintarDib(); }
function pintarDib(){
  if (!DIB) return; const o = live(DIB.id), s = svgDe(); if (!o) return dejarDibujo(); if (!s) return; const l = o.ink || []; if (DIB.sel >= l.length) DIB.sel = null; s.querySelector('.ts').innerHTML = l.map((q, i) => trazo(BR?.i === i && BR.cur ? {...q, ...BR.cur} : q, i)).join(''); s.querySelector('.manijas')?.remove(); hojaDe().classList.add('dibuja'); hojaDe().dataset.h = DIB.h; BARRA.classList.toggle('elegido', DIB.sel != null); if (DIB.sel == null) return;
  const q = BR?.cur ? {...l[DIB.sel], ...BR.cur} : l[DIB.sel], z = porPx(), m = document.createElementNS('http://www.w3.org/2000/svg', 'g'), b = s.querySelector(`.toca[data-i="${DIB.sel}"]`).getBBox(), k = 7 * z, a = 6 * z; m.setAttribute('class', 'manijas'); if (q.rot) m.setAttribute('transform', `rotate(${q.rot} ${q.x} ${q.y})`);
  m.innerHTML = q.k === 's' ? [['p1', q.x1, q.y1], ['p2', q.x2, q.y2]].map(([n, x, y]) => `<circle data-m="${n}" cx="${x}" cy="${y}" r="${k}"/>`).join('') + (esLinea(q) ? (([x, y]) => `<circle data-m="cv" class="cv" cx="${x}" cy="${y}" r="${k * .86}"/>`)(medio(q)) : '') : `<rect class="marco" x="${b.x - a}" y="${b.y - a}" width="${b.width + 2 * a}" height="${b.height + 2 * a}" rx="${3 * z}"/>` + (q.k === 't' ? `<circle data-m="rot" cx="${b.x + b.width / 2}" cy="${b.y - a - k * 2.6}" r="${k}"/><rect data-m="fs" x="${b.x + b.width + a - k}" y="${b.y + b.height + a - k}" width="${2 * k}" height="${2 * k}" rx="${k * .3}"/>` : ''); s.append(m);
}
function barra(){
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, b = (k, v, on, tip, h, cl = '') => `<button data-${k}="${v}" class="${cl}${on ? ' on' : ''}" title="${tip}" aria-label="${tip}" aria-pressed="${!!on}">${h}</button>`, D = DIB;
  BARRA.innerHTML = `<span class="col">${Object.entries(PLUMAS).map(([k, [n, c]]) => b('c', k, D.c === k, n, `<i style="background:${c}"></i>`)).join('')}</span><span>${b('h', 'mano', D.h === 'mano', 'Dibujar a mano', ic('M14.500 4.500l5 5L9 20H4v-5zM12.500 6.500l5 5'))}${b('h', 'figura', D.h === 'figura', 'Líneas, flechas y figuras', ic(FIGURAS[D.f][1]) + '<svg class="v" viewBox="0 0 10 10"><path d="M2 3.500l3 3 3-3"/></svg>', 'conv')}${b('h', 'texto', D.h === 'texto', 'Escribir', '<b>Aa</b>')}</span><span class="gr">${Object.entries(GROSOR).map(([k, [n, w]]) => b('s', k, D.s === k, n, `<i style="height:${Math.min(12, w)}px"></i>`)).join('')}${b('d', 1, D.d, 'Punteado', '<i class="pun"></i>')}</span><button class="bt borra" data-borra>Borrar</button><button class="bt" data-des title="Ctrl Z">Deshacer</button><button class="bt si" data-fin>Listo</button><div class="figs wood" hidden>${Object.entries(FIGURAS).map(([k, [n, d]]) => b('f', k, D.f === k, n, ic(d))).join('')}</div>`;
}
/* con algo elegido, el color y el grosor se le cambian a eso */
BARRA.onclick = e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!b || !DIB) return; if ('fin' in d) return dejarDibujo(); if ('des' in d) return undo(); if ('borra' in d) return borrarTrazo(); const F = BARRA.querySelector('.figs'); if (d.h === 'figura' && F.hidden){ DIB.h = 'figura'; DIB.sel = null; barra(); BARRA.querySelector('.figs').hidden = false; return pintarDib(); }
  if (d.h){ DIB.h = d.h; DIB.sel = null; } if (d.f){ DIB.f = d.f; DIB.h = 'figura'; } const p = d.c ? {c:d.c} : d.s ? {s:d.s} : d.d ? {d:DIB.d ? 0 : 1} : null; if (p){ Object.assign(DIB, p); if (DIB.sel != null) guardarTinta(tintas().map((q, i) => i === DIB.sel ? {...q, ...p} : q)); }
  store('pluma', {c:DIB.c, s:DIB.s, f:DIB.f, d:DIB.d}); barra(); pintarDib();
};
function borrarTrazo(){ if (DIB?.sel == null) return; const i = DIB.sel; DIB.sel = null; guardarTinta(tintas().filter((_, j) => j !== i)); }
/* escribir encima: un renglón con la letra y el color que va a quedar */
function letrero(e, i){
  const q = i == null ? null : tintas()[i], [x, y] = q ? [q.x, q.y] : enSvg(e), z = zNueva(), s = q || {k:'t', x, y, c:DIB.c, s:DIB.s, z}, px = letraDe(s) / porPx(), n = mk('tletra', '', 'input'), at_ = q ? svgDe().querySelector(`.toca[data-i="${i}"]`).getBoundingClientRect() : null; n.maxLength = 60; n.value = q?.v || ''; n.placeholder = 'Escribí…'; n.setAttribute('aria-label', 'Texto sobre el dibujo'); n.style.cssText = `left:${q ? at_.left : e.clientX}px;top:${q ? at_.top : e.clientY - px * .85}px;font-size:${px}px;color:${PLUMAS[s.c][1]}`; document.body.append(n); n.focus({preventScroll:true}); n.select();
  let ya = false; const fin = si => { if (ya) return; ya = true; const v = n.value.trim(); n.remove(); if (!DIB || !si || v === (q?.v || '')) return; const l = tintas(); guardarTinta(q ? v ? l.map((t, j) => j === i ? {...t, v} : t) : l.filter((_, j) => j !== i) : [...l, {...s, v}]); }; n.onblur = () => fin(true); n.onkeydown = v => { v.stopPropagation(); if (v.key === 'Enter' || v.key === 'Escape'){ v.preventDefault(); fin(v.key === 'Enter'); } };
}
/* con Mayús: líneas a 45° y figuras parejas */
function punta2(s, n, p, e){ let [x, y] = p; const [ox, oy] = n === 1 ? [s.x2, s.y2] : [s.x1, s.y1]; if (e.shiftKey){ let dx = x - ox, dy = y - oy; if (esLinea(s)){ const L = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4; x = ox + Math.cos(a) * L; y = oy + Math.sin(a) * L; } else { const m = Math.max(Math.abs(dx), Math.abs(dy)); x = ox + Math.sign(dx || 1) * m; y = oy + Math.sign(dy || 1) * m; } } return n === 1 ? {x1:r1(x), y1:r1(y)} : {x2:r1(x), y2:r1(y)}; }
let dobleT = null; const oyeDibujo = zona => {
/* se escucha antes que el corcho: dentro de la hoja se dibuja; afuera, termina */
zona.addEventListener('pointerdown', e => {
  if (!DIB || e.button === 1 || e.target.closest('.mandos')) return; e.stopImmediatePropagation(); if (e.button) return; e.preventDefault(); if (document.querySelector('.tletra')) return document.querySelector('.tletra').blur(); const el = hojaDe(); if (!el || !el.contains(e.target)) return DIB.v ? 0 : dejarDibujo(); if (BR) return; const p = enSvg(e); if (!p) return; const m = e.target.closest('.manijas [data-m]')?.dataset.m, toca = e.target.closest('.toca'), z = zNueva(); BARRA.querySelector('.figs').hidden = true;
  if (m || toca && (DIB.h !== 'mano' || +toca.dataset.i === DIB.sel || tintas()[+toca.dataset.i].k === 't')){ const i = m ? DIB.sel : +toca.dataset.i; if (!m && tintas()[i].k === 't' && dobleT?.i === i && e.timeStamp - dobleT.t < 400){ dobleT = null; DIB.sel = i; return letrero(e, i); } dobleT = {i, t:e.timeStamp}; DIB.sel = i; BR = {i, m:m || 'mover', p, q:tintas()[i]}; }
  else if (DIB.h === 'texto'){ if (DIB.sel != null){ DIB.sel = null; return pintarDib(); } return letrero(e); }
  else { DIB.sel = null; const b = {c:DIB.c, s:DIB.s, z, ...(DIB.d ? {d:1} : {})}; BR = {nuevo:DIB.h === 'figura' ? {k:'s', f:DIB.f, ...b, x1:p[0], y1:p[1], x2:p[0], y2:p[1]} : {...b, p:[p]}}; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); svgDe().append(g); BR.g = g; }
  BR.id = e.pointerId; try{ zona.setPointerCapture(e.pointerId); }catch(_){} if (BR.g) BR.g.innerHTML = trazo(BR.nuevo, -1); else pintarDib();
}, true);
zona.addEventListener('pointermove', e => {
  if (!DIB) return; if (!BR){ if (!e.buttons) e.stopImmediatePropagation(); return; } if (e.pointerId !== BR.id) return; e.stopImmediatePropagation(); const n = BR.nuevo;
  if (n?.p){ for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]){ const p = enSvg(v), l = n.p.at(-1); if (p && Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.6 * porPx() && n.p.length < 5000) n.p.push(p); } BR.g.innerHTML = trazo(n, -1); return; }
  const p = enSvg(e); if (!p) return; if (n){ Object.assign(n, punta2(n, 2, p, e)); BR.g.innerHTML = trazo(n, -1); return; }
  const q = BR.q, dx = p[0] - BR.p[0], dy = p[1] - BR.p[1]; if (!BR.cur && Math.hypot(dx, dy) < 2 * q.z) return;
  if (BR.m === 'mover') BR.cur = q.k === 's' ? {x1:r1(q.x1 + dx), y1:r1(q.y1 + dy), x2:r1(q.x2 + dx), y2:r1(q.y2 + dy)} : q.k === 't' ? {x:r1(q.x + dx), y:r1(q.y + dy)} : {p:q.p.map(([x, y]) => [r1(x + dx), r1(y + dy)])}; else if (BR.m === 'cv'){ const m = medio(q); BR.cur = curvar(q, [m[0] + dx, m[1] + dy]); } else if (BR.m === 'p1' || BR.m === 'p2') BR.cur = punta2(q, BR.m === 'p1' ? 1 : 2, p, e);
  else if (BR.m === 'fs') BR.cur = {fs:r1(Math.max(9 * q.z, Math.min(220 * q.z, letraDe(q) * Math.hypot(p[0] - q.x, p[1] - q.y) / (Math.hypot(BR.p[0] - q.x, BR.p[1] - q.y) || 1))))}; else { const b = svgDe().querySelector(`.toca[data-i="${BR.i}"]`).getBBox(), t = (q.rot || 0) * Math.PI / 180, ux = b.x + b.width / 2 - q.x, uy = b.y + b.height / 2 - q.y; /* el centro, ya girado */ const cx = q.x + ux * Math.cos(t) - uy * Math.sin(t), cy = q.y + ux * Math.sin(t) + uy * Math.cos(t); let a = Math.round(Math.atan2(p[1] - cy, p[0] - cx) * 180 / Math.PI + 90); if (Math.abs(a) < 3) a = 0; BR.cur = {rot:((a + 540) % 360) - 180}; }
  pintarDib();
}, true);
zona.addEventListener('pointerup', soltarTrazo, true); zona.addEventListener('pointercancel', soltarTrazo, true);
for (const t of ['dblclick', 'contextmenu']) zona.addEventListener(t, e => { if (DIB){ e.preventDefault(); e.stopImmediatePropagation(); } }, true); };
const soltarTrazo = e => { if (!DIB || !BR || e.pointerId !== BR.id) return; e.stopImmediatePropagation(); const b = BR, n = b.nuevo; BR = null; b.g?.remove(); if (e.type === 'pointercancel') return pintarDib(); if (n){ if (n.k === 's' && Math.hypot(n.x2 - n.x1, n.y2 - n.y1) < 8 * n.z) return; const l = tintas(); if (l.length >= 1500) return say('Ya hay muchos trazos acá'); if (n.k === 's') DIB.sel = l.length; guardarTinta([...l, n]); } else if (b.cur) guardarTinta(tintas().map((q, i) => i === b.i ? {...q, ...b.cur} : q)); else pintarDib(); };
oyeDibujo(mesa);
/* primero que el resto del teclado: mientras se dibuja, las letras sueltas no hacen nada */
document.addEventListener('keydown', e => { if (!DIB || e.target.closest('input,textarea') || $('.menu') || !DIB.v && $('.velo')) return; const k = e.key, c = e.ctrlKey || e.metaKey; if (DIB.v && c && 'zyZY'.includes(k)){ e.preventDefault(); e.stopPropagation(); return k.toLowerCase() === 'y' || e.shiftKey ? redo() : undo(); } if (k === 'Escape'){ e.preventDefault(); e.stopPropagation(); return DIB.sel != null ? (DIB.sel = null, pintarDib()) : dejarDibujo(); } if (k === 'Delete' || k === 'Backspace'){ e.preventDefault(); e.stopPropagation(); return borrarTrazo(); } if (k === 'Enter' && DIB.sel != null && tintas()[DIB.sel].k === 't'){ e.preventDefault(); e.stopPropagation(); return letrero(e, DIB.sel); } if (!c && k.length === 1 && !(DIB.v && '+-=0'.includes(k))) e.stopPropagation(); }, true);
