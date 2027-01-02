/* Vista: dibuja el corcho. Solo existe en la página lo que se ve; cada pieza se rehace nada más si su objeto cambió. */
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
const mk = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const mesa = $('#mesa'), W = $('#w'), LI = $('#li'), LG = $('#lg'), LT = $('#lt'), LC = $('#lc'), HS = $('#hilos'), fondo = $('#fondo'), NS = 'http://www.w3.org/2000/svg';
const V = {x:0, y:0, s:1}, SMIN = .1, SMAX = 2, SEL = new Set(), FLIP = new Set(), EL = new Map(), TH = new Map();
let MOV = null, MT = null, ED = null, ITEMS = [], THREADS = [], CLIPS = new Map(), topZ = 1;
const GUARDO = {}, store = (k, v) => VER ? v === undefined ? GUARDO[k] ?? null : void (GUARDO[k] = v) : LS((CID && (k === 'vista' || k === 'hoja') ? CID + '-' : '') + k, v);

let TALLA = null; /* la ficha que se está estirando, y en qué tamaño va */
/* una nota también puede ser una tira de cinta de papel con un título; mide lo que mide lo escrito, por el tamaño que se le dio desde la esquina (`tz`) */
const TIRA = 40, esTira = o => o.k === 'n' && o.mat === 'cinta', TIRAS = new Map(); let regla2 = null;
function anchoTira(t){ let w = TIRAS.get(t); if (w) return w; regla2 ||= document.createElement('canvas').getContext('2d'); regla2.font = '700 34px Caveat'; w = Math.max(110, Math.ceil(regla2.measureText(t).width) + 46); if (document.fonts.check('700 34px Caveat')) TIRAS.set(t, w); return w; }
/* girada (`rot`), para el resto del corcho ocupa el rectángulo que la encierra; adentro va centrada, con su medida de verdad */
const medTira = o => [rnd(anchoTira(o.text) * (o.tz || 1)), rnd(48 * (o.tz || 1))], encierra = (w, h, r) => { const c = Math.abs(Math.cos(r * Math.PI / 180)), s = Math.abs(Math.sin(r * Math.PI / 180)); return [rnd(w * c + h * s), rnd(w * s + h * c)]; };
const SOB = [510, 360], ALTO_SOB = 152; /* entra hasta la ficha grande */ let ABRE = null; /* el sobre abierto (sobre.js) */ const enSobre = o => !!o?.sob && ABRE?.id === o.sob;
const dim = o => esSobre(o) ? SOB : esTira(o) ? o.rot ? encierra(...medTira(o), o.rot) : medTira(o) : o.k === 'c' ? SZ[TALLA?.id === o.id ? TALLA.n : o.size] : o.k === 'n' ? [o.w || 170, o.h || 170] : o.k === 'l' ? [o.w, 60] : esAudio(o) ? CAS : [o.w, o.h];
/* el casete tiene un solo tamaño y se clava por los carretes: con una chinche cuelga torcido, con dos queda derecho */
const CAS = [250, 161], CUBO = {ca:{x:.2913, y:.458}, cd:{x:.706, y:.458}}, esAudio = o => o.k === 'f' && o.file.type.startsWith('audio'), esVideo = o => o.k === 'f' && o.file.type.startsWith('video'), clavosDe = o => { const l = (o.pins || []).filter(p => CUBO[p.id]).map(p => ({...p, ...CUBO[p.id]})); return l.length ? l : [{id:'ca', ...CUBO.ca, c:o.pc || 'roja'}]; }, cae = o => { const l = clavosDe(o); return l.length > 1 ? 0 : l[0].id === 'ca' ? 17 : -17; }, rotulo = o => o.txt || (o.file.name || tr('Audio')).replace(/\.\w{2,5}$/, '');
const pos = o => MOV && MOV.ids.has(o.id) ? [o.x + MOV.dx, o.y + MOV.dy] : [o.x, o.y];
const placed = o => o && !o.del && !o.sob && (o.k === 'c' ? o.on : esSobre(o) ? o.on !== 0 : 'ngfl'.includes(o.k));
/* bloqueado: no se mueve, no cambia de tamaño y no se tira; escribir se puede igual */
const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>', quieto = o => !!(proj().fijo || o.fijo || o.clip && CLIPS.get(o.clip)?.some(p => p.fijo));
const tilt = id => { let h = 0; for (let i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i) | 0; return ((h >>> 0) % 140 - 70) / 100; };
/* las fotos y las notas quedan apenas torcidas, siempre igual para cada una */
const giro = o => { if (esAudio(o)) return 0; const t = tilt(o.id); return esSobre(o) ? t * 1.7 : esTira(o) ? o.rot ?? t * 3 : o.k === 'n' ? t * 3 : o.k === 'f' && !o.file.type.endsWith('pdf') ? (t < 0 ? -1 : 1) * (.8 + Math.abs(t) * 3.2) : t; };
const HANG = 26, sag = w => Math.min(54, w * .03), lineY = (l, cx) => { const t = Math.max(0, Math.min(1, (cx - l.x) / l.w)); return l.y + sag(l.w) * 4 * t * (1 - t); }, hangs = o => o.line && placed(S.get(o.line));
const toWorld = (cx, cy) => [(cx - V.x) / V.s, (cy - V.y) / V.s];
const TACTIL = !!window.CELU || matchMedia('(pointer:coarse)').matches;
const shelfH = () => $('#rep').offsetHeight;
const middle = () => toWorld(innerWidth / 2, (innerHeight - shelfH()) / 2);

/* dónde va el papelito con el nombre de un cordel: contra el clavo si entra antes del primer broche; si no, en el hueco más ancho. [x, y, ancho, giro, letra] desde el clavo */
let regla3; function papelito(l){
  regla3 ||= document.createElement('canvas').getContext('2d'); regla3.font = '700 23px Caveat'; const quiere = Math.ceil(regla3.measureText(l.name).width) + 30, br = ITEMS.filter(o => o.line === l.id).map(o => o.x + dim(o)[0] / 2 - l.x).filter(x => x > 0 && x < l.w).sort((a, b) => a - b), bs = [2, ...br, l.w - 2], h = bs.slice(1).map((b, i) => [bs[i] + 16, b - bs[i] - 32]), [x0, libre] = h[0][1] >= quiere ? h[0] : h.reduce((m, q) => q[1] > m[1] ? q : m);
  const w = Math.max(40, Math.min(quiere, libre)), x = rnd1(x0 + (h[0][0] === x0 ? Math.min(6, (libre - w) / 2) : (libre - w) / 2)), y = c => lineY(l, l.x + c) - l.y, a = y(x), b = y(x + w); return [x, rnd1((a + b) / 2 - 5), rnd1(w), +(Math.atan2(b - a, w) * 180 / Math.PI).toFixed(2), rnd1(Math.max(16, Math.min(23, 23 * (w - 30) / (quiere - 30))))];
}
const rnd1 = v => Math.round(v * 10) / 10;

/* lista de lo que está en el corcho; se rehace solo cuando cambia algo */
let COLG = new Set(); /* cordeles que tienen algo colgado */
let ATADAS = new Set(); /* lo que tiene un hilo en su chinche principal: ahí nunca va cinta */
function index(){
  /* un hilo se ve si se ven sus dos puntas; una punta puede ser el cartelito clavado de otro hilo */
  const hay = (o, n = 0) => o?.k === 't' ? n < 20 && !o.del && conPin(o) && hay(S.get(o.a), n + 1) && hay(S.get(o.b), n + 1) : placed(o);
  ITEMS = []; THREADS = []; CLIPS = new Map(); ATADAS = new Set(); COLG = new Set(); topZ = 1;
  for (const o of S.values()){
    if (o.del) continue; if (o.k === 't'){ if (hay(S.get(o.a)) && hay(S.get(o.b))) { THREADS.push(o); if (!o.ap) ATADAS.add(o.a); if (!o.bp) ATADAS.add(o.b); } continue; }
    if (!placed(o)) continue; ITEMS.push(o); if (o.line) COLG.add(o.line); if (o.z > topZ) topZ = o.z; if (o.clip) (CLIPS.get(o.clip) || CLIPS.set(o.clip, []).get(o.clip)).push(o);
  }
  for (const [k, l] of CLIPS){ if (l.length < 2) CLIPS.delete(k); else { l.sort((a, b) => a.cz - b.cz); l.z = Math.max(...l.map(o => o.z || 1)); } }
}
/* en cuál va el clip: se cuenta desde la que estaba adelante al sujetarlas, o desde la más vieja si esa ya no está. Pasarlas da la vuelta entera */
const cual = l => { let i = l.findIndex(o => o.cp); if (i < 0) i = l.reduce((a, o, j) => (o.created || 0) < (l[a].created || 0) ? j : a, 0); return (l.length - i) % l.length + 1; };
const SIGUE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 13a6.5 6.5 0 0 1 11.5-4.5M16.5 3.5v5.2h-5.2"/></svg>', pestaña = l => `<div class="pes" title="${tr('Pasar a la siguiente')}"><span>${cual(l)}<i> ${tr('de')} </i><u>/</u>${l.length}</span>${SIGUE}</div>`;
const rank = o => { const l = o.clip && CLIPS.get(o.clip); return l ? l.findIndex(x => x.id === o.id) : 0; };
/* fotos: qué parte se ve (crop, en fracciones de la foto entera), el marco de abajo y las chinches clavadas en la imagen */
const TODA = {x:0, y:0, w:1, h:1}, esFoto = o => o.k === 'f' && o.file.type.startsWith('image'), pieH = o => esVideo(o) ? 51 : o.file.type.endsWith('pdf') ? 28 : o.pol ? 42 : 9, conCinta = o => !esSobre(o) && !ATADAS.has(o.id) && (o.k === 'n' ? o.hold !== 'chinche' : o.k === 'f' && o.hold === 'cinta'), lim01 = v => Math.max(0, Math.min(1, v));
const corte = c => `position:absolute;max-width:none;width:${100 / c.w}%;height:${100 / c.h}%;left:${-100 * c.x / c.w}%;top:${-100 * c.y / c.h}%`;
const enFoto = (o, p) => { const c = o.crop || TODA; return [lim01((p.x - c.x) / c.w), lim01((p.y - c.y) / c.h)]; };
const conPin = t => Number.isFinite(t.px), conTag = t => !!t.label || conPin(t);
/* las chinches que se ponen a mano en un punto: dónde van adentro de la cosa, y cómo se dibujan */
const enCosa = (o, p) => { if (esAudio(o)) return [p.x * CAS[0], p.y * CAS[1]]; if (o.k === 'g') return [Math.min(p.x, o.w - 6), Math.min(p.y, o.h - 6)]; const [a, b] = enFoto(o, p); return [9 + a * (o.w - 18), 9 + b * (o.h - 9 - pieH(o))]; };
/* la chinche del cartón más cercana a un punto del corcho, sea de esquina o puesta a mano */
const cercana = (o, p) => { let m = '', d = Infinity; for (const id of esAudio(o) ? clavosDe(o).map(q => q.id) : [...ESQ, ...(o.pins || []).map(q => q.id)]){ const [x, y] = anchor(o, id), e = Math.hypot(x - p[0], y - p[1]); if (e < d){ d = e; m = id; } } return m; };
/* dónde termina cada punta de un hilo; si va a un cartón sin decir a qué chinche, a la más cercana */
const cabo = (t, l) => { const o = S.get(t[l]), p = t[l + 'p'] || ''; if (o.k !== 'g' || ESQ.includes(p) || o.pins?.some(q => q.id === p)) return anchor(o, p); const m = l === 'a' ? 'b' : 'a'; return anchor(o, cercana(o, t.suelta === m ? t.en : anchor(S.get(t[m]), t[m + 'p']))); };
const chinche = (p, x, y) => `<button class="pin" data-p="${esc(p.id)}" tabindex="-1" aria-label="${tr('Chinche: arrastrá para atar un hilo')}" style="--p:${HILO[p.c] || HILO.roja};left:${x};top:${y}">${p.t ? `<span class="papelito">${esc(p.t)}</span>` : ''}</button>`, clavadas = o => (o.pins || []).map(p => chinche(p, ...enCosa(o, p).map(v => v + 'px'))).join('');
/* las cuatro chinches de las esquinas del cartón también reciben hilos: e0 e1 arriba, e2 e3 abajo */
const deHilo = o => o.k === 'g' && o.mat === 'hilo'; /* recibe marcas: una ficha, o un cartón macizo */ const conMarcas = o => o?.k === 'c' || esSobre(o) || o?.k === 'g' && !deHilo(o); /* un cartón puede ser, en vez de cartón, un recuadro de hilo tensado entre cuatro chinches */
const ESQ = ['e0', 'e1', 'e2', 'e3'], esquina = (o, i) => { const [w, h] = dim(o); if (deHilo(o)) return [i % 2 ? w : 0, i > 1 ? h : 0]; return [i % 2 ? w - 14.5 : 14.5, i > 1 ? h - 14.5 : 14.5]; };
const anchor = (o, pin) => { if (o.k === 't') return punto(o); const [x, y] = pos(o); if (esTira(o) && o.rot){ const [w, h] = dim(o), r = o.rot * Math.PI / 180, d = medTira(o)[1] / 2 + 3; return [x + w / 2 + d * Math.sin(r), y + h / 2 - d * Math.cos(r)]; } if (o.k === 'g' && ESQ.includes(pin)){ const [a, b] = esquina(o, ESQ.indexOf(pin)); return [x + a, y + b]; } const p = esAudio(o) ? clavosDe(o).find(p => p.id === pin) || clavosDe(o)[0] : pin && o.pins?.find(p => p.id === pin); if (p){ const [w, h] = dim(o), [a, dy] = enCosa(o, p), r = giro(o) * Math.PI / 180, dx = a - w / 2; return [x + w / 2 + dx * Math.cos(r) - dy * Math.sin(r), y + dx * Math.sin(r) + dy * Math.cos(r)]; } return [x + dim(o)[0] / 2, y + (o.k === 'g' ? 9 : hangs(o) ? -8 : -3 - alPin(o))]; };

/* ---------- piezas ---------- */
const alPin = o => esSobre(o) ? -20 : o.k === 'f' && ['d3', 'd4'].includes(formaPdf(o)) && !conCinta(o) ? 26 : 0; /* un fajo cuelga de su broche: la chinche queda más arriba */
/* la forma del PDF dice cuántas hojas tiene: suelta, abrochadas, fajo con broche o libro */
const formaPdf = o => { if (!o.file.type.endsWith('pdf')) return ''; const n = +o.file.n || 1; return n > 120 ? 'd4' : n > 30 ? 'd3' : n > 1 ? 'd2' : 'd1'; };
const CLIPSVG = '<svg width="26" height="70" viewBox="0 0 24 70" fill="none" stroke-linecap="round"><path d="M4 22V52a8 8 0 0 0 16 0V12a7 7 0 0 0-13 0V46a4.5 4.5 0 0 0 9 0V22" stroke="#6f757c" stroke-width="3.4"/><path d="M4 22V52a8 8 0 0 0 16 0V12a7 7 0 0 0-13 0V46a4.5 4.5 0 0 0 9 0V22" stroke="#e8edf2" stroke-width="1.5"/></svg>';
const LAPIZ = {tilde:'<path d="M6 32L22 50 56 10"/>', cruz:'<path d="M10 10L52 52M52 9L11 53"/>', circulo:'<path d="M34 7C14 6 4 20 6 34s18 25 34 20 22-28 10-38S24 6 16 12"/>'};
let stk = null; const needStk = () => stk ||= script('lib/adhesivos.js').then(() => { for (const [id, e] of EL) if (e.o.mk?.some(m => m.k === 'j')) e.o = {}; sync(); }, () => {});
/* cada adhesivo se dibuja una sola vez como imagen: borde blanco troquelado, relieve y un reflejo en diagonal, como el vinilo. Así pasear por el corcho no cuesta nada */
const STK = new Map(), STK0 = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function stkSvg([w, h, x]){
  const u = w / 36, Y = (h - w) / 2, m = w * .105, p = m * 1.7, L = '<feDistantLight azimuth="235" elevation="', blanco_ = x.replace(/\s(fill|stroke|opacity|fill-opacity|stroke-width|style)="[^"]*"/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="${-p} ${(h - w) / 2 - p} ${w + 2 * p} ${w + 2 * p}"><defs><filter id="rel_" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${.75 * u}" result="b"/><feSpecularLighting in="b" surfaceScale="${1.5 * u}" specularConstant=".6" specularExponent="22" lighting-color="#fff" result="s">${L}48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feDiffuseLighting in="b" surfaceScale="${1.1 * u}" diffuseConstant="1.28" lighting-color="#fff" result="d">${L}52"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="d" mode="multiply" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in" result="m2"/><feComposite in="s2" in2="m2" operator="arithmetic" k2=".55" k3="1"/></filter><filter id="som_" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="${.25 * u}" dy="${.35 * u}" stdDeviation="${.22 * u}" flood-opacity=".5"/><feDropShadow dx="${.4 * u}" dy="${u}" stdDeviation="${.8 * u}" flood-opacity=".32"/></filter><mask id="ma_" maskUnits="userSpaceOnUse" x="${-9 * u}" y="${Y - 9 * u}" width="${54 * u}" height="${54 * u}"><g fill="#fff" stroke="#fff" stroke-width="${m * 2 - 1.1 * u}" stroke-linejoin="round">${blanco_}</g></mask><linearGradient id="lu_" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".78"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs><g filter="url(#som_)"><g filter="url(#rel_)"><g fill="#fdfcf8" stroke="#fdfcf8" stroke-width="${m * 2}" stroke-linejoin="round" stroke-linecap="round">${blanco_}</g>${x}</g><g mask="url(#ma_)"><path d="M${-9 * u} ${Y - 9 * u}H${42 * u}C${34 * u} ${Y + 8 * u} ${14 * u} ${Y + 10 * u} ${-9 * u} ${Y + 29 * u}Z" fill="url(#lu_)"/><path d="M${41 * u} ${Y + 15 * u}L${15 * u} ${Y + 41 * u}H${20 * u}L${46 * u} ${Y + 15 * u}Z" fill="#fff" opacity=".26"/></g></g></svg>`;
}
function stkUrl(id){
  if (STK.has(id)) return STK.get(id); STK.set(id, STK0); const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(stkSvg(DC_STK.a[id]));
  i.decode().then(() => { const c = document.createElement('canvas'); c.width = c.height = 240; c.getContext('2d').drawImage(i, 0, 0, 240, 240); return new Promise(r => c.toBlob(r)); }).then(b => { const u = URL.createObjectURL(b); STK.set(id, u); document.querySelectorAll(`img[data-s="${id}"]`).forEach(e => e.src = u); }).catch(() => STK.delete(id)); return STK0;
}
/* los adhesivos se van dibujando de fondo, de a uno y solo cuando no se está haciendo nada, para que la caja de marcas abra ya lista: primero el tema elegido */
const cuandoPueda = f => window.requestIdleCallback ? requestIdleCallback(f) : setTimeout(() => f({timeRemaining:() => 50}), 60);
let tocado = 0; for (const t of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(t, () => tocado = performance.now(), {passive:true, capture:true});
async function preparar(tema = 0){
  await needStk(); if (!window.DC_STK) return; for (const u of ['madera-roble', 'kraft', 'crepe']) new Image().src = `img/${u}.webp`;
  const c = DC_STK.c, l = [...(c[tema] || c[0])[2], ...c.flatMap(x => x[2])].map(x => x[0]);
  const uno = d => { if (document.hidden || W.style.willChange === 'transform' || ED || performance.now() - tocado < 900 || d.timeRemaining() < 8) return setTimeout(() => cuandoPueda(uno), 250); while (l.length && (STK.has(l[0]) || !DC_STK.a[l[0]])) l.shift(); if (!l.length) return window.marcasListas = true; stkUrl(l.shift()); setTimeout(() => cuandoPueda(uno), 40); }; cuandoPueda(uno);
}
const FECHADO = /^\d{1,2} \p{Lu}{3} \d{4}$/u, NUMERADO = /^N\.º (\d+)$/;
const manija = () => `<b class="mz" title="${tr('Cambiar el tamaño')}"></b>`; /* la manija de un sello o un adhesivo */
function markHtml(m, i){
  const at = `data-m="${i}" style="left:${(m.x * 100).toFixed(1)}%;top:${(m.y * 100).toFixed(1)}%;`;
  const T = m.t || 1, tam = T === 1 ? '' : `;scale:${T};--t:${T}`;
  if (m.k === 'f') return `<i class="mk f" ${at}--c:${BAND[m.c] || BAND.roja}"></i>`;
  if (m.k === 's') return `<i class="mk s${FECHADO.test(m.v) ? ' fecha' : NUMERADO.test(m.v) ? ' num' : ''}" ${at}--c:${TINTA[m.c] || TINTA.roja};rotate:${m.r || -5}deg${tam}">${esc(m.v.replace(/^N\.º(?= \d+$)/, tr('N.º')))}${manija()}</i>`;
  if (m.k === 'h') return LAPIZ[m.v] ? `<i class="mk h" ${at}${tam.slice(1)}">${`<svg width="52" height="52" viewBox="0 0 62 62" fill="none" stroke="#c22f24" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${LAPIZ[m.v]}</svg>`}${manija()}</i>` : '';
  if (m.v[0] === '@'){ const o = S.get(m.v.slice(1)); return o?.k === 'e' && esAdhesivo(o.img) ? `<i class="mk j propio" ${at}rotate:${m.r || 0}deg${tam}"><img src="${o.img}" alt="${esc(o.name)}" draggable="false">${manija()}</i>` : ''; }
  if (!window.DC_STK){ needStk(); return ''; } const a = DC_STK.a[m.v]; return a ? `<i class="mk j" ${at}rotate:${m.r || 0}deg${tam}"><img class="stk" ${T > 1.8 ? `src="data:image/svg+xml,${encodeURIComponent(stkSvg(a)).replace(/'/g, '%27')}"` : `data-s="${m.v}" src="${stkUrl(m.v)}"`} alt="" draggable="false">${manija()}</i>` : '';
}
const cardVars = o => { const f = fit(FLIP.has(o.id) ? o.back : o.text, o.size, o.font, FLIP.has(o.id)); return `--c:${PAPER[o.paper] || PAPER.blanca};--ink:${INK[o.ink] || INK.negra};--ff:${fontOf(o.font)[2]};--l:${f.lh}px;--fs:${f.fs}px;`; };
const BROCHE = '<svg class="broche" viewBox="0 0 17 58" aria-hidden="true"><rect x="2.500" y="3" width="14" height="55" rx="2.500" fill="#0005"/><path d="M1 2Q1 0 3 0H7.900V58H4.500Q2 58 2 54L1 30Z" fill="#ddb479"/><path d="M16 2Q16 0 14 0H9.100V58H12.500Q15 58 15 54L16 30Z" fill="#c2915a"/><path d="M3 2V54" stroke="#f2d5a2" stroke-width="1.200" opacity=".7"/><path d="M8.500 0V58" stroke="#5b3b19" stroke-width=".9"/><path d="M1.500 21H15.500M1.500 23.500H15.500M1.500 26H15.500" stroke="#83888d" stroke-width="1.700"/><path d="M1.500 20.500H15.500" stroke="#dfe3e6" stroke-width=".7"/></svg>';
document.documentElement.style.setProperty('--broche', `url("data:image/svg+xml,${encodeURIComponent(BROCHE.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`);
/* las direcciones de internet escritas en un texto: {a, b, u}. El punto o el paréntesis del final son de la frase, no de la dirección */
function enlaces(t){
  if (!t || !/:\/\/|www\./i.test(t)) return []; const r = [];
  for (const m of t.matchAll(/(?<![\p{L}\p{N}@./])(?:https?:\/\/|www\.)[^\s<>"«»“”]+/giu)){ let s = m[0].replace(/[.,;:!?'’…*_]+$/, ''); while (/[)\]}]$/.test(s) && s.split(/[([{]/).length <= s.split(/[)\]}]/).length - 1) s = s.slice(0, -1).replace(/[.,;:!?'’…]+$/, ''); try{ const u = new URL(/^www/i.test(s) ? 'https://' + s : s); if (/^https?:$/.test(u.protocol) && /[^.]\.[^.]|^localhost$/.test(u.hostname) && !u.username && !u.password) r.push({a:m.index, b:m.index + s.length, u:u.href}); }catch(e){} }
  return r;
}
function abrirEnlace(u){ if (!/^https?:\/\//.test(u)) return; const T = window.__TAURI__?.core; if (T) return T.invoke('open_link', {url:u}).catch(() => say(tr('No pude abrir el enlace'))); const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.append(a); a.click(); a.remove(); }
/* el texto con sus marcas y sus enlaces */
function rico(t, l){
  const en = enlaces(t).filter(x => !l?.some(m => m.t === 'l' && m.a < x.b && m.b > x.a)); if (en.length) l = [...l || [], ...en.map(x => ({...x, t:'e'}))]; if (!l?.length) return esc(t); const c = [...new Set([0, t.length, ...l.flatMap(m => [Math.min(m.a, t.length), Math.min(m.b, t.length)])])].sort((a, b) => a - b); let r = '';
  for (let i = 0; i < c.length - 1; i++){ const a = c[i], b = c[i + 1], q = l.filter(m => m.a <= a && m.b >= b); if (!q.length){ r += esc(t.slice(a, b)); continue; } const h = q.find(m => m.t === 'r'), e = q.find(m => m.t === 'l' || m.t === 'e'); r += `<span class="m ${q.map(m => 'm' + m.t).join(' ')}${h?.v && h.b === b ? ' fin' : ''}${e?.t === 'l' ? ' me' : ''}"${h ? ` style="--m:${RESALTA[h.c] || RESALTA.amarillo}"${h.v ? ` data-v="${esc(h.v)}"` : ''}` : ''}${e ? ` data-u="${esc(e.u)}" title="${esc(tr`Abrir ${e.u.length > 90 ? e.u.slice(0, 89) + '…' : e.u}`)}"` : ''}>${esc(t.slice(a, b))}</span>`; }
  return r;
}
/* los escritos en el texto y los que tienen nombre, en orden */
const todosEnlaces = (t, l) => [...enlaces(t), ...(l || []).filter(m => m.t === 'l')].sort((a, b) => a.a - b.a);
const gist = o => o.title || o.text.trim().slice(0, 70);
function cardHtml(o, r){
  const b = FLIP.has(o.id), t = b ? o.back : o.text, top = r === 0;
  return `<div class="ru"></div><div class="ti${o.title ? '' : ' vacia'}" data-ph="${tr('Título')}" style="font-size:${fitTitle(o.title, o.size, o.font, !!o.back)}px">${esc(o.title)}</div><div class="tx${t ? '' : ' vacia'}" data-ph="${b ? tr('Dorso') : tr('Escribí…')}">${rico(t, b ? o.mb : o.mt)}</div><div class="lejos" style="--lf:${fichaLejos(gist(o), o.size, o.font).toFixed(1)}"><span>${esc(gist(o))}</span></div>`
    + (o.back ? `<button class="oreja" tabindex="-1" title="${b ? tr('Ver el frente') : tr('Tiene algo al dorso')}" aria-label="${b ? tr('Ver el frente') : tr('Ver el dorso')}"></button>` : '') + (top ? `<button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>` : '')
    + (b ? '' : o.mk.map(markHtml).join('')) + (!top ? '' : hangs(o) ? BROCHE : `<button class="pin" tabindex="-1" aria-label="${tr('Chinche: arrastrá para atar un hilo')}" style="--p:${HILO[o.pc] || HILO.roja}"></button>`) + (top && o.clip && CLIPS.has(o.clip) ? `<button class="clip" tabindex="-1" title="${tr('Pasar a la ficha siguiente')}" aria-label="${tr('Pasar a la ficha siguiente')}">${CLIPSVG}</button>${pestaña(CLIPS.get(o.clip))}${VER || quieto(o) ? '' : `<i class="punta" title="${tr('Tirá de la punta para sacar esta ficha')}" style="--b:${PAPER[CLIPS.get(o.clip)[1]?.paper] || PAPER.blanca}"></i>`}` : '');
}
/* cada foto lleva sus cintas a su manera, siempre la misma: dos esquinas cruzadas, las dos de arriba o una sola al medio */
const azar = (id, n) => { let h = 7; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) % n; };
const cintas = o => { const t = ['', ' papel', ' kraft'][azar(o.id + 't', 3)], r = tilt(o.id + 'c') * 9; return [['ci', 'cd'], ['cs', 'cb'], ['ci', 'cs'], ['cm']][azar(o.id, 4)].map((c, i) => `<i class="cinta ${c}${t}" style="--g:${(i ? -r : r).toFixed(1)}deg"></i>`).join(''); };
const sujeta = o => conCinta(o) ? o.k === 'f' && esFoto(o) ? cintas(o) : `<i class="cinta" style="rotate:${(tilt(o.id) * 2.5).toFixed(1)}deg"></i>` : `<button class="pin" tabindex="-1" aria-label="${tr('Chinche: arrastrá para atar un hilo')}" style="--p:${HILO[o.pc] || HILO.roja}"></button>`;
/* de muy lejos el texto es un garabato: tantos renglones como texto haya, y nada si está vacía. Devuelve el alto en px */
function garabato(t, titulo, w, h, fila = w / 12){ const por = w / 9, n = t.trim() ? t.trim().split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / por)), 0) : 0, top = titulo ? fila * 1.4 : 0; return top + Math.min(n, Math.floor((h - top) / fila)) * fila; }
/* de lejos, una foto que ya no se entiende muestra su nombre: lo escrito en el marco, o el del documento */
/* la letra más grande con la que un nombre entra en w x h, partiendo solo entre palabras */
const cabeNombre = (t, w, h) => { const l = t.split(/\s+/).filter(Boolean).map(p => p.length); for (let f = 120; f > 6; f *= .92){ const c = w / (f * .46); let n = 1, x = 0; for (const p of l){ if (x && x + 1 + p > c){ n++; x = p; } else x += (x ? 1 : 0) + p; } if (Math.max(...l) <= c && n * f * 1.12 <= h) return f; } return 6; };
/* el hilo del recuadro cede apenas en cada lado */
function tensar(e, w, h){ const a = Math.min(14, w * .012), d = `M0 0Q${w / 2} ${a} ${w} 0Q${w - 2} ${h / 2} ${w} ${h}Q${w / 2} ${h + a} 0 ${h}Q2 ${h / 2} 0 0`; e.querySelectorAll(':scope>svg:not(.tinta) path').forEach(p => p.setAttribute('d', d)); }
/* la contratapa del libro toma el color de su tapa */
function colorTapa(im){ try{ const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 1, 1); return `rgb(${[...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => Math.round(v * .62)).join()})`; }catch(e){ return '#4a3d30'; } }
const nombreFoto = o => o.pol && o.txt || (o.file.type.endsWith('pdf') ? (o.file.name || 'PDF').replace(/\.pdf$/i, '') : '');
function build(o, r){
  let e;
  if (o.k === 'c'){ e = mk('it fi', cardHtml(o, r)); e.style.cssText = cardVars(o); if (!r && CLIPS.has(o.clip)){ e.style.setProperty('--pn', `${cual(CLIPS.get(o.clip))}${CLIPS.get(o.clip).length}`.length); e.style.setProperty('--w', SZ[o.size][0]); } if (FLIP.has(o.id)) e.classList.add('dorso'); if (o.back) e.classList.add('conback'); const [w, h] = SZ[o.size], tit = o.title && !FLIP.has(o.id); e.style.setProperty('--h', h); e.style.setProperty('--g', garabato(FLIP.has(o.id) ? o.back : o.text, tit, w - 34, h - 26) + 'px'); if (tit) e.classList.add('contit'); if (r) e.classList.add('debajo'); }
  else if (esTira(o)){ e = mk('it nota tira', `${conCinta(o) ? '' : sujeta(o)}<div class="tx">${rico(o.text, o.mt)}</div><button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button><button class="gira" tabindex="-1" aria-label="${tr('Girar la cinta')}"></button>`); e.style.setProperty('--k', o.tz || 1); e.style.setProperty('--c', o.color === 'amarilla' ? '#ead7a4' : NOTA[o.color] || '#ead7a4'); }
  else if (esSobre(o)){ const f = fitSobre(o.text); e = mk('it sobre s-' + o.color, `<div class="tx" style="font-size:${f.fs}px;line-height:${f.lh}px">${rico(o.text)}</div>${(o.mk || []).map(markHtml).join('')}${sujeta(o)}`); e.style.setProperty('--m', sobreLejos(o.text)); e.style.setProperty('--g', garabato(o.text, 0, 440, 150, 37) + 'px'); }
  else if (o.k === 'n'){ const f = fitNote(o.text, o.w, o.h); e = mk('it nota', `${sujeta(o)}<div class="tx" style="font-size:${f.fs}px;line-height:${f.lh}px">${rico(o.text, o.mt)}</div><button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>`); e.style.setProperty('--c', NOTA[o.color] || NOTA.amarilla); e.style.setProperty('--g', garabato(o.text, 0, (o.w || 170) - 32, (o.h || 170) - 34, Math.max(240, (o.w || 170) - 32) / 12) + 'px'); e.style.setProperty('--m', notaLejos(o.text, o.w, o.h)); e.style.setProperty('--h', (o.h || 170) - 18); }
  else if (deHilo(o)){ const c = HILO[o.pc] || HILO.roja; e = mk('it carton recuadro', `<svg width="1" height="1" aria-hidden="true"><path transform="translate(3 8)" stroke="#0008"/><path stroke="${c}"/><path class="hebra" stroke="#fff" stroke-opacity=".35"/><path class="h" stroke="#0000"/></svg>${o.name ? `<div class="nom"><span>${esc(o.name)}</span></div>` : ''}${ESQ.map((q, i) => `<i class="esq" data-p="${q}" style="left:${i % 2 ? 100 : 0}%;top:${i > 1 ? 100 : 0}%"></i>`).join('')}<button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>`); e.style.setProperty('--p', c); tensar(e, o.w, o.h); /* sin cartón no hay dónde dibujar: lo dibujado queda guardado y vuelve con el cartón */ e.insertAdjacentHTML('beforeend', clavadas(o)); }
  else if (o.k === 'g'){ e = mk('it carton', `<div class="nom">${esc(o.name)}</div>` + [[14, 14], [0, 14, 1], [14, 0, 0, 1], [0, 0, 1, 1]].map(([x, y, a, b], i) => `<i class="esq" data-p="${ESQ[i]}" style="${a ? 'right' : 'left'}:8px;${b ? 'bottom' : 'top'}:8px"></i>`).join('') + `<button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>`); e.insertAdjacentHTML('afterbegin', tinta(o)); e.insertAdjacentHTML('beforeend', (deHilo(o) || !o.mk ? '' : o.mk.map(markHtml).join('')) + clavadas(o)); }
  else if (o.k === 'l'){ const s = sag(o.w) * 2, d = `M0 0Q${o.w / 2} ${s} ${o.w} 0`; e = mk('it cordel', `<svg width="1" height="1"><path d="${d}" transform="translate(2 8)" fill="none" stroke="#0005" stroke-width="5"/><path d="${d}" fill="none" stroke="#6d5128" stroke-width="5.6"/><path d="${d}" fill="none" stroke="#c9a468" stroke-width="4"/><path d="${d}" fill="none" stroke="#f0d8a6" stroke-width="1.7" stroke-dasharray="3.4 4.6"/><path class="h" d="${d}" fill="none" stroke="#0000" stroke-width="26"/></svg><button class="clavo" tabindex="-1" data-e="a" style="left:0;top:0"></button><button class="clavo" tabindex="-1" data-e="b" style="left:${o.w}px;top:0"></button>${o.name ? (([x, y, w, g, f]) => `<div class="nom" style="--nx:${x}px;--ny:${y}px;--nw:${w}px;--nr:${g}deg;--nf:${f}px">${esc(o.name)}</div>`)(papelito(o)) : ''}${COLG.has(o.id) ? '' : `<div class="hueco" style="left:${o.w / 2 - 150}px;top:${sag(o.w) + HANG}px;width:300px;height:180px">${BROCHE}<span>${tr('Colgá acá')}<br>${tr('la primera ficha')}</span></div>`}`); }
  else { const t = o.file.type; if (esAudio(o)) e = casete(o); else if (esVideo(o)) e = pelicula(o);
    else { const pdf = t.endsWith('pdf'), c = o.crop; e = mk('it foto' + (pdf ? ` doc ${formaPdf(o)}${conCinta(o) ? '' : ' pende'}` : o.pol ? ' marco' : ''), `${pdf ? hojasMar(o, [...Array({d1:0, d2:3, d3:5, d4:3}[formaPdf(o)]).fill('<i class="hj"></i>'), '<i class="hj tapa"></i>']) : ''}<div class="im"><img alt="${esc(o.file.name)}" draggable="false"${c ? ` style="${corte(c)}"` : ''}>${pdf ? '' : tinta(o)}</div>${pdf ? `<div class="pie">${esc(o.file.name || 'PDF')}</div><i class="ga"></i><span class="dl"><b>PDF</b>${o.file.n ? ` ${o.file.n === 1 ? tr('1 hoja') : tr`${o.file.n} hojas`}` : ''}</span>` : o.pol ? `<div class="pie pol">${esc(o.txt || '')}</div>` : ''}<div class="gene" style="--gf:${nombreFoto(o) ? cabeNombre(nombreFoto(o), o.w * .9, o.h * .92).toFixed(1) : 0}"><span>${esc(nombreFoto(o))}</span></div>${sujeta(o)}${clavadas(o)}${esFoto(o) && !o.fijo ? ['n', 'e', 's', 'w'].map(k => `<i class="borde" data-g="${k}"${k === 's' ? ` style="bottom:${pieH(o)}px"` : ''}></i>`).join('') : ''}<button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>`); if (formaPdf(o) === 'd4'){ e.style.setProperty('--gr', Math.min(20, 7 + (o.file.n - 120) / 37).toFixed(1) + 'px'); const im = e.querySelector('img'); im.onload = () => e.style.setProperty('--tp', colorTapa(im)); } (pdf ? thumb(o) : blobUrl(o.file.id)).then(u => u && (e.querySelector('img').src = u)).catch(() => {}); } }
  if (o.fijo && !r){ const c = mk('cand', CANDADO, 'button'); c.title = tr('Desbloquear'); c.setAttribute('aria-label', c.title); c.tabIndex = -1; e.append(c); }
  const [w, h] = esTira(o) ? medTira(o) : dim(o); e.dataset.id = o.id; e.style.width = w + 'px'; e.style.height = (o.k === 'l' ? 0 : h) + 'px'; return e;
}
function place(e, o, r){
  let [x, y] = pos(o); const ti = esTira(o); if (ti && o.rot){ const [W, H] = dim(o), [w, h] = medTira(o); x += (W - w) / 2; y += (H - h) / 2; } let t = `translate(${x + r * 11}px,${y + r * 9}px)`; if ('cnf'.includes(o.k) && ED?.id !== o.id) t += ` rotate(calc(${hangs(o) ? tilt(o.id) / 2 : giro(o) + r * 1.6}deg${o.k === 'c' ? ' * var(--rec,1)' : ''})) scale(var(--al,1))`; e.style.transform = t; e.style.transformOrigin = ti ? '50% 50%' : '50% 0';
  e.style.zIndex = o.k === 'g' ? Math.max(1, 1e6 - Math.round(o.w * o.h / 1000)) : o.k === 'l' ? 2e6 : (o.clip && CLIPS.get(o.clip)?.z || o.z || 1) * 4 - r;
}

/* ---------- lo que se ve ---------- */
let seen = null;
function box(){ const m = 260 / V.s; const [a, b] = toWorld(0, 0), [c, d] = toWorld(innerWidth, innerHeight); return [a - m, b - m, c + m, d + m]; }
function sync(){ window.variasPinta?.();
  const b = box(); seen = {b, s:V.s}; const keep = new Set();
  /* primero se arma todo lo nuevo y recién después se cuelga: medir la letra con papeles recién puestos obliga al navegador a rehacer la página cada vez */
  const ver = [], van = [];
  for (const o of ITEMS){
    const [x, y] = pos(o), [w, h] = dim(o); if (ED?.id !== o.id && (x > b[2] || y > b[3] || x + w < b[0] || y + h < b[1])) continue;
    const r = rank(o); if (r > 2) continue; keep.add(o.id); const tag = r + (o.clip && CLIPS.has(o.clip) ? 'c' + (r ? '' : cual(CLIPS.get(o.clip)) + '/' + CLIPS.get(o.clip).length) : '') + (hangs(o) ? 'l' : '') + (FLIP.has(o.id) ? 'd' : '') + (conCinta(o) ? 't' : '') + (COLG.has(o.id) ? 'h' : '') + (o.k === 'l' && o.name ? papelito(o) : ''), e = EL.get(o.id);
    if (e && ED?.id === o.id) e.o = o; else if (!e || e.o !== o || e.tag !== tag) van.push([o, r, tag, e, build(o, r)]); ver.push([o, r]);
  }
  for (const [o, r, tag, e, n] of van){ e ? e.el.replaceWith(n) : (o.k === 'g' || o.k === 'l' ? LG : LI).append(n); if (e?.el.classList.contains('brilla')) n.classList.add('brilla'); EL.set(o.id, {el:n, o, tag, r}); }
  if (van.length) window.acomodarMk?.(van.map(v => [v[0], v[4]]));
  for (const [o, r] of ver){
    const e = EL.get(o.id);
    if (o.k === 'f' && !esVideo(o)){ const g = e.el.querySelector('.gene'); e.el.classList.toggle('chiquita', V.s < .5 && Math.min(o.w - 18, o.h - 9 - pieH(o)) * V.s < 70); g?.classList.toggle('muda', g.style.getPropertyValue('--gf') * V.s < 7); /* si ni así se lee, va el dibujito */ }
    if (esSobre(o)) e.el.classList.toggle('mudo', V.s < .5 && sobreLejos(o.text) * V.s < 7.5); /* se mide: si ni así de grande se lee, va el garabato */
    if ((V.s < .7 || e.gar) && 'gf'.includes(o.k) && o.ink?.some(s => s.k === 't')){ e.gar = 0; const z = lienzo(o).z; for (const g of e.el.querySelectorAll('.gar')){ const x = g.dataset.f / z * V.s < 7.5; g.classList.toggle('va', x); e.gar |= x; } }
    e.r = r; place(e.el, o, r); e.el.classList.toggle('sel', SEL.has(o.id));
  }
  for (const [id, e] of EL) if (!keep.has(id)){ e.el.remove(); EL.delete(id); }
  threads(b); $('#hola').hidden = ITEMS.length > 0;
}
/* el hilo cae en una curva de chinche a chinche; si su cartelito está clavado, son dos curvas que pasan por ahí */
const vivo = t => MT?.id === t.id ? MT : t, enCurva = ([p, c, q], u) => [0, 1].map(i => (1 - u) ** 2 * p[i] + 2 * u * (1 - u) * c[i] + u * u * q[i]);
/* el cartelito pesa un poco: el hilo es el mismo, y se quiebra donde cuelga; menos cuanto más tirante está */
function pesa([a, c, b], u, s){
  const en = (p, q, y) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + y], m = enCurva([a, c, b], u), B = 8 + 16 * s; m[1] += B;
  return [[a, en(a, c, B * .15), m], [m, en(c, b, B * .15), b]];
}
function tramos(t){
  const a = (t.suelta === 'a' ? t.en : cabo(t, 'a')), b = (t.suelta === 'b' ? t.en : cabo(t, 'b')), cae = (p, q, h) => [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (t.slack ?? .5) * (Math.hypot(q[0] - p[0], q[1] - p[1]) * .22 + h) * 2], q];
  if (!conPin(t)){ const l = cae(a, b, 34); return conTag(t) ? pesa(l, t.lp ?? .5, t.slack ?? .5) : [l]; } const d = MOV?.hil?.has(t.id), m = [t.px + (d ? MOV.dx : 0), t.py + (d ? MOV.dy : 0)]; return [cae(a, m, 12), cae(m, b, 12)];
}
function punto(o){ const t = vivo(o), l = tramos(t); return l[1] ? l[1][0] : enCurva(l[0], t.lp ?? .5); }
/* la vuelta alrededor de la chinche y los pelitos que sobran: de uno a tres, cada nudo con los suyos. Salen siempre igual para el mismo hilo, así no bailan al moverlo */
const dado = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
function nudo([x, y], r, g, semilla){
  const q = dado(semilla), s = q() < .5 ? -1 : 1, p = (a, k, cae = 0) => `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k + cae).toFixed(1)}`; let d = `M${p(g, r)}A${r} ${r} 0 1 ${s > 0 ? 1 : 0} ${p(g + 5.6 * s, r)}`;
  const n = 1 + Math.floor(q() * 2.7); let a = g + s * (.35 + q() * .5); for (let i = 0; i < n; i++){ const l = 5 + q() * 9, rulo = (q() - .5) * 1.3; d += `M${p(g + .1 * s, r)}Q${p(a + rulo, r + l * .55)} ${p(a, r + l, 1 + q() * 5)}`; a += (i % 2 ? 1 : -1) * s * (.7 + q() * .7); }
  return d;
}
/* un broche no tiene cabeza: el hilo le da tres vueltas a la madera, sale por el costado hacia donde va, y la punta cuelga del otro lado. Cada hilo se ata a su altura, así dos no se tapan del todo */
function vueltas([x, y0], c, semilla){
  const q = dado(semilla), y = y0 + (q() - .5) * 13, g = Math.atan2(c[1] - y, c[0] - x), s = Math.cos(g) < 0 ? 1 : -1, f = v => v.toFixed(1); let d = '';
  for (let i = -1; i < 2; i++){ const k = y + i * 3, a = (q() - .5) * 1.2; d += `M${f(x - 10)} ${f(k + .8 + a)}Q${f(x)} ${f(k + 1.6)} ${f(x + 10)} ${f(k - .8 + a)}`; }
  d += `M${f(x - 9.6 * s)} ${f(y + 2.8)}L${f(x + 9.6 * s)} ${f(y - 2.6)}`; const l = 7 + q() * 7, v = 2 + q() * 5; d += `M${f(x + 9.8 * s)} ${f(y - 2)}q${f(s * v * .9)} ${f(l * .25)} ${f(s * v)} ${f(l)}`;
  return {d, y, sale:`${f(x + Math.max(-10, Math.min(10, Math.cos(g) * 16)))} ${f(y + (Math.sin(g) > 0 ? 3.2 : -3.2))}`};
}
function tpath(o){
  const t = vivo(o), l = tramos(t), n = l.length - 1, xs = l.flat().map(p => p[0]), ys = l.flat().map(p => p[1]);
  /* el hilo da una vuelta a la chinche: r es el radio de cada cabeza */
  const nudos = [], borde = (l, p, c) => { const o = S.get(t[l]), pin = t[l + 'p']; if (t.suelta !== l && !pin && hangs(o)){ const v = vueltas(p, c, t.id + l); nudos.push(v.d); return v.sale; } const r = o.k === 'l' ? 12.5 : o.k === 'g' && !o.pins?.some(q => q.id === pin) ? deHilo(o) ? 11.5 : 7 : 10, d = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, x = p[0] + (c[0] - p[0]) * r / d, y = p[1] + (c[1] - p[1]) * r / d; if (t.suelta !== l) nudos.push(nudo(p, r, Math.atan2(c[1] - p[1], c[0] - p[0]), t.id + l)); return `${x} ${y}`; };
  const m = n ? l[1][0] : enCurva(l[0], t.lp ?? .5); let f = '';
  if (t.arrow){ /* fp: por dónde del hilo va la flecha; si no se movió, en el tramo más largo */ const fp = t.fp ?? (!n ? .5 : !conPin(t) && (t.lp ?? .5) > .5 ? .25 : .75), i = Math.min(n, Math.floor(fp * (n + 1))), L = l[i], u = fp * (n + 1) - i, [p, q, r] = [u, u - .04, u + .04].map(u => enCurva(L, u)); f = `translate(${p[0]} ${p[1]}) rotate(${Math.atan2(r[1] - q[1], r[0] - q[0]) * 180 / Math.PI + (t.arrow === 2 ? 180 : 0)})`; }
  /* en el cartelito clavado el hilo llega a la chinche, le da la vuelta y sigue */
  const vuelta = (c, s) => { const g = Math.atan2(c[1] - m[1], c[0] - m[0]); if (s) nudos.push(nudo(m, 10, g, t.id + s)); return `${m[0] + Math.cos(g) * 10} ${m[1] + Math.sin(g) * 10}`; };
  const d = `M${borde('a', l[0][0], l[0][1])}` + (!n ? '' : conPin(t) ? `Q${l[0][1]} ${vuelta(l[0][1], 'm')}M${vuelta(l[1][1])}` : `Q${l[0][1]} ${l[0][2]}`) + `Q${l[n][1]} ${borde('b', l[n][2], l[n][1])}`; return {d, m, f, n:nudos.join(''), bb:[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]};
}
/* al pasar por encima de un papel, los hilos que lo cruzan se aclaran solo ahí, para poder leerlo; cerca de sus chinches siguen enteros. Si se toca el hilo, vuelve */
let LEE = null;
function leer(id){
  if ((LEE?.id || '') === id) return; if (LEE){ const v = LEE; LEE = null; v.m.classList.remove('on'); setTimeout(() => { for (const g of v.gs) if (!LEE?.gs.includes(g)) g.style.mask = ''; v.m.remove(); }, 170); }
  const o = S.get(id), e = o?.k === 't' ? TH.get(id)?.tag?.querySelector('span') : EL.get(id)?.el; if (!e || ED) return;
  const r = e.getBoundingClientRect(), [cx, cy] = toWorld(r.x + r.width / 2, r.y + r.height / 2), w = e.offsetWidth, h = e.offsetHeight, dx = r.width / V.s / 2, dy = r.height / V.s / 2, M = new DOMMatrix(getComputedStyle(e).transform), gr = o.k === 't' ? 0 : Math.atan2(M.b, M.a) * 180 / Math.PI;
  const gs = [], cabos = [], bb = [1/0, 1/0, -1/0, -1/0]; for (const [i, x] of TH){ const b = tpath(x.o).bb; if (b[0] > cx + dx || b[1] > cy + dy || b[2] < cx - dx || b[3] < cy - dy) continue; gs.push(x.g); const l = tramos(vivo(x.o)); cabos.push(l[0][0], ...l.map(s => s[2])); for (let k = 0; k < 4; k++) bb[k] = Math[k < 2 ? 'min' : 'max'](bb[k], b[k]); } if (!gs.length) return;
  const sube = o.k === 't' ? 17 : 0; /* en el cartelito, solo el renglón */
  const caja = `x="${bb[0] - 90}" y="${bb[1] - 90}" width="${bb[2] - bb[0] + 180}" height="${bb[3] - bb[1] + 180}"`, pines = [...(o.k === 't' ? e.parentNode : e).querySelectorAll('.pin')].map(p => { const q = p.getBoundingClientRect(), [x, y] = toWorld(q.x + q.width / 2, q.y + q.height / 2); return cabos.some(c => Math.hypot(c[0] - x, c[1] - y) < 5) ? `<circle cx="${x}" cy="${y}" r="34" fill="url(#leeg)"/>` : ''; }).join('');
  const m = document.createElementNS(NS, 'mask'); m.id = 'lee' + ++leer.n; for (const [k, v] of [['maskUnits', 'userSpaceOnUse'], ...[...caja.matchAll(/(\w+)="([^"]+)"/g)].map(x => [x[1], x[2]])]) m.setAttribute(k, v);
  m.innerHTML = `<radialGradient id="leeg"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><rect ${caja} fill="#fff"/><rect class="v" x="${-w / 2}" y="${-h / 2 + sube}" width="${w}" height="${h - sube}" rx="3" transform="translate(${cx} ${cy}) rotate(${gr})"/>${pines}`; HS.prepend(m); m.getBoundingClientRect(); m.classList.add('on'); for (const g of gs) g.style.mask = `url(#${m.id})`; LEE = {id, m, gs};
}
leer.n = 0;
const FLECHA = 'M-23,-5.5L6,-5.5L6,-11L24,0L6,11L6,5.5L-23,5.5L-18,0Z', DOBLE = 'M-9,-5.5L9,-5.5L9,-11L27,0L9,11L9,5.5L-9,5.5L-9,11L-27,0L-9,-11Z', LAZO = 'M-1.5,6L-3.6,-18C-4.8,-27.5 4.8,-27.5 3.6,-18L1.5,6';
function flecha(c, doble){ const p = `<path d="${doble ? DOBLE : FLECHA}"`, x = doble ? -6.5 : -9.5, y = doble ? 6.5 : 3.5, h = `d="M${x},0L${y},0" fill="none"`; return `<g class="fle">${p} transform="translate(1 4)" fill="#0005"/>${p} fill="#ead7ab" stroke="#8d6d3f" stroke-width=".8" stroke-linejoin="round"/><path d="M${x},-3.6V3.6M${y},-3.6V3.6" stroke="#4a351c" stroke-width="1.3" stroke-linecap="round"/><path ${h} stroke="${c}" stroke-width="3.6"/><path ${h} stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 3"/></g>`; }
function cartelito(t, c){
  const pi = conPin(t), e = mk('tag' + (pi ? ' clavado' : ''), `<div style="--r:${pi ? 0 : tilt(t.id) * 3.4}deg">${pi ? '' : `<svg viewBox="-12 -30 24 40" aria-hidden="true">${['#0007', c].map((k, i) => `<path d="${LAZO}" fill="none" stroke-linecap="round" stroke="${k}" stroke-width="${i ? 1.9 : 2.9}"/>`).join('')}</svg>`}<span style="--l:${Math.min(40, Math.max(22, 13 + t.label.length * 1.5))}">${esc(t.label)}</span>${pi ? `<button class="pin" tabindex="-1" aria-label="${tr('Chinche: arrastrá para atar otro hilo')}" style="--p:${c}"></button>` : ''}</div>`);
  e.dataset.id = t.id; return e;
}
function threads(b, only){
  const keep = new Set(), hil = MOV?.hil, toca = t => only.has(t.a) || only.has(t.b) || hil?.has(t.id) || hil?.has(t.a) || hil?.has(t.b);
  for (const t of THREADS){
    if (only && !toca(t)){ keep.add(t.id); continue; }
    const p = tpath(t), k = p.d + p.m + p.f + p.n; /* el cartelito que se está escribiendo queda aunque el vuelo lo deje un momento fuera de la vista */ if (ED?.id !== t.id && (p.bb[0] > b[2] || p.bb[1] > b[3] || p.bb[2] < b[0] || p.bb[3] < b[1])) continue; keep.add(t.id); let e = TH.get(t.id);
    if (!e || e.o !== t){ const c = HILO[t.color] || HILO.roja, g = document.createElementNS(NS, 'g'); g.dataset.id = t.id; g.innerHTML = `<path transform="translate(3 7)" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="3.5"/><path fill="none" stroke="${c}" stroke-width="3.6"/><path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 3"/><path class="h"/><path class="nudo" fill="none" stroke="#0007" stroke-width="3.1"/><path class="nudo" fill="none" stroke="${c}" stroke-width="2"/>${t.arrow ? flecha(c, t.arrow === 3) : ''}`;
      e?.g.remove(); e?.tag?.remove(); HS.append(g); e = {g, o:t, tag:null, d:''}; if (conTag(t) || ED?.id === t.id) (conPin(t) ? LC : LT).append(e.tag = cartelito(t, c)); TH.set(t.id, e); }
    if (e.d !== k){ e.d = k; for (let i = 0; i < 4; i++) e.g.children[i].setAttribute('d', p.d); for (let i = 4; i < 6; i++) e.g.children[i].setAttribute('d', p.n); e.g.children[6]?.setAttribute('transform', p.f); if (e.tag) e.tag.style.transform = `translate(${p.m[0]}px,${p.m[1] + (conPin(t) ? -6 : 23)}px) translateX(-50%)`; }
    e.g.classList.toggle('sel', SEL.has(t.id));
  }
  for (const [id, e] of TH) if (!keep.has(id)){ e.g.remove(); e.tag?.remove(); TH.delete(id); }
}
let calm = 0, qs = 0;
/* la escala que usan los textos lejanos cambia de a saltos: así, al acercar o alejar, no se recalcula todo en cada cuadro */
const MUY = .12; /* más lejos todavía, el cartelito es un ícono de etiqueta */
const LEJOS = .3; /* desde acá no entra ni un título: quedan los papeles solos */
function steps(){ const q = 1.3 ** Math.round(Math.log(V.s) / Math.log(1.3)); if (q !== qs){ qs = q; W.style.setProperty('--s', q.toFixed(3)); } mesa.classList.toggle('far', V.s < .5); mesa.classList.toggle('lejos', V.s < LEJOS); mesa.classList.toggle('muylejos', V.s < MUY);
  /* las etiquetas de muy lejos van a tamaño exacto, para que se vean nítidas */
  for (const l of [LT, LC]) V.s < MUY ? l.style.setProperty('--s', V.s) : l.style.removeProperty('--s'); }
function stale(){ if (!seen) return true; const m = 40 / V.s, [a, b] = toWorld(0, 0), [c, d] = toWorld(innerWidth, innerHeight), n = seen.b; return a - m < n[0] || b - m < n[1] || c + m > n[2] || d + m > n[3] || V.s > seen.s * 1.8; }
/* el corcho se acerca y se aleja pegado a las cosas. Por debajo del 50 % deja de achicarse (se vería la repetición), y queda quieto bajo los dedos */
let CO = null, foco = null;
function corcho(){
  const u = Math.max(.5, V.s); if (!CO) CO = {x:V.x, y:V.y, u};
  else { const a = V.s / CO.s, r = u / CO.u, [cx, cy] = foco || [innerWidth / 2, innerHeight / 2]; CO.x = V.x + a * (cx - CO.vx) + (CO.x - cx) * r; CO.y = V.y + a * (cy - CO.vy) + (CO.y - cy) * r; CO.u = u; }
  foco = null; CO.s = V.s; CO.vx = V.x; CO.vy = V.y; pintaCorcho();
}
/* el corcho es un lienzo del tamaño de la pantalla que se pinta entero en cada cuadro. Como capa que se desliza, en los teléfonos quedaba con pedazos sin pintar: titilaba, o se le veía otra textura */
const LZ = fondo.getContext('2d'), TRAMA = $('#trama'); let trama = null;
function pintaCorcho(){
  if (!CO || !(trama ||= TRAMA.complete && TRAMA.naturalWidth ? LZ.createPattern(TRAMA, 'repeat') : null)) return;
  const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r), k = CO.u * r, t = 400 * k, m = v => ((v * r % t) + t) % t - t, x = m(CO.x), y = m(CO.y); if (fondo.width !== w || fondo.height !== h){ fondo.width = w; fondo.height = h; }
  LZ.imageSmoothingQuality = 'medium'; LZ.setTransform(k, 0, 0, k, x, y); LZ.fillStyle = trama; LZ.fillRect(-x / k, -y / k, w / k, h / k);
}
TRAMA.addEventListener('load', pintaCorcho); fondo.addEventListener('contextrestored', () => { trama = null; pintaCorcho(); }); document.addEventListener('visibilitychange', () => document.hidden || pintaCorcho());
/* al terminar de moverse, los textos de los casetes se vuelven a pintar: que nunca quede uno a medio dibujar */
const repinta = () => { for (const {el} of EL.values()) if (el.classList.contains('casete')) el.classList.toggle('tac'); };
function view(force){
  W.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`; corcho(); if (force || !raf && !volando || V.s === seen?.s) steps(); else if (V.s < .5 !== mesa.classList.contains('far') || V.s < LEJOS !== mesa.classList.contains('lejos') || V.s < MUY !== mesa.classList.contains('muylejos')) steps();
  if (force || stale()) sync(); W.style.willChange = 'transform'; clearTimeout(calm); calm = setTimeout(() => { steps(); sync(); repinta(); W.style.willChange = 'auto'; store('vista', V); window.onView?.(); }, 160); miniSoon(); window.onView?.();
}
let raf = 0; const viewSoon = () => { raf ||= requestAnimationFrame(() => { view(); raf = 0; }); };
function zoomAt(cx, cy, k){ const s = Math.max(SMIN, Math.min(SMAX, V.s * k)), [x, y] = toWorld(cx, cy); V.s = s; V.x = cx - x * s; V.y = cy - y * s; foco = [cx, cy]; viewSoon(); }
let flying = 0, volando = false; /* en vuelo, los detalles que dependen del zoom esperan a llegar */
function flyTo(x, y, s, then){
  cancelAnimationFrame(flying); const a = {...V}, t0 = performance.now(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 380, c0 = toWorld(innerWidth / 2, innerHeight / 2), c1 = [(innerWidth / 2 - x) / s, (innerHeight / 2 - y) / s];
  const step = n => { const k = Math.max(0, Math.min(1, (n - t0) / T)), e = 1 - (1 - k) ** 3; V.s = a.s * (s / a.s) ** e; const cx = c0[0] + (c1[0] - c0[0]) * e, cy = c0[1] + (c1[1] - c0[1]) * e; V.x = innerWidth / 2 - cx * V.s; V.y = innerHeight / 2 - cy * V.s; volando = k < 1; view(k === 1); if (k < 1) flying = requestAnimationFrame(step); else then?.(); }; flying = requestAnimationFrame(step);
}
const stopFly = () => { cancelAnimationFrame(flying); volando = false; };
function flyItem(id, glow = true){ const o = S.get(id); if (!placed(o)) return; const [w, h] = dim(o), s = Math.min(Math.max(V.s < .7 ? 1 : V.s, .7), (innerWidth - 24) / w, 1.3), H = innerHeight - shelfH(); flyTo(innerWidth / 2 - (o.x + w / 2) * s, H / 2 - (o.y + h / 2) * s + 15, s, () => { if (!glow) return; const e = EL.get(id)?.el; e?.classList.add('brilla'); setTimeout(() => EL.get(id)?.el.classList.remove('brilla'), 1700); }); }
function seeAll(){
  if (!ITEMS.length) return; let a = 1/0, b = 1/0, c = -1/0, d = -1/0; for (const o of ITEMS){ const [w, h] = dim(o); a = Math.min(a, o.x); b = Math.min(b, o.y); c = Math.max(c, o.x + w); d = Math.max(d, o.y + h); }
  const H = innerHeight - shelfH() - 90, s = Math.max(SMIN, Math.min(1, (innerWidth - 60) / (c - a), (H - 20) / (d - b))); flyTo(innerWidth / 2 - (a + c) / 2 * s, 75 + H / 2 - (b + d) / 2 * s, s);
}
window.repaint = () => { pend.clear(); index(); for (const id of SEL) if (!placed(S.get(id)) && S.get(id)?.k !== 't') SEL.delete(id); sync(); miniSoon(); window.onChange?.(); };
addEventListener('resize', () => view(true));

/* ---------- mapa: fijo abajo a la izquierda, o plegado en su solapa (se asoma al pasar el mouse) ---------- */
const MAPA = $('#mapa'), MINI = $('#mini'); let MW = 280, MH = 170, miniQ = 0, miniK = null; const miniSoon = () => { miniQ ||= requestAnimationFrame(() => { miniQ = 0; mini(); }); };
function mini(){
  if (!ITEMS.length){ MAPA.hidden = true; return; } const cel = innerWidth <= 760; MW = cel ? 200 : 280; MH = cel ? 140 : 170;
  const v = [...toWorld(0, 0), ...toWorld(innerWidth, innerHeight - shelfH())]; let a = 1/0, b = 1/0, c = -1/0, d = -1/0; for (const o of ITEMS){ const [w, h] = dim(o); if (o.x < a) a = o.x; if (o.y < b) b = o.y; if (o.x + w > c) c = o.x + w; if (o.y + h > d) d = o.y + h; }
  /* mientras se arrastra adentro la escala no cambia, para que no se escape de abajo del dedo */
  const k = miniK?.on ? miniK : (() => { const x0 = Math.min(a, v[0]) - 60, y0 = Math.min(b, v[1]) - 60, x1 = Math.max(c, v[2]) + 60, y1 = Math.max(d, v[3]) + 60, k = Math.min(MW / (x1 - x0), MH / (y1 - y0)); return {k, x:x0 - (MW / k - (x1 - x0)) / 2, y:y0 - (MH / k - (y1 - y0)) / 2}; })(); miniK = k;
  const p = Math.min(2, devicePixelRatio || 1), g = MINI.getContext('2d'); if (MINI.width !== MW * p){ MINI.width = MW * p; MINI.height = MH * p; } g.setTransform(p, 0, 0, p, 0, 0); g.clearRect(0, 0, MW, MH);
  const caja = (o, col) => { const [w, h] = dim(o), [x, y] = pos(o); g.fillStyle = col; g.fillRect((x - k.x) * k.k, (y - k.y) * k.k, Math.max(2, w * k.k), Math.max(o.k === 'l' ? 1 : 2, (o.k === 'l' ? 0 : h) * k.k)); };
  for (const o of ITEMS) if (o.k === 'g') { if (!deHilo(o)){ caja(o, '#b08a55'); continue; } const [x, y] = pos(o); g.strokeStyle = HILO[o.pc] || HILO.roja; g.lineWidth = 1.2; g.strokeRect((x - k.x) * k.k, (y - k.y) * k.k, o.w * k.k, o.h * k.k); } for (const o of ITEMS) if (o.k !== 'g') caja(o, esVideo(o) ? '#6b4a35' : o.k === 'c' ? PAPER[o.paper] || PAPER.blanca : esSobre(o) ? SOBRE[o.color] : o.k === 'n' ? NOTA[o.color] || NOTA.amarilla : o.k === 'l' ? '#d9b777' : '#8fb0c4');
  g.strokeStyle = '#ffcf7a'; g.lineWidth = 1.5; g.fillStyle = '#ffffff1f'; const r = [Math.max(1, (v[0] - k.x) * k.k), Math.max(1, (v[1] - k.y) * k.k), Math.min(MW - 1, (v[2] - k.x) * k.k), Math.min(MH - 1, (v[3] - k.y) * k.k)]; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); if (MAPA.hidden) MAPA.hidden = false;
  /* cuántas cosas hay, contando lo guardado en el fichero */
  const nc = all('c').length, na = all('f').filter(esAudio).length, nv = all('f').filter(esVideo).length, f = all('f').filter(o => !esAudio(o) && !esVideo(o)), nd = f.filter(o => !o.file.type.startsWith('image/')).length, q = (n, a, b) => n ? `${n} ${n === 1 ? a : b}` : '', g_ = all('c').filter(o => !o.on).length; const t1 = [q(nc, tr('ficha'), tr('fichas')), q(f.length - nd, tr('foto'), tr('fotos')), q(nd, tr('documento'), tr('documentos')), q(nv, tr('video'), tr('videos')), q(na, tr('casete'), tr('casetes'))].filter(Boolean).join(' · '), t2 = [q(nc - g_, tr('ficha en el corcho'), tr('fichas en el corcho')), q(g_, tr('guardada en el fichero'), tr('guardadas en el fichero')), q(all('n').filter(o => !esSobre(o)).length, tr('nota'), tr('notas')), q(all('n').filter(esSobre).length, tr('sobre'), tr('sobres')), q(all('t').length, tr('hilo'), tr('hilos'))].filter(Boolean).join('\n'), e = MAPA.lastChild.children[1]; /* solo si cambió: tocar la página hace recalcular el estilo de todo el corcho, y esto corre en cada cuadro al moverse */ if (e.textContent !== t1) e.textContent = t1; if (e.title !== t2) e.title = t2;
}
const mapaFijo = x => { MAPA.classList.toggle('fijo', x); MAPA.lastChild.title = x ? tr('Plegar el mapa') : tr('Dejar fijo el mapa'); MAPA.lastChild.setAttribute('aria-expanded', x); store('mapa', x ? 1 : 0); };
MAPA.lastChild.onclick = () => { const x = !MAPA.classList.contains('fijo'); MAPA.classList.toggle('cerrado', !x); mapaFijo(x); }; MAPA.onpointerleave = () => MAPA.classList.remove('cerrado');
const miniGo = e => { const r = MINI.getBoundingClientRect(), x = (e.clientX - r.left - 5) / miniK.k + miniK.x, y = (e.clientY - r.top - 5) / miniK.k + miniK.y; stopFly(); V.x = innerWidth / 2 - x * V.s; V.y = (innerHeight - shelfH()) / 2 - y * V.s; viewSoon(); };
mapaFijo(innerWidth <= 1000 || TACTIL ? store('mapa') === 1 : store('mapa') !== 0);
MINI.onpointerdown = e => { if (e.button || !miniK) return; e.preventDefault(); endEdit(); MINI.setPointerCapture(e.pointerId); miniK = {...miniK, on:1}; miniGo(e); }; MINI.onpointermove = e => { if (miniK?.on) miniGo(e); }; MINI.onpointerup = MINI.onpointercancel = () => { if (miniK) miniK.on = 0; miniSoon(); };
