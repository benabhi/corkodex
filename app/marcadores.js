/* Papelitos que asoman: los marcadores de página de un PDF, y el tamaño de sellos y adhesivos. */
'use strict';
/* ---------- tamaño de una marca ---------- */
const marcaEl = (id, i) => EL.get(id)?.el.querySelector(`.mk[data-m="${i}"]`);
/* lo que ocupa a tamaño 1, contando lo que está girada */
const cajaMk = (e, m) => { const a = (m.k === 's' ? m.r || -5 : m.k === 'j' ? m.r || 0 : 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = e.offsetWidth, h = e.offsetHeight; return [w * c + h * s, w * s + h * c]; };
/* lo más grande que puede ser sin salirse de su ficha, su cartón o su sobre */
function topeMk(id, i){ const o = S.get(id), e = marcaEl(id, i), [w, h] = dim(o); if (!e?.offsetWidth) return 8; const [a, b] = cajaMk(e, o.mk[i]); return Math.max(1, Math.min(o.mk[i].v?.[0] === '@' ? 4 : 8, (w - 8) / a, (h - 8) / b)); }
/* los sellos, y cualquier marca agrandada, se dibujan enteros adentro: si no entran donde se pegaron, se corren lo justo. El lugar guardado no cambia, así que al achicarlas vuelven */
const seSale = m => m.k === 's' || m.k !== 'f' && m.t > 1;
function lugarMk(e, m, w, h, t = m.t || 1){ if (!e.offsetWidth) return; const [a, b] = cajaMk(e, m), T = Math.min(t, Math.max(.5, Math.min((w - 8) / a, (h - 8) / b))), en = (v, l, c) => l < c + 8 ? l / 2 : Math.max(c / 2 + 4, Math.min(l - c / 2 - 4, v * l)); return [en(m.x, w, a * T), en(m.y, h, b * T), T]; }
function ponerMk(e, l){ if (!l) return; e.style.left = l[0].toFixed(1) + 'px'; e.style.top = l[1].toFixed(1) + 'px'; if (l[2] !== 1 || e.style.scale){ e.style.scale = l[2]; e.style.setProperty('--t', l[2]); } }
function acomodarMk(nuevos){ const q = []; for (const [o, n] of nuevos){ if (!o.mk?.some(seSale)) continue; const [w, h] = dim(o); for (const e of n.querySelectorAll('.mk')){ const m = o.mk[e.dataset.m]; if (m && seSale(m)) q.push([e, m, w, h]); } } q.map(([e, ...x]) => [e, lugarMk(e, ...x)]).forEach(x => ponerMk(...x)); }
const tamMk = (id, i, t) => Math.round(Math.max(.5, Math.min(topeMk(id, i), t)) * 20) / 20;
function verTam(id, i, t){ const e = marcaEl(id, i); t = tamMk(id, i, t); if (e){ const o = S.get(id), m = o.mk[i]; e.style.scale = t; e.style.setProperty('--t', t); if (seSale({...m, t})) ponerMk(e, lugarMk(e, m, ...dim(o), t)); else { e.style.left = m.x * 100 + '%'; e.style.top = m.y * 100 + '%'; } } return t; }
function ponerTam(id, i, t){ const o = S.get(id); if (!o?.mk?.[i]) return; t = tamMk(id, i, t); act(() => up(id, {mk:o.mk.map((m, j) => { if (j !== i) return m; const {t:_, ...r} = m; return t === 1 ? r : {...r, t}; })})); }
/* con el dedo, tocar un sello muestra su manija; con el mouse aparece al pasar por arriba */
function tomarMarca(id, i){ document.querySelectorAll('.mk.tomada').forEach(e => e.classList.remove('tomada')); if (id) marcaEl(id, i)?.classList.add('tomada'); }
addEventListener('pointerdown', e => { if (!e.target.closest?.('.mk.tomada')) tomarMarca(); }, true);
function medirMarca(g){
  const e = marcaEl(g.id, g.i), t0 = S.get(g.id)?.mk?.[g.i]?.t || 1; if (!e) return;
  if (!g.mz){ const r = e.getBoundingClientRect(); g.mz = [r.x + r.width / 2, r.y + r.height / 2]; g.vuelve = () => verTam(g.id, g.i, t0); }
  const d = (x, y) => Math.hypot(x - g.mz[0], y - g.mz[1]); let t = t0 * d(g.cx, g.cy) / Math.max(8, d(g.x, g.y)); if (Math.abs(t - 1) < .05) t = 1; g.tam = verTam(g.id, g.i, t);
}
function soltarMarca(g){ g.vuelve = null; if (g.tam){ ponerTam(g.id, g.i, g.tam); sync(); if (g.touch) tomarMarca(g.id, g.i); } }

/* ---------- los marcadores en el corcho ---------- */
/* cada uno a la altura de su página, o donde lo corrieron; si dos caen juntos, se corren lo justo para leerse */
function lugaresMar(o){
  const n = Math.max(1, o.file.n || 1, ...o.mar.map(m => m.p)), l = o.mar.map(m => [m, (m.y ?? .08 + (m.p - 1 + m.a) / n * .84) * o.h]).sort((a, b) => a[1] - b[1] || a[0].p - b[0].p), g = Math.min(27, (o.h - 28) / Math.max(1, l.length - 1));
  l.forEach((x, i) => x[1] = Math.max(x[1], i ? l[i - 1][1] + g : 14)); for (let i = l.length - 1; i >= 0; i--) l[i][1] = Math.min(l[i][1], i === l.length - 1 ? o.h - 14 : l[i + 1][1] - g); return l;
}
const nombreMar = m => m.t || String(m.p);
/* las hojas del PDF con sus marcadores. Cada uno sale de entre las suyas: el de las primeras páginas, pegado a la tapa; el de las últimas, del fondo. En un fajo lo tapan las hojas de adelante; en un libro nace más afuera, sobre el canto. El de la página 1 va pegado encima */
function hojasMar(o, H){
  if (!o.mar?.length) return H.join(''); const n = Math.max(2, o.file.n || 1, ...o.mar.map(m => m.p)), libro = formaPdf(o) === 'd4', c = H.map(() => '');
  for (const x of lugaresMar(o)){ const f = (x[0].p - 1) / (n - 1), sola = x[0].p === 1 || H.length < 2; c[libro || sola ? H.length - 1 : Math.round((1 - f) * (H.length - 2))] += bandera(x, sola ? '' : libro ? ' canteado' : ' entre', f); }
  return H.map((h, i) => h + c[i]).join('');
}
const bandera = ([m, y], k, f) => `<button class="mar${k}" tabindex="-1" data-k="${esc(m.id)}" title="${esc(m.t ? tr`${m.t}, página ${m.p}` : tr`Página ${m.p}`)}" style="--m:${PAPELITO[m.c]};--f:${f.toFixed(3)};top:${y.toFixed(1)}px"><span>${esc(nombreMar(m))}</span></button>`;
/* con el dedo, de lejos, la zona de cada uno pisa a los de al lado: vale el más cercano */
const marCerca = (e, y) => [...e.parentNode.querySelectorAll('.mar')].reduce((a, b) => { const d = x => { const r = x.getBoundingClientRect(); return Math.abs(r.y + r.height / 2 - y); }; return d(b) < d(a) ? b : a; }, e);
function correrMar(g){ const o = S.get(g.id); g.my0 ??= parseFloat(g.mar.style.top); g.vuelve = () => { g.mar.style.top = g.my0 + 'px'; g.mar.classList.remove('corre'); }; g.my = Math.max(14, Math.min(o.h - 14, g.my0 + (g.cy - g.y) / V.s)); g.mar.style.top = g.my + 'px'; g.mar.classList.add('corre'); }
function soltarMar(g){ g.vuelve = null; const o = S.get(g.id); if (g.my === undefined || !o?.mar) return; act(() => up(g.id, {mar:o.mar.map(m => m.id === g.mar.dataset.k ? {...m, y:Math.round(g.my / o.h * 1e4) / 1e4} : m)})); suena('papel'); }

/* ---------- los marcadores en el lector ---------- */
function ponerMarcadores(v, id, HOJAS){
  let B = null; const l = () => S.get(id)?.mar || [], guardar = n => { act(() => up(id, {mar:n})); pintar(); }, cierra = () => { B?.remove(); B = null; }, lim = a => Math.max(.012, Math.min(.985, a)), alto = (h, y) => { const r = h.getBoundingClientRect(); return Math.round(lim((y - r.top) / r.height) * 1e4) / 1e4; };
  function pintar(){ const q = l(); for (const h of HOJAS){ h.querySelectorAll('.mar').forEach(e => e.remove()); for (const m of q) if (m.p === +h.dataset.p){ const e = mk('mar', `<span>${esc(m.t)}</span>`, 'button'); e.dataset.k = m.id; e.style.cssText = `--m:${PAPELITO[m.c]};top:${m.a * 100}%`; e.title = VER ? nombreMar(m) : tr('Tocá para ponerle nombre; arrastralo para subirlo o bajarlo'); e.setAttribute('aria-label', tr`Marcador ${m.t || tr`de la página ${m.p}`}`); if (!VER) agarrar(e, h, m.id); h.append(e); } } if (B && !q.some(m => m.id === B.dataset.k)) cierra(); }
  v.mares = pintar;
  function agarrar(e, h, k){
    e.onclick = () => { if (e.movido) return e.movido = 0; nombre(k); };
    e.onpointerdown = d => { if (d.button) return; const y0 = d.clientY, a0 = l().find(m => m.id === k).a; let a = a0, va = false; try{ e.setPointerCapture(d.pointerId); }catch(_){}
      e.onpointermove = x => { if (!va && Math.abs(x.clientY - y0) < (x.pointerType === 'touch' ? 9 : 4)) return; if (!va) cierra(); va = true; a = lim(a0 + (x.clientY - y0) / h.offsetHeight); e.style.top = a * 100 + '%'; e.classList.add('corre'); };
      const fin = x => { e.onpointermove = e.onpointerup = e.onpointercancel = null; e.classList.remove('corre'); if (!va) return; e.movido = 1; setTimeout(() => e.movido = 0, 60); if (x.type === 'pointercancel') return pintar(); guardar(l().map(m => m.id === k ? {...m, a:Math.round(a * 1e4) / 1e4} : m)); }; e.onpointerup = e.onpointercancel = fin; };
  }
  /* nombre y color, al lado del marcador */
  function nombre(k){
    cierra(); const m = l().find(m => m.id === k), e = v.querySelector(`.mar[data-k="${CSS.escape(k)}"]`); if (!m || !e) return; B = mk('fmt wood pmar'); B.dataset.k = k; const n = mk('', '', 'input'); n.maxLength = 40; n.placeholder = tr`Página ${m.p}`; n.value = m.t; n.setAttribute('aria-label', tr('Nombre del marcador')); B.append(n);
    const poner = () => { const t = n.value.trim(), o = l().find(m => m.id === k); if (o && o.t !== t) guardar(l().map(m => m.id === k ? {...m, t} : m)); }; n.onchange = poner; n.onkeydown = x => { x.stopPropagation(); if (x.key === 'Enter' || x.key === 'Escape'){ if (x.key === 'Enter') poner(); cierra(); v.focus({preventScroll:true}); } };
    for (const c in PAPELITO){ const b = mk('', `<i class="mca" style="--m:${PAPELITO[c]}"></i>`, 'button'); b.title = b.ariaLabel = tr`Color ${tr(c)}`; b.classList.toggle('on', c === m.c); b.onclick = () => { poner(); store('papelito', c); guardar(l().map(m => m.id === k ? {...m, c} : m)); nombre(k); }; B.append(b); }
    const q = mk('tx_', tr('Quitar'), 'button'); q.title = tr('Quitar el marcador'); q.onclick = () => { cierra(); guardar(l().filter(m => m.id !== k)); say(tr('Marcador quitado'), tr('Deshacer'), () => { undo(); pintar(); }); }; B.append(q); B.onpointerdown = x => x.stopPropagation(); v.append(B);
    const r = e.getBoundingClientRect(), R = v.getBoundingClientRect(), abajo = r.bottom + 10 + B.offsetHeight < R.bottom - 8; B.style.maxWidth = v.clientWidth - 16 + 'px'; B.style.left = Math.max(R.left + 8, Math.min(r.right - B.offsetWidth, R.left + v.clientWidth - B.offsetWidth - 8)) + 'px'; B.style.top = (abajo ? r.bottom + 10 : r.top - B.offsetHeight - 10) + 'px'; if (!matchMedia('(pointer:coarse)').matches) n.focus({preventScroll:true});
  }
  v.addEventListener('pointerdown', e => { if (B && !e.target.closest('.pmar')){ B.querySelector('input').onchange(); cierra(); } }, true); v.addEventListener('scroll', () => { if (B && !B.contains(document.activeElement)) cierra(); }, {passive:true});
  if (!VER) for (const h of HOJAS){ /* la pestaña de puntos: en el borde de la hoja, siempre a la vista; con el mouse sigue la altura del renglón */
    const c = mk('canto'), b = mk('poner', '+', 'button'); b.tabIndex = -1; b.title = tr('Poner un marcador acá (M)'); b.setAttribute('aria-label', tr`Poner un marcador en la página ${h.dataset.p}`); c.append(b); h.append(c);
    c.onpointermove = e => { if (e.pointerType !== 'touch' && !e.buttons){ c.classList.add('sigue'); b.style.top = alto(h, e.clientY) * 100 + '%'; } }; c.onpointerleave = () => { c.classList.remove('sigue'); b.style.top = ''; };
    b.onclick = () => { const r = b.getBoundingClientRect(); poner(h, r.top + r.height / 2); };
  }
  /* con la tecla M: en la hoja que se está leyendo, a la altura de donde empieza lo que se ve */
  v.marcar = () => { const y = v.getBoundingClientRect().top + Math.min(190, v.clientHeight * .35), h = HOJAS.find(h => h.getBoundingClientRect().bottom > y) || HOJAS.at(-1); if (h) poner(h, y); };
  function poner(h, y){ if (l().length >= 60) return say(tr('Este PDF ya tiene 60 marcadores')); const p = +h.dataset.p; let a = alto(h, y); const paso = 32 / h.offsetHeight; while (l().some(m => m.p === p && Math.abs(m.a - a) < paso * .8) && a + paso < .985) a += paso; const m = {id:uid('m'), p, a:Math.round(a * 1e4) / 1e4, c:store('papelito') in PAPELITO ? store('papelito') : 'amarillo', t:''}; guardar([...l(), m]); suena('papel'); nombre(m.id);
  }
  pintar();
}
function irAMar(v, id, k){ const m = S.get(id)?.mar?.find(m => m.id === k), e = v.querySelector(`.mar[data-k="${CSS.escape(k)}"]`), h = e?.parentNode; if (!m || !h) return; v.scrollTop = h.offsetTop + m.a * h.offsetHeight - Math.min(170, v.clientHeight * .3); e.classList.add('llego'); }
