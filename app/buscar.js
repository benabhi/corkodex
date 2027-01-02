/* El buscador: mira todo lo que tiene texto (el corcho, el fichero, los sobres, el block, los PDF enteros) y dice dónde está cada cosa. */
'use strict';
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/* lo que se puede buscar de algo: [de dónde sale, texto]. El primero es el título; lo demás explica por qué apareció */
function textosDe(o){
  const l = [], va = (e, t) => t && l.push([e, String(t)]);
  l.push(['', o.k === 'c' ? o.title : o.k === 'f' ? [o.txt, o.file.name].filter(Boolean).join(' · ') : o.name || o.label || '']); if (o.k === 'c' || o.k === 'n' || o.k === 'h') va('', o.text); if (o.k === 'c') va(tr('dorso'), o.back);
  for (const m of [...o.mt || [], ...o.mb || []]){ va(tr('comentario'), m.v); va(tr('enlace'), m.u?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')); } for (const m of o.mk || []) if (m.k === 's') va(tr('sello'), m.v); else if (m.k === 'f') va(tr('banderita'), m.v);
  if (Array.isArray(o.ink)) for (const s of o.ink) if (s.k === 't') va(tr('dibujo'), s.v); for (const p of o.pins || []) va(tr('chinche'), p.t); for (const m of o.mar || []) va(tr('marcador'), m.t); for (const n of o.nts || []) va(tr('nota'), n.t); return l;
}
const NRM = new WeakMap(), PLA = new WeakMap(), norm = o => { let n = NRM.get(o); if (!n){ const l = textosDe(o), p = l.map(x => plain(x[1])); NRM.set(o, n = {l, p, t:p[0], x:p.join('\n')}); } return n; };
/* el texto de un PDF: el libro entero si este equipo ya lo leyó; si no, las primeras páginas, que viajan con el corcho */
const LEIDO = new Map(), entero = f => LEIDO.get(f.id)?.listo, paginas = f => entero(f) ? LEIDO.get(f.id) : f.pags || [], llanas = l => { let p = PLA.get(l); if (!p || p.length !== l.length) PLA.set(l, p = l.map(plain)); return p; };
/* en un documento las palabras tienen que empezar igual: «eru» encuentra «Eru» y «Eruanno», pero no «Perú» */
const buscaPal = q => plain(q).split(/\s+/).filter(Boolean).map(w => new RegExp((/^[\p{L}\p{N}]/u.test(w) ? '(?<![\\p{L}\\p{N}])' : '') + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gu'));
/* cuántas veces está en una página ya sin tildes; con varias palabras, si están todas */
const vecesEn = (t, l) => { let n = 0; for (const r of l){ const k = t.match(r)?.length || 0; if (!k) return 0; n = Math.max(n, l.length > 1 ? 1 : k); } return n; };

/* ---------- leer los libros enteros ---------- */
/* lo leído queda en este equipo, al lado del archivo, y no se sube a ningún lado */
const guardado = async id => G.idb && !VER ? idbTx('blob', 'readonly', s => s.get('tx-' + id)) : null;
async function textoPagina(d, i){ try{ return (await (await d.getPage(i)).getTextContent()).items.map(x => x.str + (x.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' ').trim(); }catch(e){ console.warn(e); return ''; } }
async function recordar(id, l){ if (l.listo) return; l.listo = true; if (G.idb && !VER) await idbTx('blob', 'readwrite', s => s.put([...l], 'tx-' + id)).catch(e => console.warn(e)); }
async function traerLeido(id){ const l = LEIDO.get(id); if (l?.listo) return l; const g = await guardado(id).catch(() => null); if (g){ const n = [...g]; n.listo = true; LEIDO.set(id, n); return n; } if (!l) LEIDO.set(id, []); return LEIDO.get(id); }
let leyendo = null; const leerLibros = () => leyendo ||= (async () => {
  for (const o of all('f')){ const f = o.file; if (!f.type.endsWith('pdf') || entero(f) || f.n && f.n <= (f.pags?.length || 0) && f.pags.every(p => p.length < 3990)) continue;
    const l = await traerLeido(f.id); if (l.listo){ rebuscar(); continue; } if (VER || !G.idb || document.querySelector('.lector')) continue; const b = await idbTx('blob', 'readonly', s => s.get(f.id)); if (!b) continue; /* no se baja nada de la nube para esto */ let d; try{ d = await openPdf(b); }catch(e){ continue; }
    for (let i = 1; i <= d.numPages && !document.querySelector('.lector'); i++){ l[i - 1] ??= await textoPagina(d, i); if (i % 4 === 0) await new Promise(r => cuandoPueda(r)); } if (l.length === d.numPages && !l.includes(undefined)){ await recordar(f.id, l); rebuscar(); } d.destroy?.(); }
})().catch(e => console.warn('libros', e)).finally(() => leyendo = null);
const rebuscar = () => { if (!$('#res').hidden && $('#q').value.trim()) search(true); };
setTimeout(() => cuandoPueda(leerLibros), 6000);

/* ---------- el listado ---------- */
let HIT = [], hi = 0;
function closeSearch(clear){ $('#res').hidden = true; if (clear){ $('#q').value = ''; $('#q').blur(); } }
function glow(t, ws){ const p = plain(t); if (p.length !== t.length) return esc(t); const c = []; for (const w of ws){ const i = p.indexOf(w); if (i >= 0) c.push([i, i + w.length]); } return marcado(t, c); }
function marcado(t, c){ c.sort((a, b) => a[0] - b[0]); let r = '', d = 0; for (const [a, b] of c){ if (a < d) continue; r += esc(t.slice(d, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; d = b; } return r + esc(t.slice(d)); }
function bit(t, ws){ const p = plain(t), i = Math.max(0, Math.min(...ws.map(w => p.indexOf(w)).filter(i => i >= 0), t.length)), a = i > 34 && i < t.length ? t.lastIndexOf(' ', i - 18) + 1 : 0; return (a ? '…' : '') + glow(t.slice(a, a + 110).replace(/\s/g, ' '), ws); }
/* el pedazo de una página que rodea a la primera, con lo hallado marcado */
function pedazo(t, l, n = 150){
  const p = plain(t); if (p.length !== t.length) return esc(t.slice(0, n)); const i = Math.min(...l.map(r => { r.lastIndex = 0; const m = r.exec(p); r.lastIndex = 0; return m ? m.index : 1e9; })), a = i > 40 && i < 1e9 ? t.lastIndexOf(' ', i - 24) + 1 : 0, pz = p.slice(a, a + n); return (a ? '…' : '') + marcado(t.slice(a, a + n), l.flatMap(r => [...pz.matchAll(r)].filter(m => a + m.index === 0 || m.index || !/[\p{L}\p{N}]/u.test(p[a - 1])).map(m => [m.index, m.index + m[0].length])));
}
/* en qué está guardado algo, de afuera para adentro: el fichero y su separador, el sobre, el cartón o el cordel. Lo que está suelto en el corcho no dice nada */
function lugarDe(o, todo){
  const l = [], es = (i, t) => l.push([i, t.trim().split('\n')[0].slice(0, 60)]), sb = o.sob && S.get(o.sob); if (sb){ l.push(...lugarDe(sb, true)); es('repisa/e.webp', sb.text.trim() || tr('Sobre')); return l; }
  if (vaAlFichero(o) && !o.on){ if (todo) es('frente.webp', tr('Fichero')); const v = o.sto || o.created, s = all('s').filter(q => (q.sto || q.created) < v).sort((a, b) => (b.sto || b.created) - (a.sto || a.created))[0]; if (s?.name) es('', s.name); return l; }
  if ('hts'.includes(o.k)) return l; if (todo) es('icono.png', tr('Corcho')); const c = o.line && S.get(o.line), [w, h] = dim(o), x = o.x + w / 2, y = o.y + h / 2, g = c || all('g').filter(q => q.id !== o.id && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (g?.name) es('repisa/' + (c ? 'l' : 'g') + '.webp', g.name); return l;
}
const senda = o => { const l = lugarDe(o); return l.length ? `<em>${l.map(([i, t]) => `<span>${i ? `<img src="img/${i}" alt="">` : ''}<u>${esc(t)}</u></span>`).join('<q>›</q>')}</em>` : ''; };
/* si algo coincide, y qué tan arriba va: lo que empieza así, lo del título, lo del texto */
function coincide(o, q, ws, pal){
  const n = norm(o), falta = ws.filter(w => !n.x.includes(w)); let pg = null; if (o.k === 'f' && o.file.type.endsWith('pdf')){ const l = falta.length ? pal.filter((_, i) => falta.includes(ws[i])) : pal; let c = 0, v = 0, a = -1; llanas(paginas(o.file)).forEach((p, i) => { const k = vecesEn(p, l); if (k){ if (a < 0) a = i; c++; v += k; } }); if (c) pg = {a, c, v}; } if (falta.length && !pg) return null;
  const emp = t => ws.every(w => (' ' + t).search(new RegExp('[^\\p{L}\\p{N}]' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u')) >= 0); return [n.t.startsWith(q) ? 0 : emp(n.t) ? 1 : ws.every(w => n.t.includes(w)) ? 2 : falta.length ? 5 : emp(n.x) ? 3 : 4, pg];
}
/* cada cosa con su dibujo: los mismos objetos de la repisa, y con su color cuando lo tiene */
const DE_REPISA = 'ghlt', iconoDe = o => { const im = (s, c = '') => `<i class="ico ${c}"><img src="img/${s}" alt="" title="${esc(queEs(o))}"></i>`, f = o.file;
  if (o.k === 'c') return `<i style="--c:${PAPER[o.paper]}" title="${esc(queEs(o))}"></i>`; if (esSobre(o)) return im(`sobre-c-${o.color in SOBRE ? o.color : 'kraft'}.webp`, 'sb'); if (o.k === 'n') return `<i class="${esTira(o) ? 'cintita' : 'notita'}" style="--c:${NOTA[o.color]}" title="${esc(queEs(o))}"></i>`;
  if (f) return esAudio(o) ? im('casete.webp') : esVideo(o) ? im('repisa/v.webp') : f.type.endsWith('pdf') ? `<i class="hojaP" title="${esc(queEs(o))}"></i>` : im('repisa/f.webp'); if (o.k === 's') return `<i class="separa" title="${esc(tr('Separador'))}"></i>`; if (o.k === 'g' && deHilo(o)) return `<i class="arito" style="--c:${HILO[o.pc] || HILO.roja}"></i>`; return DE_REPISA.includes(o.k) ? im(`repisa/${o.k}.webp`) : '<i></i>'; };
/* las fotos y las tapas de los libros se ven como son, si ya están en este equipo */
const vestirFila = (r, o) => { if (o.k !== 'f' || esAudio(o) || esVideo(o)) return; const pdf = o.file.type.endsWith('pdf'); (async () => { let u = ICOS.get(o.file.id); if (!u){ if (!G.idb || VER) return; let b = await idbTx('blob', 'readonly', s => s.get('th-' + o.file.id)); if (!b && !pdf) b = await idbTx('blob', 'readonly', s => s.get(o.file.id)); if (!b) return; ICOS.set(o.file.id, u = await reducir(b)); } const i = r.querySelector('i'); i.className = pdf ? 'hojaP tapita' : 'ico fot'; i.innerHTML = `<img src="${u}" alt="">`; })().catch(() => {}); };
const ICOS = new Map(), reducir = async b => { const m = await createImageBitmap(b, {resizeWidth:96, resizeQuality:'medium'}), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); m.close(); return c.toDataURL('image/jpeg', .8); };
function fila(k, o, pg, q0, ws, pal){
  const n = norm(o), f = o.file, pdf = f?.type.endsWith('pdf'); let t = o.k === 'h' ? (o.text.split('\n').find(l => ws.some(w => plain(l).includes(w))) || o.text).trim() : o.k === 'c' ? gist(o) || tr('Sin título') : o.k === 'n' ? o.text.trim() || (esSobre(o) ? tr('Sobre') : tr('Nota')) : o.k === 'f' ? esAudio(o) ? rotulo(o) : esVideo(o) ? nombreV(o) : o.txt || f.name || tr('Foto') : o.name || o.label || (o.k === 'g' ? deHilo(o) ? tr('Recuadro') : tr('Cartón') : tr('Cordel')), s = '';
  if (pg){ const l = paginas(f), c = pg.c + (entero(f) || (f.n || 0) <= l.length ? '' : '+'); s = (pg.c > 1 ? tr`en ${c} páginas: ${'\0'}` : tr`página ${pg.a + 1}: ${'\0'}`).split('\0').map(esc).join(pedazo(l[pg.a], pal, 110)); }
  /* por qué apareció, si no se ve en el título */
  const tt = plain(t), i = n.p.findIndex((p, i) => i && ws.some(w => p.includes(w) && !tt.includes(w))); let mar = ''; if (!s && i > 0){ const [e, x] = n.l[i]; s = (e ? esc(e) + ': ' : '') + bit(x, ws); if (e === tr('marcador')) mar = o.mar.find(m => m.t === x)?.id || ''; else if (e === tr('nota')) mar = o.nts.find(m => m.t === x)?.id || ''; } else if (!s && o.k === 'c' && o.title && o.text) s = bit(o.text, ws);
  const r = mk('r', `${iconoDe(o)}<span><b>${glow(t.replace(/\s+/g, ' ').slice(0, 90), ws)}</b>${s ? `<small>${s}</small>` : ''}${senda(o)}</span>`);
  const go = () => { closeSearch(true); if (pg || mar){ if (!o.sob) flyItem(o.id); return verPdf(S.get(o.id), false, mar, pg ? pal.length === ws.length && ws.some(w => n.x.includes(w)) && !ws.every(w => llanas(paginas(f))[pg.a].includes(w)) ? ws.filter(w => !n.x.includes(w)).join(' ') : q0.trim() : ''); }
    if (o.sob){ if (S.get(o.sob).on === 0) openDrawer(GEN, o.sob); return abrirSobre(o.sob, o.id); } /* atrás queda el fichero abierto en ese sobre */ if (o.k === 'h') return verHoja(o.id, q0); if (o.k === 't') return flyItem(o.a); if (o.k === 's' || vaAlFichero(o) && !o.on) return openDrawer(GEN, o.id); if (o.k === 'c' && innerWidth < 900) openDrawer(''); if (o.k === 'c' && o.clip && CLIPS.has(o.clip) && rank(o)) act(() => up(o.id, {cz:CLIPS.get(o.clip)[0].cz - 1})); flyItem(o.id); };
  if (k === 'b' && o.k !== 's'){ const b = mk('bt', tr('Sacar'), 'button'); b.onclick = v => { v.stopPropagation(); closeSearch(true); takeOut(o.id, undefined, undefined, true); }; r.append(b); } r.onclick = go; r.dataset.id = o.id; vestirFila(r, o); return [r, go];
}
const TANDA = 20;
function search(sigue){
  const q0 = $('#q').value, q = plain(q0.trim()), R = $('#res'); if (!q) return closeSearch(); const ws = [...new Set(q.split(/\s+/))], pal = buscaPal(ws.join(' ')), g = {c:[], b:[], s:[], f:[], h:[]}, era = sigue === true && HIT[hi]?.[0].dataset.id, alto = R.scrollTop;
  for (const o of S.values()){ if (o.del || 'pbe'.includes(o.k) || o.k === 't' && (!o.label || !THREADS.includes(o)) || o.sob && (!S.get(o.sob) || S.get(o.sob).del)) continue; const c = coincide(o, q, ws, pal); if (c) g[o.sob ? 's' : o.k === 'f' ? 'f' : o.k === 'h' ? 'h' : o.k === 's' || vaAlFichero(o) && !o.on ? 'b' : 'c'].push([c[0], o, c[1]]); }
  HIT = []; hi = 0; R.innerHTML = ''; R.hidden = false; for (const [k, n] of [['c', tr('En el corcho')], ['b', tr('En el fichero')], ['s', tr('En los sobres')], ['f', tr('Fotos, videos y documentos')], ['h', tr('En el block')]]){ const l = g[k].sort((a, b) => a[0] - b[0] || (b[1].updated || 0) - (a[1].updated || 0)); if (!l.length) continue; R.append(mk('', `${n} · ${l.length}`, 'h4'));
    /* de a tandas: con miles de resultados el listado sale igual de rápido */
    let v = 0; const m = mk('bt mas_', '', 'button'), tanda = () => { const x = l.slice(v, v + TANDA).map(([, o, pg]) => fila(k, o, pg, q0, ws, pal)), d = HIT.findIndex(h => h[0] === m); v += TANDA; HIT.splice(d < 0 ? HIT.length : d, d < 0 ? 0 : 1, ...x); if (m.isConnected) m.before(...x.map(y => y[0])); else R.append(...x.map(y => y[0])); if (v < l.length){ m.textContent = tr`Ver ${Math.min(TANDA, l.length - v)} más`; if (!m.isConnected) R.append(m); HIT.splice(HIT.indexOf(x.at(-1)) + 1, 0, [m, ampliar]); } else m.remove(); return x; }, ampliar = () => { const x = tanda(); prender(HIT.indexOf(x[0])); }; m.onclick = e => { e.stopPropagation(); ampliar(); }; tanda(); }
  if (!HIT.length) R.append(mk('', tr('No encontré nada con eso.'), 'p')); else { const i = era ? HIT.findIndex(h => h[0].dataset.id === era) : 0; prender(Math.max(0, i), true); } R.scrollTop = sigue === true ? alto : 0;
}
function prender(i, quieta){ HIT[hi]?.[0].classList.remove('on'); hi = i; HIT[hi][0].classList.add('on'); if (!quieta) HIT[hi][0].scrollIntoView({block:'nearest'}); }
$('#q').oninput = search; $('#q').onfocus = () => { endEdit(); leerLibros(); $('#q').value.trim() && search(); }; $('#q').onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); HIT[hi]?.[1](); } if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && HIT.length){ e.preventDefault(); prender((hi + (e.key === 'ArrowDown' ? 1 : HIT.length - 1)) % HIT.length); } };
