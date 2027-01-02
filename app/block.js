/* Block de notas: un librito con renglones para lo que todavía no es una ficha. Cada hoja es un objeto suelto {k:'h', text, ord}.
   Sale de abajo; si se lo arrastra de la tapa queda suelto donde uno quiera. */
'use strict';
const BLOCK = $('#block'), HOJA = $('#hoja'), HOJAS_MAX = 60, bq = s => BLOCK.querySelector(s);
const hojas = () => all('h').sort((a, b) => a.ord - b.ord || a.created - b.created), pagina = () => { const l = hojas(), i = l.findIndex(o => o.id === B1.id); return [l, i < 0 ? Math.max(0, l.length - 1) : i]; };
let B1 = {id:store('hoja') || '', nueva:false, donde:store('block') || {}}; /* nueva: la hoja en blanco del final, que se guarda recién al escribir */
const irHoja = (id, nueva = false) => { B1.id = id; B1.nueva = nueva; store('hoja', id); };
function pintarBlock(){
  if (BLOCK.hidden) return; let [l, i] = pagina(); const n = l.length + (B1.nueva || !l.length ? 1 : 0); if (B1.nueva) i = l.length; const o = l[i], t = o?.text || '', ult = i === n - 1; if (o && o.id !== B1.id) irHoja(o.id);
  if (HOJA.value !== t){ const v = HOJA.value, p = HOJA.selectionStart, fin = v.length - p, a = v.slice(p) && t.startsWith(v.slice(0, p)) ? p : t.endsWith(v.slice(p)) && !t.startsWith(v) ? t.length - fin : Math.min(p, t.length); HOJA.value = t; /* lo que llega de otro equipo no mueve el cursor */ if (document.activeElement === HOJA) HOJA.setSelectionRange(a, a); }
  bq('.cual').textContent = tr`${i + 1} de ${n}`; bq('.ant').disabled = !i; const s = bq('.sig'); s.textContent = ult ? '+' : '›'; s.title = ult ? tr('Hoja nueva') : tr('Hoja siguiente'); s.setAttribute('aria-label', s.title); s.disabled = ult && (!t.trim() || n >= HOJAS_MAX); bq('.arrancar').hidden = n === 1 && !t.trim();
}
/* leyendo un PDF, el block va al lado de las hojas; en una pantalla parada, abajo. LEC es el lector abierto */
let LEC = null; const alCostado = () => innerWidth >= 900 || innerWidth > innerHeight && innerWidth >= 560;
function conLector(v){
  const antes = !BLOCK.hidden; LEC = {v, grande:false, sacar(){ if (LEC?.v !== v) return; LEC = null; v.bt?.classList.remove('on'); BLOCK.classList.remove('lee'); if (BLOCK.hidden) return; if (antes) ubicarBlock(); else abrirBlock(false); }}; if (antes) ubicarBlock(); acomodarLector();
}
/* el lector ocupa lo que el block le deja */
function acomodarLector(){ if (!LEC) return; const v = LEC.v, si = !BLOCK.hidden, r = {left:BLOCK.offsetLeft, top:BLOCK.offsetTop} /* el lugar final, aunque todavía se esté moviendo */, lado = si && alCostado() && !BLOCK.classList.contains('corta') && !blockGrande(); v.style.right = lado ? innerWidth - r.left + 'px' : ''; v.style.bottom = si && !lado && !blockGrande() && !BLOCK.classList.contains('corta') ? innerHeight - r.top + 'px' : ''; v.style.setProperty('--lado', lado ? innerWidth - r.left + 'px' : '0px');  v.hallarLugar?.(); v.classList.toggle('corto', v.clientWidth < 400); v.bt?.classList.toggle('on', si); cabenMandos(v); }
/* la barra del lector entra siempre: primero los botones quedan con su dibujo solo, y si no alcanza se van los que menos se usan */
function cabenMandos(v){ const m = v.querySelector('.mandos'), C = v.classList, sobra = () => m.scrollWidth > m.clientWidth + 1; C.remove('compacto', 'angosto'); for (const k of ['compacto', 'angosto']) if (sobra()) C.add(k); }
/* lo elegido en el PDF queda al final de la hoja, con de dónde salió; si no entra, sigue en una hoja nueva */
function alBlock(t, de){
  const [l, i0] = pagina(), i = B1.nueva ? l.length : i0, o = l[i], cita = `«${t}»\n${de}\n`, x = o ? o.text.replace(/\s+$/, '') : '', junto = x + (x ? '\n\n' : '') + cita; act(() => { if (o && junto.length <= HOJA.maxLength) put({...o, text:junto}); else if (l.length >= HOJAS_MAX) return say(tr('El block no tiene más hojas')); else irHoja(put({id:l.length || S.has('h-1') ? uid('h') : 'h-1', k:'h', text:cita.slice(0, HOJA.maxLength), ord:(l.at(-1)?.ord || 0) + 1, created:now()}).id); });
  pintarBlock(); if (BLOCK.hidden) say(tr('Anotado en el block'), tr('Ver'), () => { abrirBlock(true, false); HOJA.scrollTop = HOJA.scrollHeight; }); else { HOJA.scrollTop = HOJA.scrollHeight; const p = bq('.papel'); p.classList.remove('anota'); void p.offsetWidth; p.classList.add('anota'); }
}
/* en el teléfono se puede agrandar a toda la pantalla; en la app de Android, además, queda vertical mientras está así */
const telefono = () => TACTIL && Math.min(screen.width, screen.height) <= 600, blockGrande = () => !BLOCK.hidden && !!(LEC || B1.donde).grande && telefono();
let parada = false; const pararse = si => { if (si !== parada) window.CELU?.vertical?.(parada = si); };
/* en la web el teclado tapa la página en vez de achicarla: la hoja ocupa lo que queda a la vista. En la app de Android la página ya viene achicada */
const visto = () => { const v = window.visualViewport; return [v?.offsetTop || 0, v?.height || innerHeight]; }, hayTeclado = () => document.body.classList.contains('tecl') || innerHeight - visto()[1] * (window.visualViewport?.scale || 1) > 120, escribe = () => telefono() && document.activeElement === HOJA && hayTeclado();
const alVer = () => { if (!BLOCK.classList.contains('grande')) return; const [t, h] = visto(); Object.assign(BLOCK.style, {top:t + 'px', height:h + 'px'}); };
/* al cerrar el teclado se deja de escribir: no vuelve a salir hasta tocar la hoja otra vez */
let habiaTeclas = false; const tecladoBlock = () => { const t = hayTeclado(); if (habiaTeclas && !t && TACTIL && document.activeElement === HOJA) HOJA.blur(); habiaTeclas = t; if (!BLOCK.hidden) ubicarBlock(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && TACTIL && document.activeElement === HOJA) HOJA.blur(); });
let estirando = null;
function ubicarBlock(){ ubica(); acomodarLector(); }
function ubica(){
  estirando?.cancel(); estirando = null;
  /* acostado y con el teclado queda una franja: la hoja la ocupa entera, con los botones a un costado */
  const g = blockGrande(), a = bq('.agranda'), e = escribe(), [vt, vh] = visto(), corta = e && vh <= 330 && innerWidth > vh * 1.6; BLOCK.classList.toggle('escribe', e); BLOCK.classList.toggle('corta', corta); BLOCK.classList.toggle('grande', g || corta); document.body.classList.toggle('hoja', g); pararse(g); a.hidden = !telefono(); a.title = g ? tr('Achicar') : tr('Pantalla completa'); a.setAttribute('aria-label', a.title); a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${g ? 'M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6' : 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'}"/></svg>`;
  if (g || corta){ BLOCK.classList.toggle('lee', !!LEC); BLOCK.classList.remove('suelto'); Object.assign(BLOCK.style, {width:'', left:''}); return alVer(); }
  BLOCK.classList.toggle('lee', !!LEC); if (LEC){ BLOCK.classList.remove('suelto'); const lado = alCostado(), te = TACTIL && document.activeElement === HOJA && hayTeclado(), al = Math.round(te ? Math.max(Math.min(230, vh - 8), vh * .6) : Math.max(240, innerHeight * .42)); return void Object.assign(BLOCK.style, lado ? {left:'auto', top:vt + 'px', width:Math.round(Math.min(400, innerWidth * .42)) + 'px', height:vh + 'px'} : {left:'0px', width:'auto', top:te ? vt + vh - al + 'px' : '', height:al + 'px'}); }
  const d = B1.donde, chico = innerWidth <= 760, suelto = !!d.suelto && !chico && !telefono(); BLOCK.classList.toggle('suelto', suelto);
  const w = Math.max(280, Math.min(innerWidth - 24, d.w || 400)), h = Math.max(260, Math.min(innerHeight - 110, d.h || 440)), px = v => v + 'px'; Object.assign(BLOCK.style, chico ? {width:'', left:'', ...(e ? {height:px(Math.min(460, vh - 8)), top:px(vt + vh - Math.min(460, vh - 8))} : {height:'', top:''})} : {width:px(w), height:px(h), left:px(suelto ? Math.max(8, Math.min(innerWidth - w - 8, d.x || 0)) : innerWidth > 900 ? 330 : 12), top:suelto ? px(Math.max(8, Math.min(innerHeight - h - 8, d.y || 0))) : ''});
  const b = bq('.soltar'); b.hidden = telefono(); b.title = suelto ? tr('Volver a guardarlo abajo') : tr('Dejarlo suelto'); b.setAttribute('aria-label', b.title); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${suelto ? '<path d="M4 20h16M12 4v11M7.500 10.500L12 15l4.500-4.500"/>' : '<path d="M14 4h6v6M20 4l-9 9M10 6H5v13h13v-5"/>'}</svg>`;
}
/* de un tamaño al otro va derecho, sin volver a salir de abajo */
function agrandar(){
  const caja = () => { const r = BLOCK.getBoundingClientRect(); return {left:r.left + 'px', top:r.top + 'px', width:r.width + 'px', height:r.height + 'px'}; }, de = caja();
  if (LEC) LEC.grande = !LEC.grande; else { B1.donde.grande = !B1.donde.grande; store('block', B1.donde); } BLOCK.classList.remove('sube'); ubicarBlock(); const a = caja(), g = blockGrande(); if (g) document.body.classList.remove('hoja'); /* el corcho se va recién cuando la hoja lo tapó */
  const n = estirando = BLOCK.animate([de, a], {duration:matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 220, easing:'cubic-bezier(.3,.7,.3,1)'}); n.onfinish = () => { if (estirando !== n) return; estirando = null; document.body.classList.toggle('hoja', blockGrande()); };
}
BLOCK.addEventListener('animationend', e => { if (e.animationName === 'sube') BLOCK.classList.remove('sube'); });
function abrirBlock(si = BLOCK.hidden, foco = true){ if (si === !BLOCK.hidden) return; suena('tapa'); endEdit(); BLOCK.hidden = !si; $('.ob[data-o=h]')?.classList.toggle('on', si); store('blockabierto', si ? 1 : 0); if (si){ BLOCK.classList.add('sube'); ubicarBlock(); pintarBlock(); if (foco && !TACTIL) HOJA.focus({preventScroll:true}); } else { HOJA.blur(); document.body.classList.remove('hoja'); pararse(false); if (LEC){ LEC.grande = false; acomodarLector(); } } }
function pasarHoja(d){
  const [l, i0] = pagina(), i = B1.nueva ? l.length : i0; if (i + d < 0) return; if (i + d >= l.length){ if (B1.nueva || !l.length || !l[i].text.trim() || l.length >= HOJAS_MAX) return; irHoja('', true); } else irHoja(l[i + d].id);
  suena('hoja'); pintarBlock(); const g = bq('.papel'); g.classList.remove('va', 'viene'); void g.offsetWidth; g.classList.add(d > 0 ? 'va' : 'viene'); HOJA.scrollTop = 0; if (!TACTIL) HOJA.focus({preventScroll:true});
}
/* la hoja arrancada se suelta del troquel y se va para arriba */
function vuelaHoja(){
  suena('arranca'); if (QUIETO.matches) return; const p = bq('.papel'), g = p.cloneNode(true), t = g.querySelector('textarea'), d = mk(''), c = getComputedStyle(HOJA); d.textContent = HOJA.value; for (const k of ['font', 'padding', 'lineHeight', 'color', 'background', 'flex']) d.style[k] = c[k]; Object.assign(d.style, {whiteSpace:'pre-wrap', overflow:'hidden', overflowWrap:'anywhere', minHeight:0}); t.replaceWith(d); g.querySelector('footer')?.replaceChildren(); g.classList.remove('va', 'viene', 'anota'); g.setAttribute('aria-hidden', 'true'); g.inert = true;
  const r = p.getBoundingClientRect(); g.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;z-index:60;margin:0;pointer-events:none;box-shadow:0 10px 24px #0008;transform-origin:10% 0`; g.classList.add('volada'); document.body.append(g); d.scrollTop = HOJA.scrollTop;
  const a = g.animate([{transform:'none', opacity:1}, {transform:'translate(6px,-14px) rotate(2.5deg)', opacity:1, offset:.35}, {transform:'translate(70px,-150px) rotate(13deg)', opacity:0}], {duration:430, easing:'ease-in'}); a.onfinish = a.oncancel = () => g.remove();
}
/* abre el block en una hoja, con lo buscado elegido */
function verHoja(id, q = ''){ irHoja(id); abrirBlock(true, false); pintarBlock(); const t = plain(HOJA.value), w = plain(q.trim()).split(/\s+/)[0], i = w ? t.indexOf(w) : -1; if (!TACTIL) HOJA.focus({preventScroll:true}); if (i >= 0 && t.length === HOJA.value.length){ HOJA.setSelectionRange(i, i + w.length); HOJA.scrollTop = Math.max(0, HOJA.scrollHeight * i / t.length - HOJA.clientHeight / 2); } }
/* la primera hoja se llama igual en todos los equipos: si se empieza en dos a la vez, es la misma */
/* escribir no llena el deshacer del corcho: adentro de la hoja, Ctrl Z es el del texto */
HOJA.oninput = () => { const [l, i] = pagina(); if (B1.nueva || !l.length){ if (!HOJA.value) return; const o = put({id:l.length || S.has('h-1') ? uid('h') : 'h-1', k:'h', text:HOJA.value, ord:(l.at(-1)?.ord || 0) + 1, created:now()}); irHoja(o.id); } else put({...l[i], text:HOJA.value}); pintarBlock(); };
bq('.ant').onclick = () => pasarHoja(-1); bq('.sig').onclick = () => pasarHoja(1); bq('.cerrar').onclick = () => abrirBlock(false); for (const q of ['.ant', '.sig', '.agranda']) bq(q).onpointerdown = e => e.preventDefault(); /* si se estaba escribiendo, se sigue */ bq('.agranda').onclick = agrandar; bq('.soltar').onclick = () => { B1.donde = {...B1.donde, suelto:!B1.donde.suelto, ...(B1.donde.x === undefined ? {x:innerWidth - 480, y:90} : {})}; store('block', B1.donde); ubicarBlock(); };
bq('.baja_').onclick = () => { const [l, i] = pagina(); bajarTexto((!B1.nueva && l[i]) || {k:'h', text:''}); };
bq('.arrancar').onclick = () => { const [l, i] = pagina(); if (B1.nueva){ irHoja(l.at(-1)?.id || ''); return pintarBlock(); } const o = l[i]; if (!o) return; vuelaHoja(); irHoja((l[i - 1] || l[i + 1])?.id || ''); if (!o.text.trim()) act(() => wipe(o.id)); else { act(() => up(o.id, {del:now()})); say(tr('Hoja arrancada'), tr('Deshacer'), () => { act(() => up(o.id, {del:0})); irHoja(o.id); pintarBlock(); }); } };
/* lo elegido se hace ficha con el botón, o llevándolo al corcho; en la hoja queda igual */
const elegido = () => document.activeElement === HOJA ? HOJA.value.slice(HOJA.selectionStart, HOJA.selectionEnd).trim() : '';
const verFicha = () => { if (!BLOCK.hidden) BLOCK.classList.toggle('elige', elegido().length > 1); }; document.addEventListener('selectionchange', verFicha); HOJA.addEventListener('select', verFicha); HOJA.addEventListener('blur', () => setTimeout(verFicha));
bq('.hacer').onpointerdown = e => e.preventDefault(); bq('.hacer').onclick = () => { const t = elegido(); if (t.length < 2) return; const ids = textCards(t); if (blockGrande() || LEC) say(tr('La ficha quedó en el corcho')); HOJA.setSelectionRange(HOJA.selectionEnd, HOJA.selectionEnd); verFicha(); if (!blockGrande() && !LEC && ids?.length){ if (!TACTIL) HOJA.blur(); endEdit(); ponerDonde(ids, {queda:true}); } };
HOJA.addEventListener('dragstart', e => { e.dataTransfer.effectAllowed = 'copy'; }); BLOCK.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); }); /* soltar adentro no hace una ficha */
BLOCK.addEventListener('keydown', e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); abrirBlock(false); } else if (e.altKey && (e.key === 'PageDown' || e.key === 'PageUp')){ e.preventDefault(); pasarHoja(e.key === 'PageDown' ? 1 : -1); } });
/* se mueve de la tapa y se estira de la esquina */
BLOCK.addEventListener('pointerdown', e => {
  const es = e.target.closest('.estira'), h = es || e.target.closest('header'); if (e.button || LEC || innerWidth <= 760 || telefono() || !h || e.target.closest('button')) return; e.preventDefault(); h.setPointerCapture(e.pointerId);
  const r = BLOCK.getBoundingClientRect(), fijo = !BLOCK.classList.contains('suelto'); let m = false; const mv = v => { const dx = v.clientX - e.clientX, dy = v.clientY - e.clientY; if (!m && Math.hypot(dx, dy) < (fijo && !es ? 10 : 3)) return; m = true; Object.assign(B1.donde, es ? {w:r.width + dx, h:fijo ? r.height - dy : r.height + dy} : {suelto:true, x:r.left + dx, y:r.top + dy}); ubicarBlock(); };
  h.addEventListener('pointermove', mv); h.onpointerup = h.onpointercancel = () => { h.removeEventListener('pointermove', mv); h.onpointerup = h.onpointercancel = null; if (!m) return; const z = BLOCK.getBoundingClientRect(); Object.assign(B1.donde, {w:rnd(z.width), h:rnd(z.height), ...(B1.donde.suelto ? {x:rnd(z.left), y:rnd(z.top)} : {})}); store('block', B1.donde); };
});
addEventListener('resize', tecladoBlock); window.visualViewport?.addEventListener('resize', tecladoBlock); window.visualViewport?.addEventListener('scroll', () => { alVer(); if (escribe()) ubicarBlock(); });
