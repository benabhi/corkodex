/* Lo nuevo queda en la mano: una copia, un casete que sale de la grabadora, una ficha que se saca de un clip o del fichero.
   Con el mouse sigue al cursor, translúcida, sin apretar nada, y un clic la deja. Con el dedo no hay cursor: se toca el lugar, o se la arrastra. */
'use strict';
let PUNTERO = null, LIBRE = null;
for (const t of ['pointermove', 'pointerdown']) addEventListener(t, e => { PUNTERO = {x:e.clientX, y:e.clientY, dedo:e.pointerType === 'touch'}; }, {passive:true, capture:true});
/* todo lo que pasa entre crearla y dejarla se deshace de una sola vez */
function fundir(lote, todo){ if (!lote || !UN.includes(lote)) return; while (UN.at(-1) !== lote){ const b = UN.at(-1); if (!todo && ![...b.keys()].every(i => lote.has(i))) return; UN.pop(); for (const [i, o] of b) if (!lote.has(i)) lote.set(i, o); } }
/* las lleva, con lo que tengan adentro, a que su centro quede en ese punto del corcho */
function centrarEn(ids, x, y){
  const van = carry(ids), l = [...van].map(i => S.get(i)), a = Math.min(...l.map(o => o.x)), b = Math.max(...l.map(o => o.x + dim(o)[0])), c = Math.min(...l.map(o => o.y)), d = Math.max(...l.map(o => o.y + (o.k === 'l' ? 0 : dim(o)[1]))), dx = rnd(x - (a + b) / 2), dy = rnd(y - (c + d) / 2);
  for (const o of l) up(o.id, {x:o.x + dx, y:o.y + dy}); for (const t of THREADS) if (conPin(t) && van.has(t.a) && van.has(t.b)) up(t.id, {px:rnd(t.px + dx), py:rnd(t.py + dy)}); return van;
}
/* queda: si se cancela no se pierde, queda en el corcho (una grabación). de: el clip de donde salió. listo: qué hacer después de dejarla */
function ponerDonde(ids, {queda = false, de = '', la = ids.length > 1 ? 'las' : 'la', listo} = {}){
  ids = ids.filter(i => placed(S.get(i)) && S.get(i).k !== 't'); if (!ids.length || VER || proj().fijo || !PUNTERO) return ''; const lote = UN.at(-1);
  if (PUNTERO.dedo){ ubicar(ids, {lote, la}); return 'dedo'; }
  ubicada(); if (LIBRE) dejarLibre(); if (HIL) hiloOff(); if (VARIAS) varias(false); const {x, y} = PUNTERO, w = toWorld(x, y); centrarEn(ids, ...w); SEL.clear(); ids.forEach(i => SEL.add(i)); repaint();
  const g = G1 = {id:ids[0], x, y, cx:x, cy:y, w, on:'mover', t:mesa, touch:false, moved:true, libre:true, nace:de, v0:{...V}}; LIBRE = {g, ids, lote, queda, listo}; startMove(g); ALTO.classList.add('libre'); mesa.classList.add('mueve'); document.body.classList.add('enmano'); stepMove(g);
  say(tr`Hacé clic donde ${tr(la)} querés`, queda ? tr`Dejar${la} en el medio` : tr('Cancelar'), cancelarLibre, 6e5); return 'mano';
}
const finLibre = () => { const v = LIBRE; LIBRE = null; document.body.classList.remove('enmano'); if (say.f === cancelarLibre) $('#toast').hidden = true; return v; };
const mueveLibre = () => { const g = LIBRE?.g; if (!g) return; if (G1 !== g) return finLibre(); g.raf ||= requestAnimationFrame(() => { g.raf = 0; if (G1 === g && MOV) stepMove(g); }); };
const sirve = (x, y) => overMesa(x, y) || enTacho(x, y) || !!drawerAt(x, y);
function dejarLibre(){
  const {g} = LIBRE; if (G1 !== g) return finLibre(); if (!sirve(g.cx, g.cy)) return cancelarLibre(); cancelAnimationFrame(g.raf); g.raf = 0; stepMove(g);
  if (g.ids.some(i => { const o = S.get(i); return deHilo(o) && anidado(o, o.x + MOV.dx, o.y + MOV.dy, o.w, o.h, MOV.ids); })) return say(tr('Un recuadro no puede ir adentro de otro'), tr('Cancelar'), cancelarLibre, 6e5);
  const v = finLibre(); PT.set(-7, [g.cx, g.cy]); up_({type:'pointerup', pointerId:-7, clientX:g.cx, clientY:g.cy}); if (!v.queda) fundir(v.lote, true); if (v.listo && v.ids.every(i => placed(S.get(i)))) v.listo();
}
function cancelarLibre(){
  const v = finLibre(); if (!v) return; if (G1 === v.g) cancelG(); if (v.queda){ centrarEn(v.ids, ...middle()); repaint(); return select(v.ids); }
  if (UN.at(-1) === v.lote){ SEL.clear(); undo(); RE.pop(); }
}
/* el clic que la deja no llega a nada de lo que hay abajo */
const comeClic = () => { const l = ['mousedown', 'mouseup', 'pointerup', 'click', 'contextmenu', 'auxclick'], fin = () => l.forEach(t => removeEventListener(t, f, true)), f = e => { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'pointerup') setTimeout(fin, 60); }; l.forEach(t => addEventListener(t, f, true)); setTimeout(fin, 1500); };
addEventListener('pointerdown', e => {
  if (!LIBRE || e.target.closest?.('#toast')) return; if (G1 !== LIBRE.g) return void finLibre(); e.preventDefault(); e.stopImmediatePropagation(); comeClic(); if (e.button === 1) return; if (e.button) return cancelarLibre(); Object.assign(LIBRE.g, {cx:e.clientX, cy:e.clientY, sh:e.shiftKey}); dejarLibre();
}, true);
addEventListener('pointermove', e => { if (!LIBRE) return; const g = LIBRE.g; g.vx = (g.vx || 0) * .6 + (e.clientX - g.cx) / 16 * .4; g.tm = performance.now(); Object.assign(g, {cx:e.clientX, cy:e.clientY, sh:e.shiftKey}); mueveLibre(); }, {passive:true, capture:true});
addEventListener('keydown', e => {
  if (!LIBRE || ['Shift', 'Control', 'Alt', 'Meta', '+', '-', '=', '0'].includes(e.key) || /^F\d/.test(e.key)) return; const t = e.target.closest?.('#toast'); if (t && (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab')) return; e.preventDefault(); e.stopImmediatePropagation();
  if (e.key === 'Escape' || (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') cancelarLibre(); else if (e.key === 'Enter') dejarLibre();
}, true);
{ const antes = window.onView; window.onView = () => { antes?.(); if (LIBRE) mueveLibre(); if (COPIA) pintaCopia(); }; const cambia = window.onChange; window.onChange = () => { cambia?.(); if (COPIA){ if (COPIA.every(i => placed(S.get(i)))) pintaCopia(); else ubicada(); } if (LIBRE && !LIBRE.ids.every(i => S.has(i))) finLibre(); }; }

/* ---------- con el dedo ---------- */
let COPIA = null, COPIAS = null;
function pintaCopia(){ const s = new Set(COPIA ? carry(COPIA) : []); for (const [i, v] of EL) v.el.classList.toggle('porponer', s.has(i)); }
function ubicar(ids, {lote, la}){ ubicada(); COPIA = ids; COPIAS = {lote}; pintaCopia(); say(tr`Tocá donde ${tr(la)} querés`, tr`Dejar${la} acá`, ubicada, 6e5); }
function ubicada(){ if (!COPIA) return; fundir(COPIAS.lote); COPIA = COPIAS = null; pintaCopia(); if (say.f === ubicada) $('#toast').hidden = true; }
/* tocar el corcho la trae hasta ahí; tocarla a ella la deja donde está */
function tocaCopia(cx, cy){
  if (!COPIA) return false; const ids = COPIA; if (!ids.every(i => placed(S.get(i)))){ ubicada(); return false; } if (enCopia(cx, cy, 0)){ ubicada(); return true; }
  const [x, y] = toWorld(cx, cy), van = carry(ids), l = ids.map(i => S.get(i)), r = l.find(deHilo); if (r){ const [w, h] = dim(r); if (anidado(r, x - w / 2, y - h / 2, w, h, van)){ say(tr('Un recuadro no puede ir adentro de otro'), tr('Dejarla acá'), ubicada, 6e5); return true; } }
  act(() => { centrarEn(ids, x, y); index(); l.forEach(o => { if (o.k === 'c') hook(o.id); }); }); fundir(COPIAS.lote, true); ubicada(); select(ids); mecer(ids); suena('papel'); navigator.vibrate?.(8); return true;
}
