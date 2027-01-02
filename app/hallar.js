/* Buscar adentro de un PDF: un renglón por página, con el pedazo de texto y cuántas veces está. Se lee el libro entero de a poco,
   y el listado crece al bajar: da igual que la palabra esté diez veces o diez mil. Lo leído queda en memoria mientras la app está abierta. */
'use strict';
function ponerHallar(v, o, d, HOJAS, m){
  const P = mk('hallar wood', `<div class="ha"><input type="search" maxlength="60" autocomplete="off" spellcheck="false" placeholder="${tr('Buscar en el documento…')}" aria-label="${tr('Buscar en el documento')}"><button class="bt ant" title="${tr('Página anterior')}" aria-label="${tr('Página anterior')}">‹</button><button class="bt sig" title="${tr('Página siguiente')}" aria-label="${tr('Página siguiente')}">›</button><button class="bt fue" title="${tr('Cerrar la búsqueda')}" aria-label="${tr('Cerrar la búsqueda')}">×</button></div><button class="cuantas" aria-live="polite"></button><div class="halis" role="listbox" tabindex="-1" aria-label="${tr('Páginas halladas')}"></div>`), $p = s => P.querySelector(s), I = $p('input'), L = $p('.halis'), C = $p('.cuantas');
  P.hidden = true; v.append(P); let H = [], en = -1, vuelta = 0, pal = [], leidas = 0, t = 0; const n = d.numPages, fid = o.file.id; let txt = []; const listos = traerLeido(fid).then(l => txt = l);
  const bt = mk('bt halla_', `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/></svg><span>${tr('Buscar')}</span>`, 'button'); bt.title = tr('Buscar en el documento (Ctrl F)'); bt.setAttribute('aria-label', bt.title); bt.onclick = () => P.hidden || P.classList.contains('plegada') ? abrir() : cerrar(); m.insertBefore(bt, m.querySelector('.corta_') || m.lastChild); cabenMandos(v);
  /* si sobra lugar, el listado va a la izquierda y las hojas se corren; si no, encima, y se pliega al elegir */
  const acomodar = () => { const lado = parseFloat(v.style.getPropertyValue('--lado')) || 0, al = !P.hidden && innerWidth - lado >= 900; P.classList.toggle('lateral', al); if (al) P.classList.remove('plegada'); v.style.left = al ? '330px' : ''; v.style.setProperty('--izq', al ? '330px' : '0px'); };
  const alMedir = () => { if (!v.isConnected) return removeEventListener('resize', alMedir); acomodar(); }; addEventListener('resize', alMedir); v.hallarLugar = acomodar;
  function abrir(q){ P.hidden = false; P.classList.remove('plegada'); bt.classList.add('on'); acomodar(); if (q !== undefined){ I.value = q; buscar(true); } else I.focus({preventScroll:true}); I.select(); }
  function cerrar(){ P.hidden = true; vuelta++; bt.classList.remove('on'); acomodar(); marcar(); v.focus({preventScroll:true}); if (pal.length) I.dataset.q = I.value; pal = []; marcar(); }
  v.hallar = abrir; const atras = v.cerrar; v.cerrar = () => P.hidden || v.querySelector('.fmt') ? atras() : cerrar();
  const pagina = async i => txt[i - 1] ??= await textoPagina(d, i);
  async function buscar(ir){
    const k = ++vuelta, q = I.value.trim(); pal = q.length > 1 || /\p{N}/u.test(q) ? buscaPal(q) : []; H = []; en = -1; leidas = 0; L.replaceChildren(); L.scrollTop = 0; marcar(); cuenta(); if (!pal.length) return; await listos; if (k !== vuelta) return; let f = performance.now();
    for (let i = 1; i <= n; i++){ const s = await pagina(i); if (k !== vuelta || !v.isConnected) return; leidas = i; const c = vecesEn(txt.listo ? llanas(txt)[i - 1] : plain(s), pal); if (c){ H.push([i, c]); if (L.childElementCount < 40) fila(H.length - 1); if (ir && H.length === 1) elegir(0, true); } if (performance.now() - f > 60){ cuenta(); await new Promise(r => setTimeout(r)); if (k !== vuelta) return; f = performance.now(); } } recordar(fid, txt); cuenta(); mas();
  }
  const veces = () => H.reduce((a, h) => a + h[1], 0), num = x => x.toLocaleString(document.documentElement.lang || undefined);
  function cuenta(){
    const N = H.length, listo = leidas >= n; $p('.ant').disabled = en <= 0; $p('.sig').disabled = !N || en >= N - 1; C.hidden = !pal.length; if (!pal.length) return;
    C.textContent = !N ? listo ? txt.some(Boolean) ? tr('No está en este documento.') : tr('Este documento no tiene texto para buscar.') : tr`Buscando… página ${num(leidas)} de ${num(n)}` : P.classList.contains('plegada') && en >= 0 ? tr`Página ${H[en][0]} · ${num(en + 1)} de ${num(N)}` : (N === 1 ? tr('En 1 página') : tr`En ${num(N)} páginas`) + (pal.length === 1 && veces() > N ? ' · ' + tr`${num(veces())} veces` : '') + (listo ? '' : '…');
  }
  function fila(i){ const [p, c] = H[i], e = mk('fi_' + (i === en ? ' on' : ''), `<b>${tr`pág. ${p}`}${c > 1 ? `<i>×${c}</i>` : ''}</b><span>${pedazo(txt[p - 1], pal)}</span>`, 'button'); e.setAttribute('role', 'option'); e.tabIndex = -1; e.onclick = () => { elegir(i); if (!P.classList.contains('lateral')){ P.classList.add('plegada'); cuenta(); v.focus({preventScroll:true}); } }; L.append(e); }
  /* el listado se arma de a tandas, a medida que se baja */
  function mas(hasta = 0){ while (L.childElementCount < H.length && (L.childElementCount < hasta || L.scrollHeight - L.scrollTop - L.clientHeight < 500)){ for (let j = 0; j < 30 && L.childElementCount < H.length; j++) fila(L.childElementCount); if (!L.clientHeight && L.childElementCount >= hasta) break; } }
  L.onscroll = () => mas();
  function elegir(i, callado){
    if (!H[i]) return; en = i; mas(i + 1); [...L.children].forEach((e, j) => { e.classList.toggle('on', j === i); e.setAttribute('aria-selected', j === i); }); const e = L.children[i]; if (e && (e.offsetTop < L.scrollTop || e.offsetTop + e.offsetHeight > L.scrollTop + L.clientHeight)) L.scrollTop = e.offsetTop - L.clientHeight / 3; if (!callado) suena('hoja'); cuenta();
    const h = HOJAS[H[i][0] - 1]; v.scrollTop = h.offsetTop - 74; ir_ = h; if (h.querySelector('.letras')) llegar(h); else marcar();
  }
  let ir_ = null; /* la hoja a la que se está yendo: al tener sus letras se baja hasta la palabra */
  function llegar(h){ marcar(); if (h !== ir_) return; ir_ = null; const r = rangos(h)[0]?.getBoundingClientRect(); if (r?.height){ v.scrollTop += r.top - v.getBoundingClientRect().top - Math.min(260, v.clientHeight * .4); if (v.scrollWidth > v.clientWidth) v.scrollLeft += r.left + r.width / 2 - v.getBoundingClientRect().left - v.clientWidth / 2; } }
  function rangos(h){
    const c = h.querySelector('.letras'); if (!c || !pal.length) return []; const w = document.createTreeWalker(c, 4), N = []; let s = '', x; while (x = w.nextNode()){ const a = [...x.data], ini = s.length; let k = 0; for (const q of a){ const z = plain(q); for (const _ of z) N.push([x, k, k + q.length]); s += z; k += q.length; } if (x.parentNode.nextSibling?.nodeName === 'BR' || s.length > ini && !/\s$/.test(s)){ s += ' '; N.push(null); } }
    const r = []; for (const re of pal) for (const m of s.matchAll(re)){ const a = N[m.index], b = N[m.index + m[0].length - 1]; if (!a || !b) continue; const g = document.createRange(); g.setStart(a[0], a[1]); g.setEnd(b[0], b[2]); r.push(g); if (r.length > 400) return r; } return r.sort((a, b) => a.compareBoundaryPoints(0, b));
  }
  function marcar(){ if (!window.Highlight || !CSS.highlights) return; const l = pal.length ? HOJAS.filter(h => h.querySelector('.letras')).flatMap(rangos) : []; l.length ? CSS.highlights.set('halla', new Highlight(...l)) : CSS.highlights.delete('halla'); }
  v.conLetras = h => { if (pal.length) llegar(h); };
  I.oninput = () => { clearTimeout(t); t = setTimeout(() => buscar(true), 220); }; $p('.ant').onclick = () => elegir(en - 1); $p('.sig').onclick = () => elegir(en + 1); $p('.fue').onclick = cerrar; C.onclick = () => { if (P.classList.contains('plegada')){ P.classList.remove('plegada'); cuenta(); mas(en + 1); L.children[en]?.scrollIntoView({block:'center'}); } };
  P.onkeydown = e => { const k = e.key; if (k === 'Escape'){ e.preventDefault(); e.stopPropagation(); return cerrar(); } if (e.target === I) e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'f'){ e.preventDefault(); return I.select(); } if (k === 'Enter' && e.target === I){ e.preventDefault(); clearTimeout(t); if (I.value.trim() && !pal.length) return buscar(true); if (!H.length) return; elegir(e.shiftKey ? Math.max(0, en - 1) : Math.min(H.length - 1, en + 1)); } else if ((k === 'ArrowDown' || k === 'ArrowUp') && H.length){ e.preventDefault(); elegir(Math.max(0, Math.min(H.length - 1, en + (k === 'ArrowDown' ? 1 : -1)))); } };
  P.addEventListener('pointerdown', e => e.stopPropagation()); P.addEventListener('wheel', e => e.stopPropagation(), {passive:true});
  v.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f'){ e.preventDefault(); e.stopPropagation(); abrir(); } }, true);
  new MutationObserver((_, ob) => { if (v.isConnected) return; ob.disconnect(); vuelta++; pal = []; marcar(); }).observe(document.body, {childList:true});
}
