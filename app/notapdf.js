/* Notas adhesivas sobre las hojas de un PDF. Se guardan en el documento del corcho, en `nts`:
   {id, p:página, x, y: lugar en fracciones de la hoja, t:texto, c:color, d:1 si está doblada, m:1 si está al margen de una frase, a:[página, x, y] un punto de su frase}.
   Mientras se escribe, la nota es un borrador: se guarda una sola vez, al cerrarla. Solo existen dibujadas las de las hojas que se ven. */
'use strict';
const ICONO_NOTA = '<svg viewBox="0 0 24 24"><path d="M4 4h16v10l-6 6H4z"/><path d="M20 14h-6v6"/></svg>', NPD = 170, NPD_ALTO = 420, NPD_TOPE = 2000;
/* la letra y el alto de una nota: primero achica la letra; si no alcanza, la nota se estira hacia abajo */
const ALT = new Map(); function altoNota(t){
  let r = ALT.get(t); if (r) return r; const h = measure(t || ' ', NPD - 26, 'Caveat', 17, 19) + 24; r = h <= NPD ? {...fitNote(t || ' '), h:NPD} : {fs:17, lh:19, h:Math.min(h, NPD_ALTO), ok:h <= NPD_ALTO}; if (ALT.size > 1500) ALT.clear(); ALT.set(t, r); return r;
}
function ponerNotas(v, id, HOJAS){
  let AB = null, A = null, MOV = null, ind = null, de = null; const VISTAS = new Set(), ABIERTAS = new Set(); /* de solo lectura no se guarda nada: se desdoblan para mirarlas */
  const lim = (n, a, b) => Math.max(a, Math.min(b, n)), f4 = n => Math.round(n * 1e4) / 1e4, lista = () => S.get(id)?.nts || [], una = k => AB?.n.id === k ? AB.n : lista().find(n => n.id === k), el = k => v.querySelector(`.npd:not(.va)[data-n="${CSS.escape(k)}"]`);
  const guardar = l => act(() => up(id, {nts:l.length ? l : undefined})), cambia = (k, p) => guardar(lista().map(n => n.id === k ? sinVacios({...n, ...p}) : n)), sinVacios = n => { for (const k in n) if (n[k] === undefined) delete n[k]; return n; };
  const deHoja = p => { const l = lista(); if (l !== de){ de = l; ind = new Map(); for (const n of l) ind.has(n.p) ? ind.get(n.p).push(n) : ind.set(n.p, [n]); } return ind.get(p) || []; };
  const ladoDe = W => lim(W * .2, 126, 290), lado = h => ladoDe(h.clientWidth);
  /* la nota y su frase se reconocen por el lugar: así siguen juntas aunque lo resaltado cambie de color, se parta o crezca */
  let pn = null, ps = null, FR = null, NO = null; const toca = (s, p, x, y) => s.p === p && s.r.some(r => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]), fraseEn = (p, x, y) => (S.get(id)?.sub || []).findLast(s => toca(s, p, x, y));
  const fraseDe = n => n.a ? fraseEn(...n.a) : n.m ? (S.get(id)?.sub || []).find(s => s.p === n.p && Math.abs(s.r[0][1] - .012 - n.y) < .002) : undefined;
  const pares = () => { const l = lista(), s = S.get(id)?.sub; if (l !== pn || s !== ps){ pn = l; ps = s; FR = new Map(); NO = new Map(); for (const n of l){ const f = fraseDe(n); if (f){ FR.set(n.id, f); if (!NO.has(f.id)) NO.set(f.id, n.id); } } } return NO; }, suya = s => s && pares().get(s.id);
  /* el hilo entre las dos: se ve solo mientras se mira o se toca una. Sale de la punta de renglón más cercana a la nota */
  let HEB = null, SOB = null, FIJA = null; function hebra(){
    const k = A?.va ? A.id : SOB || AB?.n.id || FIJA, n = k && una(k); pares(); const f = n && (AB?.n.id === k ? fraseDe(n) : FR.get(k)), e = f && el(k), h = f && HOJAS[f.p - 1]; if (!e || !h){ HEB?.remove(); HEB = null; return; }
    const H = h.getBoundingClientRect(), r = e.getBoundingClientRect(), L = r.left - H.left, T_ = r.top - H.top, cx = L + r.width / 2, cy = T_ + r.height / 2, [x, y] = f.r.flatMap(([a, b, w, z]) => [[a * H.width, (b + z / 2) * H.height], [(a + w) * H.width, (b + z / 2) * H.height]]).reduce((m, q) => Math.hypot(q[0] - cx, q[1] - cy) < Math.hypot(m[0] - cx, m[1] - cy) ? q : m), m = Math.min(10, r.width / 3), X = lim(x, L + m, L + r.width - m), Y = lim(y, T_ + m, T_ + r.height - m), c = Math.min(46, Math.hypot(X - x, Y - y) * .16), nueva = HEB?.dataset.n !== k || HEB.parentNode !== h;
    if (nueva){ HEB?.remove(); HEB = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); HEB.classList.add('hebra'); HEB.dataset.n = k; HEB.setAttribute('aria-hidden', 'true'); HEB.innerHTML = '<path pathLength="1"/><path pathLength="1"/><circle r="3.4"/>'; h.append(HEB); }
    const d = `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + X) / 2).toFixed(1)} ${((y + Y) / 2 + c).toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)}`, [s, p, o] = HEB.children; s.setAttribute('d', d); p.setAttribute('d', d); o.setAttribute('cx', x); o.setAttribute('cy', y);
    if (nueva && !QUIETO.matches && !A?.va) for (const q of [s, p]) q.animate([{strokeDasharray:'0 1'}, {strokeDasharray:'1 0'}], {duration:190, easing:'ease-out'});
  }
  const sobre = k => { if (k !== SOB){ SOB = k; hebra(); } };
  if (!matchMedia('(hover:none)').matches){ let ult = null; v.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (!ult) requestAnimationFrame(() => { const {t, x, y, b} = ult; ult = null; if (b || !v.isConnected) return; const q = t.closest?.('.npd'); if (q) return sobre(q.dataset.n); const h = t.closest?.('.hojita'); if (!h || !pares().size) return sobre(null); const r = h.getBoundingClientRect(); sobre(suya(fraseEn(+h.dataset.p, (x - r.left) / r.width, (y - r.top) / r.height)) || null); }); ult = {t:e.target, x:e.clientX, y:e.clientY, b:e.buttons}; }); v.addEventListener('pointerleave', () => sobre(null)); }
  let tecla = false; /* con el teclado también: al pasar de una nota a otra */ v.addEventListener('keydown', e => { tecla = e.key === 'Tab'; }, true); v.addEventListener('focusin', e => { const q = e.target.closest('.npd'); if (q && !AB && tecla) sobre(q.dataset.n); }); v.addEventListener('focusout', e => { if (e.target.closest('.npd')) sobre(null); });
  /* ancho y alto de la hoja, y lo que queda libre a su costado: se mide una vez por hoja, no por nota */
  const mide = h => ({W:h.clientWidth, H:h.clientHeight, a:v.getBoundingClientRect().left + v.clientWidth - h.getBoundingClientRect().right - 16});
  /* la que va al margen de una frase, si al costado no hay lugar, se ve doblada para no tapar la lectura */
  const doblada = (n, {a}) => AB?.n.id !== n.id && (VER ? !ABIERTAS.has(n.id) && (!!n.d || !!n.m && a < 60) : !!n.d || !!n.m && a < 60);
  function lugar(e, n, {W, H, a} = mide(e.parentNode)){
    const chica = e.classList.contains('dob'), L = chica ? 34 : AB?.n.id === n.id ? Math.max(ladoDe(W), NPD) : ladoDe(W), M = chica ? 34 : L / NPD * (+e.dataset.h || NPD);
    e.style.setProperty('--z', L / NPD); e.style.width = L + 'px'; e.style.height = M + 'px'; e.style.left = lim(n.x * W, -7, W - L + Math.max(7, chica ? 0 : Math.min(L * .62, a))) + 'px'; e.style.top = lim(n.y * H, 2, Math.max(2, H - M - 4)) + 'px';
  }
  const vestir = (e, t) => { const f = altoNota(t), x = e.querySelector('.tx'); e.dataset.h = f.h; e.firstChild.style.height = f.h + 'px'; x.style.fontSize = f.fs + 'px'; x.style.lineHeight = f.lh + 'px'; return f; };
  function hacer(n, M){
    const dob = doblada(n, M), e = mk('npd' + (dob ? ' dob' : '')); e.dataset.n = n.id; e.style.setProperty('--c', NOTA[n.c]); e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', `${tr('Nota')}: ${n.t || tr('vacía')}`); e.title = dob ? n.t.slice(0, 120) : '';
    if (dob) e.append(mk('doblez')); else { e.append(mk('nota', '<div class="tx"></div>')); e.querySelector('.tx').textContent = n.t; vestir(e, n.t); const b = mk('plega', '', 'i'); b.title = tr('Doblar la nota'); e.firstChild.append(b); }
    /* con el dedo, deslizar mueve la hoja; la nota se levanta si se la mantiene apretada */
    e.addEventListener('touchmove', x => { if (A?.va) x.preventDefault(); }, {passive:false}); e.addEventListener('touchend', x => { if (x.cancelable && !x.target.closest('textarea')) x.preventDefault(); }, {passive:false}); e.addEventListener('contextmenu', x => { if (!x.target.closest('textarea')) x.preventDefault(); }); return e;
  }
  function dibujar(h){ const fijas = new Set(); h.querySelectorAll('.npd:not(.va)').forEach(x => x.classList.contains('abre') || x.classList.contains('lleva') ? fijas.add(x.dataset.n) : x.remove()); if (!VISTAS.has(h)) return; const q = deHoja(+h.dataset.p), M = q.length && mide(h), l = [];
    for (const n of q) if (!fijas.has(n.id)) l.push([hacer(n, M), n]); h.append(...l.map(x => x[0])); for (const [e, n] of l) lugar(e, n, M); }
  function pintar(){ const f = document.activeElement?.closest?.('.npd')?.dataset.n; for (const h of VISTAS) dibujar(h); if (f && !AB) el(f)?.focus({preventScroll:true}); hebra(); }
  const medidas = new ResizeObserver(l => { for (const {target:h} of l){ const q = [...h.querySelectorAll('.npd:not(.va,.lleva)')].map(e => [e, una(e.dataset.n)]).filter(x => x[1]), M = q.length && mide(h); if (q.some(([e, n]) => e.classList.contains('dob') !== doblada(n, M))) dibujar(h); else for (const [e, n] of q) lugar(e, n, M); } if (AB) ubicar(); else if (HEB) hebra(); });
  const io = new IntersectionObserver(l => { for (const {target:h, isIntersecting:si} of l) if (si){ VISTAS.add(h); dibujar(h); medidas.observe(h); } else { VISTAS.delete(h); medidas.unobserve(h); dibujar(h); } }, {root:v, rootMargin:'500px'}); for (const h of HOJAS) io.observe(h);

  /* ---------- escribir ---------- */
  /* lo escrito pasa al corcho; lo que llegó de otro equipo mientras tanto se respeta */
  function asentar(){ if (!AB) return false; const {n, era} = AB, t = AB.ta.value.trim(), l = lista(), q = l.find(x => x.id === n.id), s = sinVacios({...q, d:undefined, m:undefined, ...n, t}); if (!t) return false; if (era && ['t', 'c', 'd', 'm', 'x', 'y', 'p'].every(k => (era[k] || 0) === (s[k] || 0))) return false; guardar(q ? l.map(x => x === q ? s : x) : [...l, s]); AB.era = s; return true; }
  function cerrar(foco){
    if (!AB) return; const {n, era, ta, barra, e} = AB, t = ta.value.trim(); asentar(); AB = null; barra.remove(); e.remove(); pintar(); if (era && !t) sacar(n.id); else if (foco) (el(n.id) || v).focus({preventScroll:true});
  }
  const sacar = k => { const l = lista(); if (!l.some(n => n.id === k)) return; guardar(l.filter(n => n.id !== k)); suena('despega'); pintar(); v.focus({preventScroll:true}); say(tr('Nota quitada'), tr('Deshacer'), () => { undo(); pintar(); }); };
  function abrir(k, nueva, escribe = true){
    if (AB?.n.id === k){ AB.ta.focus({preventScroll:true}); return; } cerrar(); const era = nueva ? null : lista().find(n => n.id === k); if (!nueva && !era) return; if (VER){ if (ABIERTAS.has(k)) ABIERTAS.delete(k); else ABIERTAS.add(k); suena('papel'); return pintar(); }
    const n = {...(nueva || era)}, h = HOJAS[n.p - 1]; if (!h) return; const MD = mide(h), estaba = nueva ? false : doblada(n, MD); delete n.d; VISTAS.add(h); el(k)?.remove(); AB = {n, era, ta:null, barra:null, e:null};
    const e = hacer(n, MD), tx = e.querySelector('.tx'), ta = mk('', '', 'textarea'), barra = mk('fmt wood nbar'); e.removeAttribute('role'); e.tabIndex = -1; e.classList.add('abre'); tx.textContent = ''; tx.append(ta); h.append(e, barra); ta.value = n.t; ta.maxLength = 300; ta.setAttribute('aria-label', tr('Texto de la nota')); ta.placeholder = tr('Escribí…'); Object.assign(AB, {ta, barra, e}); const M = AB;
    const bt = (t, tip, f, cl = '') => { const b = mk(cl, t, 'button'); b.title = tip; b.setAttribute('aria-label', tip); b.onclick = f; barra.append(b); return b; };
    for (const c in NOTA){ const b = bt(`<i class="mca" style="--m:${NOTA[c]}"></i>`, tr`Color ${tr(c)}`, () => { n.c = c; store('notapdf', c); e.style.setProperty('--c', NOTA[c]); barra.querySelectorAll('.on').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-pressed'); }); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); suena('pega'); }, n.c === c ? 'on' : ''); if (n.c === c) b.setAttribute('aria-pressed', 'true'); }
    barra.append(mk('sepa', '', 'i')); bt(tr('Doblar'), tr('Doblar la nota'), () => doblar(k), 'tx_'); bt(tr('Al corcho'), tr('Despegarla y llevarla al corcho'), () => despegar(k), 'tx_'); bt(tr('Quitar'), tr('Quitar la nota'), () => { ta.value = ''; cerrar(); }, 'tx_');
    let bien = n.t; ta.oninput = () => { if (!altoNota(ta.value).ok && ta.value.length > bien.length){ const s = ta.selectionStart - (ta.value.length - bien.length); ta.value = bien; ta.setSelectionRange(s, s); } bien = ta.value; vestir(e, bien); ubicar(); }; ta.onkeydown = x => { x.stopPropagation(); if (x.key === 'Escape'){ x.preventDefault(); cerrar(true); } };
    vestir(e, n.t); ubicar(); if (escribe){ ta.focus({preventScroll:true}); ta.setSelectionRange(9e3, 9e3); } asomar();
    if (nueva){ suena('pega'); if (!QUIETO.matches) e.animate([{translate:'5px -16px', rotate:'-5deg', scale:1.07, opacity:.3}, {translate:'0 1px', rotate:'.6deg', scale:.99, opacity:1, offset:.7}, {translate:'0 0', rotate:'0deg', scale:1}], {duration:230, easing:'ease-out'}); } else if (estaba) desplegar(M.e);
  }
  const desplegar = e => { suena('papel'); if (!QUIETO.matches) e.firstChild.animate([{scale:'.9 .2', opacity:.5}, {scale:'1 1.04', opacity:1, offset:.75}, {scale:'1 1'}], {duration:200, easing:'ease-out'}); };
  function ubicar(){ const {e, n, barra} = AB, h = e.parentNode; lugar(e, n); const r = h.getBoundingClientRect(), V = v.getBoundingClientRect(), izq = Math.max(V.left + 6 - r.left, -60), der = Math.min(h.clientWidth + 60, V.left + v.clientWidth - r.left - 6); barra.style.maxWidth = der - izq + 'px'; barra.style.left = lim(e.offsetLeft + e.offsetWidth / 2 - barra.offsetWidth / 2, izq, der - barra.offsetWidth) + 'px'; const y = e.offsetTop - barra.offsetHeight - 9; barra.style.top = (y > -12 && r.top + y > V.top + 62 ? y : e.offsetTop + e.offsetHeight + 11) + 'px'; hebra(); }
  /* que la nota abierta quede a la vista, también cuando sale el teclado del teléfono */
  const pantalla = window.visualViewport; function asomar(){ if (!AB) return; const V = v.getBoundingClientRect(), a = AB.e.getBoundingClientRect(), b = AB.barra.getBoundingClientRect(), t = Math.min(a.top, b.top), f = Math.max(a.bottom, b.bottom), suelo = Math.min(V.bottom, pantalla ? pantalla.offsetTop + pantalla.height : innerHeight) - 8, techo = V.top + 62; if (f > suelo) v.scrollTop += Math.min(f - suelo, Math.max(0, t - techo)) || (a.bottom > suelo ? a.bottom - suelo : 0); else if (t < techo) v.scrollTop -= techo - t; }

  /* ---------- doblar, despegar, mover ---------- */
  /* en Windows, al terminar una animación que se achica, a veces queda en la pantalla un trozo de un cuadro viejo: un velo que no se ve, puesto y sacado encima, obliga a dibujar esa zona de nuevo */
  const repasar = (x, y, w, h) => { if (!v.isConnected) return; const e = mk('repaso'); e.setAttribute('aria-hidden', 'true'); Object.assign(e.style, {left:x + 'px', top:y + 'px', width:w + 'px', height:h + 'px'}); v.append(e); setTimeout(() => e.remove(), 120); };
  function doblar(k){
    if (VER){ ABIERTAS.delete(k); suena('papel'); return pintar(); } const abierta = AB?.n.id === k; if (abierta){ if (!AB.ta.value.trim()) return cerrar(); AB.n.d = 1; } const e = el(k), h = e?.parentNode; if (e && !QUIETO.matches){ const g = e.cloneNode(true); g.classList.add('va'); g.classList.remove('abre'); g.removeAttribute('tabindex'); g.setAttribute('aria-hidden', 'true'); const x = g.querySelector('textarea'), z = e.getBoundingClientRect(); if (x) x.parentNode.textContent = AB.ta.value; h.append(g); g.animate([{scale:'1 1', opacity:1}, {scale:'.9 .45', opacity:1, offset:.55}, {scale:'.3 .2', opacity:.2}], {duration:190, easing:'ease-in'}).finished.catch(() => {}).then(() => { g.remove(); repasar(z.left - 40, z.top - 40, z.width + 80, z.height + 80); }); }
    if (abierta) cerrar(); else { cerrar(); cambia(k, {d:1}); pintar(); } suena('papel'); el(k)?.focus({preventScroll:true});
  }
  function despegar(k){
    const t = AB?.n.id === k ? AB.ta.value.trim() : una(k)?.t; if (!t) return cerrar(); const e0 = el(k), r = e0.getBoundingClientRect(), g = e0.cloneNode(true), x = g.querySelector('textarea'); if (x) x.parentNode.textContent = t; const n = {...una(k), t}, o = S.get(id), alto = altoNota(t).h; if (AB){ AB.barra.remove(); AB.e.remove(); AB = null; }
    /* varias despegadas seguidas quedan en escalera, no una encima de la otra */
    let X = rnd(o.x + o.w + 40), Y = rnd(o.y + 30); while (all('n').some(q => !q.del && Math.abs(q.x - X) < 14 && Math.abs(q.y - Y) < 14)){ X += 26; Y += 30; }
    act(() => { up(id, {nts:lista().some(q => q.id === k) ? sinVacia(lista().filter(q => q.id !== k)) : o.nts}); put({id:uid('n'), k:'n', text:t, color:n.c, x:X, y:Y, ...(alto > NPD && {w:NPD, h:alto}), z:++topZ, created:now()}); }); suena('despega'); pintar(); v.focus({preventScroll:true});
    if (!QUIETO.matches){ g.className = 'npd va suelta'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px'; v.append(g); g.animate([{translate:'0 0', rotate:'0deg', scale:1}, {translate:'4px -14px', rotate:'-5deg', scale:1.06, offset:.35}, {translate:'60px -130px', rotate:'9deg', scale:.8, opacity:0}], {duration:420, easing:'ease-in'}).finished.catch(() => {}).then(() => { g.remove(); repasar(r.left - 60, r.top - 190, r.width + 190, r.height + 260); }); }
    say(tr('La nota quedó en el corcho, al lado del documento'), tr('Deshacer'), () => { undo(); pintar(); });
  }
  const sinVacia = l => l.length ? l : undefined;
  const hojaEn = y => { let m = null, d = 1e9; for (const h of VISTAS){ const r = h.getBoundingClientRect(), q = Math.max(r.top - y, y - r.bottom, 0); if (q < d){ d = q; m = h; } } return m; };
  function llevar(){ if (!A?.va) return; const r = A.q.parentNode.getBoundingClientRect(); A.q.style.left = A.cx - A.dx - r.left + 'px'; A.q.style.top = A.cy - A.dy - r.top + 'px'; if (AB?.n.id === A.id) AB.barra.style.visibility = 'hidden'; hebra(); }
  function levantar(){ if (!A || A.va) return; A.va = 1; A.q.classList.add('lleva'); if (A.dedo) navigator.vibrate?.(8); llevar(); const V = v.getBoundingClientRect(), anda = () => { if (!A?.va || !v.isConnected) return; const k = A.cy < V.top + 78 ? A.cy - V.top - 78 : A.cy > V.bottom - 50 ? A.cy - V.bottom + 50 : 0; if (k){ v.scrollTop += lim(k * .25, -16, 16); llevar(); } requestAnimationFrame(anda); }; requestAnimationFrame(anda); }
  function soltar(vale){
    const a = A; A = null; if (!a) return; clearTimeout(a.esp); a.q.classList.remove('lleva'); if (AB) AB.barra.style.visibility = ''; if (!a.va) return vale && (a.punta ? doblar(a.id) : abrir(a.id, null, !(a.dedo && a.q.classList.contains('dob'))));
    if (vale){ const h = hojaEn(a.cy) || a.q.parentNode, r = h.getBoundingClientRect(), p = {p:+h.dataset.p, x:f4(lim((a.cx - a.dx - r.left) / r.width, -.05, 1)), y:f4(lim((a.cy - a.dy - r.top) / r.height, 0, 1)), m:undefined}; suena('pega'); if (AB?.n.id === a.id){ Object.assign(AB.n, p); delete AB.n.m; h.append(a.q, AB.barra); return ubicar(); } a.q.remove(); cambia(a.id, p); }
    if (AB?.n.id === a.id) return ubicar(); pintar(); if (a.raton) sobre(a.id); /* el mouse sigue encima: el hilo no se va hasta que se aparta */
  }
  v.addEventListener('pointerdown', e => {
    if (A){ soltar(false); return; } const q = e.target.closest('.npd,.nbar'); if (!q) { if (AB && !e.target.closest('.mandos')){ cerrar(); if (e.target === v) e.stopPropagation(); } return; } e.stopPropagation(); if (q.classList.contains('nbar')) return e.preventDefault(); if (e.button || e.target.closest('textarea') || q.classList.contains('va')) return; const r = q.getBoundingClientRect(), dedo = e.pointerType === 'touch'; if (!dedo) e.preventDefault(); if (VER) return A = null, abrir(q.dataset.n);
    if (AB && AB.n.id !== q.dataset.n) cerrar(); const s = el(q.dataset.n); if (!s) return; A = {q:s, id:q.dataset.n, punta:!q.matches('.dob,.abre') && r.right - e.clientX + r.bottom - e.clientY < (dedo ? 46 : 30), pid:e.pointerId, dedo, raton:e.pointerType === 'mouse', dx:e.clientX - r.left, dy:e.clientY - r.top, x:e.clientX, y:e.clientY, cx:e.clientX, cy:e.clientY}; if (dedo) A.esp = setTimeout(levantar, 220); else try{ v.setPointerCapture(e.pointerId); }catch(_){}
  }, true);
  v.addEventListener('pointermove', e => { if (!A || e.pointerId !== A.pid) return; A.cx = e.clientX; A.cy = e.clientY; if (!A.va){ if (Math.hypot(e.clientX - A.x, e.clientY - A.y) < (A.dedo ? 9 : 5)) return; if (A.dedo){ clearTimeout(A.esp); return A = null; } levantar(); } llevar(); });
  v.addEventListener('pointerup', e => { if (A && e.pointerId === A.pid){ e.stopPropagation(); soltar(true); } }, true); v.addEventListener('pointercancel', e => { if (A && e.pointerId === A.pid) soltar(false); });
  v.addEventListener('mousedown', e => { if (e.target.closest('.npd,.nbar') && !e.target.closest('textarea')){ e.preventDefault(); e.stopPropagation(); } }, true); /* tocar la barra o el borde no le saca el foco a lo que se escribe */
  /* con el teclado: Enter la abre, las flechas la corren, Supr la quita */
  v.addEventListener('keydown', e => {
    const q = e.target.closest?.('.npd'), k = q?.dataset.n; if (!q || e.target !== q || e.ctrlKey || e.metaKey || e.altKey) return; const D = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key];
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); e.stopPropagation(); if (!e.repeat) abrir(k); } else if (VER) return; else if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); e.stopPropagation(); sacar(k); }
    else if (D){ e.preventDefault(); e.stopPropagation(); const n = MOV?.id === k ? MOV : una(k), h = q.parentNode, s = e.shiftKey ? 40 : 8; MOV = {...n, x:f4(lim((q.offsetLeft + D[0] * s) / h.clientWidth, -.05, 1)), y:f4(lim((q.offsetTop + D[1] * s) / h.clientHeight, 0, 1))}; lugar(q, MOV); }
  }, true);
  const asienta = () => { if (!MOV) return; const m = MOV; MOV = null; cambia(m.id, {x:m.x, y:m.y, m:undefined}); pintar(); }; v.addEventListener('keyup', e => e.key.startsWith('Arrow') && asienta()); v.addEventListener('focusout', () => MOV && asienta());

  function nueva(){
    if (VER || lista().length >= NPD_TOPE) return; cerrar(); const V = v.getBoundingClientRect(), cy = V.top + v.clientHeight * .42, h = hojaEn(cy) || HOJAS[0], r = h.getBoundingClientRect(), L = Math.max(lado(h), NPD); let y = Math.max(cy - L / 2, r.top + 4);
    for (const q of [...h.querySelectorAll('.npd:not(.dob)')].map(q => q.getBoundingClientRect()).sort((a, b) => a.top - b.top)) if (q.right > r.right - L && q.bottom > y - 50 && q.top < y + L) y = q.bottom + 62; if (y + L > Math.min(r.bottom, V.bottom)) y = Math.max(r.top + 4, cy - L / 2);
    const n = {id:uid('n'), p:+h.dataset.p, x:f4((Math.min(r.right, V.left + v.clientWidth) - r.left - L - 14) / r.width), y:f4((y - r.top) / r.height), t:'', c:vigente(NOTA, store('notapdf'), 'amarilla')}; abrir(n.id, n);
  }
  /* al lado de una frase: en el margen, a su altura, debajo de las que ya estén ahí, y del color con que está resaltada, también si es uno de los de antes */
  function junto(p, r, c){ if (lista().length >= NPD_TOPE) return; cerrar(); const h = HOJAS[p - 1], H = h.clientHeight; let y = Math.max(0, r[1] - .012) * H; for (const q of [...h.querySelectorAll('.npd')].sort((a, b) => a.offsetTop - b.offsetTop)) if (q.offsetLeft + q.offsetWidth > h.clientWidth - 20 && q.offsetTop < y + 30 && q.offsetTop + q.offsetHeight > y) y = q.offsetTop + q.offsetHeight + 6; const n = {id:uid('n'), p, x:.995, y:f4(lim(y / H, 0, .97)), t:'', c:has(NOTA, c === 'amarillo' ? 'amarilla' : c, vigente(NOTA, store('notapdf'), 'amarilla')), m:1, a:[p, f4(r[0] + r[2] / 2), f4(r[1] + r[3] / 2)]}; abrir(n.id, n); }
  /* del buscador a la nota */
  function ir(k){ const n = una(k), h = HOJAS[n?.p - 1]; if (!h) return; v.scrollTop = h.offsetTop + n.y * h.offsetHeight - Math.min(190, v.clientHeight * .3); VISTAS.add(h); dibujar(h); const e = el(k); if (!e) return; e.focus({preventScroll:true}); e.classList.add('llego'); }

  const oculta = () => { if (document.visibilityState === 'hidden') asentar(); }, vv = () => asomar(); document.addEventListener('visibilitychange', oculta); pantalla?.addEventListener('resize', vv);
  const q = v.remove; v.remove = () => { if (v.isConnected){ cerrar(); MOV && asienta(); io.disconnect(); medidas.disconnect(); document.removeEventListener('visibilitychange', oculta); pantalla?.removeEventListener('resize', vv); } q.call(v); }; const atras = v.cerrar; v.cerrar = () => AB ? cerrar(true) : atras();
  return {nueva, junto, de:suya, mostrar:s => { FIJA = suya(s) || null; hebra(); }, abrir, doblar, despegar, pintar, cerrar, ir, get abierta(){ return !!AB; }};
}
