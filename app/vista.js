/* Vista: dibuja el corcho. Solo existe en la página lo que se ve; cada pieza se rehace nada más si su objeto cambió. */
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
const mk = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const mesa = $('#mesa'), W = $('#w'), LI = $('#li'), LG = $('#lg'), LT = $('#lt'), HS = $('#hilos'), fondo = $('#fondo'), NS = 'http://www.w3.org/2000/svg';
const V = {x:0, y:0, s:1}, SMIN = .1, SMAX = 2, SEL = new Set(), FLIP = new Set(), EL = new Map(), TH = new Map();
let MOV = null, ED = null, ITEMS = [], THREADS = [], CLIPS = new Map(), topZ = 1;
const store = (k, v) => { try{ if (v === undefined) return JSON.parse(localStorage.getItem('corcho-' + k)); localStorage.setItem('corcho-' + k, JSON.stringify(v)); }catch(e){ return null; } };

const dim = o => o.k === 'c' ? SZ[o.size] : o.k === 'n' ? [170, 170] : o.k === 'l' ? [o.w, 60] : [o.w, o.h];
const pos = o => MOV && MOV.ids.has(o.id) ? [o.x + MOV.dx, o.y + MOV.dy] : [o.x, o.y];
const placed = o => o && !o.del && (o.k === 'c' ? o.on : 'ngfl'.includes(o.k));
const tilt = id => { let h = 0; for (let i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i) | 0; return ((h >>> 0) % 140 - 70) / 100; };
const sag = w => Math.min(46, w * .07), hangs = o => o.line && placed(S.get(o.line));
const toWorld = (cx, cy) => [(cx - V.x) / V.s, (cy - V.y) / V.s];
const shelfH = () => $('#rep').offsetHeight;
const middle = () => toWorld(innerWidth / 2, (innerHeight - shelfH()) / 2);

/* lista de lo que está en el corcho; se rehace solo cuando cambia algo */
function index(){
  ITEMS = []; THREADS = []; CLIPS = new Map(); topZ = 1;
  for (const o of S.values()){
    if (o.del) continue; if (o.k === 't'){ if (placed(S.get(o.a)) && placed(S.get(o.b))) THREADS.push(o); continue; }
    if (!placed(o)) continue; ITEMS.push(o); if (o.z > topZ) topZ = o.z; if (o.clip) (CLIPS.get(o.clip) || CLIPS.set(o.clip, []).get(o.clip)).push(o);
  }
  for (const [k, l] of CLIPS){ if (l.length < 2) CLIPS.delete(k); else { l.sort((a, b) => a.cz - b.cz); l.z = Math.max(...l.map(o => o.z || 1)); } }
}
const rank = o => { const l = o.clip && CLIPS.get(o.clip); return l ? l.findIndex(x => x.id === o.id) : 0; };
const anchor = o => { const [x, y] = pos(o); return [x + dim(o)[0] / 2, y + (o.k === 'n' ? 1 : o.k === 'g' ? 9 : -3)]; };

/* ---------- piezas ---------- */
const CLIPSVG = '<svg width="26" height="70" viewBox="0 0 24 70" fill="none" stroke-linecap="round"><path d="M4 22V52a8 8 0 0 0 16 0V12a7 7 0 0 0-13 0V46a4.5 4.5 0 0 0 9 0V22" stroke="#6f757c" stroke-width="3.4"/><path d="M4 22V52a8 8 0 0 0 16 0V12a7 7 0 0 0-13 0V46a4.5 4.5 0 0 0 9 0V22" stroke="#e8edf2" stroke-width="1.5"/></svg>';
const LAPIZ = {tilde:'<path d="M6 32L22 50 56 10"/>', cruz:'<path d="M10 10L52 52M52 9L11 53"/>', circulo:'<path d="M34 7C14 6 4 20 6 34s18 25 34 20 22-28 10-38S24 6 16 12"/>'};
let stk = null; const needStk = () => stk ||= new Promise(r => { const s = document.createElement('script'); s.src = 'lib/adhesivos.js'; s.onload = () => { for (const [id, e] of EL) if (e.o.mk?.some(m => m.k === 'j')) e.o = {}; sync(); r(); }; s.onerror = r; document.head.append(s); });
function markHtml(m, i){
  const at = `data-m="${i}" style="left:${(m.x * 100).toFixed(1)}%;top:${(m.y * 100).toFixed(1)}%;`;
  if (m.k === 'f') return `<i class="mk f" ${at}--c:${BAND[m.c] || BAND.roja}"></i>`;
  if (m.k === 's') return `<i class="mk s" ${at}--c:${TINTA[m.c] || TINTA.roja};rotate:${m.r || -5}deg">${esc(m.v)}</i>`;
  if (m.k === 'h') return LAPIZ[m.v] ? `<i class="mk h" ${at}">${`<svg width="52" height="52" viewBox="0 0 62 62" fill="none" stroke="#c22f24" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${LAPIZ[m.v]}</svg>`}</i>` : '';
  if (!window.DC_STK){ needStk(); return ''; } const a = DC_STK.a[m.v]; return a ? `<i class="mk j" ${at}rotate:${m.r || 0}deg"><svg width="58" height="58" viewBox="0 0 ${a[0]} ${a[1]}">${a[2]}</svg></i>` : '';
}
const cardVars = o => { const f = fit(FLIP.has(o.id) ? o.back : o.text, o.size, o.font, FLIP.has(o.id)); return `--c:${PAPER[o.paper] || PAPER.blanca};--ink:${INK[o.ink] || INK.negra};--ff:${fontOf(o.font)[2]};--l:${f.lh}px;--fs:${f.fs}px;`; };
const gist = o => o.title || o.text.trim().slice(0, 70);
function cardHtml(o, r){
  const b = FLIP.has(o.id), t = b ? o.back : o.text, top = r === 0;
  return `<div class="ru"></div><div class="ti${o.title ? '' : ' vacia'}" data-ph="Título" style="font-size:${fitTitle(o.title, o.size, o.font)}px">${esc(o.title)}</div><div class="tx${t ? '' : ' vacia'}" data-ph="${b ? 'Dorso' : 'Escribí…'}">${esc(t)}</div><div class="lejos">${esc(gist(o))}</div>`
    + (b ? '' : o.mk.map(markHtml).join('')) + (!top ? '' : hangs(o) ? '<i class="broche"></i>' : `<button class="pin" tabindex="-1" aria-label="Chinche: arrastrá para atar un hilo" style="--p:${HILO[o.pc] || HILO.roja}"></button>`) + (top && o.clip && CLIPS.has(o.clip) ? `<button class="clip" tabindex="-1" title="Pasar a la siguiente de ${CLIPS.get(o.clip).length}" aria-label="Pasar a la ficha siguiente">${CLIPSVG}</button>` : '');
}
function build(o, r){
  let e;
  if (o.k === 'c'){ e = mk('it fi', cardHtml(o, r)); e.style.cssText = cardVars(o); if (FLIP.has(o.id)) e.classList.add('dorso'); if (r) e.classList.add('debajo'); }
  else if (o.k === 'n'){ const f = fitNote(o.text); e = mk('it nota', `<i class="cinta"></i><div class="tx" style="font-size:${f.fs}px;line-height:${f.lh}px">${esc(o.text)}</div>`); e.style.setProperty('--c', NOTA[o.color] || NOTA.amarilla); }
  else if (o.k === 'g'){ e = mk('it carton', `<div class="nom">${esc(o.name)}</div>` + [[14, 14], [0, 14, 1], [14, 0, 0, 1], [0, 0, 1, 1]].map(([x, y, a, b]) => `<i class="esq" style="${a ? 'right' : 'left'}:8px;${b ? 'bottom' : 'top'}:8px"></i>`).join('') + '<button class="rz" tabindex="-1" aria-label="Cambiar tamaño"></button>'); e.dataset.m = o.mat || 'kraft'; }
  else if (o.k === 'l'){ const s = sag(o.w) * 2, d = `M0 0Q${o.w / 2} ${s} ${o.w} 0`; e = mk('it cordel', `<svg width="1" height="1"><path d="${d}" transform="translate(2 6)" fill="none" stroke="#0005" stroke-width="4"/><path d="${d}" fill="none" stroke="#c9ae7c" stroke-width="4.5"/><path d="${d}" fill="none" stroke="#7d6238" stroke-width="4.5" stroke-dasharray="1.5 5" opacity=".7"/><path class="h" d="${d}" fill="none" stroke="#0000" stroke-width="26"/></svg><button class="clavo" tabindex="-1" data-e="a" style="left:0;top:0"></button><button class="clavo" tabindex="-1" data-e="b" style="left:${o.w}px;top:0"></button>${o.name ? `<div class="nom">${esc(o.name)}</div>` : ''}`); }
  else { const t = o.file.type; if (t.startsWith('audio')){ e = mk('it cinta-a', `<b>${esc(o.file.name || 'Audio')}</b><audio controls preload="none"></audio>`); blobUrl(o.file.id).then(u => e.querySelector('audio').src = u).catch(() => {}); }
    else { const pdf = t.endsWith('pdf'); e = mk('it foto' + (pdf ? ' doc' : ''), `<img alt="${esc(o.file.name)}" draggable="false">${pdf ? `<div class="pie">${esc(o.file.name || 'PDF')}</div>` : ''}<button class="pin" tabindex="-1" aria-label="Chinche: arrastrá para atar un hilo" style="--p:${HILO[o.pc] || HILO.roja}"></button><button class="rz" tabindex="-1" aria-label="Cambiar tamaño"></button>`); (pdf ? thumb(o) : blobUrl(o.file.id)).then(u => u && (e.querySelector('img').src = u)).catch(() => {}); } }
  const [w, h] = dim(o); e.dataset.id = o.id; e.style.width = w + 'px'; e.style.height = (o.k === 'l' ? 0 : h) + 'px'; return e;
}
function place(e, o, r){
  const [x, y] = pos(o); let t = `translate(${x + r * 11}px,${y + r * 9}px)`; if ('cnf'.includes(o.k) && ED?.id !== o.id) t += ` rotate(${o.k === 'n' ? tilt(o.id) * 3 : hangs(o) ? tilt(o.id) / 2 : tilt(o.id) + r * 1.6}deg)`; e.style.transform = t; e.style.transformOrigin = '50% 0';
  e.style.zIndex = o.k === 'g' ? Math.max(1, 1e6 - Math.round(o.w * o.h / 1000)) : o.k === 'l' ? 2e6 : (o.clip && CLIPS.get(o.clip)?.z || o.z || 1) * 4 - r;
}

/* ---------- lo que se ve ---------- */
let seen = null;
function box(){ const m = 260 / V.s; const [a, b] = toWorld(0, 0), [c, d] = toWorld(innerWidth, innerHeight); return [a - m, b - m, c + m, d + m]; }
function sync(){
  const b = box(); seen = {b, s:V.s}; const keep = new Set();
  for (const o of ITEMS){
    const [x, y] = pos(o), [w, h] = dim(o); if (ED?.id !== o.id && (x > b[2] || y > b[3] || x + w < b[0] || y + h < b[1])) continue;
    const r = rank(o); if (r > 2) continue; keep.add(o.id); const tag = r + (o.clip && CLIPS.has(o.clip) ? 'c' : '') + (hangs(o) ? 'l' : '') + (FLIP.has(o.id) ? 'd' : ''); let e = EL.get(o.id);
    if (e && ED?.id === o.id) e.o = o; else if (!e || e.o !== o || e.tag !== tag){ const n = build(o, r); e ? e.el.replaceWith(n) : (o.k === 'g' || o.k === 'l' ? LG : LI).append(n); if (e?.el.classList.contains('brilla')) n.classList.add('brilla'); EL.set(o.id, e = {el:n, o, tag, r}); }
    e.r = r; place(e.el, o, r); e.el.classList.toggle('sel', SEL.has(o.id));
  }
  for (const [id, e] of EL) if (!keep.has(id)){ e.el.remove(); EL.delete(id); }
  threads(b); $('#hola').hidden = ITEMS.length > 0;
}
function tpath(t){ const [x, y] = anchor(S.get(t.a)), [u, v] = anchor(S.get(t.b)), d = Math.hypot(u - x, v - y), k = (t.slack ?? .5) * (d * .22 + 34) * 2, mx = (x + u) / 2, my = (y + v) / 2 + k, sale = (o, x, y) => { const l = Math.hypot(mx - x, my - y) || 1, r = o.k === 'n' ? Math.min(34 * l / (Math.abs(mx - x) || 1), 10 * l / (Math.abs(my - y) || 1), l / 2) : o.k === 'g' || o.k === 'l' ? 0 : 9; return `${x + (mx - x) * r / l} ${y + (my - y) * r / l}`; }; /* sale de abajo de la cabeza de la chinche, o de la cinta en las notas */ return {d:`M${sale(S.get(t.a), x, y)}Q${mx} ${my} ${sale(S.get(t.b), u, v)}`, m:[(x + 2 * mx + u) / 4, (y + 2 * my + v) / 4], bb:[Math.min(x, u), Math.min(y, v), Math.max(x, u), Math.max(y, v) + k], a:Math.atan2(v - y, u - x) * 180 / Math.PI}; }
function threads(b, only){
  const keep = new Set();
  for (const t of THREADS){
    if (only && !only.has(t.a) && !only.has(t.b)){ keep.add(t.id); continue; }
    const p = tpath(t); if (p.bb[0] > b[2] || p.bb[1] > b[3] || p.bb[2] < b[0] || p.bb[3] < b[1]) continue; keep.add(t.id); let e = TH.get(t.id);
    if (!e || e.o !== t){ const c = HILO[t.color] || HILO.roja, g = document.createElementNS(NS, 'g'); g.dataset.id = t.id; g.innerHTML = `<path transform="translate(3 7)" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="3.5"/><path fill="none" stroke="${c}" stroke-width="3.6"/><path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 3"/><path class="h"/>${t.arrow ? `<path class="fl" d="M-9 -8L10 0L-9 8z" fill="${c}" stroke="#0004"/>` : ''}`;
      e?.g.remove(); e?.tag?.remove(); HS.append(g); e = {g, o:t, tag:null, d:''}; if (t.label || ED?.id === t.id){ e.tag = mk('tag', `<div style="--r:${tilt(t.id) * 3.4}deg"><svg viewBox="-12 -30 24 40" aria-hidden="true">${['#0007', c].map((k, i) => `<path d="M-1.5,6L-3.6,-18C-4.8,-27.5 4.8,-27.5 3.6,-18L1.5,6" fill="none" stroke-linecap="round" stroke="${k}" stroke-width="${i ? 1.9 : 2.9}"/>`).join('')}</svg><span>${esc(t.label)}</span></div>`); e.tag.dataset.id = t.id; e.tag.style.setProperty('--p', c); LT.append(e.tag); } TH.set(t.id, e); }
    if (e.d !== p.d){ e.d = p.d; for (let i = 0; i < 4; i++) e.g.children[i].setAttribute('d', p.d); e.g.children[4]?.setAttribute('transform', `translate(${p.m[0]} ${p.m[1]}) rotate(${p.a})`); if (e.tag) e.tag.style.transform = `translate(${p.m[0]}px,${p.m[1] + 23}px) translateX(-50%)`; }
    e.g.classList.toggle('sel', SEL.has(t.id));
  }
  for (const [id, e] of TH) if (!keep.has(id)){ e.g.remove(); e.tag?.remove(); TH.delete(id); }
}
let calm = 0, qs = 0;
/* la escala que usan los textos lejanos cambia de a saltos: así, al acercar o alejar, no se recalcula todo en cada cuadro */
function steps(){ const q = 1.3 ** Math.round(Math.log(V.s) / Math.log(1.3)); if (q !== qs){ qs = q; W.style.setProperty('--s', q.toFixed(3)); } mesa.classList.toggle('far', V.s < .5); }
function stale(){ if (!seen) return true; const m = 40 / V.s, [a, b] = toWorld(0, 0), [c, d] = toWorld(innerWidth, innerHeight), n = seen.b; return a - m < n[0] || b - m < n[1] || c + m > n[2] || d + m > n[3] || V.s > seen.s * 1.8; }
function view(force){
  W.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`; fondo.style.transform = `translate(${V.x % 400}px,${V.y % 400}px)`; if (force || !raf || V.s === seen?.s) steps(); else if (V.s < .5 !== mesa.classList.contains('far')) steps();
  if (force || stale()) sync(); W.style.willChange = 'transform'; clearTimeout(calm); calm = setTimeout(() => { steps(); sync(); W.style.willChange = 'auto'; store('vista', V); }, 160); window.onView?.();
}
let raf = 0; const viewSoon = () => { raf ||= requestAnimationFrame(() => { view(); raf = 0; }); };
function zoomAt(cx, cy, k){ const s = Math.max(SMIN, Math.min(SMAX, V.s * k)), [x, y] = toWorld(cx, cy); V.s = s; V.x = cx - x * s; V.y = cy - y * s; viewSoon(); }
let flying = 0;
function flyTo(x, y, s, then){
  cancelAnimationFrame(flying); const a = {...V}, t0 = performance.now(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 380, c0 = toWorld(innerWidth / 2, innerHeight / 2), c1 = [(innerWidth / 2 - x) / s, (innerHeight / 2 - y) / s];
  const step = n => { const k = Math.max(0, Math.min(1, (n - t0) / T)), e = 1 - (1 - k) ** 3; V.s = a.s * (s / a.s) ** e; const cx = c0[0] + (c1[0] - c0[0]) * e, cy = c0[1] + (c1[1] - c0[1]) * e; V.x = innerWidth / 2 - cx * V.s; V.y = innerHeight / 2 - cy * V.s; view(k === 1); if (k < 1) flying = requestAnimationFrame(step); else then?.(); }; flying = requestAnimationFrame(step);
}
const stopFly = () => cancelAnimationFrame(flying);
function flyItem(id, glow = true){ const o = S.get(id); if (!placed(o)) return; const [w, h] = dim(o), s = Math.min(Math.max(V.s < .7 ? 1 : V.s, .7), (innerWidth - 24) / w, 1.3), H = innerHeight - shelfH(); flyTo(innerWidth / 2 - (o.x + w / 2) * s, H / 2 - (o.y + h / 2) * s + 15, s, () => { if (!glow) return; const e = EL.get(id)?.el; e?.classList.add('brilla'); setTimeout(() => EL.get(id)?.el.classList.remove('brilla'), 1700); }); }
function seeAll(){
  if (!ITEMS.length) return; let a = 1/0, b = 1/0, c = -1/0, d = -1/0; for (const o of ITEMS){ const [w, h] = dim(o); a = Math.min(a, o.x); b = Math.min(b, o.y); c = Math.max(c, o.x + w); d = Math.max(d, o.y + h); }
  const H = innerHeight - shelfH() - 90, s = Math.max(SMIN, Math.min(1, (innerWidth - 60) / (c - a), (H - 20) / (d - b))); flyTo(innerWidth / 2 - (a + c) / 2 * s, 75 + H / 2 - (b + d) / 2 * s, s);
}
window.repaint = () => { pend.clear(); index(); for (const id of SEL) if (!placed(S.get(id)) && S.get(id)?.k !== 't') SEL.delete(id); sync(); window.onChange?.(); };
addEventListener('resize', () => view(true));
