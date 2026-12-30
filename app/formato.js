/* Escribir con marcas: negrita, cursiva, subrayado, resaltador con comentario y enlaces. Van aparte del texto, como rangos
   {a, b, t:'n'|'i'|'s'|'r'|'l', c:color, v:comentario, u:dirección}, y nunca cambian el ancho de las letras: lo que entra, sigue entrando. */
'use strict';
let FMT = null, GLO = null, apretado = false;
const marcaDe = d => d.back ? 'mb' : 'mt';
/* las marcas acompañan al texto cuando se escribe o se borra; car: dónde quedó el cursor */
function correr(l, de, a, car = a.length){
  if (!l?.length || de === a) return l || []; const m = Math.min(de.length, a.length), d = a.length - de.length; let s = 0, p = 0; const topeS = Math.min(m, Math.max(0, a.length - car)); while (s < topeS && de[de.length - 1 - s] === a[a.length - 1 - s]) s++; while (p < m - s && de[p] === a[p]) p++;
  const fin = de.length - s; return l.map(x => ({...x, a:x.a >= fin ? x.a + d : x.a > p ? fin + d : x.a, b:x.b <= p ? x.b : x.b >= fin ? x.b + d : p})).filter(x => x.b > x.a);
}
/* saca de un tramo las marcas de un tipo; lo que sobresale a los costados queda */
const sinTipo = (l, t, a, b) => l.flatMap(x => x.t !== t || x.b <= a || x.a >= b ? [x] : [x.a < a && {...x, b:a}, x.b > b && {...x, a:b}].filter(Boolean));
function marcar(l, t, a, b, c){
  const mio = l.filter(x => x.t === t && x.b > a && x.a < b), cubre = [...Array(b - a).keys()].every(i => mio.some(x => x.a <= a + i && x.b > a + i)), quita = cubre && mio.every(x => t !== 'r' || x.c === c), v = mio.find(x => x.v)?.v;
  /* cambiarle el color a algo comentado conserva el comentario */
  if (!quita && t === 'r' && mio.length === 1 && mio[0].a <= a && mio[0].b >= b && v) return l.map(x => x === mio[0] ? {...x, c} : x);
  const r = sinTipo(l, t, a, b); if (!quita) r.push({a, b, t, ...(t === 'r' && {c, ...(v && {v})})}); r.sort((x, y) => x.a - y.a);
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].t === r[j].t && r[i].c === r[j].c && (r[i].v || '') === (r[j].v || '') && r[i].b === r[j].a){ r[i] = {...r[i], b:r[j].b}; r.splice(j--, 1); }
  return r;
}

/* la capa: el mismo texto, con sus marcas, justo debajo del que se está escribiendo */
function abrirCapa(){ const d = ED, o = S.get(d.id); d.mar = o[marcaDe(d)] || []; d.capa = mk((d.k === 'n' ? '' : 'tx ') + 'capa'); d.capa.setAttribute('aria-hidden', 'true'); d.ta.before(d.capa); pintarCapa(); }
function pintarCapa(){ const {capa, ta, mar} = ED; capa.innerHTML = rico(ta.value, mar) + '\n'; ta.classList.toggle('conm', mar.length > 0); capa.classList.toggle('ver', mar.length > 0); }
function guardarMarcas(l){ ED.mar = l; soon({[marcaDe(ED)]:l}); pintarCapa(); barraFmt(); }
function eleccion(palabra){ const {ta} = ED, t = ta.value; let a = ta.selectionStart, b = ta.selectionEnd; if (a === b && palabra){ while (a && /[\p{L}\p{N}]/u.test(t[a - 1])) a--; while (b < t.length && /[\p{L}\p{N}]/u.test(t[b])) b++; } while (a < b && /\s/.test(t[a])) a++; while (b > a && /\s/.test(t[b - 1])) b--; return [a, b]; }
function formato(t, c){ if (!ED?.ta) return; let [a, b] = eleccion(t !== 'r'); if (a === b && t === 'r'){ const m = enCursor(); if (!m) return; [a, b] = [m.a, m.b]; } if (a === b) return; if (c) store('resalta', c); guardarMarcas(marcar(ED.mar, t, a, b, c)); }
const enCursor = () => { const {selectionStart:a, selectionEnd:b} = ED.ta; return ED.mar.find(x => x.t === 'r' && (a === b ? x.a <= a && x.b >= a : x.a < b && x.b > a)); };
 const enlaceEn = () => { const {selectionStart:a, selectionEnd:b} = ED.ta; return ED.mar.find(x => x.t === 'l' && (a === b ? x.a <= a && x.b >= a : x.a < b && x.b > a)); };

/* barrita: aparece al elegir texto, o al tocar algo ya resaltado */
function barraFmt(toque){
  const ta = ED?.ta; if (!ta || esSobre(S.get(ED.id)) || document.activeElement !== ta && !FMT?.contains(document.activeElement)){ FMT?.remove(); FMT = null; return; }
  if (FMT?.querySelector('input')) return ubicarFmt(); const [a, b] = eleccion(), m = enCursor(), en = enlaceEn(); if (a === b && !((m || en) && (toque || FMT?.dataset.m))){ FMT?.remove(); FMT = null; return; } if (apretado && !FMT) return;
  const nueva = mk('fmt wood'); nueva.id = 'fmt'; if (a === b) nueva.dataset.m = 1; const bt = (h, tip, f, on) => { const x = mk(on ? 'on' : '', h, 'button'); x.title = tip; x.setAttribute('aria-label', tip); x.onclick = f; nueva.append(x); }, todo = t => ED.mar.some(x => x.t === t && x.a <= a && x.b >= b);
  if (a < b){ bt('<b>B</b>', tr('Negrita (Ctrl B)'), () => formato('n'), todo('n')); bt('<i class="cu_">I</i>', tr('Cursiva (Ctrl I)'), () => formato('i'), todo('i')); bt('<u>U</u>', tr('Subrayado (Ctrl U)'), () => formato('s'), todo('s')); nueva.append(mk('sepa', '', 'i')); }
  if (a < b || en) bt('<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 6 .3l3-3a4 4 0 0 0-5.700-5.700l-1.300 1.300"/><path d="M14 10a4 4 0 0 0-6-.3l-3 3a4 4 0 0 0 5.700 5.700l1.300-1.300"/></svg>', en ? tr('Cambiar el enlace (Ctrl K)') : tr('Enlace a una página (Ctrl K)'), enlazar, !!en);
  if (a < b || m) for (const c in RESALTA) bt(`<i class="mca" style="--m:${RESALTA[c]}"></i>`, m?.c === c && (a === b || todo('r')) ? tr('Quitar el resaltado') : tr`Resaltar: ${tr(c)}`, () => formato('r', c), m?.c === c);
  if (a < b || m) nueva.append(mk('sepa', '', 'i')), bt('<svg viewBox="0 0 24 24"><path d="M4 5h16v11H11l-4.500 4v-4H4z"/><path d="M8 9h8M8 12h5"/></svg>', m?.v ? tr('Cambiar el comentario') : tr('Resaltar y comentar'), comentar, !!m?.v); if (m?.v) nueva.append(mk('dice', esc(m.v))); if (en && a === b){ const x = mk('', tr('Abrir'), 'button'); x.className = 'tx_'; x.onclick = () => abrirEnlace(en.u); nueva.append(x); }
  nueva.onpointerdown = e => { if (!e.target.closest('input')) e.preventDefault(); }; if (FMT){ nueva.style.animation = 'none'; FMT.replaceWith(nueva); } else document.body.append(nueva); FMT = nueva; ubicarFmt();
}
function comentar(){
  let [a, b] = eleccion(), m = enCursor(); const {ta} = ED, sel = [ta.selectionStart, ta.selectionEnd]; if (!m && a === b) return; FMT.innerHTML = ''; const n = mk('', '', 'input'); n.maxLength = 200; n.placeholder = tr('Tu comentario'); n.value = m?.v || ''; n.setAttribute('aria-label', tr('Comentario')); const y = mk('si', tr('Listo'), 'button'); FMT.append(n, y); ubicarFmt(); n.focus({preventScroll:true}); let ya = false;
  const fin = ok => { if (ya || !ED) return; ya = true; const v = n.value.trim(); FMT?.remove(); FMT = null; ta.focus({preventScroll:true}); ta.setSelectionRange(...sel); if (!ok) return barraFmt(1); let l = ED.mar; if (!m){ if (!v) return; const c = store('resalta') in RESALTA ? store('resalta') : 'amarillo'; l = sinTipo(l, 'r', a, b); m = {a, b, t:'r', c}; l = [...l, m]; } guardarMarcas(l.map(x => { if (x !== m) return x; const {v:_, ...r} = x; return v ? {...r, v} : r; })); };
  y.onclick = () => fin(true); n.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape'){ e.preventDefault(); fin(e.key === 'Enter'); } }; n.onblur = () => setTimeout(() => { if (!ya && FMT && !FMT.contains(document.activeElement)) fin(true); });
}
/* un enlace con nombre: la frase que se lee y la dirección adonde va. Sin nada elegido, la frase se escribe ahí mismo */
function enlazar(){
  if (!ED?.ta) return; const {ta} = ED, en = enlaceEn(), car = ta.selectionStart; let [a, b] = en ? [en.a, en.b] : eleccion(); if (ta.value.slice(a, b).includes('\n')) return say(tr('El enlace va en un solo renglón')); const antes = ta.value.slice(a, b), suelta = !en && direccion(antes) && enlaces(antes)[0]?.u;
  if (!FMT){ FMT = mk('fmt wood'); FMT.id = 'fmt'; FMT.onpointerdown = e => { if (!e.target.closest('input')) e.preventDefault(); }; document.body.append(FMT); } FMT.innerHTML = ''; FMT.classList.add('enl');
  const f = mk('', '', 'input'), u = mk('', '', 'input'), y = mk('si', tr('Listo'), 'button'); f.maxLength = 120; f.placeholder = tr('Frase'); f.value = antes; f.setAttribute('aria-label', tr('La frase que se lee')); u.type = 'url'; u.placeholder = tr('Dirección: www…'); u.value = en?.u || suelta || ''; u.maxLength = 2000; u.autocapitalize = 'off'; u.spellcheck = false; u.setAttribute('aria-label', tr('La dirección de la página')); FMT.append(f, u);
  let ya = false; const fin = ok => {
    if (ya) return; if (!ED?.ta || ED.ta !== ta){ ya = true; FMT?.remove(); FMT = null; return; } const v = f.value.trim().replace(/\s+/g, ' '), d = direccion(u.value);
    if (ok === true && !d){ u.classList.remove('mal'); void u.offsetWidth; u.classList.add('mal'); u.setAttribute('aria-invalid', 'true'); say(u.value.trim() ? tr('Esa dirección no parece de una página') : tr('Falta la dirección de la página')); return u.focus({preventScroll:true}); }
    ya = true; FMT?.remove(); FMT = null; ta.focus({preventScroll:true}); if (!ok) return ta.setSelectionRange(car, car);
    if (ok === 'quitar'){ guardarMarcas(ED.mar.filter(x => x !== en)); return ta.setSelectionRange(b, b); }
    const t = v || antes || new URL(d).hostname.replace(/^www\./, ''); if (t !== antes){ const era = ta.value, sep = !antes && a && /[^\s(«"¿¡]/.test(era[a - 1]) ? ' ' : ''; ta.setRangeText(sep + t, a, b, 'end'); a += sep.length; ta.dispatchEvent(new Event('input', {bubbles:true})); if (ED?.ta !== ta || ta.value.slice(a, a + t.length) !== t) return say(ta.value === era ? tr('No entra en la ficha: probá con una frase más corta') : tr('No pude poner el enlace')); }
    b = a + t.length; guardarMarcas([...sinTipo(ED.mar.filter(x => x !== en && !(x.t === 'l' && x.a < b && x.b > a)), 'l', a, b), {a, b, t:'l', u:d}].sort((x, y) => x.a - y.a)); ta.setSelectionRange(b, b); FMT?.remove(); FMT = null; /* queda listo para seguir escribiendo */
  };
  if (en){ const q = mk('', tr('Quitar'), 'button'); q.className = 'tx_'; q.onclick = () => fin('quitar'); FMT.append(q); } y.onclick = () => fin(true); FMT.append(y); ubicarFmt(); (antes ? u : f).focus({preventScroll:true}); if (antes) u.select();
  for (const i of [f, u]){ i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape'){ e.preventDefault(); fin(false); } if (e.key === 'Enter'){ e.preventDefault(); i === f && !u.value.trim() ? u.focus() : fin(true); } }; i.onblur = () => setTimeout(() => { if (!ya && FMT && !FMT.contains(document.activeElement)) fin(u.value.trim() && direccion(u.value) && (u.value !== (en?.u || suelta || '') || f.value !== antes) ? true : false); }); }
}
function ubicarFmt(){
  if (!FMT || !ED?.ta) return; let [a, b] = eleccion(); const m = enCursor() || enlaceEn(); if (a === b && m) [a, b] = [m.a, m.b]; const w = document.createTreeWalker(ED.capa, 4), r = document.createRange(); let n, i = 0, puesto = false; while ((n = w.nextNode())){ const f = i + n.length; if (!puesto && a < f){ r.setStart(n, a - i); puesto = true; } if (puesto && b <= f){ r.setEnd(n, b - i); break; } i = f; }
  FMT.style.visibility = V.s < .5 ? 'hidden' : ''; const q = r.getBoundingClientRect(), h = FMT.offsetHeight, dedo = matchMedia('(pointer:coarse)').matches, abajo = dedo || q.top - h - 10 < 62; FMT.style.left = Math.max(8, Math.min(q.left + q.width / 2 - FMT.offsetWidth / 2, innerWidth - FMT.offsetWidth - 8)) + 'px'; FMT.style.top = Math.min(abajo ? q.bottom + (dedo ? 26 : 10) : q.top - h - 10, (window.visualViewport?.height || innerHeight) - h - 8) + 'px';
}
document.addEventListener('pointerdown', e => { apretado = true; verGlobo(null); if (FMT && ED?.ta && !FMT.contains(e.target) && e.target !== ED.ta){ FMT.remove(); FMT = null; } }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => { apretado = false; if (ED?.ta) setTimeout(() => barraFmt(e.target === ED?.ta)); }, true);
document.addEventListener('selectionchange', () => { if (ED?.ta && !apretado) barraFmt(); });
document.addEventListener('keydown', e => { if (!ED?.ta || e.target !== ED.ta || esSobre(S.get(ED.id)) || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return; const t = {b:'n', i:'i', u:'s'}[e.key.toLowerCase()]; if (e.key.toLowerCase() === 'k'){ e.preventDefault(); e.stopPropagation(); return enlazar(); } if (t){ e.preventDefault(); e.stopPropagation(); formato(t); } }, true);
/* pegar una dirección sobre una frase elegida la vuelve un enlace */
document.addEventListener('paste', e => { if (!ED?.ta || e.target !== ED.ta) return; const [a, b] = eleccion(), t = (e.clipboardData?.getData('text/plain') || '').trim(), d = a < b && /^(https?:\/\/|www\.)\S+$/i.test(t) && direccion(t); if (!d || /\n/.test(ED.ta.value.slice(a, b)) || direccion(ED.ta.value.slice(a, b)) && enlaces(ED.ta.value.slice(a, b)).length) return; e.preventDefault(); guardarMarcas([...sinTipo(ED.mar, 'l', a, b), {a, b, t:'l', u:d}].sort((x, y) => x.a - y.a)); ED.ta.setSelectionRange(b, b); }, true);
{ const antes = window.onView; window.onView = () => { antes(); ubicarFmt(); }; }

/* el comentario se lee al pasar el mouse por lo resaltado */
function verGlobo(el){ GLO?.remove(); GLO = null; if (!el) return; GLO = mk('', esc(el.dataset.v)); GLO.id = 'globo'; document.body.append(GLO); const r = el.getClientRects()[0], w = GLO.offsetWidth, h = GLO.offsetHeight; GLO.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px'; GLO.style.top = (r.top - h - 9 < 8 ? r.bottom + 9 : r.top - h - 9) + 'px'; }
document.addEventListener('pointerover', e => { const m = !e.buttons && e.target.closest?.('.m[data-v]'); if (m) verGlobo(m); else if (GLO) verGlobo(null); }); document.addEventListener('wheel', () => GLO && verGlobo(null), {passive:true, capture:true});
