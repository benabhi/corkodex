/* Peso y sonido: lo que está clavado o colgado se balancea un instante al soltarlo.
   Es solo dibujo: no cambia nada de lo guardado y se corta apenas se vuelve a tocar. */
'use strict';
const QUIETO = matchMedia('(prefers-reduced-motion:reduce)'), VAIVEN = new Map();
/* un péndulo que se apaga: g grados de arranque, ms de duración */
function pendulo(e, base, g, ms, espera = 0){
  VAIVEN.get(e)?.cancel(); const F = []; for (let i = 0; i <= 28; i++){ const t = i / 28; F.push({transform:`${base} rotate(${(g * Math.sin(t * Math.PI * 5) * Math.exp(-3.4 * t) * (1 - t)).toFixed(3)}deg)`}); }
  const a = e.animate(F, {duration:ms, delay:espera}); VAIVEN.set(e, a); a.onfinish = a.oncancel = () => { if (VAIVEN.get(e) === a) VAIVEN.delete(e); };
}
const cuelga = o => o && 'cnf'.includes(o.k) && !conCinta(o) && ED?.id !== o.id;
/* v: velocidad de la mano al soltar, en píxeles por milisegundo; hacia ese lado sigue de largo el papel */
function mecer(ids, v = 0){
  if (QUIETO.matches || V.s < LEJOS || ids.length > 24) return; const f = Math.min(1, Math.abs(v) / 1.6), g = (v > 0 ? -1 : 1) * (1.5 + 4 * f), ya = new Set(ids), sogas = new Set();
  for (const id of ids){ const o = S.get(id), e = EL.get(id)?.el; if (!e || !cuelga(o)) continue; if (esAudio(o)){ const c = e.querySelector('.cas'); if (cae(o)) pendulo(c, c.style.transform, g * 2, 1300); continue; } clavar(e); pendulo(e, e.style.transform, g * Math.min(1, 300 / dim(o)[0]), 1150); if (o.line) sogas.add(o.line); }
  /* lo demás que cuelga del mismo cordel acusa el tirón, menos cuanto más lejos está */
  for (const l of sogas){ const x = Math.min(...ids.map(i => S.get(i)).filter(o => o?.line === l).map(o => o.x)); for (const o of ITEMS) if (o.line === l && !ya.has(o.id) && EL.has(o.id)){ const d = Math.abs(o.x - x), e = EL.get(o.id).el; pendulo(e, e.style.transform, -g * .5 / (1 + d / 700), 950, Math.min(240, d / 5)); } }
  for (const t of THREADS) if (ya.has(t.a) || ya.has(t.b) || ya.has(t.id)) mecerCartel(t.id, g * 2);
}
function mecerCartel(id, g = 8){ const e = TH.get(id)?.tag?.firstElementChild; if (!e || QUIETO.matches || V.s < LEJOS || e.querySelector('input')) return; pendulo(e, `rotate(${e.style.getPropertyValue('--r') || '0deg'})`, g, 1300); }
/* al agarrar algo que todavía se mueve, se queda quieto en la mano */
const frenar = id => { VAIVEN.get(EL.get(id)?.el)?.cancel(); VAIVEN.get(TH.get(id)?.tag?.firstElementChild)?.cancel(); };

/* la chinche baja y se hunde */
const clavar = e => e.querySelector(':scope>.pin:not([data-p])')?.animate([{translate:'5px -16px', scale:1.3, easing:'ease-in'}, {translate:'0 1.5px', scale:.9, offset:.6}, {translate:'0 0', scale:1}], 230);
/* una copia que solo se ve: no recibe toques ni cuenta como cosa del corcho */
function copia(e){ const g = e.cloneNode(true); g.classList.add('pasa'); g.removeAttribute('data-id'); g.classList.remove('sel', 'alza'); LI.append(g); return g; }
const anima = () => !QUIETO.matches && V.s >= LEJOS;
/* la ficha da vuelta como una cartulina: se va de canto y vuelve del otro lado */
function girar(id, cambia){
  const e = EL.get(id)?.el, g = e && anima() && copia(e), a = e?.style.transform; cambia(); if (!g) return; const n = EL.get(id)?.el; if (!n) return g.remove(); g.querySelectorAll('.pin,.broche,.clip,.pes').forEach(x => x.remove());
  g.style.zIndex = +n.style.zIndex + 1; const p = r => ` perspective(1100px) rotateY(${r}deg)`; const m = g.animate([{transform:a + p(0)}, {transform:a + p(90)}], {duration:140, easing:'ease-in', fill:'forwards'}); m.onfinish = m.oncancel = () => g.remove();
  n.animate([{transform:n.style.transform + p(-90)}, {transform:n.style.transform + p(0)}], {duration:190, delay:140, easing:'ease-out', fill:'backwards'});
}
/* el hilo cortado se afloja y cae */
function caeHilo(id){ const g = TH.get(id)?.g; if (!g || !anima()) return; const c = g.cloneNode(true); c.style.pointerEvents = 'none'; c.removeAttribute('data-id'); g.parentNode.append(c); const a = c.animate([{translate:'0 0', opacity:1}, {translate:`0 ${rnd(46 / V.s)}px`, opacity:0}], {duration:300, easing:'cubic-bezier(.5,0,.9,.6)'}); a.onfinish = a.oncancel = () => c.remove(); }
/* lo de papel se hace un bollo y cae; un casete es de plástico y cae entero */
const ruidoAlTirar = l => { if (l.some(o => o.k === 't')) suena('tijera'); if (l.some(o => o.k !== 't' && !esAudio(o))) suena('bollo'); if (l.some(esAudio)) suena('casete'); };
function arrugar(l, en){
  if (en) return embocar(l, en); ruidoAlTirar(l); if (QUIETO.matches) return; const vis = l.filter(o => 'cnfg'.includes(o.k) && EL.has(o.id)).slice(0, 8);
  vis.forEach((o, i) => { const e = EL.get(o.id).el, [w, h] = dim(o), [x, y] = pos(o), t = i * 60, s = i % 2 ? -1 : 1, d = Math.max(34, Math.min(74, Math.min(w, h) * .42 * V.s)), cx = (x + w / 2) * V.s + V.x, cy = (y + h / 2) * V.s + V.y;
    if (esAudio(o)) return volar(o, cx, cy, CAS[0] * V.s, t);
    if (anima()){ const g = copia(e), k = d / V.s, base = `translate(${x}px,${y}px)`; g.style.transformOrigin = '50% 50%'; g.style.zIndex = 2147483000; const m = g.animate([{transform:base, borderRadius:'2px', opacity:1}, {transform:base + ` rotate(${9 * s}deg) scale(.7,.62)`, borderRadius:'30%', opacity:1, offset:.55}, {transform:base + ` rotate(${34 * s}deg) scale(${(k / w).toFixed(3)},${(k / h).toFixed(3)})`, borderRadius:'50%', opacity:0}], {duration:210, delay:t, easing:'ease-in', fill:'both'}); m.onfinish = m.oncancel = () => g.remove(); }
    volar(o, cx, cy, d, t + (anima() ? 130 : 0)); });
  if (vis.length) pendulo($('#tacho').firstElementChild, '', 5, 620, 560);
}
/* el bollo hace una comba, como cuando se tira un papel, y cae adentro de la papelera */
function volar(o, x, y, d, delay){
  const r = $('#tacho').getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + 8, L = Math.hypot(X - x, Y - y), ax = (x + X) / 2, ay = Math.min(y, Y) - Math.min(260, 70 + L * .28), cas = esAudio(o), b = cas ? mk('vuela') : mk('bollo vuela'), K = [];
  if (cas){ b.style.cssText = `left:${x - CAS[0] / 2}px;top:${y - CAS[1] / 2}px;width:${CAS[0]}px;height:${CAS[1]}px`; b.append(casete(o).querySelector('.cas')); }
  else b.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;--c:${papel(o)}`;
  const de = cas ? d / CAS[0] : 1, a_ = cas ? 38 / CAS[0] : 26 / d, vuelta = cas ? 75 : 400; document.body.append(b);
  for (let i = 0; i <= 12; i++){ const u = i / 12, v = 1 - u, px = v * v * x + 2 * u * v * ax + u * u * X, py = v * v * y + 2 * u * v * ay + u * u * Y; K.push({transform:`translate(${(px - x).toFixed(1)}px,${(py - y).toFixed(1)}px) rotate(${Math.round(u * vuelta) * (X < x ? -1 : 1)}deg) scale(${(de + (a_ - de) * u).toFixed(3)})`, opacity:i || cas ? 1 : .2, offset:u * .92}); }
  K.push({...K[12], transform:K[12].transform.replace(/px\) rotate/, 'px) translateY(16px) rotate'), opacity:0, offset:1});
  const a = b.animate(K, {duration:Math.min(640, 380 + L * .24), delay, fill:'both'}); a.onfinish = a.oncancel = () => b.remove();
}
const papel = o => o.k === 'c' ? PAPER[o.paper] || PAPER.blanca : o.k === 'n' ? NOTA[o.color] || '#f3df74' : o.k === 'g' ? deHilo(o) ? HILO[o.pc] || HILO.roja : '#c39a68' : '#f1ece0';
/* soltado sobre la papelera: el bollo salta de la mano, entra y el canasto se sacude */
function embocar(l, [x, y]){
  ruidoAlTirar(l); if (QUIETO.matches) return; l.filter(o => 'cnfg'.includes(o.k)).slice(0, 6).forEach((o, i) => volar(o, x, y, esAudio(o) ? 110 : 42, i * 60)); pendulo($('#tacho').firstElementChild, '', 5, 620, 370);
}
/* el sello pega y la ficha acusa el golpe; las demás marcas solo se apoyan */
function sellar(id, k){
  const e = EL.get(id)?.el, m = e?.querySelectorAll('.mk'), u = m?.[m.length - 1]; suena(k === 's' ? 'sello' : k === 'h' ? 'lapiz' : 'pega'); if (!u || !anima()) return; if (k !== 's') return u.animate([{scale:1.18}, {scale:1}], {duration:150, easing:'ease-out'});
  u.animate([{scale:1.9, opacity:0, easing:'ease-in'}, {scale:.93, opacity:1, offset:.45}, {scale:1, opacity:.78}], 260); if (cuelga(S.get(id))) pendulo(e, e.style.transform, 1.3, 520, 110);
}

/* ---------- sonidos: se arman en el momento, sin archivos; vienen apagados ---------- */
/* SONIDOS: 0 apagados, 1 bajo, 2 medio, 3 fuerte. Un tope al final evita que el fuerte sature */
let AU = null, RUIDO = null, SONIDOS = Math.max(0, Math.min(3, +store('sonidos') || 0)); const FZA = [0, 1.6, 3.6, 7.5];
function salida(c){
  if (!c.sale){ const t = c.createDynamicsCompressor(), g = c.sale = c.createGain(); for (const [k, v] of [['threshold', -9], ['knee', 6], ['ratio', 12], ['attack', .001], ['release', .08]]) t[k].value = v; g.connect(t).connect(c.destination); }
  c.sale.gain.value = FZA[SONIDOS] || 1; return c.sale;
}
function golpe(c, en, f, vol, dura){ const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, en); o.frequency.exponentialRampToValueAtTime(f * .55, en + dura); g.gain.setValueAtTime(0, en); g.gain.linearRampToValueAtTime(vol, en + .002); g.gain.exponentialRampToValueAtTime(.0001, en + dura); o.connect(g).connect(salida(c)); o.start(en); o.stop(en + dura + .02); }
function roce(c, en, f0, f1, q, vol, dura, sube = .3){
  if (!RUIDO || RUIDO.sampleRate !== c.sampleRate){ RUIDO = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = RUIDO.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = RUIDO; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, en); b.frequency.exponentialRampToValueAtTime(f1, en + dura);
  g.gain.setValueAtTime(0, en); g.gain.linearRampToValueAtTime(vol, en + dura * sube); g.gain.exponentialRampToValueAtTime(.0001, en + dura); s.connect(b).connect(g).connect(salida(c)); s.start(en, Math.random() * .8); s.stop(en + dura + .02);
}
const SON = {
  chinche:(c, t) => { roce(c, t, 2600, 1500, 1.2, .1, .03, .05); golpe(c, t + .004, 210, .16, .07); },
  /* el hilo se tensa y tira apenas de la chinche */
  hilo:(c, t) => { roce(c, t, 700, 1500, 1.8, .07, .11, .7); const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(196, t + .1); o.frequency.exponentialRampToValueAtTime(174, t + .3); g.gain.setValueAtTime(0, t + .1); g.gain.linearRampToValueAtTime(.1, t + .104); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g).connect(salida(c)); o.start(t + .1); o.stop(t + .36); },
  /* se despega del papel encerado y se alisa con el dedo */
  pega:(c, t) => { roce(c, t, 2300, 5200, 2.2, .1, .1, .75); golpe(c, t + .12, 150, .1, .05); roce(c, t + .15, 1300, 800, .9, .045, .12, .3); },
  /* una nota que se despega: el adhesivo cede de a poco y el papel queda suelto */
  despega:(c, t) => { for (let i = 0; i < 5; i++) roce(c, t + i * .022, 1500 + i * 380, 2300 + i * 420, 2, .05 + i * .012, .03, .5); roce(c, t + .12, 2600, 5200, .9, .09, .13, .3); },
  /* un tironcito contra el clip, cuando por fin zafa, y el alambre que se cierra */
  tiron:(c, t) => { roce(c, t, 1500, 2600, 1.6, .09, .06); },
  zafa:(c, t) => { roce(c, t, 2200, 5200, .9, .11, .12); golpe(c, t + .01, 900, .07, .04); },
  clip:(c, t) => { golpe(c, t, 1700, .08, .03); golpe(c, t + .06, 1100, .1, .05); roce(c, t + .02, 2600, 1700, 1, .04, .08); },
  papel:(c, t) => { roce(c, t, 1900, 4200, .8, .07, .16); roce(c, t + .11, 3800, 2100, .9, .05, .15, .2); },
  /* el sobre: el cordel se desenrosca del botón y la solapa se levanta; al cerrarlo, la solapa baja y el cordel da una vuelta; al guardar, el papel entra y toca el fondo */
  abreSobre:(c, t) => { roce(c, t, 900, 1700, 2.2, .06, .07, .5); roce(c, t + .07, 1000, 1900, 2.2, .06, .07, .5); roce(c, t + .15, 1300, 3600, .8, .1, .2, .6); golpe(c, t + .3, 240, .05, .05); },
  cierraSobre:(c, t) => { roce(c, t, 3200, 1300, .8, .09, .15, .3); golpe(c, t + .13, 165, .13, .07); roce(c, t + .2, 1800, 950, 2.2, .055, .08, .5); },
  entraSobre:(c, t) => { roce(c, t, 3400, 1200, .9, .1, .2, .5); golpe(c, t + .19, 150, .11, .07); },
  /* el block: la tapa, una hoja que pasa y una que se arranca por el troquel */
  tapa:(c, t) => { roce(c, t, 900, 2100, .9, .08, .13, .5); golpe(c, t + .11, 190, .1, .06); },
  hoja:(c, t) => { roce(c, t, 1500, 4600, .8, .09, .17, .6); roce(c, t + .15, 3300, 1500, .9, .06, .12, .2); },
  arranca:(c, t) => { for (let i = 0; i < 11; i++) roce(c, t + i * .019, 2300 + i * 130 + Math.random() * 500, 1700 + i * 110, 1.8, .06 + Math.random() * .04, .02, .1); roce(c, t + .2, 2200, 4800, .8, .08, .15, .4); },
  tijera:(c, t) => { roce(c, t, 3400, 5600, 2, .08, .06, .6); golpe(c, t + .055, 1900, .05, .03); },
  guarda:(c, t) => { roce(c, t, 3000, 1500, .9, .08, .14, .4); golpe(c, t + .13, 210, .1, .06); },
  /* la tecla del grabador, algo que se apoya en la madera, la lata de las marcas y un documento que se abre o se cierra */
  boton:(c, t) => { golpe(c, t, 480, .1, .035); roce(c, t, 2100, 1300, 1.5, .05, .02, .05); golpe(c, t + .045, 300, .06, .04); },
  apoya:(c, t) => { golpe(c, t, 185, .13, .07); roce(c, t, 900, 500, 1.1, .05, .04, .05); },
  lata:(c, t) => { golpe(c, t, 1240, .045, .09); golpe(c, t + .012, 830, .05, .07); roce(c, t, 2600, 1800, 1.6, .05, .04, .1); },
  libro:(c, t) => { roce(c, t, 800, 2400, .8, .09, .2, .5); golpe(c, t + .17, 135, .11, .09); },
  /* una hoja del libro de ayuda: se despega de las otras, y cae del otro lado */
  alza:(c, t) => { roce(c, t, 1200, 3900, .8, .08, .16, .7); },
  posa:(c, t) => { roce(c, t, 3300, 1300, .8, .09, .14, .3); golpe(c, t + .11, 160, .06, .06); },
  cajon:(c, t) => { roce(c, t, 260, 420, 1.1, .2, .3, .5); golpe(c, t + .28, 125, .17, .12); roce(c, t + .28, 700, 400, 1, .06, .05, .05); },
  bollo:(c, t) => { for (let i = 0; i < 6; i++) roce(c, t + i * .034 + Math.random() * .015, 1500 + Math.random() * 2600, 1200 + Math.random() * 1500, 1.6, .05 + Math.random() * .06, .03 + Math.random() * .03, .1); golpe(c, t + .62, 170, .06, .06); },
  /* la papelera se da vuelta: los bollos caen de a varios y al final un golpecito del tejido de alambre */
  vacia:(c, t) => { for (let i = 0; i < 13; i++){ const d = i * .045 + Math.random() * .03; roce(c, t + d, 1200 + Math.random() * 2600, 900 + Math.random() * 1400, 1.4, .05 + Math.random() * .05, .04 + Math.random() * .04, .15); if (i % 3 === 1) golpe(c, t + d + .02, 150 + Math.random() * 60, .05, .06); } golpe(c, t + .7, 620, .035, .09); golpe(c, t + .78, 540, .02, .07); },
  casete:(c, t) => { for (const [d, f, v] of [[.5, 520, .13], [.56, 760, .07], [.61, 430, .05]]){ golpe(c, t + d, f, v, .05); roce(c, t + d, 2400, 1300, 1.4, v * .6, .025, .05); } },
  sello:(c, t) => { golpe(c, t + .1, 130, .26, .11); roce(c, t + .1, 1100, 500, 1, .1, .05, .05); roce(c, t + .22, 1500, 2300, 1.5, .02, .07, .3); },
  /* la máquina: el tipo contra el papel y, atrás, la palanca; cada tecla un poco distinta */
  tecla:(c, t) => { const v = .85 + Math.random() * .3; roce(c, t, 3300 * v, 1700 * v, 1.6, .13, .028, .05); golpe(c, t + .002, 330 * v, .08, .035); roce(c, t + .045, 1500 * v, 1100, 2, .025, .025, .1); },
  espacio:(c, t) => { roce(c, t, 900, 500, 1.2, .1, .045, .05); golpe(c, t + .002, 150, .13, .06); },
  borra:(c, t) => { roce(c, t, 1500, 900, 1.4, .07, .035, .1); },
  renglon:(c, t) => { for (const [f, v] of [[2090, .045], [4180, .018]]){ const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .55); o.connect(g).connect(salida(c)); o.start(t); o.stop(t + .57); } roce(c, t + .06, 700, 1300, 1.3, .07, .2, .5); },
  lapiz:(c, t) => { const v = .8 + Math.random() * .4; roce(c, t, 2700 * v, 3600 * v, 1.1, .035, .06 + Math.random() * .04, .4); },
  cierra:(c, t) => { roce(c, t, 400, 240, 1.1, .17, .2, .4); golpe(c, t + .18, 105, .22, .14); }
};
function suena(k){ if (!SONIDOS || REC || navigator.userActivation?.hasBeenActive === false) return; /* los ruiditos no entran en la grabación */ try{ AU ||= new AudioContext(); if (AU.state === 'suspended') AU.resume(); SON[k](AU, AU.currentTime + .005); }catch(e){ console.warn(e); } }
const BOCINA = n => `<svg viewBox="0 0 28 20"><path d="M3 7.500H6.500L11.500 3.500V16.500L6.500 12.500H3Z" fill="currentColor"/>${n ? ['M15 7.500Q17 10 15 12.500', 'M18 5.500Q21.500 10 18 14.500', 'M21 3.500Q26 10 21 16.500'].slice(0, n).map(d => `<path d="${d}"/>`).join('') : '<path d="M16 7L22 13M22 7L16 13"/>'}</svg>`;
/* lo que se mira en grande también suena al cerrarlo, se cierre como se cierre */
function alCerrar(v, k){ const q = v.remove; v.remove = () => { if (v.isConnected) suena(k); q.call(v); }; }
function sonidos(n){ SONIDOS = n; store('sonidos', n); suena('chinche'); }
/* una sola fila del menú: se toca, se escucha cómo queda y el menú sigue abierto para probar otro */
const filaSonidos = () => ({t:tr('Sonidos'), queda:1, segs:[tr('Sin sonidos'), tr('Sonidos bajos'), tr('Sonidos medios'), tr('Sonidos fuertes')].map((tip, n) => ({h:BOCINA(n), tip, on:SONIDOS === n, f:() => sonidos(n)}))});
/* al escribir: a máquina suenan las letras de máquina; las notas y las letras a mano, a lápiz */
let ultima = 0; document.addEventListener('input', e => {
  if (!SONIDOS || !ED || !e.target.closest('.edita') || !/^(insertText|insertLineBreak|insertCompositionText|deleteContent)/.test(e.inputType || '')) return; const t = performance.now(); if (t - ultima < 28) return; ultima = t; const o = S.get(ED.id);
  if (o.k !== 'c' || !['remington', 'olivetti'].includes(fontOf(o.font)[0])) return suena('lapiz');
  suena(e.inputType.startsWith('delete') ? 'borra' : e.inputType === 'insertLineBreak' ? 'renglon' : e.data === ' ' ? 'espacio' : 'tecla');
}, true);
