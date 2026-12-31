/* Manos: todo lo que se hace con el dedo, el mouse o el teclado sobre el corcho. */
'use strict';
let VARIAS = false; /* eligiendo varias cosas con el dedo (dedo.js) */
const onCork = () => ITEMS.filter(o => o.k === 'c'), CARGA = 'cnf', rnd = Math.round;
const at = (cx, cy) => document.elementsFromPoint(cx, cy), idAt = (cx, cy, skip) => { for (const e of at(cx, cy)){ const i = e.closest?.('.it'); if (i && !skip?.has(i.dataset.id) && S.get(i.dataset.id)?.k !== 'l'){ const f = CLIPS.get(S.get(i.dataset.id)?.clip)?.[0].id || i.dataset.id; if (!skip?.has(f)) return f; } if (e === mesa) return ''; } return null; };
const overMesa = (cx, cy) => { const e = document.elementFromPoint(cx, cy); return !!e && (mesa.contains(e) || !!e.closest('#mapa')); };
const selItems = () => [...SEL].map(live).filter(o => o && o.k !== 't');
function select(ids){ SEL.clear(); for (const i of ids) SEL.add(i); sync(); }

/* ---------- crear ---------- */
const lastC = store('ficha') || {};
function newCard(x, y, size, p = {}){ return put({id:uid('c'), k:'c', title:'', text:'', back:'', size, paper:lastC.paper in PAPER ? lastC.paper : 'blanca', font:fontOf(lastC.font)[0], ink:lastC.ink in INK ? lastC.ink : 'negra', box:GEN, on:1, x:rnd(x), y:rnd(y), z:++topZ, pc:'roja', mk:[], created:now(), ...p}); }
function make(kind, x, y, size, mudo){
  let id; act(() => {
    if (kind === 'c'){ const [w, h] = SZ[size || 2]; id = newCard(x - w / 2, y - Math.min(h / 2, 90), size || 2).id; hook(id); }
    if (kind === 'n') id = put({id:uid('n'), k:'n', text:'', color:store('nota') in NOTA ? store('nota') : 'amarilla', x:rnd(x - 85), y:rnd(y - 60), z:++topZ, created:now()}).id;
    if (kind === 'e') id = put({id:uid('n'), k:'n', mat:'sobre', text:'', color:store('sobre') in SOBRE ? store('sobre') : 'kraft', mk:[], on:1, box:GEN, pc:'roja', x:rnd(x - SOB[0] / 2), y:rnd(y - 115), z:++topZ, created:now()}).id;
    if (kind === 'r') id = put({id:uid('g'), k:'g', name:'', mat:'hilo', pc:'roja', x:rnd(x - 520), y:rnd(y - 320), w:1040, h:640, z:0, created:now()}).id;
    if (kind === 'g') id = put({id:uid('g'), k:'g', name:'', mat:'kraft', x:rnd(x - 330), y:rnd(y - 190), w:660, h:380, z:0, created:now()}).id;
    if (kind === 'l') id = put({id:uid('l'), k:'l', name:'', x:rnd(x - 350), y:rnd(y), w:700, h:60, z:0, created:now()}).id;
  }); if (!mudo) suena(kind === 'g' ? 'papel' : 'rl'.includes(kind) ? 'hilo' : 'chinche'); return id;
}
/* de estas cosas, las que no están bloqueadas */
function libres(l){ const r = l.filter(o => !quieto(o)); if (r.length < l.length) say(proj().fijo ? tr('El corcho está bloqueado') : r.length ? tr('Lo bloqueado quedó en su lugar') : tr('Está bloqueado'), ...(proj().fijo ? [tr('Desbloquear'), trabar] : [])); return r; }
const juntas = id => { const o = S.get(id); return o.clip && CLIPS.has(o.clip) ? CLIPS.get(o.clip).map(p => p.id) : [id]; };
/* cortar un hilo corta también los que estaban atados a su cartelito */
function cortar(id){ if (!S.has(id)) return; wipe(id); for (const t of all('t')) if (t.a === id || t.b === id) cortar(t.id); }
/* una ficha que queda cerca del cordel se cuelga sola */
/* las fichas colgadas se acomodan solas para no pisarse, y el cordel se estira si hace falta */
function acomodar(lid, fijo){
  const l = S.get(lid), P = 24, G = 26; if (!l || l.del) return; const seen = new Set(), arr = [];
  for (const o of [...S.values()].filter(o => o.line === lid && !o.del && o.on)){ if (o.clip){ if (seen.has(o.clip)) continue; seen.add(o.clip); } const w = dim(o)[0]; arr.push({o, w, c:o.x + w / 2, fijo:o.id === fijo || o.clip && o.clip === S.get(fijo)?.clip}); } if (!arr.length) return;
  arr.sort((a, b) => a.c - b.c); const n = arr.length, g = (a, b) => (a.w + b.w) / 2 + G, lo = a => l.x + P + a.w / 2; let x2 = l.x + l.w; const hi = a => x2 - P - a.w / 2, k = Math.max(0, arr.findIndex(a => a.fijo));
  arr[k].c = Math.max(lo(arr[k]), Math.min(hi(arr[k]), arr[k].c)); for (let i = k + 1; i < n; i++) arr[i].c = Math.max(arr[i].c, arr[i - 1].c + g(arr[i - 1], arr[i])); for (let i = k - 1; i >= 0; i--) arr[i].c = Math.min(arr[i].c, arr[i + 1].c - g(arr[i], arr[i + 1]));
  if (arr[n - 1].c > hi(arr[n - 1])){ arr[n - 1].c = hi(arr[n - 1]); for (let i = n - 2; i >= 0; i--) arr[i].c = Math.min(arr[i].c, arr[i + 1].c - g(arr[i], arr[i + 1])); }
  if (arr[0].c < lo(arr[0])){ arr[0].c = lo(arr[0]); for (let i = 1; i < n; i++) arr[i].c = Math.max(arr[i].c, arr[i - 1].c + g(arr[i - 1], arr[i])); }
  if (arr[n - 1].c > hi(arr[n - 1])) x2 = arr[n - 1].c + arr[n - 1].w / 2 + P; const m = {...l, w:rnd(x2 - l.x)}; if (m.w !== l.w) up(lid, {w:m.w});
  for (const a of arr){ const x = rnd(a.c - a.w / 2), y = rnd(lineY(m, a.c) + HANG); for (const o of a.o.clip ? [...S.values()].filter(p => p.clip === a.o.clip && !p.del) : [a.o]) if (o.x !== x || o.y !== y || o.line !== lid) up(o.id, {x, y, line:lid}); }
}
/* de qué cordel se colgaría una ficha que está en ese lugar */
function cerca(o, x, y){ const cx = x + dim(o)[0] / 2; let r = null, m = 1/0; for (const l of ITEMS) if (l.k === 'l' && cx > l.x + 10 && cx < l.x + l.w - 10){ const d = y - lineY(l, cx) - HANG; if (d > -95 && d < 62 && Math.abs(d) < m){ m = Math.abs(d); r = l; } } return r; }
function hook(id){ const o = S.get(id); if (o?.k !== 'c') return; const l = cerca(o, o.x, o.y); if (l){ up(id, {line:l.id}); acomodar(l.id, id); } else if (o.line) up(id, {line:''}); }
const say = (t, b, f, ms = 4200) => { const e = $('#toast'); say.f = f; e.innerHTML = ''; e.append(mk('', esc(t), 'span')); if (b){ const x = mk('bt', esc(b), 'button'); x.onclick = () => { e.hidden = true; f(); }; e.append(x); } e.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => e.hidden = true, ms); };
const undo = () => { endEdit(); if (!swing(UN, RE)) say(tr('No hay nada más para deshacer')); }, redo = () => { endEdit(); swing(RE, UN); };
function trash(ids, tacho){
  endEdit(); let l = ids.map(live).filter(Boolean); if (l.some(o => o.on !== 0 && quieto(o))) l = libres(l); if (!l.length) return; const n = l.filter(o => o.k !== 't').length;
  arrugar(l, tacho); act(() => l.forEach(o => { if (o.k === 't'){ caeHilo(o.id); cortar(o.id); } else up(o.id, {del:now(), clip:''}); })); SEL.clear(); sync(); { const s = l.length === 1 && esSobre(l[0]) && dentroDe(l[0].id).length; if (s) return say(tr`El sobre quedó en la papelera, con ${cosas(s)} adentro`, tr('Deshacer'), undo, 6500); } say(n ? (n === 1 ? tr('Quedó en la papelera') : tr`${n} cosas quedaron en la papelera`) : tr('Hilo cortado'), tr('Deshacer'), undo);
}
const colorDe = o => { const c = o.k === 't' ? o.color : o.pc; return c in HILO ? c : 'roja'; };
/* la punta de un hilo pasa a otra chinche: el hilo es el mismo, con su cartelito, su color y lo que tenga atado */
const cuelgaDe = (id, de) => { const t = S.get(id); return id === de || t?.k === 't' && (cuelgaDe(t.a, de) || cuelgaDe(t.b, de)); };
function mudar(id, lado, to, pin){
  const t = S.get(id), a = lado === 'a' ? to : t.a, b = lado === 'b' ? to : t.b, ap = lado === 'a' ? pin : t.ap || '', bp = lado === 'b' ? pin : t.bp || ''; if (a === t.a && b === t.b && ap === (t.ap || '') && bp === (t.bp || '')) return;
  if (a === b || cuelgaDe(to, id)) return say(tr('Un hilo no se puede atar a sí mismo')); if (S.get(to).k === 't' && !conPin(S.get(to))) return say(tr('Para atarle un hilo, el cartelito necesita una chinche'));
  if (THREADS.some(q => q.id !== id && (q.a === a && q.b === b && (q.ap || '') === ap && (q.bp || '') === bp || q.a === b && q.b === a && (q.ap || '') === bp && (q.bp || '') === ap))) return say(tr('Ya están unidas por un hilo')); act(() => up(id, {a, b, ap:ap || undefined, bp:bp || undefined}));
}
let BL = null; const blanco = id => { const e = id && (EL.get(id)?.el || TH.get(id)?.tag) || null; if (e === BL) return; BL?.classList.remove('blanco'); (BL = e)?.classList.add('blanco'); };
function tie(a, b, ap = '', bp = ''){ if (!a || !b || a === b) return; if (THREADS.some(t => t.a === a && t.b === b && (t.ap || '') === ap && (t.bp || '') === bp || t.a === b && t.b === a && (t.ap || '') === bp && (t.bp || '') === ap)) return say(tr('Ya están unidas por un hilo')); for (const i of [a, b]) if (S.get(i).k === 't' && !conPin(S.get(i))) return say(tr('Para atarle un hilo, el cartelito necesita una chinche'), tr('Clavarlo'), () => { const p = punto(S.get(i)); act(() => up(i, {px:rnd(p[0]), py:rnd(p[1])})); }); const c = S.get(a); act(() => put({id:uid('t'), k:'t', a, b, ...(ap && {ap}), ...(bp && {bp}), color:colorDe(c), slack:.5, label:'', arrow:0, created:now()})); suena('hilo'); }
function clipUp(ids){
  const l = [...new Set(ids.flatMap(i => { const o = S.get(i); return o?.k === 'c' && o.on ? (CLIPS.get(o.clip) || [o]).map(x => x.id) : []; }))]; if (l.length < 2) return say(tr('Poné una ficha sobre otra y soltá el clip ahí'));
  const k = uid('k'), top = S.get(l.map(i => S.get(i)).sort((a, b) => b.z - a.z)[0].id); act(() => l.map(i => S.get(i)).sort((a, b) => b.z - a.z).forEach((o, i) => up(o.id, {clip:k, cz:i, cp:i ? 0 : 1, x:top.x, y:top.y, line:top.line || '', z:top.z}))); SEL.clear(); sync(); suena('clip'); if (!QUIETO.matches) EL.get(top.id)?.el.querySelector('.clip')?.animate([{translate:'0 -18px', rotate:'16deg'}, {translate:'0 3px', rotate:'3deg', offset:.7}, {translate:'0 0', rotate:'4deg'}], {duration:210, easing:'ease-in'}); if (!store('dijoClip3')){ store('dijoClip3', 1); say(tr('Para sacar la de adelante, tirá de la punta doblada. Para sumar otra, apoyala encima'), '', null, 9000); }
}
function unclip(k){ const l = CLIPS.get(k); if (!l) return; suena('zafa'); act(() => l.forEach((o, i) => up(o.id, {clip:'', x:o.x + i * 44, y:o.y + i * 52, z:topZ + l.length - i, line:i ? '' : o.line}))); }
/* sacar una sola: las demás siguen con su clip, y si queda una, ya no hace falta */
function deUnClip(id){ const k = S.get(id).clip, l = ITEMS.filter(p => p.id !== id && p.clip === k); up(id, {clip:'', line:''}); if (l.length === 1) up(l[0].id, {clip:''}); }
function sacarDelClip(id){
  const o = S.get(id), e = EL.get(id)?.el, a = e?.style.transform; if (!o || !CLIPS.has(o.clip)) return; if (quieto(o)) return libres([o]); const [w, h] = dim(o), d = 36, van = new Set(juntas(id)), [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(innerWidth, innerHeight - shelfH());
  /* al lado, donde se vea y no tape nada; colgada de un cordel, abajo */
  const l = [[o.x + w + d, o.y], [o.x - w - d, o.y], [o.x, o.y + h + d], [o.x, o.y - h - d]]; if (o.line) l.unshift(l.splice(2, 1)[0]); const nota = ([x, y]) => { const ve = Math.max(0, Math.min(x + w, x1) - Math.max(x, x0)) * Math.max(0, Math.min(y + h, y1) - Math.max(y, y0)) / (w * h); return ve * 2 - (ITEMS.some(p => { if (van.has(p.id) || 'gl'.includes(p.k)) return false; const [a, b] = dim(p); return p.x < x + w && p.x + a > x && p.y < y + h && p.y + b > y; }) ? 1 : 0); };
  const [x, y] = l.reduce((m, p) => nota(p) > nota(m) + .01 ? p : m); endEdit(); act(() => { deUnClip(id); up(id, {x:rnd(x), y:rnd(y), z:++topZ}); }); select([id]); suena('papel'); if (ponerDonde([id], {de:o.clip}) === 'mano') return; const n = EL.get(id)?.el; if (n && a && !matchMedia('(prefers-reduced-motion:reduce)').matches) n.animate([{transform:a}, {transform:n.style.transform}], {duration:280, easing:'cubic-bezier(.3,.1,.3,1)'});
}
/* con el dedo, lo que asoma es finito: vale también tocar apenas afuera */
function asomada(cx, cy){ for (const l of CLIPS.values()){ const e = EL.get(l[Math.min(2, l.length - 1)].id)?.el; if (!e) continue; const r = e.getBoundingClientRect(); if (cx > r.x && cy > r.y && cx < r.right + 16 && cy < r.bottom + 16) return e; } return null; }
/* el clip es finito: alrededor también vale, más con el dedo, sin comerse la ficha cuando está lejos */
function clipCerca(cx, cy, t, dedo){
  if (t.closest('.pin,.rz,.mk,.clip')) return null; const id = t.closest('.it')?.dataset.id; for (const l of CLIPS.values()){ if (id && !l.some(o => o.id === id)) continue; const f = EL.get(l[0].id)?.el, c = f?.querySelector('.clip'); if (!c) continue;
    const r = c.getBoundingClientRect(), m = Math.min(f.offsetWidth * V.s * .12, dedo ? 26 : 7), q = f.querySelector('.pes').getBoundingClientRect(), k = Math.min(f.offsetWidth * V.s * .3, 20); if (cx > r.x - m && cx < r.right + m && cy > r.y - m && cy < r.bottom + m * .7 || dedo && q.width && cx > q.x - 4 && cx < q.right + k * .6 && cy > q.y - k && cy < q.bottom + 3) return c; } return null;
}
/* la punta doblada de la de adelante, de donde se tira para sacarla: vale un buen margen, también apenas afuera del papel */
/* la cinta se ve crecer o girar, con sus hilos; si se corta a mitad de camino, cancelG la deja como estaba */
function verTira(g, q){ g.nue = q; S.set(q.id, q); const e = EL.get(q.id), [w, h] = medTira(q); e.o = q; e.el.style.setProperty('--k', q.tz || 1); e.el.style.width = w + 'px'; e.el.style.height = h + 'px'; place(e.el, q, 0); if (seen) threads(seen.b, new Set([q.id])); }
/* con el dedo, la esquina de agrandar se toma desde bastante más lejos, y le gana a la chinche que tiene al lado: arrastrar agranda, y un toque en la chinche sigue sacando el hilo */
function esquinaCerca(cx, cy, t){
  if (t.closest('textarea,.clip,.punta,.tag')) return null; { const i = SEL.size === 1 && [...SEL][0], z = i && !S.get(i)?.fijo && EL.get(i)?.el.querySelector(':scope>.gira'); if (z && t.closest('.it')?.dataset.id !== i || z && t === z){ const b = z.getBoundingClientRect(); if (Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy) < 26) return z; } } const it = t.closest('.it')?.dataset.id, q = [...new Set([it, ...SEL])].filter(i => i && EL.has(i) && (!it || it === i)); let r = null, m = 1/0;
  for (const i of q){ const o = S.get(i), z = EL.get(i).el.querySelector(':scope>.rz'); if (!z || o.fijo) continue; const b = z.getBoundingClientRect(), d = Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy), [w, h] = dim(o); if (d < m && d < Math.min(SEL.has(i) ? 40 : 28, (esTira(o) ? Math.max(w, h) * .6 : Math.min(w, h)) * V.s * .42)){ m = d; r = z; } }
  return r;
}
/* lo demás que es chico llega a unos 44 puntos para la yema del dedo, sin comerse el papel cuando está lejos: las orejas, la tecla del casete, los bordes de una foto elegida y los clavos del cordel. Si el dedo cayó en el corcho, vale el cartelito, el hilo o el cordel que esté pegado */
function chicoCerca(cx, cy, t){
  if (t.closest('.pin,.esq,.rz,.gira,.clip,.punta,.tag,textarea,.oreja,.tecla,.borde,.clavo,.cubo,.mk,.cand')) return null; const it = t.closest('.it'), o = it && S.get(it.dataset.id);
  if (o){ const [w, h] = dim(o), tope = Math.min(44, (o.k === 'l' ? w : Math.min(w, h)) * V.s * .55); let r = null, m = 1/0; for (const e of it.querySelectorAll('.oreja,.tecla,.clavo' + (SEL.has(o.id) ? ',.borde' : ''))){ const b = e.getBoundingClientRect(); if (!b.width) continue; const x = Math.max(b.x - cx, cx - b.right, 0), y = Math.max(b.y - cy, cy - b.bottom, 0), d = Math.max(x - Math.max(0, tope - b.width) / 2, y - Math.max(0, tope - b.height) / 2); if (d <= 0 && x + y < m){ m = x + y; r = e; } } return r; }
  if (t.closest('#hilos g[data-id]')) return null; for (const d of [9, 17]) for (let i = 0; i < 8; i++){ const e = document.elementFromPoint(cx + Math.cos(i * Math.PI / 4) * d, cy + Math.sin(i * Math.PI / 4) * d)?.closest?.('.tag,.clavo,#hilos g[data-id],.cordel .h'); if (e) return e; }
  return null;
}
/* un recuadro de hilo es casi todo aire: con el dedo se lo agarra cerca de su hilo, y ya elegido, desde cualquier lugar vacío de adentro. De lejos, arrastrar sus chinches también lo mueve */
function bordeCerca(cx, cy, t){
  const q = V.s < .5 && t.closest('.carton>.esq'); if (q) return q.closest('.recuadro')?.querySelector('.h') || q.parentElement; if (t.closest('.it,.tag,#hilos g[data-id]')) return null; let r = null, m = 24;
  for (const [id, v] of EL){ const o = v.o; if (!deHilo(o) || quieto(o)) continue; const w = o.w * V.s, h = o.h * V.s, x = cx - o.x * V.s - V.x, y = cy - o.y * V.s - V.y, ad = x > 0 && y > 0 && x < w && y < h, d = ad ? Math.min(x, y, w - x, h - y) : Math.hypot(Math.max(-x, 0, x - w), Math.max(-y, 0, y - h)), cabe = SEL.has(id) && w < innerWidth * 1.1 && h < innerHeight; const k = ad && cabe ? Math.min(d, 23) : d; if (k < m){ m = k; r = v.el.querySelector('.h'); } }
  return r;
}
/* mientras se elige con el dedo dónde va algo (mano.js), arrastrar desde cualquier parte de eso lo lleva entero */
const enCopia = (cx, cy, borde = 16) => { if (!COPIA) return false; if (HIL || VARIAS || ED || !COPIA.every(i => placed(S.get(i)))){ ubicada(); return false; } const [x, y] = toWorld(cx, cy), m = borde / V.s; return COPIA.some(i => { const o = S.get(i), [w, h] = dim(o); return x > o.x - m && y > o.y - m && x < o.x + w + m && y < o.y + h + m; }); };
function puntaCerca(cx, cy, t, dedo){
  if (t.closest('.pin,.rz,.mk,.clip,.punta,textarea,#hilos g[data-id],.tag')) return null; const id = t.closest('.it')?.dataset.id; for (const l of CLIPS.values()){ if (id && !l.some(o => o.id === id)) continue; const p = EL.get(l[0].id)?.el.querySelector('.punta'); if (!p) continue;
    const r = p.getBoundingClientRect(), [w, h] = dim(l[0]), a = Math.min(dedo ? 52 : 34, w * V.s * (dedo ? .4 : .26)), b = Math.min(dedo ? 52 : 34, h * V.s * (dedo ? .5 : .36)), f = dedo ? 22 : 5; if (!r.width) continue; if (cx > r.x - f && cx < r.x + a && cy > r.y - f && cy < r.y + b) return p; } return null;
}
/* mientras se tira, la pestaña queda atrás de todas y sigue hacia abajo como una cartulina: por más que se corran las fichas, nunca queda en el aire */
function fondoClip(g){
  const e = EL.get(g.id).el, q = e.querySelector('.pes'), [w, h] = dim(S.get(g.id)); if (!q) return; const n = mk('abreclip fondo'), c = q.cloneNode(true); c.style.visibility = ''; n.style.cssText = `width:${w}px;height:${h}px;transform:${e.style.transform};z-index:${e.style.zIndex - 3};--falda:${Math.min(h - 8, 60 / V.s + 14)}px`; for (const v of ['--pn', '--w']) n.style.setProperty(v, e.style.getPropertyValue(v));
  n.append(c); e.parentNode.prepend(n); q.style.visibility = 'hidden'; g.fondo = () => { n.remove(); q.style.visibility = ''; g.fondo = null; };
}
/* tirar de la de adelante: se resiste y avanza de a tirones, mientras las otras y el clip se quedan quietos; pasado un punto, el clip la suelta de golpe */
function tironear(g, dx, dy){
  dy = Math.max(0, dy); /* arriba está el clip: para ese lado no cede, si no el papel lo atravesaría */
  const d = Math.hypot(dx, dy), T = g.touch ? 95 : 130, l = CLIPS.get(S.get(g.id).clip) || []; if (d >= T){ soltarTiron(g); const o = S.get(g.id); g.saca = o; g.on = 'mover'; SEL.clear(); S.set(o.id, {...o, clip:'', line:''}); repaint(); startMove(g); ALTO.classList.add('salta'); setTimeout(() => ALTO.classList.remove('salta'), 170); suena('zafa'); navigator.vibrate?.(16); return stepMove(g); }
  const n = Math.floor(d / T * 5), q = d / T * 5 - n, k = (n + q ** 4) / 5, f = (8 + 34 * k) / Math.max(d, 1), w = (n % 2 ? -1 : 1) * (.35 + k); if (n > (g.paso || 0)){ suena('tiron'); navigator.vibrate?.(5); } g.paso = n;
  if (!g.fondo) fondoClip(g); MOV ||= {ids:new Set([g.id]), dx:0, dy:0, hil:new Set()}; const m = Math.min(1, d / 14); MOV.dx = dx * f * m / V.s; MOV.dy = dy * f * m / V.s; const e = EL.get(g.id); if (!e) return; e.el.classList.add('tironea'); place(e.el, e.o, e.r); e.el.style.transform += ` rotate(${w * 1.1}deg)`; /* adentro de transform: suelto, giraría alrededor del origen del corcho */
  const c = e.el.querySelector('.clip'); if (c){ c.style.translate = `${-MOV.dx}px ${-MOV.dy}px`; c.style.rotate = `${4 + 9 * k}deg`; } threads(box(), MOV.ids); g.tiro = g.id;
}
function soltarTiron(g, queda){ if (!queda) g.fondo?.(); if (!g.tiro) return; const n = EL.get(g.tiro)?.el, c = n?.querySelector('.clip'); n?.classList.remove('tironea'); if (c) c.style.rotate = c.style.translate = ''; g.tiro = null; MOV = null; }
/* meter una ficha: cuando tapa buena parte de las del clip, el clip se abre y ella se acomoda abajo; al soltarla queda sujeta. La que acaba de salir tiene que alejarse primero */
function porMeter(g){
  const o = g.ids.length === 1 && S.get(g.id); if (o?.k !== 'c' || o.clip || VARIAS || drawerAt(g.cx, g.cy) || enTacho(g.cx, g.cy)) return ''; const [w, h] = dim(o), x = o.x + MOV.dx, y = o.y + MOV.dy; let k = '', m = 0;
  for (const [c, l] of CLIPS){ const b = l[0]; if (quieto(b) || !EL.get(b.id)?.el.querySelector('.clip')) continue; const [a, d] = dim(b), t = Math.max(0, Math.min(x + w, b.x + a) - Math.max(x, b.x)) * Math.max(0, Math.min(y + h, b.y + d) - Math.max(y, b.y)) / Math.min(w * h, a * d); if ((g.saca?.clip === c || g.nace === c) && !g.lejos){ if (t < .3) g.lejos = true; continue; } if (t > (g.mete === c ? .4 : .55) && t > m){ m = t; k = c; } }
  return k;
}
function abreClip(g, k){
  if (k === (g.mete || '')) return; if (g.abre){ g.abre[0].remove(); g.abre[1].style.visibility = ''; g.abre = null; } g.mete = k; if (!k) return; const b = CLIPS.get(k)[0], f = EL.get(b.id).el, c = f.querySelector('.clip'), [w, h] = dim(b), n = mk('abreclip'); n.style.cssText = `width:${w}px;height:${h}px;transform:${f.style.transform}`; for (const v of ['--pn', '--w']) n.style.setProperty(v, f.style.getPropertyValue(v)); n.append(f.querySelector('.pes').cloneNode(true), c.cloneNode(true)); ALTO.firstChild.append(n); c.style.visibility = 'hidden'; g.abre = [n, c]; suena('tiron'); navigator.vibrate?.(10);
}
function sumarAlClip(id, k){ const l = ITEMS.filter(o => o.clip === k && o.id !== id).sort((a, b) => (a.cz || 0) - (b.cz || 0)), b = l[0], z = ++topZ; up(id, {clip:k, cz:0, cp:0, x:b.x, y:b.y, line:b.line || '', z}); l.forEach((o, i) => up(o.id, {cz:i + 1, z})); }
/* pasar las fichas del clip: la de adelante sale de costado y se guarda atrás; las otras avanzan */
let pasada = -1e4;
function clipNext(k){ const l = CLIPS.get(k); if (l) clipTo(l[1].id); }
function clipTo(id){
  const k = S.get(id)?.clip, l = [...CLIPS.get(k) || []], i = l.findIndex(o => o.id === id); if (i < 1) return; suena('hoja'); endEdit(); pasada = performance.now(); document.querySelectorAll('.pasa').forEach(e => e.remove()); l.forEach(o => EL.get(o.id)?.el.style.removeProperty('visibility'));
  const was = new Map(l.map(o => [o.id, EL.get(o.id)?.el.style.transform])), top = EL.get(l[0].id)?.el, g = top?.cloneNode(true), z = l[l.length - 1].cz; act(() => l.slice(0, i).forEach((o, j) => up(o.id, {cz:z + 1 + j}))); UN.pop(); sync();
  if (!g || matchMedia('(prefers-reduced-motion:reduce)').matches) return; g.classList.add('pasa'); g.removeAttribute('data-id'); g.querySelectorAll('.pin,.clip,.pes,.broche').forEach(e => e.remove()); LI.append(g);
  const o = l[0], real = EL.get(o.id)?.el, a = was.get(o.id), fin = real?.style.transform || a, [w] = dim(o), top2 = +EL.get(id).el.style.zIndex; g.style.zIndex = top2 + 1; if (real) real.style.visibility = 'hidden';
  const fuera = a.replace(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/, (_, x, y) => `translate(${+x + w * .7}px,${+y - 16}px)`) + ' rotate(6deg)', m = g.animate([{transform:a, easing:'cubic-bezier(.3,.1,.4,1)'}, {transform:fuera, offset:.5, easing:'cubic-bezier(.5,0,.3,1)'}, {transform:fin, opacity:real ? 1 : 0}], 380);
  setTimeout(() => { g.style.zIndex = top2 - 3; }, 190); m.onfinish = () => { g.remove(); const e = EL.get(o.id)?.el; if (e) e.style.visibility = ''; }; m.oncancel = m.onfinish;
  for (const c of l.slice(1)){ const e = EL.get(c.id)?.el; if (e && was.get(c.id)) e.animate([{transform:was.get(c.id)}, {transform:e.style.transform}], {duration:240, easing:'ease-out'}); }
}
function clipAt(x, y, cx, cy){ const id = idAt(cx, cy), o = S.get(id); if (o?.k !== 'c') return say(tr('Poné una ficha sobre otra y soltá el clip ahí')); const [w, h] = dim(o), hit = onCork().filter(p => { const [a, b] = dim(p), ox = Math.min(p.x + a, o.x + w) - Math.max(p.x, o.x), oy = Math.min(p.y + b, o.y + h) - Math.max(p.y, o.y); return ox > 24 && oy > 24; }); clipUp(hit.map(p => p.id)); }
/* un hilo une cosas que están en el corcho: al guardar una ficha en el fichero, los suyos se cortan. Devuelve cuántos */
function cortarHilos(ids){ const l = all('t').filter(t => !t.del && (ids.includes(t.a) || ids.includes(t.b))); l.forEach(t => { caeHilo(t.id); cortar(t.id); }); if (l.length) suena('tijera'); return l.length; }
const vaAlFichero = o => o?.k === 'c' || esSobre(o);
function store_(ids, j = -1){ let l = ids.map(live).filter(vaAlFichero); if (l.some(o => o.on && quieto(o)) && !(l = libres(l)).length) return; if (!l.length) return say(tr('En el fichero van las fichas y los sobres')); endEdit(); let n = 0; act(() => { n = cortarHilos(l.map(o => o.id)); l.forEach((o, i) => up(o.id, {on:0, box:GEN, sto:now() + i, clip:'', line:'', fijo:undefined})); if (j >= 0 && j < DR.list.length) meter(l.map(o => S.get(o.id)), j); }); SEL.clear(); sync(); suena('guarda'); say((l.length === 1 ? esSobre(l[0]) ? tr('Sobre guardado en el fichero') : tr('Guardada en el fichero') : tr`${l.length} ${l.some(esSobre) ? tr('cosas') : tr('fichas')} guardadas`) + (n ? n === 1 ? tr('. Se cortó su hilo') : tr`. Se cortaron ${n} hilos` : ''), tr('Deshacer'), undo, n ? 6500 : 4200); }
function takeOut(id, x, y, glow, tecla){ const o = live(id); if (!o) return; const [w, h] = dim(o), elige = x === undefined && !tecla; if (x === undefined){ [x, y] = middle(); x -= w / 2; y -= h / 2; for (let i = 0; i < 12 && ITEMS.some(p => Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 24); i++){ x += 36; y += 36; } } act(() => { if (o.sob || !o.on && vaAlFichero(o)) cortarHilos([id]); /* los que quedaron de versiones anteriores */ up(id, {...(vaAlFichero(o) && {on:1}), sob:undefined, x:rnd(x), y:rnd(y), z:++topZ}); hook(id); }); mecer([id]); suena('papel'); if (elige && PUNTERO && !PUNTERO.dedo && ponerDonde([id])) return; if (glow) flyItem(id); if (elige) ponerDonde([id]); }

/* ---------- escribir en el lugar ---------- */
function edit(id, cx, cy, isNew){
  const o = live(id); if (!o || ED?.id === id && o.k !== 'c') return; endEdit(); if (o.k === 't'){ SEL.clear(); ED = {id, k:'t', orig:o}; TH.get(id)?.g.remove(); TH.get(id)?.tag?.remove(); TH.delete(id); sync(); const g = TH.get(id)?.tag; if (!g){ ED = null; return; } return nameIn(g.querySelector('span'), o, 'label', tr('Etiqueta'), 80); }
  if (!placed(o)) return; let e = EL.get(id); if (!e){ flyItem(id, false); setTimeout(() => EL.get(id) && edit(id, undefined, undefined, isNew), 420); return; }
  if (o.k === 'g' || o.k === 'l'){ ED = {id, k:o.k, orig:o}; let n = e.el.querySelector('.nom'); if (!n) e.el.append(n = mk('nom')); n.innerHTML = ''; return nameIn(n, o, 'name', tr('Nombre'), 60, 1); }
  if (esAudio(o)){ ED = {id, k:'f', orig:o}; nameIn(e.el.querySelector('.etq'), {txt:rotulo(o)}, 'txt', tr('Etiqueta del casete'), 60); /* espacio, sin haber escrito nada, es para escucharlo: no pisa la etiqueta */ const i = ED.inp, fin = i.onkeydown; let nada = true; if (o.txt && !/^Grabación \d/.test(o.txt) && o.txt !== o.file.name.replace(/\.\w{2,5}$/, '').slice(0, 60)) i.setSelectionRange(i.value.length, i.value.length); i.oninput = () => nada = false; i.onkeydown = v => { if (v.key === ' ' && nada){ v.preventDefault(); endEdit(); return escuchar(id); } fin(v); }; return; }
  if (esVideo(o)){ ED = {id, k:'f', orig:o}; e.el.classList.add('nombra'); return nameIn(e.el.querySelector('.tir'), o, 'txt', tr('Nombre del video'), 60); }
  if (esFoto(o)){ if (!o.pol) return; ED = {id, k:'f', orig:o}; return nameIn(e.el.querySelector('.pie'), o, 'txt', tr('Escribí en el marco'), 60); }
  if (o.k !== 'c' && o.k !== 'n') return;
  let c = 1e9, title = false; if (cx !== undefined){ const r = document.caretRangeFromPoint?.(cx, cy) || (p => p && {startContainer:p.offsetNode, startOffset:p.offset})(document.caretPositionFromPoint?.(cx, cy)), t = at(cx, cy)[0]; title = !!t?.closest('.ti'); if (r && e.el.contains(r.startContainer) && r.startContainer.nodeType === 3) c = r.startOffset; }
  const back = FLIP.has(id), ta = mk('tx', '', 'textarea'); SEL.clear(); ED = {id, k:o.k, orig:o, isNew, back, ta, t0:performance.now(), last:back ? o.back : o.text}; ta.value = ED.last; ta.spellcheck = false; ta.setAttribute('aria-label', esSobre(o) ? tr('Texto del sobre') : esTira(o) ? tr('Texto de la cinta') : o.k === 'n' ? tr('Texto de la nota') : back ? tr('Dorso de la ficha') : tr('Texto de la ficha'));
  e.el.classList.add('edita'); if (o.k === 'n'){ const x = e.el.querySelector('.tx'); x.replaceChildren(ta); ta.className = ''; if (esSobre(o)) ta.placeholder = tr('Qué va adentro…'); ta.style.font = 'inherit'; }
  else { ta.placeholder = back ? tr('Dorso') : tr('Escribí…'); e.el.querySelector('.tx').replaceWith(ta); if (!back){ const ti = mk('ti', '', 'textarea'); ti.rows = 1; ti.value = ED.lastT = o.title; ti.placeholder = tr('Título'); ti.spellcheck = false; ti.style.fontSize = e.el.querySelector('.ti').style.fontSize; ti.setAttribute('aria-label', tr('Título')); e.el.querySelector('.ti').replaceWith(ti); ED.ti = ti; ti.oninput = onTitle; ti.onkeydown = v => { if (v.key === 'Enter' || v.key === 'ArrowDown'){ v.preventDefault(); ta.focus(); ta.setSelectionRange(0, 0); } }; } }
  abrirCapa(); ta.oninput = onText; ta.onscroll = () => ta.scrollTop = 0; if (ED.ti) ta.onkeydown = v => { if (v.key === 'ArrowUp' && !ta.selectionStart && !ta.selectionEnd || v.key === 'Backspace' && !ta.value){ v.preventDefault(); ED.ti.focus(); } };
  const f = title && ED.ti || isNew && ED.ti ? ED.ti : ta; f.focus({preventScroll:true}); f.setSelectionRange(Math.min(c, f.value.length), Math.min(c, f.value.length)); mesa.scrollTop = mesa.scrollLeft = 0; sync(); tools(); legible();
}
/* si está lejos o tapada, el corcho se acomoda para poder escribir */
function legible(){ let o = S.get(ED.id); const [w, h] = esTira(o) ? medTira(o) : dim(o), [W, H] = dim(o); /* girada, se escribe derecha en su mismo centro */ if (esTira(o)) o = {x:o.x + (W - w) / 2, y:o.y + (H - h) / 2}; const s = Math.max(Math.min(1, (innerWidth - 20) / w), Math.min(V.s, 1.6)), r = [o.x * V.s + V.x, o.y * V.s + V.y, (o.x + w) * V.s + V.x, (o.y + h) * V.s + V.y], vh = window.visualViewport?.height || innerHeight, b = innerHeight - vh > 120 ? vh - 8 : innerHeight - shelfH() - (document.body.classList.contains('tecl') ? 62 : 8); /* con el teclado de Android, lugar para la barrita de abajo */ if (V.s >= s - .01 && r[0] > 4 && r[1] > 66 && r[2] < innerWidth - 4 && r[3] < b) return; flyTo(innerWidth / 2 - (o.x + w / 2) * s, Math.max(72 + h * s / 2, (66 + b) / 2) - (o.y + h / 2) * s, s); }
/* lo mismo para un nombre o un cartelito: de lejos no se puede escribir viendo la palabra cortada */
function acercar(i){
  const o = S.get(ED.id); if (V.s >= ('gl'.includes(o.k) ? .5 : .7) && !esAudio(o)) return;
  /* muy de lejos el renglón está escondido y no toma el teclado: se lo da al llegar */
  centrar(o.id, () => { if (ED?.inp === i && document.activeElement !== i){ i.focus({preventScroll:true}); i.select(); } });
}
/* doble clic: la cosa queda en el medio y de buen tamaño, sin alejarse si ya se la estaba mirando más de cerca */
function centrar(id, then){
  const o = S.get(id), vh = window.visualViewport?.height || innerHeight, b = innerHeight - vh > 120 ? vh - 8 : innerHeight - shelfH() - (document.body.classList.contains('tecl') ? 62 : 8), y0 = Math.min(66, b / 5), va = (x, y, s) => flyTo(innerWidth / 2 - x * s, (y0 + b) / 2 - y * s, s, then);
  if (o.k === 't') return va(...punto(o), Math.min(2, Math.max(V.s, 1.2))); const [w, h] = dim(o), cabe = Math.min((innerWidth - 24) / w, (b - y0 - 8) / h, SMAX);
  if ('gl'.includes(o.k)) return cabe >= .7 ? va(o.x + w / 2, o.y + h / 2, Math.min(cabe, Math.max(V.s, 1))) : va(o.x + Math.min(w / 2, innerWidth / 2 - 30), o.y, 1);
  va(o.x + w / 2, o.y + h / 2, Math.min(cabe, Math.max(V.s, Math.min(2, Math.max(1, cabe * (innerWidth < 761 ? .85 : .5))))));
}
/* un clic ya abre la ficha para escribir: si enseguida llega otro en el mismo lugar era un doble clic, y no elige una palabra ni corta la edición */
let CLIC = null; const editaClic = (id, e, ...a) => { const sola = ED?.id !== id; edit(id, ...a); if (sola && ED?.id === id) CLIC = {id, x:e.x, y:e.y, t:performance.now()}; };
const segundo = e => CLIC && ED?.id === CLIC.id && performance.now() - CLIC.t < 380 && Math.hypot(e.clientX - CLIC.x, e.clientY - CLIC.y) < 14;
addEventListener('pointerdown', e => { if (e.button || !e.target.closest?.('#mesa')) return; const c = CLIC; if (!segundo(e)){ CLIC = null; return; } e.stopImmediatePropagation(); c.dos = performance.now(); if (!esAudio(S.get(c.id))) centrar(c.id); }, true);
for (const t of ['mousedown', 'touchend']) addEventListener(t, e => { if (CLIC?.dos && performance.now() - CLIC.dos < 500 && e.target.closest?.('#mesa')){ e.cancelable && e.preventDefault(); e.stopImmediatePropagation(); } }, {capture:true, passive:false});
window.visualViewport?.addEventListener('resize', () => { if (ED?.ta) setTimeout(() => ED?.ta && legible(), 60); });
function nameIn(host, o, key, ph, max, big){ const i = mk(big ? 'nom' : '', '', 'input'); i.value = o[key] || ''; i.placeholder = ph; i.maxLength = max; i.setAttribute('aria-label', ph); if (big) host.replaceWith(i); else host.replaceChildren(i); ED.inp = i; ED.key = key; i.onkeydown = v => { if (v.key === 'Enter'){ v.preventDefault(); endEdit(); } }; i.focus({preventScroll:true}); i.select(); mesa.scrollTop = mesa.scrollLeft = 0; acercar(i); }
function soon(p){ const o = S.get(ED.id); if (!o) return; put({...o, ...p}); pend.clear(); }
function shake(){ const e = EL.get(ED.id)?.el; if (!e) return; e.classList.remove('llena'); void e.offsetWidth; e.classList.add('llena'); }
const sizeUp = (o, t, back) => { for (let s = o.size + 1; s < 4; s++) if (fit(t, s, o.font, back).ok) return s; return 0; };
function onTitle(){ const o = S.get(ED.id), t = ED.ti.value.replace(/\n/g, ' '); if (!titleOk(t, o.size, o.font)){ const c = ED.ti.selectionStart - (t.length - ED.lastT.length); ED.ti.value = ED.lastT; ED.ti.setSelectionRange(Math.max(0, c), Math.max(0, c)); return shake(); } if (t !== ED.ti.value) ED.ti.value = t; ED.lastT = t; ED.ti.style.fontSize = fitTitle(t, o.size, o.font, !!o.back) + 'px'; soon({title:t}); }
const fitN = (o, t) => esSobre(o) ? fitSobre(t) : fitNote(t, o.w, o.h);
function onText(){
  const o = S.get(ED.id), {ta, back} = ED, note = o.k === 'n', tira = esTira(o); if (tira && ta.value.includes('\n')){ const c = ta.selectionStart, nl = ta.value === ED.last.slice(0, c - 1) + '\n' + ED.last.slice(c - 1); if (nl){ ta.value = ED.last; return endEdit(); } ta.value = ta.value.replace(/\n/g, ' '); ta.setSelectionRange(c, c); }
  const ok = t => tira ? t.length <= TIRA : note ? fitN(o, t).ok : fit(t, o.size, o.font, back).ok; let t = ta.value, rest = '';
  if (!ok(t)){
    /* entra hasta donde el papel da; lo que sobra se ofrece para otra ficha */
    const old = ED.last, e = ta.selectionStart, add = t.length - old.length, a = Math.max(0, e - Math.max(add, 0)), ins = t.slice(a, e), head = t.slice(0, a), tail = t.slice(e); let lo = 0, hi = ins.length; while (lo < hi){ const m = (lo + hi + 1) >> 1; ok(head + ins.slice(0, m) + tail) ? lo = m : hi = m - 1; }
    if (lo && lo < ins.length){ const sp = ins.slice(0, lo + 1).search(/\s\S*$/); if (sp > lo * .6) lo = sp; } t = ok(head + ins.slice(0, lo) + tail) ? head + ins.slice(0, lo) + tail : old; rest = ins.slice(lo).replace(/^\s+/, ''); ta.value = t; ta.setSelectionRange(a + lo, a + lo); shake(); if (!note) ED.rest = {text:rest, full:head + ins + tail};
  } else ED.rest = null;
  ED.mar = correr(ED.mar, ED.last, t, ta.selectionStart); ED.last = t; const e = EL.get(ED.id)?.el; if (tira) e.style.width = medTira({...o, text:t})[0] + 'px'; else if (note){ const f = fitN(o, t); ta.parentNode.style.fontSize = f.fs + 'px'; ta.parentNode.style.lineHeight = f.lh + 'px'; } else { const f = fit(t, o.size, o.font, back); e.style.setProperty('--fs', f.fs + 'px'); e.style.setProperty('--l', f.lh + 'px'); }
  ta.scrollTop = 0; soon({[back ? 'back' : 'text']:t, [marcaDe(ED)]:ED.mar}); pintarCapa(); tools();
}
function endEdit(){
  if (!ED) return; const d = ED, o = S.get(d.id); if (d.inp && o){ const v = d.inp.value.trim() || (esAudio(o) ? o.txt || '' : ''); if (v !== (o[d.key] || '')) put({...o, [d.key]:v}); } ED = null; tools(); barraFmt(); document.activeElement?.blur?.(); const n = S.get(d.id);
  if (d.isNew === true && n && !n.title && !n.text && !n.back && !n.mk?.length){ S.delete(d.id); touched(d.id); for (const t of all('t')) if (t.a === d.id || t.b === d.id){ S.delete(t.id); touched(t.id); } UN.pop(); } else if (n && n !== d.orig){ UN.push(new Map([[d.id, d.orig]])); RE.length = 0; window.cambio?.(); }
  EL.get(d.id)?.el.remove(); EL.delete(d.id); const t = TH.get(d.id); t?.g.remove(); t?.tag?.remove(); TH.delete(d.id); repaint();
}
const entra = (o, n) => fit(o.text, n, o.font).ok && fit(o.back, n, o.font, true).ok && titleOk(o.title, n, o.font);
/* la ficha se estira de a saltos, entre sus tres tamaños de papel; 0 la deja como estaba */
function talla(id, n){
  const o = S.get(id), e = EL.get(id)?.el; TALLA = n ? {id, n} : null; if (!e) return; const s = n || o.size, b = FLIP.has(id), f = fit(b ? o.back : o.text, s, o.font, b), ti = e.querySelector('.ti'); e.classList.toggle('estira', !!n);
  e.style.width = SZ[s][0] + 'px'; e.style.height = SZ[s][1] + 'px'; e.style.setProperty('--fs', f.fs + 'px'); e.style.setProperty('--l', f.lh + 'px'); if (ti) ti.style.fontSize = fitTitle(o.title, s, o.font, !!o.back) + 'px'; if (seen) threads(seen.b, new Set([id]));
}
/* dar vuelta la ficha; si se estaba escribiendo, se sigue del otro lado */
function voltear(id){ const ed = ED?.id === id; endEdit(); if (!live(id)) return; FLIP.has(id) ? FLIP.delete(id) : FLIP.add(id); suena('papel'); girar(id, () => sync()); if (ed) edit(id); }
function setCard(id, p){ const o = S.get(id), n = {...o, ...p}; if ((p.size || p.font) && !(fit(n.text, n.size, n.font).ok && fit(n.back, n.size, n.font, true).ok && titleOk(n.title, n.size, n.font))) return say(tr('Con eso el texto ya no entraría entero')); const ed = ED?.id === id && ED, c = ed && [ed.ta.selectionStart, document.activeElement === ed.ti]; endEdit(); if (!S.get(id)) return; if (p.paper || p.font || p.ink){ Object.assign(lastC, p); store('ficha', lastC); } act(() => { up(id, p); if (p.size && o.line) acomodar(o.line, id); }); if (ed){ edit(id); if (c[1]) ED.ti.focus(); else ED.ta.setSelectionRange(c[0], c[0]); } }
function goOn(){ const o = S.get(ED.id), ps = cut(ED.rest?.text || '', o.size, o.font); endEdit(); let last; act(() => { let from = o.id, x = o.x; for (const t of ps){ x += dim(o)[0] + 70; const n = newCard(x, o.y, o.size, {text:t, paper:o.paper, font:o.font, ink:o.ink, box:o.box, pc:o.pc}); put({id:uid('t'), k:'t', a:from, b:n.id, color:o.pc in HILO ? o.pc : 'roja', slack:.3, label:'', arrow:0, created:now()}); from = last = n.id; } }); edit(last); }
/* herramientas al costado de la ficha que se está escribiendo */
function tools(){
  let h = $('#ht'), s = $('#sigue'); if (!ED || ED.k !== 'c'){ h?.remove(); s?.remove(); return; } const o = S.get(ED.id);
  if (!h || h.dataset.k !== [o.id, o.size, o.paper, o.font, o.ink].join()){ h?.remove(); h = mk('wood'); h.id = 'ht'; h.dataset.k = [o.id, o.size, o.paper, o.font, o.ink].join(); const b = (html, tip, f, on) => { const x = mk(on ? 'on' : '', html, 'button'); x.title = tip; x.setAttribute('aria-label', tip); x.onclick = f; h.append(x); };
    b(`<svg width="22" height="22" viewBox="0 0 22 22"><rect x="2" y="4" width="18" height="14" rx="1.5" fill="${PAPER[o.paper]}" stroke="#0007"/></svg>`, tr('Color de la ficha'), v => pal(v, PAPER, o.paper, c => setCard(o.id, {paper:c}))); b(`<span style="font:22px/22px ${fontOf(o.font)[2]};color:inherit">Aa</span>`, tr('Letra y tinta'), v => fontMenu(v.currentTarget, o.id)); document.body.append(h); }
  if (ED.rest){ const big = sizeUp(o, ED.rest.full, ED.back), k = o.id + big; if (!s || s.dataset.k !== k){ s?.remove(); s = mk('wood'); s.id = 'sigue'; s.dataset.k = k; s.append(mk('', tr('Se llenó la ficha.'), 'span')); if (big){ const b = mk('bt', tr`Pasar a ${tr(SZN[big]).toLowerCase()}`, 'button'); b.onclick = () => { const r = ED.rest, bk = ED.back, id = o.id, l = correr(ED.mar, ED.last, r.full, ED.ta.selectionStart + r.full.length - ED.last.length); endEdit(); act(() => up(id, {size:big, [bk ? 'back' : 'text']:r.full, [bk ? 'mb' : 'mt']:l})); edit(id); }; s.append(b); } if (!ED.back){ const b = mk('bt', tr('Seguir en otra'), 'button'); b.onclick = goOn; s.append(b); } document.body.append(s); } } else { s?.remove(); s = null; }
  const r = EL.get(o.id)?.el.getBoundingClientRect(); if (!r) return; const side = innerWidth - r.right > 66, hh = h.offsetHeight; if (side || r.left > 66) h.style.cssText = `left:${side ? r.right + 12 : r.left - h.offsetWidth - 12}px;top:${Math.max(66, Math.min(r.top, innerHeight - shelfH() - hh - 8))}px`; else { h.style.gridAutoFlow = 'column'; const y = r.bottom + 10; h.style.left = Math.max(8, (innerWidth - h.offsetWidth) / 2) + 'px'; h.style.top = Math.min(y, (visualViewport?.height || innerHeight) - h.offsetHeight - 8) + 'px'; }
  if (s){ s.style.left = Math.max(8, Math.min(r.left + r.width / 2 - s.offsetWidth / 2, innerWidth - s.offsetWidth - 8)) + 'px'; s.style.top = Math.min(r.bottom + (side || r.left > 66 ? 12 : 68), innerHeight - s.offsetHeight - 8) + 'px'; }
  /* de lejos no se escribe: las barritas se esconden y vuelven al acercarse */
  for (const e of [h, s]) if (e) e.style.visibility = V.s < .5 ? 'hidden' : '';
}
window.onView = () => { if (ED?.k === 'c') tools(); /* con un hilo en la mano, la vista que se mueve lo redibuja: si no, el nudo quedaba atrás del broche */ if (HIL?.xy) airLine(HIL.a, ...HIL.xy, HIL.p); else if (G1?.on === 'hilo' && G1.moved) airLine(G1.id, G1.cx, G1.cy, G1.pin); };

/* ---------- punteros ---------- */
const PT = new Map(); let G1 = null, HIL = null, lastTap = null, lastXY = null;
/* dónde cae la punta de un hilo: una pieza, o el cartelito de otro hilo */
const destino = (cx, cy, skip) => { for (const e of at(cx, cy)){ const t = e.closest?.('.tag'); if (t && !skip?.has(t.dataset.id)) return t.dataset.id; } return idAt(cx, cy, skip); };
const pinAt = (cx, cy, id) => { for (const e of at(cx, cy)){ const p = e.closest?.('.pin[data-p],.esq[data-p]'); if (p && p.closest('.it')?.dataset.id === id) return p.dataset.p; } const o = S.get(id); return o && (o.k === 'g' || esAudio(o)) ? cercana(o, toWorld(cx, cy)) : ''; };
/* al pasar sobre algo que recibe hilos, la punta salta a la chinche donde va a quedar y un aro la marca: si se suelta ahí, se ata */
const recibeHilo = to => { const o = S.get(to); return !!o && 'cnfgt'.includes(o.k) && (o.k !== 't' || conPin(o)); };
const imanta = (cx, cy, to) => recibeHilo(to) ? anchor(S.get(to), pinAt(cx, cy, to)) : null;
const ARO = mk('aro'); ARO.hidden = true; LI.parentElement.append(ARO);
const aro = (p, c) => { ARO.hidden = !p; if (p){ ARO.style.cssText = `left:${p[0]}px;top:${p[1]}px;--c:${HILO[c] || HILO.roja}`; const k = p.join(); if (ARO.dataset.k !== k){ ARO.dataset.k = k; ARO.style.animation = 'none'; ARO.offsetWidth; ARO.style.animation = ''; } } else ARO.dataset.k = ''; };
function hilo(from, p){ HIL = {a:from || null, p:p || ''}; mesa.classList.add('hilando'); $('.ob[data-o=t]')?.classList.add('on'); say(from ? tr('Tocá la otra punta del hilo') : tr('Tocá dos cosas para unirlas con un hilo'), tr('Dejar'), hiloOff, 9000); }
function hiloOff(){ HIL = null; mesa.classList.remove('hilando'); $('.ob[data-o=t]')?.classList.remove('on'); $('#aire').innerHTML = ''; aro(); $('#toast').hidden = true; }
function hiloTap(id, p){ if (!id || !'cnfgt'.includes(S.get(id)?.k) || S.get(id).k === 't' && !conTag(S.get(id))) return hiloOff(); if (!HIL.a){ HIL.a = id; HIL.p = p; say(tr('Ahora tocá la otra punta'), tr('Dejar'), hiloOff, 9000); } else { const {a, p:ap} = HIL; hiloOff(); tie(a, id, ap, p); } }
function airLine(a, cx, cy, pin, to = destino(cx, cy, new Set([a]))){ const im = to !== a ? imanta(cx, cy, to) : null; aro(im, colorDe(S.get(a))); if (im) [cx, cy] = [im[0] * V.s + V.x, im[1] * V.s + V.y]; const [x, y] = anchor(S.get(a), pin), sx = x * V.s + V.x, sy = y * V.s + V.y, d = Math.hypot(cx - sx, cy - sy), qx = (sx + cx) / 2, qy = (sy + cy) / 2 + d * .14 + 14, c = HILO[colorDe(S.get(a))], v = !pin && hangs(S.get(a)) && vueltas([x, y], [x - 99, y], a + 'aire') /* el nudo queda quieto, vaya para donde vaya el hilo: sale de abajo de las vueltas */, en = [sx, v ? v.y * V.s + V.y : sy]; const p = `M${en[0]} ${en[1]}Q${qx} ${qy} ${cx} ${cy}`, atado = v ? `<g transform="translate(${V.x} ${V.y}) scale(${V.s})" fill="none" stroke-linecap="round"><path d="${v.d}" transform="translate(1 2)" stroke="#0006" stroke-width="3"/><path d="${v.d}" stroke="${c}" stroke-width="2.8"/></g>` : ''; $('#aire').innerHTML = `<path d="${p}" transform="translate(3 7)" fill="none" stroke="#0005" stroke-width="3.5"/><path d="${p}" fill="none" stroke="${c}" stroke-width="3.6"/>${atado}`; }
/* lo que está apoyado en un cartón o adentro de un recuadro, por el centro de cada cosa */
const adentro = o => ITEMS.filter(p => { if (p.id === o.id) return false; const [w, h] = dim(p), cx = p.x + w / 2, cy = p.y + (p.k === 'l' ? 0 : h / 2); return cx > o.x && cx < o.x + o.w && cy > o.y && cy < o.y + o.h && (p.k !== 'g' || p.w * p.h < o.w * o.h); });
/* con sus clips y lo que cuelga de sus cordeles */
const todoAdentro = o => { const r = new Set(adentro(o).map(p => p.id)); for (const p of ITEMS) if (p.line && r.has(p.line)) r.add(p.id); for (const i of [...r]) juntas(i).forEach(j => r.add(j)); r.delete(o.id); return [...r]; };
const trabarCon = (id, v) => { endEdit(); act(() => [id, ...todoAdentro(S.get(id))].forEach(i => up(i, {fijo:v}))); };
/* lo que se mueve junto: la selección, las del mismo clip, lo que cuelga del cordel y lo que está sobre el cartón */
function carry(ids){
  const r = new Set(ids); const add = o => { if (r.has(o.id)) return; r.add(o.id); };
  for (const id of ids){ const o = S.get(id); if (o?.k === 'g') for (const p of adentro(o)) if (!quieto(p)) add(p); }
  for (const id of [...r]){ const o = S.get(id); if (o?.k === 'l') for (const p of ITEMS) if (p.line === id) add(p); }
  for (const id of [...r]){ const o = S.get(id); if (o?.clip) (CLIPS.get(o.clip) || []).forEach(add); } return r;
}
const drawerAt = (cx, cy) => { for (const e of at(cx, cy)){ const f = e.closest?.('.fr[data-b]'); if (f) return f.dataset.b; if (e.closest?.('#caj')) return $('#caj').dataset.b; } return ''; };
const enTacho = (cx, cy) => at(cx, cy).some(e => e.id === 'tacho'), abreTacho = si => $('#tacho').classList.toggle('cae', !!si);
const lightDrawer = b => document.querySelectorAll('.fr').forEach(f => f.classList.toggle('cae', !!b && f.dataset.b === b));
document.addEventListener('pointerdown', e => { const t = e.target; if (!t.closest('.menu')) closeMenu(); if (t.closest('#ht,#sigue,#fmt')){ if (!t.closest('input')) e.preventDefault(); return; } if (ED && !t.closest('.edita,.menu') && t !== ED.inp && !t.closest('.velo')) endEdit(); if (!t.closest('#res,#busca')) closeSearch(); if (t.closest('#mesa') && !t.closest('#marcas')) $('#marcas').hidden || t.closest('.fi') || showMarks(false); }, true);
/* qué agarra la mano en ese punto: con el dedo, lo chico vale desde un poco más lejos */
function bajoMano(cx, cy, t, dedo, boton){
  let chin = null; const pes = t.closest('.pes'); if (pes) t = pes.parentElement.querySelector('.clip'); if (HIL || VARIAS || VER || t.closest('.mz')) return {t, chin}; const mr = t.closest('.mar'); if (mr){ const r = mr.getBoundingClientRect(); if (!dedo || boton || cx >= r.x - 3 && cy > r.y - 6 && cy < r.bottom + 6 || !SEL.has(mr.parentNode.dataset.id) || !esquinaCerca(cx, cy, t)) return {t, chin}; } if (dedo && !t.closest('.it,.tag,#hilos g[data-id]')) t = asomada(cx, cy) || t; t = clipCerca(cx, cy, t, dedo) || puntaCerca(cx, cy, t, dedo) || t;
  if (dedo && !boton){ const z = esquinaCerca(cx, cy, t); if (z){ chin = t.closest('.pin,.esq'); t = z; } else { const b = bordeCerca(cx, cy, t); if (b){ chin = t.closest('.esq'); t = b; } else t = chicoCerca(cx, cy, t) || t; } }
  return {t, chin};
}
mesa.addEventListener('pointerdown', e => {
  if (e.target.closest('textarea,input,audio')) return; stopFly(); if (!ED && !enCorcho()) mesa.focus({preventScroll:true}); if (e.button === 2) return; if (e.isPrimary && PT.size) perdida(); PT.set(e.pointerId, [e.clientX, e.clientY]); lastXY = [e.clientX, e.clientY];
  if (PT.size === 2){ cancelG(); const [a, b] = [...PT.values()]; G1 = {k:'pinch', d:Math.hypot(a[0] - b[0], a[1] - b[1]), m:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; return; } if (PT.size > 2) return;
  const {t, chin} = bajoMano(e.clientX, e.clientY, e.target, e.pointerType === 'touch', e.button); const it = t.closest('.it'), th = t.closest('#hilos g[data-id],.tag'), id = it?.dataset.id || th?.dataset.id || ''; const g = G1 = {id, x:e.clientX, y:e.clientY, w:toWorld(e.clientX, e.clientY), p:e.pointerId, touch:e.pointerType === 'touch', shift:e.shiftKey || e.ctrlKey || e.metaKey || VARIAS, moved:false, on:'pan', t, was:SEL.has(id), chin, copia:!e.button && !e.shiftKey && !VER && enCopia(e.clientX, e.clientY)};
  if (VARIAS && !e.button){ if (th && !it) g.id = ''; g.on = g.id ? 'mover' : 'pan'; } else if (e.button === 1 || !id) g.on = e.shiftKey && !id && !VER ? 'lazo' : 'pan'; else if (HIL) g.on = 'tocar'; else if (t.closest('.pin,.esq')){ g.on = 'hilo'; g.pin = t.closest('.pin,.esq').dataset.p || ''; } else if (t.closest('.clip')) g.on = 'clip'; else if (t.closest('.borde')){ g.on = 'borde'; g.lado = t.closest('.borde').dataset.g; } else if (t.closest('.rz')){ if (S.get(id).k === 'c') g.on = 'talla'; else { endEdit(); g.on = 'medida'; } } else if (t.closest('.gira')){ endEdit(); g.on = 'gira'; } else if (t.closest('.clavo')){ g.on = 'clavo'; g.end = t.closest('.clavo').dataset.e; } else if (t.closest('.mz') && it){ g.on = 'mkz'; g.i = +t.closest('.mk').dataset.m; } else if (t.closest('.mar')){ g.on = 'mar'; g.mar = marCerca(t.closest('.mar'), e.clientY); } else if (t.closest('.mk') && it){ g.on = 'marca'; g.i = +t.closest('.mk').dataset.m; } else if (t.closest('.cand')) g.on = 'cand'; else if (th) g.on = 'hiloel'; else g.on = 'mover';
  try{ mesa.setPointerCapture(e.pointerId); }catch(_){} if (g.touch) g.long = setTimeout(() => { if (G1 === g && !g.moved){ cancelG(); navigator.vibrate?.(8); openMenu(id, g.x, g.y, t); } }, 480); if (e.button === 1) e.preventDefault();
});
/* sin esto, en pantallas táctiles el corcho le roba el foco a la ficha recién abierta */
mesa.addEventListener('mousedown', e => { if (!e.target.closest('textarea,input,audio') || ED?.t0 && performance.now() - ED.t0 < 350 && e.sourceCapabilities?.firesTouchEvents) e.preventDefault(); });
/* soltaste el botón donde la app no se entera (un recorte de pantalla, otro programa): lo que tenías en la mano vuelve a su lugar, y no queda nada a medias */
function perdida(){ PT.clear(); cancelG(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && PT.size) perdida(); });
function cancelG(){ const g = G1; if (!g) return; g.vuelve?.(); if (g.tiro){ const n = EL.get(g.id)?.el, a = n?.style.transform; soltarTiron(g, true); sync(); if (n && a && n.isConnected && !matchMedia('(prefers-reduced-motion:reduce)').matches){ const v = n.animate([{transform:a}, {transform:n.style.transform}], {duration:220, easing:'cubic-bezier(.3,1.7,.5,1)'}); v.onfinish = v.oncancel = () => g.fondo?.(); } else g.fondo?.(); } const saca = g.saca; g.saca = null; if (saca) S.set(saca.id, saca); GUIAS.innerHTML = ''; aro(); if (g.on === 'talla' && TALLA) talla(g.id, 0); blanco(''); if (MT){ MT = null; sync(); } g.hu?.remove(); soltar(g); clearTimeout(g.long); cancelAnimationFrame(g.raf); G1 = null; mesa.classList.remove('mueve'); $('#lazo').hidden = true; $('#aire').innerHTML = ''; lightDrawer(''); abreTacho(false); g.ghost?.remove(); if (MOV){ const ids = MOV.ids; MOV = null; for (const i of ids) EL.get(i)?.el.classList.remove('alza'); sync(); } if (g.on === 'medida' || g.on === 'clavo' || g.on === 'borde') { EL.get(g.id)?.el.remove(); EL.delete(g.id); sync(); } if (saca) repaint(); }
/* lo que llevás en la mano va por encima de todo, también del cajón abierto; sobre el fichero se achica y el cajón le hace lugar */
const ALTO = $('#alto');
function enMano(g){
  const box = ALTO.firstChild; ALTO.className = mesa.classList.contains('far') ? 'far' : ''; if (![...MOV.ids].some(i => 'gl'.includes(S.get(i).k))) ALTO.classList.add('alzado'); box.style.cssText = W.style.cssText; g.mano = [];
  /* en la mano van apiladas igual que en el corcho: si no, las de atrás de un clip taparían el clip */ const z = i => { const k = S.get(i).k; return (+EL.get(i)?.el.style.zIndex || 0) - (k === 'g' ? 1e8 : k === 'l' ? 5e7 : 0); };
  for (const i of [...MOV.ids].sort((a, b) => z(a) - z(b))){ const e = EL.get(i)?.el; if (!e?.classList.contains('alza')) continue; const c = e.cloneNode(true); c.removeAttribute('data-id'); box.append(c); e.style.visibility = 'hidden'; g.mano.push([i, c]); }
}
function llevar(g){
  if (!g.mano) return; ALTO.firstChild.style.transform = W.style.transform; for (const [i, c] of g.mano){ const e = EL.get(i)?.el; if (e){ c.style.transform = e.style.transform; e.style.visibility = 'hidden'; } }
  ALTO.style.transformOrigin = `${g.cx}px ${g.cy}px`; ALTO.classList.toggle('entra', !!g.box || !!g.sobre); ALTO.classList.toggle('tira', !!g.tacho); const cs = g.box && g.box === DR.b ? [...MOV.ids].map(i => S.get(i)).filter(vaAlFichero) : []; if (DR.b) hueLugar('', cs.length ? g.cx : -1, g.cy); recibir(hueco < 0 || hueco >= DR.list.length ? cs : []);
}
function soltar(g){ abreClip(g, ''); if (DR.b) hueLugar('', -1, -1); if (!g.mano) return; for (const [i] of g.mano) EL.get(i)?.el.style.removeProperty('visibility'); g.mano = null; ALTO.className = ''; ALTO.firstChild.innerHTML = ''; recibir([]); }
function recibir(l){ const c = $('#caj'); c.classList.toggle('recibe', !!l.length); const e = c.querySelector('.cae'); if (e && l.length){ e.style.setProperty('--c', esSobre(l[0]) ? SOBRE[l[0].color] : PAPER[l[0].paper]); e.textContent = l.length > 1 ? tr`Soltá para guardar ${l.length} ${l.some(esSobre) ? tr('cosas') : tr('fichas')}` : esSobre(l[0]) ? tr('Soltá para guardarlo acá') : tr('Soltá para guardarla acá'); } }
/* un recuadro de hilo no va adentro de otro: corcho, recuadro, cartón y ficha ya alcanzan */
const anidado = (o, x, y, w, h, van) => ITEMS.some(p => { if (p.id === o.id || !deHilo(p) || van?.has(p.id)) return false; const en = (ax, ay, aw, ah, bx, by, bw, bh) => ax + aw / 2 > bx && ax + aw / 2 < bx + bw && ay + ah / 2 > by && ay + ah / 2 < by + bh; return en(x, y, w, h, p.x, p.y, p.w, p.h) || en(p.x, p.y, p.w, p.h, x, y, w, h); });
function nuevoRecuadro(x, y){ if (anidado({}, x - 520, y - 320, 1040, 640)) return say(tr('Un recuadro no puede ir adentro de otro')); edit(make('r', x, y)); }
function startMove(g){ frenar(g.id);
  if (VARIAS && !SEL.has(g.id)) SEL.add(g.id); const ids = SEL.has(g.id) ? [...SEL].filter(i => S.get(i)?.k !== 't' && !quieto(S.get(i))) : [g.id]; if (!SEL.has(g.id)) SEL.clear(); MOV = {ids:carry(ids), dx:0, dy:0}; MOV.hil = new Set(THREADS.filter(t => conPin(t) && MOV.ids.has(t.a) && MOV.ids.has(t.b)).map(t => t.id)); g.ids = ids; for (const i of MOV.ids) if (CARGA.includes(S.get(i).k) && MOV.ids.size < 60) EL.get(i)?.el.classList.add('alza'); enMano(g); }
/* con Mayús apretada, lo que se mueve se alinea con los bordes y el centro de lo que está a la vista, y una línea muestra con qué */
const GUIAS = mk('guias'); LI.parentElement.append(GUIAS);
function alinear(g){
  GUIAS.innerHTML = ''; if (!g?.sh || !MOV || drawerAt(g.cx, g.cy) || enTacho(g.cx, g.cy)) return;
  if (!MOV.r){ const c = g.ids.map(i => { const o = S.get(i), [w, h] = dim(o); return [o.x, o.y, o.x + w, o.y + h]; }), m = (k, f) => f(...c.map(q => q[k])); MOV.r = [m(0, Math.min), m(1, Math.min), m(2, Math.max), m(3, Math.max)]; }
  const [a0, b0] = toWorld(0, 0), [a1, b1] = toWorld(innerWidth, innerHeight), R = MOV.r, T = 8 / V.s, ot = []; for (const o of ITEMS){ if (MOV.ids.has(o.id) || o.k === 'l') continue; const [w, h] = dim(o); if (o.x < a1 && o.x + w > a0 && o.y < b1 && o.y + h > b0) ot.push([o.x, o.y, o.x + w, o.y + h]); }
  const eje = (k, d) => { let m = null; for (const o of ot) for (const [p, f] of [[o[k], 0], [o[k], 1], [o[k + 2], 0], [o[k + 2], 1], [(o[k] + o[k + 2]) / 2, .5]]){ const q = p - (R[k] + d + (R[k + 2] - R[k]) * f); if (Math.abs(q) <= T && (!m || Math.abs(q) < Math.abs(m[0]))) m = [q, p]; } return m; };
  const mx = eje(0, MOV.dx), my = eje(1, MOV.dy); if (mx) MOV.dx += mx[0]; if (my) MOV.dy += my[0];
  const raya = (k, m) => { const j = 1 - k, d = k ? MOV.dx : MOV.dy, e = 16 / V.s; let a = R[j] + d, b = R[j + 2] + d; for (const o of ot) if ([o[k], o[k + 2], (o[k] + o[k + 2]) / 2].some(p => Math.abs(p - m[1]) < .6)){ a = Math.min(a, o[j]); b = Math.max(b, o[j + 2]); } GUIAS.insertAdjacentHTML('beforeend', k ? `<i class="h" style="top:${m[1]}px;left:${a - e}px;width:${b - a + 2 * e}px"></i>` : `<i class="v" style="left:${m[1]}px;top:${a - e}px;height:${b - a + 2 * e}px"></i>`); };
  if (mx) raya(0, mx); if (my) raya(1, my);
}
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { const g = G1; if (e.key !== 'Shift' || !MOV || g?.on !== 'mover' || g.sh === (t === 'keydown')) return; g.sh = t === 'keydown'; stepMove(g); });
function stepMove(g){ const [x, y] = toWorld(g.cx, g.cy); MOV.dx = x - g.w[0]; MOV.dy = y - g.w[1]; { const k = porMeter(g); abreClip(g, k); if (k){ GUIAS.innerHTML = ''; const o = S.get(g.id), b = CLIPS.get(k)[0], ax = b.x - o.x, ay = b.y - o.y; MOV.dx = ax + (MOV.dx - ax) * .16; MOV.dy = ay + (MOV.dy - ay) * .16; } else alinear(g); } for (const i of MOV.ids){ const e = EL.get(i); if (e) place(e.el, e.o, e.r); } threads(box(), MOV.ids);
  g.box = g.ids.some(i => vaAlFichero(S.get(i))) ? drawerAt(g.cx, g.cy) : ''; { const s = g.mete || g.box ? '' : sobreEn(g.cx, g.cy, [...MOV.ids]); if (s !== (g.sobre || '')){ g.sobre = s; blanco(s); if (s) navigator.vibrate?.(8); } } lightDrawer(g.box); g.tacho = enTacho(g.cx, g.cy); abreTacho(g.tacho); llevar(g); const c1 = g.ids.length === 1 && S.get(g.id), l1 = c1?.k === 'c' && !g.box && !g.mete && cerca(c1, c1.x + MOV.dx, c1.y + MOV.dy); g.hu?.remove(); g.hu = null; if (l1){ const [w, h] = dim(c1), cx = Math.max(l1.x + 24 + w / 2, Math.min(l1.x + l1.w - 24 - w / 2, c1.x + MOV.dx + w / 2)); g.hu = mk('hueco', BROCHE); g.hu.style.cssText = `left:${cx - w / 2}px;top:${lineY(l1, cx) + HANG}px;width:${w}px;height:${h}px;z-index:3000000`; LI.append(g.hu); GUIAS.innerHTML = ''; } const el = document.elementFromPoint(g.cx, g.cy); let vx = 0, vy = 0; if (!g.libre && !el?.closest('#rep,#caj')){ if (g.cx < 28) vx = 11; if (g.cx > innerWidth - 28) vx = -11; if (g.cy < 20) vy = 11; } if (vx || vy){ V.x += vx; V.y += vy; view(); g.raf ||= requestAnimationFrame(() => { g.raf = 0; if (G1 === g && MOV) stepMove(g); }); } }
const queLee = e => { for (const n of e.target.closest('#hilos') ? at(e.clientX, e.clientY) : [e.target]){ const t = n.closest?.('.tag'), i = n.closest?.('.it'); if (t) return t.classList.contains('clavado') ? t.dataset.id : ''; if (i) return 'cnf'.includes(S.get(i.dataset.id)?.k) ? i.dataset.id : ''; } return ''; };
/* espera un instante: al cruzar el corcho de largo no parpadea nada ni se gasta en dibujarlo */
let leeT = 0, leeQ = ''; const pideLeer = (id, ya) => { if (id === leeQ && !ya) return; clearTimeout(leeT); leeQ = id; if (ya) leer(id); else { if (LEE && LEE.id !== id) leer(''); if (id) leeT = setTimeout(leer, 90, id); } };
mesa.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') pideLeer(e.buttons ? '' : queLee(e)); }); mesa.addEventListener('pointerleave', () => pideLeer('')); mesa.addEventListener('pointerdown', () => pideLeer('', 1), true);
mesa.addEventListener('pointermove', e => {
  if (HIL?.a && PT.size < 2){ HIL.xy = [e.clientX, e.clientY]; if (G1?.on !== 'pan') airLine(HIL.a, e.clientX, e.clientY, HIL.p); } lastXY = [e.clientX, e.clientY]; if (!PT.has(e.pointerId)) return; if (e.pointerType === 'mouse' && !e.buttons) return perdida(); PT.set(e.pointerId, [e.clientX, e.clientY]); const g = G1; if (!g) return;
  if (g.k === 'pinch'){ if (PT.size < 2) return; const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; V.x += m[0] - g.m[0]; V.y += m[1] - g.m[1]; zoomAt(m[0], m[1], d / Math.max(20, g.d)); g.d = d; g.m = m; return; }
  const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.moved){ if (Math.hypot(dx, dy) < (g.touch ? 9 : 4)) return; g.moved = true; if (VER) g.on = 'pan'; clearTimeout(g.long); if (g.copia && COPIA){ g.id = COPIA[0]; g.on = 'mover'; g.t = mesa; SEL.clear(); COPIA.forEach(i => SEL.add(i)); } g.v0 = {...V}; const q = S.get(g.id); if (q && ['mover', 'clip', 'borde', 'medida', 'gira', 'talla', 'clavo', 'marca', 'mkz', 'mar'].includes(g.on) && quieto(q)){ libres([q]); g.on = 'pan'; } if (g.on === 'cand') g.on = 'pan';
    if (g.on === 'hiloel' && g.t.closest('.fle') && !proj().fijo && !ED) g.on = 'flecha';
    if (g.on === 'hiloel' && !g.t.closest('.tag') && !proj().fijo && !ED){ /* cerca de una punta, el hilo se suelta de esa chinche; por el medio se mueve el corcho */
      const [a, b] = [cabo(q, 'a'), cabo(q, 'b')].map(p => Math.hypot(p[0] - g.w[0], p[1] - g.w[1])); if (Math.min(a, b) < (a + b) * .35){ g.on = 'punta'; g.lado = a < b ? 'a' : 'b'; } }
    if (g.on === 'hiloel' && g.t.closest('.tag') && !proj().fijo && !ED){ g.on = 'cartel'; const p = punto(q); g.dp = [g.w[0] - p[0], g.w[1] - p[1]]; } mesa.classList.add('mueve'); if (g.on === 'mover' && g.t.closest('.punta')) g.on = 'tiron'; if (g.on === 'mover') startMove(g); if (g.on === 'clip' || g.on === 'tocar' || g.on === 'hiloel'){ if (g.on === 'clip'){ g.on = 'mover'; startMove(g); } else { g.on = 'pan'; } } if (g.on === 'marca'){ const m = S.get(g.id).mk[g.i]; g.ghost = mk('fant', markHtml({...m, x:0, y:0}, 0)); document.body.append(g.ghost); g.t.closest('.mk').style.opacity = .2; } }
  const tm = performance.now(); if (g.tm) g.vx = (g.vx || 0) * .6 + (e.clientX - g.cx) / Math.max(4, tm - g.tm) * .4; g.tm = tm; g.cx = e.clientX; g.cy = e.clientY; g.sh = e.shiftKey;
  if (g.on === 'pan'){ V.x = g.v0.x + dx; V.y = g.v0.y + dy; viewSoon(); }
  else if (g.on === 'tiron') tironear(g, dx, dy);
  else if (g.on === 'flecha'){ const p = toWorld(g.cx, g.cy), t = S.get(g.id), l = tramos(t), n = l.length; let u = .5, m = 1/0; for (let i = 4; i <= 96; i++){ const k = Math.min(n - 1, Math.floor(i / 100 * n)), [a, b] = enCurva(l[k], i / 100 * n - k), d = Math.hypot(a - p[0], b - p[1]); if (d < m){ m = d; u = i / 100; } } MT = {...t, fp:u}; threads(box()); }
  else if (g.on === 'cartel'){ /* sin chinche se desliza por el hilo; con chinche va adonde lo lleves */
    const [x, y] = toWorld(g.cx, g.cy), p = [x - g.dp[0], y - g.dp[1]], t = S.get(g.id); if (conPin(t)) MT = {...t, px:p[0], py:p[1]}; else { let u = .5, m = 1/0; for (let i = 6; i <= 94; i++){ const [a, b] = tramos({...t, lp:i / 100})[1][0], d = Math.hypot(a - p[0], b - p[1]); if (d < m){ m = d; u = i / 100; } } MT = {...t, lp:u}; } threads(box()); }
  else if (g.on === 'punta'){ const t = S.get(g.id), to = destino(g.cx, g.cy, new Set([g.id])); const vale = to && to !== (g.lado === 'a' ? t.b : t.a), im = vale ? imanta(g.cx, g.cy, to) : null; MT = {...t, suelta:g.lado, en:im || toWorld(g.cx, g.cy)}; aro(im, t.color); blanco(vale ? to : ''); threads(box()); }
  else if (g.on === 'mover') g.raf ||= requestAnimationFrame(() => { g.raf = 0; if (G1 === g && MOV) stepMove(g); });
  else if (g.on === 'lazo'){ const l = $('#lazo'); l.hidden = false; l.style.cssText = `left:${Math.min(g.x, g.cx)}px;top:${Math.min(g.y, g.cy)}px;width:${Math.abs(dx)}px;height:${Math.abs(dy)}px`; }
  else if (g.on === 'hilo'){ airLine(g.id, g.cx, g.cy, g.pin); blanco(destino(g.cx, g.cy, new Set([g.id]))); }
  else if (g.on === 'mkz') medirMarca(g); else if (g.on === 'mar') correrMar(g);
  else if (g.on === 'marca') g.ghost.style.transform = `translate(${g.cx}px,${g.cy}px) scale(${V.s})`;
  else if (g.on === 'borde'){ /* correr un borde tapa o destapa parte de la foto; el archivo no se toca */
    const o = S.get(g.id), c = o.crop || TODA, W = (o.w - 18) / c.w, H = (o.h - 9 - pieH(o)) / c.h, r = -giro(o) * Math.PI / 180, ux = (dx * Math.cos(r) - dy * Math.sin(r)) / V.s / W, uy = (dx * Math.sin(r) + dy * Math.cos(r)) / V.s / H, mx = Math.min(c.w, 60 / W), my = Math.min(c.h, 60 / H); let [x, y, x2, y2] = [c.x, c.y, c.x + c.w, c.y + c.h];
    if (g.lado === 'w') x = Math.max(0, Math.min(x2 - mx, x + ux)); if (g.lado === 'e') x2 = Math.min(1, Math.max(x + mx, x2 + ux)); if (g.lado === 'n') y = Math.max(0, Math.min(y2 - my, y + uy)); if (g.lado === 's') y2 = Math.min(1, Math.max(y + my, y2 + uy));
    const n = {x, y, w:x2 - x, h:y2 - y}, q = g.nue = {crop:n, x:rnd(o.x + (x - c.x) * W), y:rnd(o.y + (y - c.y) * H), w:rnd(n.w * W) + 18, h:rnd(n.h * H) + 9 + pieH(o)}, e = EL.get(g.id).el; e.classList.add('corriendo'); e.style.width = q.w + 'px'; e.style.height = q.h + 'px'; e.querySelector('img').style.cssText = corte(n); place(e, {...o, ...q}, 0); }
  else if (g.on === 'talla'){ const o = S.get(g.id), [w0, h0] = SZ[o.size], q = w0 + (dx / V.s + dy / V.s * w0 / h0) / 2, cerca = [1, 2, 3].reduce((a, n) => Math.abs(SZ[n][0] - q) < Math.abs(SZ[a][0] - q) ? n : a), n = [1, 2, 3].find(n => n >= cerca && (n >= o.size || entra(o, n))); g.poco = n > cerca; talla(g.id, n); }
  else if (g.on === 'medida' && esTira(S.get(g.id))){ /* la cinta crece pareja, con su letra */
    /* la esquina de enfrente queda quieta */
    const o = g.saca ||= S.get(g.id), [w, h] = medTira(o), [W, H] = dim(o), [cx, cy] = [o.x + W / 2, o.y + H / 2], u = girado([dx / V.s, dy / V.s], -giro(o)), k = Math.max(.5, Math.min(5, (o.tz || 1) * (1 + (u[0] * w + u[1] * h) / (w * w + h * h)))), q = {...o, tz:Math.round(k * 100) / 100}, [w1, h1] = medTira(q), [W1, H1] = dim(q), [mx, my] = girado([(w1 - w) / 2, (h1 - h) / 2], giro(o)); verTira(g, {...q, x:rnd(cx + mx - W1 / 2), y:rnd(cy + my - H1 / 2)}); }
  else if (g.on === 'gira'){ /* desde su centro; derecha, parada o cabeza abajo se frena sola, y con Mayús va de a 15° */
    const o = g.saca ||= S.get(g.id), [W, H] = dim(o), cx = o.x + W / 2, cy = o.y + H / 2, p = toWorld(g.cx, g.cy), a = (x, y) => Math.atan2(y - cy, x - cx) * 180 / Math.PI; let r = giro(o) + a(...p) - a(...g.w); r = Math.round(((r + 540) % 360 + 360) % 360 - 180); if (g.sh || e.shiftKey) r = Math.round(r / 15) * 15; else { const n = Math.round(r / 90) * 90; if (Math.abs(r - n) < 5) r = n; } if (r === -180) r = 180;
    const q = {...o, rot:r}, [W1, H1] = dim(q); if (S.get(g.id).rot !== r && !(r % 90)) navigator.vibrate?.(6); verTira(g, {...q, x:rnd(cx - W1 / 2), y:rnd(cy - H1 / 2)}); }
  else if (g.on === 'medida' && S.get(g.id).k === 'n'){ /* el texto se reacomoda mientras se estira, y no se achica más de lo que entra */
    const o = S.get(g.id), el = EL.get(g.id).el, [w0, h0] = dim(o), r = -giro(o) * Math.PI / 180, ux = (dx * Math.cos(r) - dy * Math.sin(r)) / V.s, uy = (dx * Math.sin(r) + dy * Math.cos(r)) / V.s; let w = rnd(Math.max(120, Math.min(600, w0 + ux))), h = rnd(Math.max(100, Math.min(600, h0 + uy))), f = fitNote(o.text, w, h);
    if (!f.ok){ while (!f.ok && h < 600) f = fitNote(o.text, w, h = Math.min(600, h + 10)); if (!f.ok) return; } g.wh = [w, h]; el.style.width = w + 'px'; el.style.height = h + 'px'; const x = el.querySelector('.tx'); x.style.fontSize = f.fs + 'px'; x.style.lineHeight = f.lh + 'px'; }
  else if (g.on === 'medida'){ const o = S.get(g.id), el = EL.get(g.id).el, a = o.k === 'f'; let w = Math.max(a ? 110 : 180, o.w + dx / V.s), h = Math.max(a ? 90 : 120, o.h + dy / V.s); if (a){ const p = pieH(o); h = (w - 18) * (o.h - 9 - p) / (o.w - 18) + 9 + p; } g.wh = [rnd(w), rnd(h)]; el.style.width = g.wh[0] + 'px'; el.style.height = g.wh[1] + 'px'; if (deHilo(o)) tensar(el, ...g.wh); }
  else if (g.on === 'clavo'){ const o = S.get(g.id), d = dx / V.s; g.xw = g.end === 'b' ? [o.x, Math.max(160, o.w + d)] : (() => { const n = Math.max(160, o.w - d); return [o.x + o.w - n, n]; })(); const n = build({...o, x:g.xw[0], w:g.xw[1]}, 0), el = EL.get(g.id); el.el.replaceWith(n); el.el = n; place(n, {...o, x:g.xw[0]}, 0); }
});
function up_(e){
  if (!PT.delete(e.pointerId)) return; const g = G1; if (!g) return; if (g.k === 'pinch'){ if (PT.size === 1){ const [id, p] = [...PT][0]; G1 = {on:'pan', id:'', x:p[0], y:p[1], w:[0, 0], p:id, moved:true, v0:{...V}, t:mesa}; } else G1 = null; return; } clearTimeout(g.long); if (e.type === 'pointercancel') return cancelG();
  const mov = MOV; if (!g.moved) { G1 = null; return tap(g, e); }
  blanco(''); GUIAS.innerHTML = ''; aro();
  if (g.on === 'punta'){ MT = null; const to = destino(e.clientX, e.clientY, new Set([g.id])); if (to) mudar(g.id, g.lado, to, pinAt(e.clientX, e.clientY, to)); sync(); }
  if (g.on === 'flecha' && MT){ const u = MT.fp; MT = null; act(() => up(g.id, {fp:u})); }
  if (g.on === 'cartel' && MT){ const m = MT; MT = null; act(() => up(g.id, conPin(m) ? {px:rnd(m.px), py:rnd(m.py)} : {lp:m.lp})); mecerCartel(g.id, g.vx > 0 ? -9 : 9); }
  else if (g.on === 'mover' && mov){
    const {ids, dx, dy} = mov; if (enTacho(e.clientX, e.clientY)){ cancelG(); return trash([...ids], [e.clientX, e.clientY]); } if (g.ids.some(i => { const o = S.get(i); return deHilo(o) && anidado(o, o.x + dx, o.y + dy, o.w, o.h, ids); })){ cancelG(); return say(tr('Un recuadro no puede ir adentro de otro')); } const bx = drawerAt(e.clientX, e.clientY); if (bx){ const cs = [...ids].filter(i => vaAlFichero(S.get(i))); const j = DR.b ? hueco : -1; cancelG(); return store_(cs, j); } if (!overMesa(e.clientX, e.clientY)) return cancelG();
    if (g.sobre){ const s = g.sobre, l = [...ids]; cancelG(); return meterEnSobre(l, s); }
    cancelAnimationFrame(g.raf); MOV = null; for (const i of ids) EL.get(i)?.el.classList.remove('alza'); const lift = [...ids].map(i => S.get(i)).sort((a, b) => a.z - b.z); if (g.mete){ const k = g.mete; soltar(g); act(() => { if (g.saca){ const v = g.saca; S.set(g.id, v); g.saca = null; if (v.clip !== k) deUnClip(g.id); } sumarAlClip(g.id, k); }); suena('clip'); navigator.vibrate?.(14); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) EL.get(g.id)?.el.querySelector('.clip')?.animate([{translate:'0 -18px', rotate:'16deg'}, {translate:'0 3px', rotate:'3deg', offset:.7}, {translate:'0 0', rotate:'4deg'}], {duration:210, easing:'ease-in'}); return cancelG(); }
    act(() => { if (g.saca){ S.set(g.id, g.saca); g.saca = null; deUnClip(g.id); } const zs = new Map(); for (const o of lift){ const z = CARGA.includes(o.k) ? o.clip ? zs.get(o.clip) ?? (zs.set(o.clip, ++topZ), topZ) : ++topZ : o.z; up(o.id, {x:rnd(o.x + dx), y:rnd(o.y + dy), z}); } for (const i of mov.hil){ const t = S.get(i); up(i, {px:rnd(t.px + dx), py:rnd(t.py + dy)}); } for (const o of lift) if (o.k === 'c' && !(o.line && ids.has(o.line))) hook(o.id); });
    if (g.ids.length === 1) select(S.get(g.id).k === 'c' ? [g.id] : g.ids); mecer([...ids], performance.now() - g.tm < 90 ? g.vx : 0); suena([...ids].some(i => cuelga(S.get(i))) ? 'chinche' : ids.size === 1 && esTira(S.get(g.id)) ? 'pega' : 'papel');
  } else if (g.on === 'lazo'){ const [a, b] = toWorld(Math.min(g.x, g.cx), Math.min(g.y, g.cy)), [c, d] = toWorld(Math.max(g.x, g.cx), Math.max(g.y, g.cy)); select(ITEMS.filter(o => { const [w, h] = dim(o); return o.k !== 'g' && o.k !== 'l' ? o.x < c && o.x + w > a && o.y < d && o.y + h > b : o.x > a && o.y > b && o.x + w < c && o.y + h < d; }).map(o => o.id)); }
  else if (g.on === 'hilo'){ const to = destino(e.clientX, e.clientY, new Set([g.id])), [x, y] = toWorld(e.clientX, e.clientY); if (to) tie(g.id, to, g.pin, pinAt(e.clientX, e.clientY, to)); else if (to === '' && !idAt(e.clientX, e.clientY)){ let n; act(() => { const o = S.get(g.id), z = o.k === 'c' ? o.size : 2; n = newCard(x - SZ[z][0] / 2, y, z, o.k === 'c' ? {paper:o.paper, font:o.font, ink:o.ink, box:o.box, pc:o.pc} : {}).id; put({id:uid('t'), k:'t', a:g.id, b:n, ...(g.pin && {ap:g.pin}), color:colorDe(o), slack:.5, label:'', arrow:0, created:now()}); }); suena('hilo'); cancelG(); return edit(n, undefined, undefined, true); } }
  else if (g.on === 'mkz') soltarMarca(g); else if (g.on === 'mar') soltarMar(g);
  else if (g.on === 'marca'){ const m = S.get(g.id).mk[g.i]; dropMark(m, e.clientX, e.clientY, g.id, g.i); }
  else if (g.on === 'borde' && g.nue){ const c = g.nue.crop; act(() => up(g.id, {...g.nue, crop:c.w > .995 && c.h > .995 ? undefined : c})); }
  else if (g.on === 'talla' && TALLA){ const n = TALLA.n; TALLA = null; EL.get(g.id)?.el.classList.remove('estira'); if (n !== S.get(g.id).size) setCard(g.id, {size:n}); else talla(g.id, 0); if (g.poco) say(tr('Más chica no puede ser: el texto no entraría entero')); }
  else if (g.nue && (g.on === 'gira' || g.on === 'medida')){ const {x, y, tz, rot} = g.nue; S.set(g.id, g.saca); g.saca = null; act(() => up(g.id, {x, y, tz, rot})); if (g.on === 'gira') suena('pega'); }
  else if (g.on === 'medida' && g.wh){ act(() => up(g.id, {w:g.wh[0], h:g.wh[1]})); }
  else if (g.on === 'clavo' && g.xw){ act(() => { up(g.id, {x:rnd(g.xw[0]), w:rnd(g.xw[1])}); acomodar(g.id); }); }
  cancelG();
}
mesa.addEventListener('pointerup', up_); mesa.addEventListener('pointercancel', up_);
/* la marca elegida con el dedo, que espera la ficha */
let ARMA = null;
function tap(g, e){
  if (g.touch && tocaCopia(g.x, g.y)) return; ubicada();
  if (ARMA){ const m = ARMA; ARMA = null; $('#toast').hidden = true; return dropMark(m, g.x, g.y); }
  /* un enlace se abre al tocarlo; de muy lejos, donde no se lee, la ficha se abre como siempre */ const lk = !HIL && !g.shift && g.on === 'mover' && V.s > .4 && !e.button && g.t.closest('.me'); if (lk){ lastTap = null; return abrirEnlace(lk.dataset.u); }
  if (telefono() && !$('#marcas').hidden) return showMarks(false); /* en el teléfono, tocar el corcho cierra la caja de marcas */
  const id = g.id, o = S.get(id), dbl = lastTap && e.timeStamp - lastTap.t < 380 && lastTap.id === id && Math.hypot(lastTap.x - g.x, lastTap.y - g.y) < 14; lastTap = dbl ? null : {t:e.timeStamp, id, x:g.x, y:g.y}; if (g.on === 'pan' && e.button === 1) return; if (g.on === 'cand'){ act(() => juntas(id).forEach(i => up(i, {fijo:0}))); if (o.k === 'g' && todoAdentro(o).some(i => S.get(i).fijo)) say(tr('Lo de adentro sigue bloqueado'), tr('Desbloquear todo'), () => trabarCon(id, 0)); return; }
  if (o?.k === 'c' && g.on === 'talla' && !g.chin) return; if (o?.k === 'c' && !HIL && !g.shift && g.t.closest('.oreja')){ lastTap = null; return voltear(id); }
  if (HIL) return hiloTap(id, pinAt(g.x, g.y, id)); if (g.on === 'mar' && !g.shift){ lastTap = null; return verPdf(o, false, g.mar.dataset.k); } if (g.on === 'mkz') return; if (g.on === 'marca' && g.touch && !g.shift && !quieto(o) && !VER){ lastTap = null; endEdit(); select([id]); return tomarMarca(id, g.i); } if (o && esAudio(o) && !g.shift && g.on === 'mover'){ const h = g.t.closest('.cubo'); lastTap = null; if (g.t.closest('.tecla')) return escuchar(id); if (g.t.closest('.pro')){ const q = g.t.closest('.pro').children[1], r = q.getBoundingClientRect(), a = cae(o) * Math.PI / 180, d = (g.x - r.x - r.width / 2) * Math.cos(a) + (g.y - r.y - r.height / 2) * Math.sin(a); return escuchar(id, lim01(.5 + d / (q.offsetWidth * V.s))); } if (h && !quieto(o)) return otroClavo(id, h.dataset.h); if (g.t.closest('.etq')) return editaClic(id, g); if (dbl) return centrar(id); lastTap = {t:e.timeStamp, id, x:g.x, y:g.y}; return select([id]); } if (o && esVideo(o) && !g.shift && g.on === 'mover' && tocaPeli(id, g.t, g.x)){ lastTap = null; return; } if (o?.k === 't' && g.t.closest('.fle') && !g.shift && !proj().fijo){ lastTap = null; return act(() => up(id, {arrow:o.arrow % 3 + 1})); } if (g.on === 'hilo') return hilo(id, g.pin); if (g.chin) return hilo(id, g.chin.dataset.p || ''); if (o?.pol && g.t.closest('.pie') && !g.shift) return edit(id); if (g.on === 'clip') return clipNext(o.clip); if (o?.k === 'c' && !g.shift && rank(o)) return clipTo(id); if (performance.now() - pasada < 420) return;
  if (id && g.shift){ const s = SEL.has(id); for (const i of VARIAS ? juntas(id) : [id]) s ? SEL.delete(i) : SEL.add(i); return sync(); } if (VARIAS) return;
  if (dbl && id && !o.fijo && !deHilo(o) && (o.k === 'g' || o.k === 'f')){ const i = trazoEn(id, g.x, g.y); if (i >= 0 && (o.k === 'g' || o.ink[i].k === 't')) return dibujar(id, null, i); }
  if (!id || (o.k === 'g' && dbl && !g.t.closest('.nom'))){ if (SEL.size) select([]); if (dbl){ const c = make('c', ...toWorld(g.x, g.y), 2); edit(c, undefined, undefined, true); } return; }
  if (esSobre(o)){ lastTap = null; select([id]); return abrirSobre(id); }
  if (o.k === 'c' || o.k === 'n') return editaClic(id, g, g.x, g.y); if (dbl){ if (o.k === 'f') return seeFile(o); edit(id); return centrar(id, () => { const i = ED?.id === id && ED.inp; if (i && document.activeElement !== i){ i.focus({preventScroll:true}); i.select(); } }); } if (o.k === 'g' && g.t.closest('.nom') && g.was) return edit(id); select([id]);
}
mesa.addEventListener('wheel', e => { e.preventDefault(); stopFly(); const line = e.deltaMode === 1 ? 32 : 1, dy = e.deltaY * line, dx = e.deltaX * line, mouse = e.deltaMode === 1 || !dx && Math.abs(dy) >= 60 && Number.isInteger(dy); if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-dy * (Math.abs(dy) < 50 ? .01 : .0022))); else if (e.shiftKey && mouse){ V.x -= dy; viewSoon(); } else if (mouse) zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-240, Math.min(240, dy)) * .0016)); else { V.x -= dx; V.y -= dy; viewSoon(); } }, {passive:false});
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, {passive:false});
document.addEventListener('contextmenu', e => { if (e.target.closest('textarea,input')) return; e.preventDefault(); if (e.pointerType === 'touch' || PT.size) return; if (e.target.closest('#mesa')) openMenu(e.target.closest('.it,.tag,#hilos g[data-id]')?.dataset.id || '', e.clientX, e.clientY, e.target); else { const f = e.target.closest('.fr[data-b],#caj .frente'), l = e.target.closest('.fl'); if (l) drawerCardMenu(l.dataset.id, e.clientX, e.clientY); else if (f) drawerMenu(e.clientX, e.clientY); } });

/* arrastrar algo desde la repisa, el fichero o la caja de marcas */
function lift(e, html, w, h, drop, click, k = V.s, sobre){
  if (e.button) return; const x0 = e.clientX, y0 = e.clientY, id = e.pointerId, src = e.currentTarget, touch = e.pointerType === 'touch'; let g = null; const lim = touch ? 9 : 5;
  const mv = v => { if (v.pointerId !== id) return; const X = v.clientX, Y = v.clientY; if (!g){ if (Math.hypot(X - x0, Y - y0) < lim) return; g = mk('fant'); g.append(typeof html === 'function' ? html() : mk('', html)); document.body.append(g); try{ src.setPointerCapture(id); }catch(_){} if (telefono()) src.closest('#marcas')?.classList.add('aparta'); } g.style.transform = sobre?.(X, Y) ? `translate(${X + 16}px,${Y + 12}px) scale(${120 / w})` : `translate(${X - w * k / 2}px,${Y - Math.min(h * k / 2, 40)}px) scale(${k})`; lightDrawer(g.dataset.c ? drawerAt(X, Y) : ''); if (src.closest('#caj')) abreTacho(enTacho(X, Y)); v.preventDefault(); };
  const end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); lightDrawer(''); abreTacho(false); g?.remove(); const caja = src.closest('#marcas.aparta'); if (caja){ if (v.type === 'pointerup' && conMarcas(S.get(idAt(v.clientX, v.clientY)))) showMarks(false); caja.classList.remove('aparta'); } if (v.type === 'pointercancel'){ sobre?.(-1, -1); return; } if (g){ addEventListener('click', c => c.stopPropagation(), {capture:true, once:true}); setTimeout(() => drop(v.clientX, v.clientY, w * k / 2, Math.min(h * k / 2, 40)), 0); } else click?.(v); };
  addEventListener('pointermove', mv, {passive:false}); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

/* ---------- archivos que se sueltan o se pegan ---------- */
/* ponerlos en el corcho: llega.js */
async function shrink(f){ const im = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(im.width, im.height)), w = rnd(im.width * k), h = rnd(im.height * k); if (k === 1 && f.size < 4e5 && /png|jpe?g|webp/.test(f.type)) return {b:f, w, h}; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); const b = await new Promise(r => c.toBlob(r, 'image/webp', .86)); return {b:b.type === 'image/webp' ? b : await new Promise(r => c.toBlob(r, 'image/jpeg', .86)), w, h}; }
document.addEventListener('dragover', e => e.preventDefault()); document.addEventListener('drop', e => { e.preventDefault(); const l = [...e.dataTransfer.files]; if (l.length === 1 && /\.(zip|json)$/i.test(l[0].name)) return openFile(l[0]); if (l.length && e.target.closest?.('#marcas .adh')) return sumarAdhesivos(l); if (l.length) return addFiles(l, ...toWorld(e.clientX, e.clientY + BAJO), true); const t = e.dataTransfer.getData('text/plain'); if (t) textCards(t, ...toWorld(e.clientX, e.clientY)); });
function textCards(t, x, y){ t = t.trim(); if (!t) return; if (x === undefined) [x, y] = middle(); const font = fontOf(lastC.font)[0]; let s = 1; while (s < 3 && !fit(t, s, font).ok) s++; const ps = cut(t, s, font); let prev = ''; const ids = []; act(() => ps.forEach((p, i) => { const n = newCard(x - SZ[s][0] / 2 + i * (SZ[s][0] + 70), y - SZ[s][1] / 2, s, {text:p}); ids.push(n.id); if (prev) put({id:uid('t'), k:'t', a:prev, b:n.id, color:'roja', slack:.3, label:'', arrow:0, created:now()}); prev = n.id; })); return ids; }
document.addEventListener('paste', e => { if (e.target.closest('textarea,input') || $('.velo')) return; const f = [...e.clipboardData.files], p = lastXY ? toWorld(...lastXY) : middle(); if (f.length) return addFiles(f, ...p); textCards(e.clipboardData.getData('text/plain'), ...p); });

/* ---------- teclado ---------- */
/* Ctrl S en cualquier lado, antes que nadie: guarda ya, y el navegador no abre su ventana */
addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 's') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) guardarYa(); }, true);
document.addEventListener('keydown', e => {
  const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), wr = e.target.closest('textarea,input'); if (k === 'f11'){ e.preventDefault(); return solo(); } if (k === 'escape'){ if ($('.velo')) return $('.velo').cerrar?.(); if ($('.menu')) return closeMenu(); if (HIL) return hiloOff(); if (ED) return endEdit(); if (COPIA) return ubicada(); if (VARIAS) return varias(false); if (!$('#res').hidden || e.target === $('#q')) return closeSearch(true); if (!$('#marcas').hidden) return showMarks(false); if (!$('#caj').hidden) return openDrawer(''); if (document.body.classList.contains('solo') && !SEL.size) return solo(false); return select([]); }
  if (c && k === 'f'){ e.preventDefault(); endEdit(); $('#q').focus(); return $('#q').select(); } if (c && k === 'd' && !e.shiftKey && !e.altKey){ if (wr && !ED || $('.velo')) return; e.preventDefault(); if (e.repeat || VER || DIB) return; closeMenu(); return duplicar(ED ? [ED.id] : [...SEL]); }
  if (ABRE && c && !$('.menu') && document.querySelectorAll('.velo').length === 1 && (k === 'z' || k === 'y')){ e.preventDefault(); return k === 'y' || e.shiftKey ? redo() : undo(); }
  if (wr || $('.velo') || $('.menu')) return;
  if (c && k === 'z'){ e.preventDefault(); return e.shiftKey ? redo() : undo(); } if (c && k === 'y'){ e.preventDefault(); return redo(); } if (c && k === 'a'){ e.preventDefault(); return select(ITEMS.map(o => o.id)); } if (c || e.altKey) return;
  if ((k === ' ' || k === 'enter') && e.target.closest('button,[role=button]')) return; /* ahí la tecla es del botón */
  if (k === ' ' && SEL.size === 1 && esVideo(S.get([...SEL][0]) || {})){ e.preventDefault(); return void mirar([...SEL][0]); }
  if (k === ' ' && SEL.size === 1 && esAudio(S.get([...SEL][0]) || {})){ e.preventDefault(); return escuchar([...SEL][0]); }
  if (k === 'n'){ e.preventDefault(); const p = lastXY && overMesa(...lastXY) ? toWorld(...lastXY) : middle(); e.shiftKey ? edit(make('n', ...p)) : edit(make('c', ...p, 2), undefined, undefined, true); } else if (k === '0') seeAll(); else if (k === 'a'){ e.preventDefault(); abrirBlock(); } else if (k === 'c' && !e.shiftKey){ e.preventDefault(); if (!VER) edit(make('g', ...(lastXY && overMesa(...lastXY) ? toWorld(...lastXY) : middle()))); } else if (k === 'h'){ e.preventDefault(); if (!VER) HIL ? hiloOff() : hilo(); } else if (k === 'm'){ e.preventDefault(); if (!VER) showMarks($('#marcas').hidden); } else if (k === '?'){ e.preventDefault(); if (!VER) keys(); } else if (k === 'l'){ e.preventDefault(); lupaMano(TACTIL && !lastXY); } else if (k === 'g') openDrawer($('#caj').hidden ? GEN : ''); else if (k === 'delete' || k === 'backspace') trash([...SEL]);
  else if (k === 's' && !e.shiftKey){ e.preventDefault(); if (!VER) edit(make('e', ...(lastXY && overMesa(...lastXY) ? toWorld(...lastXY) : middle()))); } else if (k === 'enter' && SEL.size === 1){ e.preventDefault(); esSobre(S.get([...SEL][0])) ? abrirSobre([...SEL][0]) : edit([...SEL][0]); } else if (k === '+' || k === '=') zoomAt(innerWidth / 2, innerHeight / 2, 1.2); else if (k === '-') zoomAt(innerWidth / 2, innerHeight / 2, 1 / 1.2);
});
