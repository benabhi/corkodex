/* El libro de ayuda: se abre desde el menú o con F1. Cada tema tiene su video, sus pasos y sus atajos. Las hojas se pasan arrastrándolas,
   con las flechas o tocando los bordes. Los textos están en ayuda/<idioma>.js y se cargan recién al abrirlo. */
'use strict';
/* de cada video: cuánto dura y entre qué momentos se dice cada renglón */
const TOMAS = {ficha:[13.4,[0.3,3.01],[4.07,6.77],[7.97,10.33]],mover:[10.1,[0.3,2.27],[2.77,5.7],[5.93,8.6]],hilos:[10.3,[0.3,3.4],[3.77,6.86],[7.27,8.57]],clips:[10.5,[0.3,3.38],[3.7,5.34],[6,9.5]],cordel:[10.3,[0.3,2.5],[2.8,4.96],[6.43,8.52]],fotos:[10.4,[0.3,2.22],[3.93,5.82],[6.23,8.81]],pdf:[18.1,[0.3,2.49],[3.3,6.81],[7.03,9.4],[13.97,16.67]],voz:[13.2,[1.23,4.39],[5.23,7.48],[8.47,11.13]],marcas:[11.6,[0.3,2.73],[2.93,5.37],[5.5,7.29]],fichero:[9.8,[0.3,2.86],[3.37,5.25],[5.57,8.01]],sobres:[12.8,[0.3,3.06],[3.93,7.66],[8.53,11.04]],bloc:[11.0,[0.2,3.42],[4.47,6.72],[7.23,9.35]],buscar:[10.4,[0.3,4.09],[4.1,6.08],[6.5,9.15]],corchos:[10.9,[0.2,2.04],[2.77,4.83],[5.73,9.65]],sincro:[12.5,[0.2,3.27],[3.43,7.03],[8.43,11.03]]};
/* capítulo de cada tema y sus atajos: tal cual están en ATAJOS, así ya vienen traducidos */
const TEMAS = [
  ['ficha', 0, [['[N]', 'Ficha nueva'], ['[Enter]', 'Escribir en lo elegido, o abrirlo'], ['[Ctrl] [B] / [I] / [U]', 'Negrita, cursiva y subrayado en una ficha']]],
  ['mover', 0, [['[+] [−] [0]', 'Acercar, alejar, ver todo'], ['[←] [↑] [↓] [→]', 'Mover lo elegido, o el corcho si no hay nada elegido'], ['[Ctrl] [Z] / [Y]', 'Deshacer y rehacer']]],
  ['hilos', 1, [['[H]', 'Atar un hilo'], ['[Supr]', 'Tirar lo elegido']]], ['clips', 1, [['[C]', 'Cartón nuevo'], ['[Mayús] y arrastrar', 'En el corcho, elegir varias cosas']]], ['cordel', 1, [['[Mayús] al mover o estirar', 'Alinear con lo que está cerca']]],
  ['fotos', 2, [['[Enter]', 'Escribir en lo elegido, o abrirlo']]], ['pdf', 2, [['[Ctrl] [F]', 'Buscar en el documento'], ['[M]', 'Poner un marcador en lo que estás leyendo'], ['[N]', 'Pegar una nota en la hoja'], ['[A]', 'Abrir o cerrar el block al lado'], ['[+] [−] [0]', 'Acercar, alejar, tamaño normal']]], ['voz', 2, [['[Espacio]', 'Escuchar o ver lo elegido, y parar']]],
  ['marcas', 3, [['[M]', 'Abrir o cerrar las marcas']]], ['fichero', 3, [['[G]', 'Abrir o cerrar el fichero']]], ['sobres', 3, [['[S]', 'Sobre nuevo']]], ['bloc', 3, [['[A]', 'Abrir o cerrar el block']]],
  ['buscar', 4, [['[Ctrl] [F]', 'Buscar'], ['[L]', 'Agarrar o dejar la lupa']]], ['corchos', 4, [['[Ctrl] [S]', 'Guardar ya']]], ['sincro', 4, [['[Ctrl] [S]', 'Guardar ya']]]];
const SOLAPAS = [['#d9b44a', 'c'], ['#b9412c', 't'], ['#4f86ad', 'f'], ['#5f9162', 'm'], ['#8a6aa0', 'l']];
let LIBRO = null, libroEn = 0;
const teclas_ = t => tr(t).replace(/\[(.+?)\]/g, '<kbd>$1</kbd>').replace(/ \/ /g, `<s>${tr('o')}</s>`);
async function ayuda(en = libroEn){
  if (LIBRO || VER) return; endEdit(); closeMenu(); $('.velo')?.cerrar?.(); const l = IDI === 'base' ? 'es' : IDI;
  if (!window.AYU?.[l]) try{ await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `ayuda/${l}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }); }catch(e){ return say(tr('No se pudo abrir la ayuda')); }
  if (LIBRO) return; abrirLibro(AYU[l], en);
}
function abrirLibro(X, en){
  const antes = document.activeElement, v = mk('velo libro_', '<div class="ly-tapa" role="dialog" aria-modal="true"><div class="ly-tabs"></div><button class="ly-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="ly-hojas"></div><p class="ly-voz" aria-live="polite"></p></div>');
  const T = v.firstChild, H = v.querySelector('.ly-hojas'), FIN = TEMAS.length + (TACTIL ? 0 : 1), calmo = matchMedia('(prefers-reduced-motion:reduce)'); v.tabIndex = -1; T.setAttribute('aria-label', tr('Cómo se usa'));
  const una = () => innerWidth <= 700, titulo = i => i ? TEMAS[i - 1] ? X[TEMAS[i - 1][0]][0] : tr('Todos los atajos') : tr('Índice');
  const texto = s => esc(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, a, b) => TACTIL ? b : a).replace(/\[\[(.+?)\]\]/g, (_, k) => `<b>${esc(tr(k))}</b>`);
  let i = Math.max(0, Math.min(FIN, en)), solo_ = una(), P = {}, G = null, cine = null;
  /* ---------- lo que hay en cada página: 'i' y 'd' son las dos del libro abierto; 'u', la única del teléfono ---------- */
  const indice = (a, b) => X.caps.slice(a, b).map((c, k) => `<h2>${esc(c)}</h2>` + TEMAS.map(([t, q], n) => q === a + k ? `<button class="ly-ir" data-ir="${n + 1}"><span>${esc(X[t][0])}</span><i></i><b>${n + 1}</b></button>` : '').join('')).join('');
  const atajos = (...l) => l.map(k => ATAJOS[k]).map(([t, l]) => `<h2>${tr(t)}</h2><dl>${l.map(([k, d]) => `<div><dt>${teclas_(k)}</dt><dd>${tr(d)}</dd></div>`).join('')}</dl>`).join('');
  function cara(n, lado){
    const p = mk('ly-p ly-' + lado), c = mk('ly-c'), t = TEMAS[n - 1]; let h = '';
    if (!n){ h = lado === 'd' ? indice(3, 5) + (TACTIL ? '' : `<h2>${tr('Atajos')}</h2><button class="ly-ir" data-ir="${FIN}"><span>${tr('Todos los atajos')}</span><i></i><b>${FIN}</b></button>`) : `<h1>${tr('Cómo se usa')}</h1>` + indice(0, lado === 'u' ? 5 : 3); p.classList.add('ly-ind'); }
    else if (!t){ h = lado === 'd' ? atajos(2) : `<h1>${tr('Todos los atajos')}</h1>` + atajos(...lado === 'u' ? [0, 1, 2, 3] : [0, 1]); p.classList.add('ly-ata'); }
    else{ const [tit, para, pasos] = X[t[0]], ol = `<ol>${pasos.map(s => `<li><span>${texto(s)}</span></li>`).join('')}</ol>`;
      if (lado !== 'd') h = `<div class="ly-cap">${esc(X.caps[t[1]])}</div><h1>${esc(tit)}</h1><div class="ly-foto"><img src="ayuda/${t[0]}.webp" alt="" draggable="false"><p class="ly-sub"></p><button class="ly-play" aria-label="${esc(tr`Ver el video: ${tit}`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg></button></div>`;
      if (lado !== 'i') h += `<p class="ly-para">${esc(para)}</p>${ol}` + (TACTIL ? '' : `<dl class="ly-tec">${t[2].map(([k, d]) => `<div><dd>${tr(d)}</dd><dt>${teclas_(k)}</dt></div>`).join('')}</dl>`); }
    c.innerHTML = h; p.append(c); const pie = mk('ly-pie'), b = (m, txt, tip) => { const e = mk('ly-pasa', txt, 'button'); e.dataset.ir = m; e.title = e.ariaLabel = tip; pie.append(e); };
    if (lado !== 'd') n ? b(n - 1, '‹', tr`Página anterior: ${titulo(n - 1)}`) : pie.append(mk('')); if (lado !== 'd' && n) b(0, tr('Índice'), tr('Ir al índice')); if (lado === 'u') pie.append(mk('', n || '', 'span')); if (lado === 'd') pie.append(mk('', n || '', 'span'));
    if (lado !== 'i') n < FIN ? b(n + 1, lado === 'd' ? `${esc(titulo(n + 1))} ›` : '›', tr`Página siguiente: ${titulo(n + 1)}`) : pie.append(mk('')); p.append(pie); return p;
  }
  /* ---------- el video: se carga al darle play, y el subtítulo sale del texto del libro ---------- */
  function parar(){ if (!cine) return; const c = cine; cine = null; c.v.pause(); c.f.classList.remove('va', 'corre', 'ly-gra'); c.f.querySelectorAll('video,.ly-mando').forEach(e => e.remove()); c.f.querySelector('.ly-sub').textContent = ''; URL.revokeObjectURL(c.u); }
  async function ver(f){
    if (cine) return cine.v.paused ? cine.v.play().catch(() => {}) : cine.v.pause(); if (f.dataset.va) return; const t = TEMAS[i - 1][0]; f.dataset.va = 1; let b; try{ const r = await fetch(`ayuda/${t}.webm`); if (!r.ok) throw 0; b = await r.blob(); }catch(e){ delete f.dataset.va; return say(tr('No se pudo abrir el video')); } delete f.dataset.va; if (!f.isConnected || cine || G || LIBRO?.v !== v) return;
    const e = document.createElement('video'), m = mk('ly-mando'), sub = f.querySelector('.ly-sub'), [dura, ...voces] = TOMAS[t], dice = X[t][3]; e.playsInline = true; e.disablePictureInPicture = true; e.src = URL.createObjectURL(new Blob([b], {type:'video/webm'})); cine = {v:e, f, u:e.src};
    m.innerHTML = `<button class="ly-ya"></button><input type="range" min="0" max="${dura}" step=".1" value="0" aria-label="${tr('Avance del video')}"><button class="ly-cc" aria-pressed="${store('sinsub') ? 'false' : 'true'}" title="${tr('Subtítulos')}" aria-label="${tr('Subtítulos')}">CC</button><button class="ly-mas" title="${tr('Ver más grande')}" aria-label="${tr('Ver más grande')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button>`;
    const ya = m.firstChild, r = m.querySelector('input'), pinta = () => { const p = e.paused; ya.innerHTML = p ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.500v13l11-6.500z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; ya.title = ya.ariaLabel = p ? tr('Reproducir') : tr('Pausar'); f.classList.toggle('corre', !p); };
    const paso = () => { if (cine?.v !== e) return; const a = e.currentTime, k = voces.findIndex(([d, h], n) => a >= d - .05 && a < Math.min(h + .7, voces[n + 1]?.[0] ?? 99)), s = store('sinsub') || k < 0 ? '' : dice[k]; if (sub.textContent !== s) sub.textContent = s; if (document.activeElement !== r || !e.paused) r.value = a; r.style.setProperty('--v', a / dura * 100 + '%'); if (!e.paused) requestAnimationFrame(paso); };
    ya.onclick = () => ver(f); r.oninput = () => { e.currentTime = Math.min(+r.value, dura - .05); }; e.onseeked = paso; e.onplay = () => { pinta(); paso(); }; e.onpause = pinta; e.onended = () => { pinta(); e.currentTime = 0; };
    m.querySelector('.ly-cc').onclick = q => { const no = !store('sinsub'); store('sinsub', no ? 1 : 0); q.currentTarget.setAttribute('aria-pressed', !no); paso(); }; m.querySelector('.ly-mas').onclick = () => grande(!f.classList.contains('ly-gra'));
    f.append(e, m); f.classList.add('va'); pinta(); e.play().catch(() => {}); ya.focus({preventScroll:true});
  }
  function grande(on){ if (!cine) return; cine.f.classList.toggle('ly-gra', on); v.classList.toggle('ly-cerca', on); const b = cine.f.querySelector('.ly-mas'); b.title = b.ariaLabel = on ? tr('Volver al libro') : tr('Ver más grande'); }
  /* ---------- las hojas ---------- */
  const pon = (l, n) => { P[l]?.remove(); P[l] = n; H.append(n); };
  function armar(){ parar(); v.classList.remove('ly-cerca'); G = null; H.replaceChildren(); P = {}; solo_ = una(); if (solo_) pon('u', cara(i, 'u')); else{ pon('i', cara(i, 'i')); pon('d', cara(i, 'd')); } listo(); }
  function listo(){ libroEn = i; v.querySelector('.ly-tabs').querySelectorAll('button').forEach((b, k) => { const on = TEMAS[i - 1]?.[1] === k; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); if (!v.contains(document.activeElement)) v.focus({preventScroll:true}); }
  /* se levanta una hoja: abajo ya está la página que viene, y la hoja lleva una cara de cada lado */
  function levantar(a){
    parar(); const va = a > i, h = mk('ly-hoja' + (solo_ ? ' sola' : '')), f = mk('ly-cara ly-fr'), r = mk('ly-cara ly-re'), poner = (c, p) => { c.append(p, mk('ly-luz')); }; G = {a, va, h, g:va ? 0 : -180};
    if (solo_){ const vieja = P.u, nueva = cara(a, 'u'); if (va){ G.vieja = vieja; pon2('u', nueva); poner(f, vieja); }else{ G.vieja = vieja; poner(f, nueva); } G.nueva = nueva; r.append(mk('ly-p')); }
    else if (va){ G.vieja = P.d; G.otra = cara(a, 'i'); G.nueva = cara(a, 'd'); pon2('d', G.nueva); poner(f, G.vieja); poner(r, G.otra); }
    else{ G.vieja = P.i; G.otra = cara(a, 'd'); G.nueva = cara(a, 'i'); pon2('i', G.nueva); poner(r, G.vieja); poner(f, G.otra); }
    h.append(f, r); H.append(h); H.classList.add('pasa'); inclinar(G.g); suena('alza');
  }
  const pon2 = (l, n) => { const w = P[l]; P[l] = n; w.parentNode === H ? w.replaceWith(n) : H.prepend(n); };
  function inclinar(g){ G.g = g; const s = Math.sin(-g * Math.PI / 180); G.h.style.transform = `rotateY(${g}deg)`; H.style.setProperty('--luz', (s * .5).toFixed(3)); H.style.setProperty('--somd', g > -90 ? (s * .55).toFixed(3) : 0); H.style.setProperty('--somi', g <= -90 ? (s * .55).toFixed(3) : 0); }
  /* cae para el lado que corresponde; si vuelve, todo queda como estaba */
  function soltar(pasa){
    const q = G, fin = q.va === pasa ? -180 : 0, g0 = q.g, falta = Math.abs(fin - g0) / 180, d = calmo.matches ? 0 : 150 + 380 * falta, t0 = performance.now(); q.cae = true; if (pasa) i = q.a;
    const cierra = () => { if (G !== q) return; G = null; H.classList.remove('pasa'); if (pasa !== q.va){ /* la hoja termina a la derecha */ if (solo_) pon2('u', pasa ? q.nueva : q.vieja); else pon2('d', pasa ? q.otra : q.vieja); }else if (!solo_) pon2('i', pasa ? q.otra : q.vieja); if (!pasa && !solo_) pon2(q.va ? 'd' : 'i', q.vieja); if (!pasa && solo_) pon2('u', q.vieja); q.h.remove(); suena('posa'); listo(); if (pasa) v.querySelector('.ly-voz').textContent = titulo(i); if (q.foco && q.sigue === undefined) H.querySelector(`.ly-pasa[data-ir="${i + (q.va ? 1 : -1)}"]`)?.focus({preventScroll:true}); if (q.sigue !== undefined) ir(q.sigue); };
    q.ya = cierra; const paso = t => { if (G !== q) return; const k = d ? Math.min(1, (t - t0) / d) : 1, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; inclinar(g0 + (fin - g0) * e); k < 1 ? requestAnimationFrame(paso) : cierra(); }; d ? requestAnimationFrame(paso) : cierra();
  }
  function ir(a){ a = Math.max(0, Math.min(FIN, a)); if (G){ if (G.cae) G.sigue = a; return; } if (a === i) return; const foco = document.activeElement?.matches?.('.ly-pasa:focus-visible'); levantar(a); G.foco = foco; soltar(true); }
  /* arrastrar: el borde de la hoja sigue al mouse o al dedo */
  let D = null, noclic = 0; H.addEventListener('pointerdown', e => { if (e.button || D || e.target.closest('input,.ly-mando,.ly-gra')) return; D = {id:e.pointerId, x:e.clientX, y:e.clientY, l:[[e.timeStamp, e.clientX]]}; });
  const mueve = e => { if (!D || e.pointerId !== D.id) return; const x = e.clientX, dx = x - D.x; D.l.push([e.timeStamp, x]); if (D.l.length > 6) D.l.shift();
    if (!D.on){ if (Math.abs(e.clientY - D.y) > 14 && Math.abs(dx) < 14){ D = null; return; } if (Math.abs(dx) < 9 || G) return; const a = i + (dx < 0 ? 1 : -1); if (a < 0 || a > FIN){ D = null; return; } levantar(a); D.on = true; try{ H.setPointerCapture(D.id); }catch(_){} const r = H.getBoundingClientRect(), w = solo_ ? r.width : r.width / 2, lomo = solo_ ? r.left : r.left + w; D.L = solo_ ? w * .46 : Math.max(G.va ? D.x - lomo : lomo - D.x, w * .5); }
    e.preventDefault(); const u = G.va ? 1 + dx / D.L : -1 + dx / D.L; inclinar(-Math.acos(Math.max(-1, Math.min(1, u))) * 180 / Math.PI); };
  const suelta = e => { if (!D || e.pointerId !== D.id) return; const q = D; D = null; if (!q.on || !G) return; noclic = performance.now(); const l = q.l.filter(p => e.timeStamp - p[0] < 90), vel = l.length > 1 ? (l.at(-1)[1] - l[0][1]) / Math.max(16, e.timeStamp - l[0][0]) : 0, rumbo = Math.abs(vel) > .35 ? vel < 0 : G.g < -90; soltar(e.type === 'pointercancel' ? false : rumbo === G.va); };
  addEventListener('pointermove', mueve); addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  v.addEventListener('click', e => { if (performance.now() - noclic < 350) return; const b = e.target.closest('[data-ir]'); if (b) return ir(+b.dataset.ir); if (e.target === v) return v.classList.contains('ly-cerca') ? grande(false) : v.cerrar(); if (e.target.closest('button,input')) { const f = e.target.closest('.ly-play'); if (f) ver(f.parentNode); return; } if (e.target.closest('video')) return ver(cine.f);
    /* el borde de afuera también pasa la hoja */
    const r = H.getBoundingClientRect(); if (e.target.closest('.ly-hojas') && !e.target.closest('.ly-foto')){ if (e.clientX > r.right - 34) ir(i + 1); else if (e.clientX < r.left + 34) ir(i - 1); } });
  v.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return; const k = e.key, a = {ArrowRight:i + 1, PageDown:i + 1, ArrowLeft:i - 1, PageUp:i - 1, Home:0, End:FIN}[k]; if (a !== undefined){ e.preventDefault(); if (!e.repeat) ir(a); }else if (k === ' ' && !e.target.closest('button')){ e.preventDefault(); const f = H.querySelector('.ly-foto'); if (f && !G) ver(f); } });
  SOLAPAS.forEach(([c, r], k) => { const b = mk('', `<img src="img/repisa/${r}.webp" alt="" draggable="false">`, 'button'); b.style.background = c; b.title = b.ariaLabel = X.caps[k]; b.dataset.ir = TEMAS.findIndex(t => t[1] === k) + 1; v.querySelector('.ly-tabs').append(b); });
  const x = v.querySelector('.ly-x'); x.title = tr('Cerrar (Esc)'); x.ariaLabel = tr('Cerrar'); x.onclick = () => v.cerrar();
  const mide = () => { if (solo_ !== una()) armar(); }; addEventListener('resize', mide);
  v.cerrar = () => { if (v.classList.contains('ly-cerca')) return grande(false); parar(); LIBRO = null; removeEventListener('resize', mide); removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); v.remove(); antes?.isConnected && antes.focus?.({preventScroll:true}); };
  document.body.append(v); LIBRO = {v, ir, get en(){ return i; }}; suena('libro'); alCerrar(v, 'libro'); armar(); v.focus({preventScroll:true});
}
document.addEventListener('keydown', e => { if (e.key !== 'F1') return; e.preventDefault(); if (!e.repeat) LIBRO ? LIBRO.v.cerrar() : ayuda(); });
