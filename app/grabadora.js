/* Grabadora y casetes. Un audio, grabado o subido, es siempre un casete clavado en el corcho.
   Se graba mientras se mantiene apretado el botón; el casete queda en la grabadora, aunque se cierre la app, hasta que
   uno lo saca. Un casete ya clavado se puede volver a poner para seguir: lo nuevo se agrega atrás, sin tocar lo grabado.
   Límites a propósito: nada de cortar, mezclar ni efectos, y un casete dura media hora. */
const LARGO = 30 * 60, reloj = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- el casete en el corcho ---------- */
function casete(o){
  const l = clavosDe(o), r = cae(o), c = CUBO[l[0].id], dos = l.length > 1;
  const e = mk('it casete', `<div class="cas" style="transform-origin:${c.x * 100}% ${c.y * 100}%;transform:rotate(${r}deg)"><img src="img/casete.webp" alt="" draggable="false">${Object.keys(CUBO).map(k => `<i class="car" style="left:${CUBO[k].x * 100}%;top:${CUBO[k].y * 100}%"></i>`).join('')}<div class="etq">${esc(rotulo(o))}</div><div class="pro"><span>0:00</span><i></i><span>${dura(o) ? reloj(dura(o)) : ''}</span></div><button class="tecla" tabindex="-1"></button>${dos ? '' : Object.keys(CUBO).filter(k => k !== l[0].id).map(k => `<i class="cubo" data-h="${k}" title="${tr('Tocá para ponerle otra chinche')}" style="left:${CUBO[k].x * 100}%;top:${CUBO[k].y * 100}%"></i>`).join('')}</div>` + l.map(p => chinche(p, p.x * 100 + '%', p.y * 100 + '%')).join(''));
  e.classList.toggle('adentro', TAPE?.de === o.id); marcha(o, e); return e;
}
/* con la segunda chinche queda derecho; al sacarla vuelve a caer. Los hilos que tenía esa chinche pasan a la otra */
function clavosCasete(id, l, de){
  const o = S.get(id), antes = cae(o); act(() => { if (de) for (const t of all('t')) for (const [a, p] of [['a', 'ap'], ['b', 'bp']]) if (t[a] === id && t[p] === de) up(t.id, {[p]:l[0].id}); up(id, {pins:l.map(({id, x, y, c}) => ({id, x, y, c}))}); });
  suena('chinche'); const e = EL.get(id)?.el.querySelector('.cas'); if (!e || QUIETO.matches) return; const d = cae(S.get(id)); if (d) pendulo(e, `rotate(${d}deg)`, -d * .8, 1300); else e.animate([{transform:`rotate(${antes}deg)`}, {transform:'rotate(0deg)'}], {duration:240, easing:'cubic-bezier(.3,.8,.4,1)'});
}
const otroClavo = (id, h) => { const o = S.get(id), l = clavosDe(o); clavosCasete(id, [...l, {id:h, ...CUBO[h], c:l[0].c}]); };
const sacarClavo = (id, h) => clavosCasete(id, clavosDe(S.get(id)).filter(p => p.id !== h), h);

/* ---------- escuchar: de a uno por vez ----------
   Un casete puede tener varias partes, una por cada vez que se siguió grabando: suenan como una sola cinta. */
const suma = l => l.reduce((n, p) => n + (p.s || 0), 0), dura = o => suma(piezas(o));
const CINTA = {id:'', a:new Audio(), l:[], i:0}, GRABADORA = '*'; let cintaQ = 0;
const sonando = id => CINTA.id === id && (CINTA.pasa || !CINTA.a.paused && !CINTA.a.ended), vaPor = () => suma(CINTA.l.slice(0, CINTA.i)) + CINTA.a.currentTime;
const elCasete = id => EL.get(id)?.el || ABRE?.el.get(id)?.firstChild;
function marcha(o, e = elCasete(o.id)){
  if (!e) return; const mia = CINTA.id === o.id, a = CINTA.a, on = sonando(o.id), t = mia ? vaPor() : 0, d = dura(o) || (mia && Number.isFinite(a.duration) ? a.duration : 0), b = e.querySelector('.tecla');
  e.classList.toggle('suena', on); e.style.setProperty('--a', d ? Math.min(100, t / d * 100).toFixed(1) + '%' : '0%'); const [x, , y] = e.querySelector('.pro').children; x.textContent = reloj(t); y.textContent = d ? reloj(d) : ''; b.title = on ? tr('Pausa') : tr('Escuchar'); b.setAttribute('aria-label', `${b.title}: ${rotulo(o)}`);
}
const refrescar = () => { if (CINTA.id === GRABADORA) return pintarOir(); const o = S.get(CINTA.id); if (!o) return; if (!placed(o) && !enSobre(o)) return callar(); marcha(o); };
function callar(){ const id = CINTA.id, o = S.get(id); cintaQ++; CINTA.pasa = false; CINTA.a.pause(); CINTA.id = ''; CINTA.a.removeAttribute('src'); if (id === GRABADORA) pintarOir(); else if (o && (placed(o) || enSobre(o))) marcha(o); }
/* Volumen parejo: al escuchar, cada parte suena más o menos igual de fuerte, y a lo grabado se le achican las subidas y bajadas.
   Es solo al escuchar: el archivo guardado queda como se grabó. Se mide el primer mega, para no trabar con cintas largas. */
const FUERTE = new Map(), IGUAL = -20; let FILTRO = null;
function fuerza(x, hz){
  const n = Math.max(1, Math.round(hz / 10)), l = []; for (let i = 0; i + n <= x.length; i += n){ let t = 0; for (let j = i; j < i + n; j++) t += x[j] * x[j]; if (t / n > 1e-6) l.push(t / n); }
  if (!l.length) return 0; const m = l => l.reduce((a, b) => a + b, 0) / l.length, piso = m(l) / 10; return 10 * Math.log10(m(l.filter(v => v >= piso))); /* los silencios no cuentan */
}
const medirParte = p => { const k = p.id || p.b; if (!FUERTE.has(k)) FUERTE.set(k, (async () => { try{
  const b = p.b || await getBlob(p.id), oir = async b => new OfflineAudioContext(1, 1, 16000).decodeAudioData(await b.arrayBuffer()); if (!b) return 1;
  const a = await oir(b.slice(0, 1048576)).catch(e => { if (b.size <= 1048576 || b.size > 8 * 1048576) throw e; return oir(b); }), f = fuerza(a.getChannelData(0), a.sampleRate); return f ? Math.min(16, Math.max(.25, 10 ** ((IGUAL - f) / 20))) : 1;
}catch(e){ return 1; } })()); return FUERTE.get(k); };
/* la página para mostrar, abierta como archivo, no deja pasar el audio por acá: ahí suena tal cual */
function filtro(){
  if (FILTRO || location.protocol === 'file:') return FILTRO; try{
    const cx = new AudioContext(), g = cx.createGain(), c = cx.createDynamicsCompressor(), t = cx.createDynamicsCompressor(), s = cx.createGain(), pone = (n, o) => { for (const k in o) n[k].value = o[k]; };
    pone(t, {threshold:-6, knee:0, ratio:20, attack:.002, release:.12}); s.gain.value = .8; cx.createMediaElementSource(CINTA.a).connect(g); g.connect(c); c.connect(t); t.connect(s); s.connect(cx.destination); return FILTRO = {cx, g, c, pone, sal:s};
  }catch(e){ console.warn(e); return null; }
}
async function emparejar(q){
  const F = filtro(), p = CINTA.l[CINTA.i]; if (!F || !p) return; if (F.cx.state !== 'running') F.cx.resume().catch(() => {});
  const voz = CINTA.id === GRABADORA || /^Grabación \d/.test(S.get(CINTA.id)?.file.name || ''); F.pone(F.c, voz ? {threshold:-42, knee:6, ratio:3, attack:.01, release:.3} : {threshold:0, knee:0, ratio:1, attack:.01, release:.3});
  const m = medirParte(p).then(v => { if (q === cintaQ) F.g.gain.setTargetAtTime(v * (voz ? .55 : 1), F.cx.currentTime, .015); }); await Promise.race([m, new Promise(r => setTimeout(r, 500))]); if (CINTA.l[CINTA.i + 1]) medirParte(CINTA.l[CINTA.i + 1]);
}
/* l: las partes, cada una con su archivo guardado (id) o recién grabado (b); donde: de 0 a 1 en toda la cinta */
async function tocar(id, l, donde){
  if (REC) return say(tr('Primero soltá el botón de grabar')); const total = suma(l); if (donde === undefined) suena('boton');
  if (CINTA.id === id && donde === undefined){ if (sonando(id)) return CINTA.a.pause(); return arranca(); }
  if (CINTA.id !== id){ callar(); CINTA.id = id; CINTA.l = l; CINTA.i = -1; } let i = 0, t = donde !== undefined && total ? donde * total : 0; while (i < l.length - 1 && t >= (l[i].s || 0)) t -= l[i++].s || 0; await parte(i, t);
}
async function parte(i, t){
  const q = ++cintaQ, a = CINTA.a; if (i !== CINTA.i){ const p = CINTA.l[i]; CINTA.pasa = true; const u = p.b ? p.u ||= URL.createObjectURL(p.b) : await blobUrl(p.id).catch(() => ''); if (q !== cintaQ) return; CINTA.pasa = false; if (!u){ callar(); return say(tr('No encontré el audio')); } CINTA.i = i; a.src = u; }
  await emparejar(q); if (q !== cintaQ) return; if (t || a.currentTime) a.currentTime = t; await arranca();
}
async function arranca(){ cineFin(); if (FILTRO && FILTRO.cx.state !== 'running') FILTRO.cx.resume().catch(() => {}); try{ await CINTA.a.play(); }catch(e){ if (e.name !== 'AbortError'){ callar(); say(tr('Este audio no se puede escuchar en este navegador')); } } }
const escuchar = (id, donde) => tocar(id, piezas(S.get(id)), donde);
for (const k of ['play', 'pause', 'timeupdate', 'loadedmetadata']) CINTA.a.addEventListener(k, refrescar);
CINTA.a.addEventListener('ended', () => CINTA.i + 1 < CINTA.l.length ? parte(CINTA.i + 1, 0) : callar());

/* algunos formatos no dicen cuánto duran hasta que se los adelanta */
const cuantoDura = b => new Promise(r => { const a = new Audio(), u = URL.createObjectURL(b), fin = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); r(Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0); }, t = setTimeout(() => fin(0), 6000); a.preload = 'metadata'; a.onerror = () => fin(0); a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) return fin(a.duration); a.ondurationchange = () => Number.isFinite(a.duration) && fin(a.duration); a.currentTime = 1e7; }; a.src = u; });
const nuevoCasete = (file, x, y, nid = uid('f')) => { let id; for (let i = 0; i < 10 && ITEMS.some(o => esAudio(o) && Math.abs(o.x + CAS[0] / 2 - x) < 40 && Math.abs(o.y + CAS[1] / 2 - y) < 40); i++){ x += 46; y += 46; } act(() => id = put({id:nid, k:'f', file, txt:file.name.replace(/\.\w{2,5}$/, '').slice(0, 60), pins:[{id:'ca', ...CUBO.ca, c:'roja'}], x:rnd(x - CAS[0] / 2), y:rnd(y - CAS[1] / 2), w:CAS[0], h:CAS[1], z:++topZ, pc:'roja', created:now()}).id); suena('chinche'); mecer([id]); return id; };

/* ---------- la grabadora ----------
   TAPE: el casete que está adentro {de: el del corcho que se está siguiendo, viejas: lo que ya traía, l: lo nuevo}
   MIC:  el micrófono abierto, con la parte que se está grabando; REC: solo mientras se aprieta el botón */
let TAPE = null, MIC = null, REC = null, abriendo = null, aprieta = false; const GRAB = $('#grab');
const TIPOS = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
const enCurso = () => MIC?.r && MIC.ch.length ? {b:new Blob(MIC.ch, {type:MIC.type}), type:MIC.type, s:Math.round(MIC.s * 10) / 10} : null;
const nuevas = () => TAPE ? [...TAPE.l, enCurso()].filter(Boolean) : [], cinta = () => TAPE ? [...TAPE.viejas, ...nuevas()] : [];
const van = () => (TAPE ? suma(TAPE.viejas) + suma(TAPE.l) : 0) + (MIC?.r ? MIC.s : 0) + (REC ? (performance.now() - REC.t0) / 1000 : 0);

function abrirGrab(si = GRAB.hidden){
  if (!si && REC) return; if (GRAB.hidden === !!si) suena('apoya'); GRAB.hidden = !si; $('.ob[data-o=a]')?.classList.toggle('on', si); if (si){ endEdit(); pintarGrab(); } else { if (CINTA.id === GRABADORA) callar(); cerrarMic(); }
}
function pintarGrab(){
  for (const e of document.querySelectorAll('.ob[data-o=a],.gru[data-g=poner]>.abre')) e.classList.toggle('con', !!TAPE); if (GRAB.hidden) return;
  const h = GRAB.querySelector('.hoja2'), hay = cinta().length > 0, nuevo = nuevas().length > 0; GRAB.classList.toggle('graba', !!REC);
  if (!h.firstChild){
    h.innerHTML = `<div class="rec"><span role="timer">0:00</span><button class="x" title="${tr('Cerrar')}" aria-label="${tr('Cerrar la grabadora')}">×</button></div><div class="ond" aria-hidden="true">${'<i></i>'.repeat(30)}</div><button class="habla" aria-label="${tr('Mantener apretado para grabar')}"><i></i></button><p class="ayu"></p><div class="dos"><button class="b oir">${tr('Escuchar')}</button><button class="b si">${tr('Sacar')}</button></div><button class="b subir">${tr('Subir un audio…')}</button><button class="lk"></button>`;
    h.querySelector('.x').onclick = () => abrirGrab(false); h.querySelector('.oir').onclick = () => { const l = cinta(); if (l.length) tocar(GRABADORA, l); }; h.querySelector('.si').onclick = sacarCasete; h.querySelector('.subir').onclick = () => { abrirGrab(false); pickAudio(middle()); }; h.querySelector('.lk').onclick = borrarLoNuevo; hablar(h.querySelector('.habla'));
  }
  h.querySelector('[role=timer]').textContent = reloj(van()); h.querySelector('.ayu').textContent = REC ? tr('Grabando. Soltá para parar') : hay ? tr('Mantené para seguir') : tr('Mantené apretado y hablá');
  h.querySelector('.dos').hidden = !hay; h.querySelector('.subir').hidden = hay; const b = h.querySelector('.lk'); b.hidden = !nuevo && !TAPE?.de; b.textContent = nuevo ? tr('Borrar lo nuevo') : tr('Devolverlo al corcho'); if (nuevo && !TAPE.viejas.length) b.textContent = tr('Borrar lo grabado'); pintarOir();
}
function pintarOir(){ const b = GRAB.querySelector('.oir'); if (!b) return; const on = sonando(GRABADORA), t = GRAB.querySelector('[role=timer]'); b.textContent = on ? tr('Pausa') : tr('Escuchar'); if (!REC) t.textContent = reloj(CINTA.id === GRABADORA ? vaPor() : van()); GRAB.classList.toggle('suena', on); }

/* apretar graba y sueltaHabla para. Con el teclado, igual con Espacio; un lector de pantalla, que no puede mantener apretado, prende y apaga */
function hablar(b){
  let dedo = 0; b.onpointerdown = e => { if (e.button) return; e.preventDefault(); b.focus({preventScroll:true}); dedo = performance.now(); try{ b.setPointerCapture(e.pointerId); }catch(x){} apretar(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (dedo) dedo = performance.now(); sueltaHabla(); };
  b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) apretar(); }; b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); sueltaHabla(); } }; b.onblur = sueltaHabla;
  b.onclick = () => { if (performance.now() - dedo < 900) return; aprieta ? sueltaHabla() : apretar(); };
}
async function apretar(){
  if (aprieta) return; aprieta = true; clearTimeout(MIC?.ocio); if (REC){ clearTimeout(REC.cola); REC.cola = 0; return; } if (van() >= LARGO){ aprieta = false; return say(tr('El casete está lleno: son 30 minutos. Sacalo para empezar otro')); }
  callar(); const nuevo = !MIC; if (nuevo && !await abrirMic()){ aprieta = false; return; } if (!aprieta){ if (nuevo && MIC?.pidio) say(tr('Listo. Ahora mantené apretado y hablá')); return ocio(); } empezar();
}
/* sin aclarar nada, el sistema trata al micrófono como en una llamada: sube y baja el volumen solo y corta para que no haya eco */
const MICRO = {echoCancellation:false, autoGainControl:false, noiseSuppression:true, channelCount:1};
function abrirMic(){ return abriendo ||= (async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){ say(tr('Acá no se puede grabar, pero sí subir un audio')); return false; } let st; const t0 = performance.now();
  try{ st = await navigator.mediaDevices.getUserMedia({audio:MICRO}); }catch(e){ say(e.name === 'NotFoundError' ? tr('No encontré un micrófono') : e.name === 'NotAllowedError' ? tr('Falta darle permiso al micrófono') : tr('No pude usar el micrófono')); return false; }
  const m = MIC = {st, r:null, ch:[], s:0, ni:Array(30).fill(0), pidio:performance.now() - t0 > 700}; st.getTracks().forEach(t => t.onended = () => { if (MIC === m){ sueltaHabla(true); cerrarMic(); } });
  try{ m.cx = new AudioContext(); m.an = m.cx.createAnalyser(); m.an.fftSize = 512; m.cx.createMediaStreamSource(st).connect(m.an); m.bu = new Uint8Array(512); }catch(e){ console.warn(e); } if (GRAB.hidden){ cerrarMic(); return false; } return true;
})().finally(() => abriendo = null); }
function empezar(){
  const m = MIC; if (!m) return; try{
    if (m.r) m.r.resume(); else { const t = TIPOS.find(t => MediaRecorder.isTypeSupported(t)), r = m.r = new MediaRecorder(m.st, {...(t && {mimeType:t}), audioBitsPerSecond:96000}); m.type = (r.mimeType || t || 'audio/webm').split(';')[0]; r.ondataavailable = e => { if (e.data.size) m.ch.push(e.data); m.llega?.(); }; r.onerror = () => { sueltaHabla(true); cerrarMic(); }; r.start(1000); }
  }catch(e){ console.warn(e); m.r = null; cerrarMic(); return say(tr('No pude empezar a grabar')); }
  $('#toast').hidden = true; TAPE ||= {de:'', viejas:[], l:[]}; REC = {t0:performance.now(), iv:setInterval(nivel, 90), g:performance.now()}; navigator.vibrate?.(18); const g = REC; enCelu()?.prendida(true); navigator.wakeLock?.request('screen').then(w => REC === g ? g.wl = w : w.release()).catch(() => {}); pintarGrab();
}
/* al sueltaHabla sigue un instante más, para no comerse el final de la palabra; si se vuelve a apretar enseguida, no se corta */
function sueltaHabla(ya){ aprieta = false; if (!REC) return; clearTimeout(REC.cola); if (ya === true) return pausar(); REC.cola = setTimeout(pausar, 180); }
const pideDatos = m => new Promise(r => { const t = setTimeout(r, 900); m.llega = () => { clearTimeout(t); m.llega = null; r(); }; try{ m.r.requestData(); }catch(e){ r(); } });
async function pausar(){
  const g = REC, m = MIC; if (!g) return; REC = null; clearInterval(g.iv); g.wl?.release().catch(() => {}); enCelu()?.prendida(false); const d = (performance.now() - g.t0) / 1000; m.s += d; navigator.vibrate?.(10); m.ni.fill(0); GRAB.querySelectorAll('.ond i').forEach(e => e.style.height = ''); if (m.r.state === 'recording') m.r.pause();
  /* un toque corto no es una grabación: si no había nada más, no deja un casete vacío */
  if (d < .5 && van() < .7 && !TAPE.viejas.length){ m.r.ondataavailable = null; try{ m.r.stop(); }catch(e){} m.r = null; m.ch = []; m.s = 0; TAPE = null; pintarGrab(); guardarTape(); ocio(); return say(tr('Mantené apretado mientras hablás')); }
  await pideDatos(m); await guardarTape(); pintarGrab(); if (MIC === m) ocio(); if (van() >= LARGO) say(tr('Se terminó el casete: son 30 minutos'));
}
/* el micrófono queda listo un rato, para que seguir hablando no tenga demora; después se apaga solo */
function ocio(){ if (!MIC) return; clearTimeout(MIC.ocio); MIC.ocio = setTimeout(() => { if (!REC) cerrarMic(); }, 45000); }
async function cerrarMic(){
  const m = MIC; if (!m) return; if (REC){ clearTimeout(REC.cola); await pausar(); } if (MIC !== m) return m.cierra; return m.cierra ||= (async () => {
    clearTimeout(m.ocio); if (m.r && m.r.state !== 'inactive') await new Promise(r => { const t = setTimeout(r, 1500); m.r.onstop = () => { clearTimeout(t); r(); }; m.r.stop(); }); const p = enCurso(); MIC = null; if (p && TAPE) TAPE.l.push(p); m.st.getTracks().forEach(t => { t.onended = null; t.stop(); }); m.cx?.close().catch(() => {}); await guardarTape();
  })();
}
function nivel(){
  const g = REC, m = MIC; if (!g || !m) return; if (van() >= LARGO){ sueltaHabla(true); return; } if (performance.now() - g.g > 20000){ g.g = performance.now(); MIC.s += (g.g - g.t0) / 1000; g.t0 = g.g; guardarTape(); }
  if (m.an){ m.an.getByteTimeDomainData(m.bu); let n = 0; for (const v of m.bu) n = Math.max(n, Math.abs(v - 128)); m.ni.push(Math.min(1, Math.sqrt(n / 90))); m.ni.shift(); }
  const h = GRAB.querySelector('[role=timer]'); if (h){ h.textContent = reloj(van()); GRAB.querySelectorAll('.ond i').forEach((e, i) => e.style.height = 8 + m.ni[i] * 92 + '%'); }
}
/* lo que hay en la grabadora se guarda aparte del corcho: si la app se cierra, el casete sigue ahí */
let tapeQ = Promise.resolve();
const guardarTape = () => tapeQ = tapeQ.then(() => { if (!G.idb) return; const t = TAPE && {de:TAPE.de, viejas:TAPE.viejas, l:nuevas().map(({b, type, s}) => ({b, type, s}))}; return idbTx('meta', 'readwrite', m => t ? m.put(t, 'casete') : m.delete('casete')); }).catch(e => { console.warn(e); say(tr('No pude guardar lo grabado. Sacá el casete para no perderlo')); });
async function volverTape(){ if (!G.idb) return; const t = await idbTx('meta', 'readonly', m => m.get('casete')); if (!t || TAPE) return; TAPE = {de:t.de || '', viejas:t.viejas || [], l:(t.l || []).filter(p => p?.b?.size)}; if (!TAPE.l.length && !TAPE.de) TAPE = null; pintarGrab(); hueco_(); }

/* ---------- poner y sacar el casete ---------- */
/* mientras está en la grabadora, en el corcho queda su chinche sola */
const hueco_ = () => { for (const [id, {el}] of EL) if (el.classList.contains('casete')) el.classList.toggle('adentro', TAPE?.de === id); };
async function seguirGrabando(id){
  const o = S.get(id); if (!o) return; if (TAPE?.de === id) return abrirGrab(true); if (TAPE && !nuevas().length) devolver(); if (TAPE){ abrirGrab(true); return say(tr('Ya hay un casete en la grabadora. Sacalo y después poné este')); }
  if (dura(o) >= LARGO) return say(tr('Ese casete está lleno: son 30 minutos')); callar(); if (ED) endEdit(); if (!o.file.s && !o.file.mas){ const b = await getBlob(o.file.id).catch(() => null), s = b && await cuantoDura(b); if (s) up(id, {file:{...S.get(id).file, s}}); }
  TAPE = {de:id, viejas:piezas(S.get(id)), l:[]}; suena('casete'); hueco_(); abrirGrab(true); guardarTape();
}
function devolver(){ const id = TAPE?.de; TAPE = null; guardarTape(); pintarGrab(); hueco_(); if (id && placed(S.get(id))){ suena('chinche'); mecer([id]); } }
async function borrarLoNuevo(){
  if (REC || !TAPE) return; if (CINTA.id === GRABADORA) callar(); if (!nuevas().length){ devolver(); return abrirGrab(false); }
  if (!await confirm_(TAPE.de ? tr('Borrar lo nuevo') : tr('Borrar lo grabado'), TAPE.de ? tr('Se borra lo que grabaste desde que lo pusiste en la grabadora. Lo de antes queda como estaba.') : tr('Se borra todo lo que grabaste en este casete. No se puede deshacer.'), [[tr('Cancelar'), ''], [tr('Borrar'), 'si', 1]])) return; await cerrarMic();
  /* la grabadora queda abierta para empezar de nuevo; si adentro había un casete del corcho, sigue puesto */
  if (TAPE.de) TAPE.l = []; else TAPE = null; guardarTape(); pintarGrab();
}
let sacando = false;
async function sacarCasete(){
  if (sacando || !TAPE) return; sacando = true; try{
    if (CINTA.id === GRABADORA) callar(); await cerrarMic(); const t = TAPE, l = nuevas(); if (!l.length){ devolver(); return abrirGrab(false); }
    const d = new Date(), name = tr`Grabación ${d.getDate()} ${tr(MESES[d.getMonth()]).toLowerCase()} ${reloj(d.getHours() * 60 + d.getMinutes()).padStart(5, '0')}`, ext = p => EXT[p.type] || 'weba', partes = [];
    try{ for (const p of l) partes.push({id:await saveBlob(p.b), type:p.type, s:p.s}); }catch(e){ console.warn(e); return say(tr('No pude guardar la grabación: sigue en la grabadora'), tr('Bajarla'), async () => saveAs(l[1] ? await zip(l.map((p, i) => [`${i + 1}.${ext(p)}`, p.b])) : l[0].b, `${name.replace(':', '.')}.${l[1] ? 'zip' : ext(l[0])}`), 60000); }
    const o = S.get(t.de), sigue = placed(o); TAPE = null; abrirGrab(false); let id = t.de;
    if (sigue){ hueco_(); act(() => up(id, {file:{...o.file, mas:[...o.file.mas || [], ...partes]}})); suena('chinche'); mecer([id]); flyItem(id); }
    else { const [p, ...mas] = [...t.viejas, ...partes]; id = nuevoCasete({...p, name:`${name.replace(':', '.')}.${ext(p)}`, ...(mas.length && {mas})}, ...middle()); act(() => up(id, {txt:o?.txt || name})); UN.pop(); const nom = () => { if (!TACTIL) edit(id); }; if (!ponerDonde([id], {queda:true, la:'lo', listo:nom})) nom(); }
    await flush(); await guardarTape(); pintarGrab();
  }finally{ sacando = false; }
}
addEventListener('beforeunload', e => { if (REC) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && MIC){ sueltaHabla(true); cerrarMic(); } });
document.addEventListener('pointerdown', e => { if (!GRAB.hidden && !TAPE && !REC && !e.target.closest('#grab,.ob[data-o=a],#toast')) abrirGrab(false); }, true);
