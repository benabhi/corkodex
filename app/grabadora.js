/* Grabadora y casetes. Un audio, grabado o subido, es siempre un casete clavado en el corcho.
   Límites a propósito: grabar, parar y escuchar. Nada de cortar, mezclar ni efectos, y un casete dura media hora. */
const LARGO = 30 * 60, reloj = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- el casete en el corcho ---------- */
function casete(o){
  const l = clavosDe(o), r = cae(o), c = CUBO[l[0].id], dos = l.length > 1;
  const e = mk('it casete', `<div class="cas" style="transform-origin:${c.x * 100}% ${c.y * 100}%;transform:rotate(${r}deg)"><img src="img/casete.webp" alt="" draggable="false">${Object.keys(CUBO).map(k => `<i class="car" style="left:${CUBO[k].x * 100}%;top:${CUBO[k].y * 100}%"></i>`).join('')}<div class="etq">${esc(rotulo(o))}</div><div class="pro"><span>0:00</span><i></i><span>${o.file.s ? reloj(o.file.s) : ''}</span></div><button class="tecla" tabindex="-1"></button>${dos ? '' : Object.keys(CUBO).filter(k => k !== l[0].id).map(k => `<i class="cubo" data-h="${k}" title="Tocá para ponerle otra chinche" style="left:${CUBO[k].x * 100}%;top:${CUBO[k].y * 100}%"></i>`).join('')}</div>` + l.map(p => chinche(p, p.x * 100 + '%', p.y * 100 + '%')).join(''));
  marcha(o, e); return e;
}
/* con la segunda chinche queda derecho; al sacarla vuelve a caer. Los hilos que tenía esa chinche pasan a la otra */
function clavosCasete(id, l, de){
  const o = S.get(id), antes = cae(o); act(() => { if (de) for (const t of all('t')) for (const [a, p] of [['a', 'ap'], ['b', 'bp']]) if (t[a] === id && t[p] === de) up(t.id, {[p]:l[0].id}); up(id, {pins:l.map(({id, x, y, c}) => ({id, x, y, c}))}); });
  suena('chinche'); const e = EL.get(id)?.el.querySelector('.cas'); if (!e || QUIETO.matches) return; const d = cae(S.get(id)); if (d) pendulo(e, `rotate(${d}deg)`, -d * .8, 1300); else e.animate([{transform:`rotate(${antes}deg)`}, {transform:'rotate(0deg)'}], {duration:240, easing:'cubic-bezier(.3,.8,.4,1)'});
}
const otroClavo = (id, h) => { const o = S.get(id), l = clavosDe(o); clavosCasete(id, [...l, {id:h, ...CUBO[h], c:l[0].c}]); };
const sacarClavo = (id, h) => clavosCasete(id, clavosDe(S.get(id)).filter(p => p.id !== h), h);

/* ---------- escuchar: de a uno por vez ---------- */
const CINTA = {id:'', a:new Audio()}; let cintaQ = 0;
function marcha(o, e = EL.get(o.id)?.el){
  if (!e) return; const mia = CINTA.id === o.id, a = CINTA.a, on = mia && !a.paused && !a.ended, t = mia ? a.currentTime : 0, d = o.file.s || (mia && Number.isFinite(a.duration) ? a.duration : 0), b = e.querySelector('.tecla');
  e.classList.toggle('suena', on); e.style.setProperty('--a', d ? Math.min(100, t / d * 100).toFixed(1) + '%' : '0%'); const [x, , y] = e.querySelector('.pro').children; x.textContent = reloj(t); y.textContent = d ? reloj(d) : ''; b.title = on ? 'Pausa' : 'Escuchar'; b.setAttribute('aria-label', `${b.title}: ${rotulo(o)}`);
}
const refrescar = () => { const o = S.get(CINTA.id); if (!o) return; if (!placed(o)) return callar(); marcha(o); };
function callar(){ const o = S.get(CINTA.id); CINTA.a.pause(); CINTA.id = ''; CINTA.a.removeAttribute('src'); if (o && placed(o)) marcha(o); }
async function escuchar(id, donde){
  const o = S.get(id), a = CINTA.a; if (REC) return say('Primero pará la grabación');
  if (CINTA.id === id){ if (donde !== undefined && o.file.s) a.currentTime = donde * o.file.s; else if (!a.paused){ a.pause(); return; } }
  else { callar(); CINTA.id = id; const u = await blobUrl(o.file.id).catch(() => ''); if (CINTA.id !== id) return; if (!u){ CINTA.id = ''; return say('No encontré el audio'); } a.src = u; if (donde !== undefined && o.file.s) a.currentTime = donde * o.file.s; }
  try{ await a.play(); }catch(e){ if (e.name !== 'AbortError'){ callar(); say('Este audio no se puede escuchar en este navegador'); } }
}
for (const k of ['play', 'pause', 'timeupdate', 'loadedmetadata']) CINTA.a.addEventListener(k, refrescar);
CINTA.a.addEventListener('ended', callar);

/* algunos formatos no dicen cuánto duran hasta que se los adelanta */
const cuantoDura = b => new Promise(r => { const a = new Audio(), u = URL.createObjectURL(b), fin = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); r(Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0); }, t = setTimeout(() => fin(0), 6000); a.preload = 'metadata'; a.onerror = () => fin(0); a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) return fin(a.duration); a.ondurationchange = () => Number.isFinite(a.duration) && fin(a.duration); a.currentTime = 1e7; }; a.src = u; });
const nuevoCasete = (file, x, y) => { let id; for (let i = 0; i < 10 && ITEMS.some(o => esAudio(o) && Math.abs(o.x + CAS[0] / 2 - x) < 40 && Math.abs(o.y + CAS[1] / 2 - y) < 40); i++){ x += 46; y += 46; } act(() => id = put({id:uid('f'), k:'f', file, txt:file.name.replace(/\.\w{2,5}$/, '').slice(0, 60), pins:[{id:'ca', ...CUBO.ca, c:'roja'}], x:rnd(x - CAS[0] / 2), y:rnd(y - CAS[1] / 2), w:CAS[0], h:CAS[1], z:++topZ, pc:'roja', created:now()}).id); suena('chinche'); mecer([id]); return id; };

/* ---------- grabar ---------- */
let REC = null; const GRAB = $('#grab');
const TIPOS = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
function abrirGrab(si = GRAB.hidden){ if (!si && REC) return; GRAB.hidden = !si; $('.ob[data-o=a]')?.classList.toggle('on', si); if (si){ endEdit(); pintarGrab(); } }
function pintarGrab(){
  const h = GRAB.querySelector('.hoja2'); GRAB.classList.toggle('graba', !!REC);
  h.innerHTML = REC ? `<div class="rec" role="timer">0:00</div><div class="ond" aria-hidden="true">${'<i></i>'.repeat(30)}</div><button class="b si">Parar y clavarlo</button><button class="b">Descartar</button>` : '<p>Grabá algo o traé un audio. Queda en un casete.</p><button class="b si rojo">Grabar</button><button class="b">Subir un audio…</button>';
  const [a, b] = h.querySelectorAll('.b'); a.onclick = () => REC ? parar() : grabar(); b.onclick = () => { if (REC) return descartar(); abrirGrab(false); pickAudio(middle()); };
}
GRAB.querySelector('.roja').onclick = () => REC ? parar() : grabar();
let pidiendo = false;
async function grabar(){
  if (REC || pidiendo) return; if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return say('Acá no se puede grabar, pero sí subir un audio'); callar(); let st; pidiendo = true;
  try{ st = await navigator.mediaDevices.getUserMedia({audio:true}); }catch(e){ return say(e.name === 'NotFoundError' ? 'No encontré un micrófono' : e.name === 'NotAllowedError' ? 'Falta darle permiso al micrófono' : 'No pude usar el micrófono'); }finally{ pidiendo = false; }
  let r; try{ const t = TIPOS.find(t => MediaRecorder.isTypeSupported(t)); r = new MediaRecorder(st, {...(t && {mimeType:t}), audioBitsPerSecond:64000}); }catch(e){ st.getTracks().forEach(t => t.stop()); return say('No pude empezar a grabar'); }
  const g = REC = {r, st, l:[], t0:performance.now(), ni:Array(30).fill(0), n:0}; r.ondataavailable = e => e.data.size && g.l.push(e.data); r.onstop = () => guardarGrab(g); r.onerror = parar; st.getTracks().forEach(t => t.onended = parar);
  try{ g.cx = new AudioContext(); g.an = g.cx.createAnalyser(); g.an.fftSize = 512; g.cx.createMediaStreamSource(st).connect(g.an); g.bu = new Uint8Array(512); }catch(e){ console.warn(e); }
  navigator.wakeLock?.request('screen').then(w => REC === g ? g.wl = w : w.release()).catch(() => {}); r.start(1000); GRAB.hidden = false; pintarGrab(); g.iv = setInterval(nivel, 90);
}
function nivel(){
  const g = REC; if (!g) return; const s = (performance.now() - g.t0) / 1000; if (s >= LARGO){ say('Se terminó el casete: son 30 minutos'); return parar(); }
  if (g.an){ g.an.getByteTimeDomainData(g.bu); let m = 0; for (const v of g.bu) m = Math.max(m, Math.abs(v - 128)); g.ni.push(Math.min(1, m / 70)); g.ni.shift(); }
  const h = GRAB.querySelector('.rec'); if (h){ h.textContent = reloj(s); GRAB.querySelectorAll('.ond i').forEach((e, i) => e.style.height = 8 + g.ni[i] * 92 + '%'); }
}
function parar(){ const g = REC; if (!g || g.fin) return; g.fin = 1; g.s = Math.round((performance.now() - g.t0) / 100) / 10; if (g.r.state !== 'inactive') g.r.stop(); else guardarGrab(g); }
function descartar(){ if (REC){ REC.tirar = 1; parar(); } }
async function guardarGrab(g){
  if (REC !== g) return; g.s ??= Math.round((performance.now() - g.t0) / 100) / 10; REC = null; clearInterval(g.iv); g.st.getTracks().forEach(t => { t.onended = null; t.stop(); }); g.cx?.close().catch(() => {}); g.wl?.release().catch(() => {}); abrirGrab(false);
  if (g.tirar) return say('Grabación descartada'); const type = (g.r.mimeType || g.l[0]?.type || 'audio/webm').split(';')[0], b = new Blob(g.l, {type}); if (!b.size) return say('No se grabó nada');
  const d = new Date(), name = `Grabación ${d.getDate()} ${MESES[d.getMonth()].toLowerCase()} ${reloj(d.getHours() * 60 + d.getMinutes()).padStart(5, '0')}`, ext = EXT[type] || 'weba';
  try{ const id = nuevoCasete({id:await saveBlob(b), type, name:`${name.replace(':', '.')}.${ext}`, s:g.s}, ...middle()); act(() => up(id, {txt:name})); UN.pop(); if (!TACTIL) edit(id); }
  catch(e){ console.warn(e); say('No pude guardar la grabación', 'Bajarla', () => saveAs(b, `${name.replace(':', '.')}.${ext}`), 60000); }
}
addEventListener('beforeunload', e => { if (REC) e.preventDefault(); });
document.addEventListener('pointerdown', e => { if (!GRAB.hidden && !REC && !e.target.closest('#grab,.ob[data-o=a],#toast')) abrirGrab(false); }, true);
