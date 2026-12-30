/* Sobres: para apartar cosas del corcho sin tirarlas. Adentro van fichas, notas, casetes, fotos, videos y PDF.
   Un sobre es una nota de otro material (`mat:'sobre'`), clavada con su chinche; lo de adentro lleva `sob`, el id de su sobre, y no está en el corcho.
   Un sobre no va adentro de otro, y los cartones y los cordeles tampoco: así nunca hay que buscar en más de un lugar. */
'use strict';
const cabeEnSobre = o => !!o && !o.del && (o.k === 'c' || o.k === 'f' || o.k === 'n' && !esSobre(o));
const dentroDe = id => [...S.values()].filter(o => o.sob === id && !o.del).sort((a, b) => (a.so || 0) - (b.so || 0)), cosas = n => n === 1 ? tr('1 cosa') : tr`${n} cosas`;
const nomSobre = o => o.text.trim().split('\n')[0].trim() || tr('Sobre');
/* el sobre que está debajo del dedo o del mouse, si puede recibir todo eso */
function sobreEn(cx, cy, ids){ const id = idAt(cx, cy, new Set(ids)), o = id && S.get(id); return esSobre(o) && !quieto(o) && ids.length && ids.every(i => cabeEnSobre(S.get(i))) ? id : ''; }
/* tiene que ir adentro de act(); devuelve cuántos hilos se cortaron */
function alSobre(ids, sid){
  const l = ids.map(live).filter(cabeEnSobre), van = new Set(l.map(o => o.id)), n = cortarHilos([...van]), t = Math.max(0, ...dentroDe(sid).map(o => o.so || 0));
  /* si del clip queda una sola afuera, ya no hace falta */
  for (const k of new Set(l.map(o => o.clip).filter(Boolean))){ const q = [...S.values()].filter(o => o.clip === k && !o.del && !van.has(o.id)); if (q.length === 1) up(q[0].id, {clip:''}); }
  l.forEach((o, i) => up(o.id, {sob:sid, so:t + i + 1, clip:'', line:'', fijo:undefined, ...(o.k === 'c' && {on:1})})); return n;
}
function meterEnSobre(ids, sid){
  let l = ids.map(live).filter(cabeEnSobre); if (!live(sid) || l.some(o => o.on !== 0 && quieto(o)) && !(l = libres(l)).length || !l.length) return; endEdit(); let n = 0; act(() => n = alSobre(l.map(o => o.id), sid)); SEL.clear(); sync(); mecer([sid]); suena('entraSobre'); navigator.vibrate?.(12);
  say((l.length === 1 ? tr('Guardado en el sobre') : tr`${l.length} cosas guardadas en el sobre`) + (n ? n === 1 ? tr('. Se cortó su hilo') : tr`. Se cortaron ${n} hilos` : ''), tr('Deshacer'), undo, n ? 6500 : 4200);
}
/* las cosas elegidas pasan a un sobre nuevo, que queda donde estaban ellas */
function ensobrar(ids){
  let l = [...new Set(ids.flatMap(i => juntas(i)))].map(live).filter(cabeEnSobre); if (l.some(quieto) && !(l = libres(l)).length || !l.length) return; endEdit(); const m = (f, k, d) => f(...l.map(o => o[k] + (d === undefined ? 0 : dim(o)[d]))), x = (m(Math.min, 'x') + m(Math.max, 'x', 0)) / 2, y = (m(Math.min, 'y') + m(Math.max, 'y', 1)) / 2; let id;
  act(() => { id = make('e', x, y, 0, true); alSobre(l.map(o => o.id), id); }); select([id]); suena('entraSobre'); edit(id);
}
/* al duplicar un sobre se duplica lo de adentro */
const copiaDentro = (de, a) => dentroDe(de).forEach(o => { const {updated, ...x} = o; put({...structuredClone(x), id:uid(o.k), sob:a, created:now()}); });

/* ---------- abierto ---------- */
const NUEVO_TXT = 'Está vacío. En el corcho, arrastrá algo hasta el sobre para guardarlo.';
function abrirSobre(id, ver){
  const o = live(id); if (!esSobre(o)) return; if (ABRE) ABRE.v.cerrar(); endEdit(); closeMenu(); closeSearch();
  const v = mk('velo ensobre espera', '<div class="abi" role="dialog" aria-modal="true"><div class="tapa"><img alt="" decoding="sync"></div><div class="in"><img alt="" decoding="sync"><div class="cosas_" role="list"></div><p class="nada_"></p></div><div class="frs"><img alt="" decoding="sync"><b></b><span class="bts"></span></div></div>'); v.tabIndex = -1; ABRE = {id, v, el:new Map(), elegida:'', grande:'', firma:'', t:performance.now()};
  v.cerrar = () => { const l = [...document.querySelectorAll('.velo')]; if ($('.menu')) return closeMenu(); if (l.at(-1) !== v && v.isConnected) return l.at(-1).cerrar?.(); if (ABRE?.v === v && ABRE.grande) return achicar(); cerrarSobre(); };
  v.onclick = e => { if (e.target === v && performance.now() - ABRE.t > 350) cerrarSobre(); }; v.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); };
  v.onkeydown = e => { if (/^Arrow/.test(e.key) && !e.target.closest('.cosita') && !ABRE.grande){ e.preventDefault(); v.querySelector('.cosita')?.focus(); } };
  v.addEventListener('pointerdown', e => { if (performance.now() - ABRE.t < 300) e.stopPropagation(); }, true);
  v.querySelector('.in').onclick = e => { if (!e.target.closest('.cosita,.grande_')) ABRE.grande ? achicar() : elegirCosa(''); };
  document.body.append(v); $('#toast').hidden = true; suena('abreSobre'); pintarSobre(); v.focus({preventScroll:true}); cuandoEste(v, () => { if (ABRE?.v !== v) return; ABRE.t = performance.now(); v.classList.remove('espera'); const f = ver && ABRE.el.get(ver); if (f){ f.scrollIntoView({block:'center'}); elegirCosa(ver); f.focus({preventScroll:true}); } });
}
/* sale recién cuando está armado: el papel y las fotos que se van a ver ya cargadas. Si algo tarda, a lo sumo medio segundo */
function cuandoEste(v, f){
  const t = performance.now(), alto = innerHeight, mira = () => { if (!v.isConnected) return; const l = [...v.querySelectorAll('img')].filter(i => i.getBoundingClientRect().y < alto && !(i.complete && i.naturalWidth)); l.length && performance.now() - t < 500 ? requestAnimationFrame(mira) : f(); }; mira();
}
/* el papel de los sobres se trae de antemano, y las fotos de uno apenas el mouse o el dedo le pasan por arriba */
/* las direcciones salen del estilo: en un corcho «solo para mirar» las imágenes van adentro del archivo */
const papelDe = (t, c) => { const e = mk('s-' + c); document.body.append(e); const u = getComputedStyle(e).getPropertyValue('--s' + t).trim().replace(/^url\(["']?|["']?\)$/g, ''); e.remove(); return u; };
const PAPELES = []; let tibio = '';
setTimeout(() => cuandoPueda(() => { for (const t of 'ctp') for (const c in SOBRE){ const i = new Image(); i.src = papelDe(t, c); PAPELES.push(i); } }), 900);
for (const t of ['pointerover', 'pointerdown']) mesa.addEventListener(t, e => { const id = e.target.closest?.('.sobre')?.dataset.id; if (!id || id === tibio && t === 'pointerover') return; tibio = id; for (const o of dentroDe(id).slice(0, 12)) if (o.k === 'f' && /^image/.test(o.file.type)) blobUrl(o.file.id).catch(() => {}); }, {passive:true});
function cerrarSobre(){ const A = ABRE; if (!A) return; ABRE = null; A.v.remove(); suena('cierraSobre'); refrescar(); if (S.get(A.id)?.on !== 0) mesa.focus({preventScroll:true}); }
const elegirCosa = id => { if (!ABRE) return; ABRE.elegida = id; for (const [i, e] of ABRE.el) e.classList.toggle('on', i === id); botones(); };
function botones(){
  const {v, id, elegida} = ABRE, o = S.get(id), B = v.querySelector('.bts'), n = ABRE.el.size, foco = B.contains(document.activeElement) && document.activeElement.dataset.b; B.innerHTML = ''; const b = (k, t, f, tip = t) => { const e = mk('', t, 'button'); e.dataset.b = k; e.title = tip; e.onclick = f; B.append(e); };
  if (!VER){ if (placed(o) && !ABRE.grande) b('w', tr('Escribir'), () => { cerrarSobre(); edit(id); }, tr('Escribir en el sobre')); if (elegida) b('s', tr('Sacar'), () => sacarDeSobre([elegida]), tr('Sacarla al corcho')); else if (n) b('s', tr('Sacar todo'), () => sacarDeSobre([...ABRE.el.keys()]), tr('Sacar todo al corcho')); }
  b('c', ABRE.grande ? tr('Volver') : tr('Cerrar'), () => ABRE.grande ? achicar() : cerrarSobre()); if (foco) (B.querySelector(`[data-b="${foco}"]`) || B.lastChild).focus();
}
function pintarSobre(){
  const o = live(ABRE.id), {v, el} = ABRE; if (!o) return cerrarSobre(); const l = dentroDe(o.id), firma = innerWidth + 'x' + innerHeight + o.updated + l.map(q => q.id + q.updated).join(); if (firma === ABRE.firma) return; ABRE.firma = firma; const a = v.firstChild, C = v.querySelector('.cosas_'), antes = new Map(el), foco = document.activeElement?.closest('.cosita')?.dataset.c;
  v.querySelectorAll('.tapa>img,.in>img,.frs>img').forEach((i, n) => { const u = papelDe(n ? 'p' : 't', o.color); if (i.getAttribute('src') !== u) i.src = u; }); a.setAttribute('aria-label', tr`Sobre: ${nomSobre(o)}, ${l.length ? cosas(l.length) : tr('vacío')}`); v.querySelector('.frs b').textContent = o.text.trim() || (l.length ? cosas(l.length) : tr('Sobre')); v.querySelector('.nada_').textContent = l.length ? '' : NUEVO_TXT;
  el.clear(); const W = C.clientWidth - 17, cols = Math.max(2, Math.min(4, Math.round(W / 210))), A = W / cols, H = Math.round(A * .86), hojas = []; Object.assign(ABRE, {orden:l.map(q => q.id), cols});
  l.forEach((q, i) => { const [w, h] = dim(q), s = Math.min((A - 26) / w, (H - 24) / h, 1), ya = antes.get(q.id); /* lo que no cambió queda como está: no parpadea */ if (ya && ya.o === q && ya.s === s){ el.set(q.id, ya); hojas.push(ya.parentNode); return; } const e = build(q, 0), c = mk('cosita'); Object.assign(c, {o:q, s}); e.querySelectorAll('img').forEach(x => x.decoding = 'sync'); e.querySelectorAll('.rz,.gira,.borde,.cand,.pin,.broche').forEach(x => x.remove()); e.querySelectorAll('button').forEach(x => x.tabIndex = -1); delete e.dataset.id;
    e.style.cssText += `;position:absolute;left:0;top:0;transform:none;transform-origin:0 0;scale:${s}`; c.style.cssText = `width:${w * s}px;height:${h * s}px;rotate:${(tilt(q.id + 's') * 3).toFixed(1)}deg`; c.append(e); const hu = mk('lugar_'); hu.style.cssText = `width:${A}px;height:${H}px`; hu.setAttribute('role', 'listitem'); hu.append(c); hojas.push(hu);
    c.dataset.c = q.id; c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', [queEs(q), (q.k === 'c' ? gist(q) : q.k === 'n' ? q.text : esAudio(q) ? rotulo(q) : q.txt || q.file.name || '').trim().slice(0, 120)].filter(Boolean).join(', ') + '. ' + (esAudio(q) ? tr('Escuchar') : tr('Ver'))); el.set(q.id, c); if (esAudio(q)) marcha(q, e);
    c.onkeydown = v => { const k = v.key; if (k === 'Enter' || k === ' '){ v.preventDefault(); verCosa(q.id); } else if (k === 'Delete' && !VER){ v.preventDefault(); tirarCosa(q.id); } else if (k === 'ContextMenu' || k === 'F10' && v.shiftKey){ v.preventDefault(); const r = c.getBoundingClientRect(); menuCosa(q.id, r.x + r.width / 2, r.y + r.height / 2); } else { const d = {ArrowRight:1, ArrowLeft:-1, ArrowDown:ABRE.cols, ArrowUp:-ABRE.cols}[k], n = d && ABRE.orden[ABRE.orden.indexOf(q.id) + d]; if (d) v.preventDefault(); if (n) ABRE.el.get(n)?.focus(); } };
    c.onfocus = () => { if (c.matches(':focus-visible')) elegirCosa(q.id); }; c.oncontextmenu = v => { v.preventDefault(); v.stopPropagation(); if (v.pointerType !== 'touch') menuCosa(q.id, v.clientX, v.clientY); };
    c.onpointerdown = v => { tomar(v, c, (x, y) => menuCosa(q.id, x, y)); const t0 = performance.now(), R = a.getBoundingClientRect(); let fuera = false;
      lift(v, () => { const g = build(q, 0); g.style.cssText += ';position:relative;transform:none'; delete g.dataset.id; g.querySelectorAll('.rz,.gira,.borde,.cand').forEach(x => x.remove()); return g; }, w, h, (X, Y, gx, gy) => { const cae = overMesa(X, Y), tacho = enTacho(X, Y); ABRE?.v.classList.remove('aparta'); if (!fuera) return; if (tacho) return tirarCosa(q.id, [X, Y]); if (!cae) return; const tapa = X > R.left && X < R.right && Y > R.top && Y < R.bottom; if (tapa) cerrarSobre(); const [wx, wy] = toWorld(X - gx, Y - gy); takeOut(q.id, wx, wy); }, z => { if (z.pointerType === 'touch' && performance.now() - t0 > 400) return; verCosa(q.id, z); }, V.s, (X, Y) => { if (X < 0){ fuera = false; ABRE?.v.classList.remove('aparta'); return false; } if (!fuera && (X < R.left || X > R.right || Y < R.top || Y > R.bottom)){ fuera = true; ABRE?.v.classList.add('aparta'); } return false; }); };
  });
  C.replaceChildren(...hojas); if (ABRE.elegida && !el.has(ABRE.elegida)) ABRE.elegida = ''; if (ABRE.grande && !el.has(ABRE.grande)) achicar(); else if (ABRE.grande) acercarCosa(ABRE.grande); elegirCosa(ABRE.elegida); if (foco) (el.get(foco) || C.querySelector('.cosita') || v.querySelector('.frs button:last-child')).focus({preventScroll:true});
}
/* un casete se escucha ahí mismo; una foto, un video o un PDF se abren en grande; lo escrito se acerca para leerlo */
function verCosa(id, e){
  if (!ABRE) return; const o = live(id); if (!o) return; const t = e && document.elementFromPoint(e.clientX, e.clientY), k = t?.closest('.me'); if (k) return abrirEnlace(k.dataset.u); elegirCosa(id); if (esAudio(o)) return escuchar(id); if (o.k === 'f') return seeFile(o); acercarCosa(id);
}
function acercarCosa(id){
  const o = live(id), I = ABRE.v.querySelector('.in'); I.querySelector('.grande_')?.remove(); ABRE.grande = id; const g = mk('grande_'), e = build(o, 0), [w, h] = dim(o), s = Math.min((I.clientWidth - 28) / w, (I.clientHeight - 28) / h, 1.8); e.querySelectorAll('.rz,.gira,.borde,.cand,.pin,.broche').forEach(x => x.remove()); delete e.dataset.id; e.style.cssText += `;position:absolute;left:0;top:0;transform:none;transform-origin:0 0;scale:${s}`;
  const c = mk('hoja_'); c.style.cssText = `width:${w * s}px;height:${h * s}px`; const t0 = performance.now(); c.append(e); g.append(c); g.onclick = v => { v.stopPropagation(); if (performance.now() - t0 < 350) return; const k = v.target.closest('.me'); if (k) return abrirEnlace(k.dataset.u); if (v.target.closest('.oreja')){ FLIP.has(id) ? FLIP.delete(id) : FLIP.add(id); suena('papel'); return acercarCosa(id); } achicar(); }; I.append(g); botones();
}
function achicar(){ const id = ABRE.grande; FLIP.delete(id); ABRE.grande = ''; ABRE.v.querySelector('.grande_')?.remove(); botones(); ABRE.el.get(id)?.focus({preventScroll:true}); }
function menuCosa(id, x, y){
  const o = live(id); if (!o) return; elegirCosa(id); menu(x, y, [{t:esAudio(o) ? tr('Escuchar') : o.k === 'f' ? tr('Ver en grande') : tr('Leer'), f:() => verCosa(id)}, {t:tr('Descargar'), f:() => o.k === 'f' ? bajar(o) : bajarTexto(o)}, ...(VER ? [] : [{t:tr('Sacar al corcho'), f:() => sacarDeSobre([id])}, '-', {t:tr('Tirar'), k:tr('Supr'), f:() => tirarCosa(id)}])]);
}
function tirarCosa(id, donde){ if (CINTA.id === id) callar(); trash([id], donde); }
/* salen juntas, acomodadas en filas, y elegís dónde quedan */
function sacarDeSobre(ids){
  cerrarSobre(); if (innerWidth < 900 && DR.b) openDrawer(''); if (ids.length === 1) return takeOut(ids[0], undefined, undefined, true); const l = ids.map(live).filter(Boolean), cols = Math.ceil(Math.sqrt(l.length)), [cx, cy] = middle(); let x = 0, y = 0, alto = 0; const lug = l.map((o, i) => { const [w, h] = dim(o); if (i && i % cols === 0){ x = 0; y += alto + 36; alto = 0; } const p = [x, y]; x += w + 36; alto = Math.max(alto, h); return p; });
  act(() => l.forEach((o, i) => up(o.id, {sob:undefined, x:rnd(cx + lug[i][0]), y:rnd(cy + lug[i][1]), z:++topZ}))); act(() => centrarEn(ids, cx, cy)); const b = UN.pop(), a = UN.at(-1); for (const [i, o] of b) if (!a.has(i)) a.set(i, o); select(ids); suena('papel'); ponerDonde(ids);
}
{ const antes = window.onChange; window.onChange = () => { antes?.(); if (ABRE) pintarSobre(); }; addEventListener('resize', () => { if (ABRE) pintarSobre(); }); }
function menuSobre(id, x, y){
  const o = S.get(id), en = o.on === 0, n = dentroDe(id).length, w = {t:o.text.trim() ? tr('Cambiar lo escrito') : tr('Escribir en el sobre'), f:() => edit(id)};
  menu(x, y, [{pal:SOBRE, on:o.color, tip:tr('Sobre'), f:k => { store('sobre', k); act(() => up(id, {color:k})); }}, !en && {pal:HILO, pins:1, on:o.pc || 'roja', tip:tr('Chinche'), f:k => act(() => up(id, {pc:k}))}, '-', {t:tr('Abrir'), f:() => abrirSobre(id)}, !en && w, n && {t:tr('Sacar todo'), f:() => sacarDeSobre(dentroDe(id).map(q => q.id))}, n && {t:tr('Descargar lo de adentro'), f:() => { endEdit(); bajarVarias(dentroDe(id).map(q => q.id)); }}, '-',
    ...(en ? [{t:tr('Sacar al corcho'), f:() => { if (innerWidth < 900) openDrawer(''); takeOut(id, undefined, undefined, true); }}, {t:tr('Poner un separador antes'), f:() => separar(DR.list.findIndex(q => q.id === id))}] : [{t:tr('Atar un hilo'), f:() => { endEdit(); hilo(id, ''); }}, {t:o.fijo ? tr('Desbloquear') : tr('Bloquear'), f:() => { endEdit(); act(() => up(id, {fijo:o.fijo ? 0 : 1})); }}, TACTIL && !VARIAS && {t:tr('Elegir varias'), f:() => varias(id)}, {t:tr('Guardar en el fichero'), f:() => store_([id])}]), {...copiar(id), t:n ? tr('Duplicar con lo de adentro') : tr('Duplicar')}, '-', {t:n ? tr`Tirar con lo de adentro (${cosas(n)})` : tr('Tirar'), k:tr('Supr'), f:() => trash([id])}]);
}
