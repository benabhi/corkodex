/* Videos: un pedazo de película clavado al corcho. Se ve un cuadro y se mira ahí mismo, o en grande. De a uno por vez.
   El cuadro (tapa) se guarda aparte del video: así se ve igual en un equipo que no tiene el video o no puede abrirlo. */
'use strict';
const PERF = [18, 60], relojV = s => reloj(Math.floor(s || 0)), nombreV = o => o.txt || (o.file.name || tr('Video')).replace(/\.\w{2,5}$/, '');
const CINE = {id:'', v:null, quiere:false};
function pelicula(o){
  const e = mk('it peli', `<span class="ko" aria-hidden="true">CORKODEX 200</span><span class="ko abajo" aria-hidden="true">▷ ${1 + azar(o.id, 35)}A</span><div class="cua"><img alt="${esc(nombreV(o))}" draggable="false"><button class="play" tabindex="-1" aria-label="${tr('Ver el video')}"></button><div class="barra"><button class="pau" tabindex="-1"></button><i><b></b></i><span></span></div></div><div class="tir">${esc(o.txt || '')}</div>${sujeta(o)}<button class="rz" tabindex="-1" aria-label="${tr('Cambiar tamaño')}"></button>`);
  tapaDe(o).then(u => u && (e.querySelector('img').src = u)).catch(() => {}); if (o.file.s) e.querySelector('.play').dataset.s = relojV(o.file.s);
  if (CINE.id === o.id){ e.querySelector('.cua').prepend(CINE.v); e.classList.add('anda'); queueMicrotask(() => CINE.id === o.id && CINE.quiere && CINE.v.play().catch(() => {})); cinePinta(e); } return e;
}
/* la tapa: la que vino con el video o, si falta, se saca del video y queda guardada en este equipo */
const TAPAS = new Map();
function tapaDe(o){ const id = o.file.id; if (!TAPAS.has(id)) TAPAS.set(id, (async () => { if (o.file.tapa){ const u = await blobUrl(o.file.tapa.id).catch(() => ''); if (u) return u; } const k = 'th-' + id, h = G.idb && !VER && await idbTx('blob', 'readonly', s => s.get(k)); if (h) return URL.createObjectURL(h); const b = await getBlob(id), t = b && await cuadro(b); if (!t?.b) throw 0; if (G.idb && !VER) await idbTx('blob', 'readwrite', s => s.put(t.b, k)); return URL.createObjectURL(t.b); })().catch(e => { TAPAS.delete(id); throw e; })); return TAPAS.get(id); }
/* mide el video y saca un cuadro de cerca del principio (el primero suele ser negro) */
function cuadro(f){
  return new Promise(ok => { const v = document.createElement('video'), u = URL.createObjectURL(f); let listo = false; const fin = r => { if (listo) return; listo = true; clearTimeout(t); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); ok(r); }, t = setTimeout(() => fin(v.videoWidth ? {w:v.videoWidth, h:v.videoHeight, s:0} : null), 15000);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onerror = () => fin(null);
    v.onloadeddata = () => { if (!v.videoWidth) return fin(null); const d = Number.isFinite(v.duration) ? v.duration : 0; v.onseeked = () => { const k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = rnd(v.videoWidth * k); c.height = rnd(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const m = {w:v.videoWidth, h:v.videoHeight, s:d ? Math.round(d * 10) / 10 : 0}; c.toBlob(b => fin({...m, b}), 'image/jpeg', .84); }; v.currentTime = Math.min(.6, d ? d / 3 : .1); }; v.src = u; });
}
const PESADO = 40 * 1048576;
async function nuevoVideo(f, x, y, n = uid('f'), cuelga){
  const t = await cuadro(f), type = /quicktime|x-m4v/.test(f.type) || !f.type ? 'video/mp4' : f.type, r = t ? Math.max(.4, Math.min(2.6, t.w / t.h)) : 16 / 9, w = rnd(r >= 1 ? 362 : 340 * r), h = rnd(w / r), id = await saveBlob(f.type === type ? f : new Blob([f], {type})), tapa = t?.b ? {id:await saveBlob(t.b), type:t.b.type} : null;
  act(() => put({id:n, k:'f', file:{id, type, name:(f.name || tr('Video')).slice(0, 120), ...(t?.s && {s:t.s}), ...(tapa && {tapa})}, txt:'', hold:'', x:rnd(x - (w + PERF[0]) / 2), y:rnd(cuelga ? y : y - (h + PERF[1]) / 2), w:w + PERF[0], h:h + PERF[1], z:++topZ, pc:'roja', created:now()})); suena('chinche'); mecer([n]);
  if (!t) say(tr('El video quedó guardado, pero este equipo no puede mostrarlo. Seguramente es HEVC: en la cámara del celular se elige «más compatible» o H.264'), '', null, 11000);
  else if (f.size > PESADO && nube?.E.cfg?.en !== 'drive') say(tr`Pesa ${Math.round(f.size / 1048576)} MB: se queda en este equipo. A GitHub van los de hasta 40 MB`, '', null, 9000); else $('#toast').hidden = true; return n;
}
/* lo que se ve mientras el video no tiene un cuadro listo (al empezar, al moverlo, al volver a la app): el último visto o la tapa. Sin esto, Android pone un ▷ gigante */
function cineCuadro(v){ if (v.readyState < 2 || !v.videoWidth) return; try{ const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = rnd(v.videoWidth * k); c.height = rnd(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); v.poster = c.toDataURL('image/jpeg', .8); }catch(e){} }
function cinePinta(e = EL.get(CINE.id)?.el){ const v = CINE.v; if (!e || !v) return; const o = S.get(CINE.id), d = Number.isFinite(v.duration) ? v.duration : o?.file.s || 0, on = !v.paused, b = e.querySelector('.pau'); e.classList.toggle('pausa', !on); e.querySelector('.barra').style.setProperty('--a', d ? Math.min(100, v.currentTime / d * 100).toFixed(2) + '%' : '0%'); e.querySelector('.barra span').textContent = relojV(v.currentTime); b.title = on ? tr('Pausa') : tr('Seguir'); b.setAttribute('aria-label', b.title); }
function cineFin(){ const {id, v} = CINE; if (!id) return; CINE.id = ''; CINE.v = null; CINE.quiere = false; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); EL.get(id)?.el.classList.remove('anda', 'pausa'); }
async function mirar(id, donde){
  const o = S.get(id); if (!o) return; if (REC) return say(tr('Primero soltá el botón de grabar')); if (donde === undefined) suena('boton');
  if (CINE.id === id){ const v = CINE.v; if (donde !== undefined){ const d = Number.isFinite(v.duration) ? v.duration : o.file.s; if (d) v.currentTime = donde * d; return cinePinta(); } CINE.quiere = v.paused; return v.paused ? (callar(), v.play().catch(() => {})) : v.pause(); }
  cineFin(); callar(); const v = document.createElement('video'); CINE.id = id; CINE.v = v; CINE.quiere = true; v.playsInline = true; v.preload = 'auto'; const u = await blobUrl(o.file.id).catch(() => ''); if (CINE.v !== v) return; if (!u){ cineFin(); return say(tr('El video no está en este equipo: si pesa más de 40 MB, queda solo donde lo agregaste'), '', null, 7000); }
  for (const k of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'seeked']) v.addEventListener(k, () => { if (CINE.v !== v) return; const e = EL.get(id); if (!e || !v.isConnected){ if (!placed(S.get(id)) || k === 'pause') return cineFin(); } if (v.paused && (k === 'pause' || k === 'seeked')) cineCuadro(v); cinePinta(); }); v.addEventListener('ended', () => CINE.v === v && cineFin()); v.addEventListener('error', () => { if (CINE.v !== v) return; cineFin(); say(tr('Este equipo no puede mostrar el video. Se puede bajar desde su menú'), '', null, 7000); });
  const t = await tapaDe(o).catch(() => ''); if (CINE.v !== v) return; if (t) v.poster = t; v.src = u; const e = EL.get(id)?.el; if (!e) return cineFin(); e.querySelector('.cua').prepend(v); e.classList.add('anda'); cinePinta(e); v.play().catch(() => {});
}
/* qué se tocó en la película; false si es un toque común */
function tocaPeli(id, t, x){
  if (t.closest('.play')){ select([id]); mirar(id); return true; } if (t.closest('.barra i')){ const b = t.closest('.barra i').getBoundingClientRect(); mirar(id, lim01((x - b.x) / b.width)); return true; }
  if (CINE.id === id && t.closest('.cua')){ mirar(id); return true; } if (t.closest('.tir') && !VER){ edit(id); return true; } return false;
}
/* en grande: ocupa la pantalla, con los controles del navegador */
async function verVideo(o){
  const t = CINE.id === o.id ? CINE.v.currentTime : 0; cineFin(); callar(); const u = await blobUrl(o.file.id).catch(() => ''); if (!u) return say(tr('El video no está en este equipo: si pesa más de 40 MB, queda solo donde lo agregaste'), '', null, 7000);
  const v = mk('velo visor grande cinema'), p = document.createElement('video'), m = mk('mandos wood'), b = (t, f, c = 'bt') => { const e = mk(c, t, 'button'); e.onclick = f; m.append(e); }; p.controls = true; p.playsInline = true; p.setAttribute('controlslist', 'nodownload noremoteplayback'); p.disablePictureInPicture = true; tapaDe(o).then(t => p.poster = t).catch(() => {}); if (document.fullscreenEnabled === false) p.setAttribute('controlslist', 'nodownload noremoteplayback nofullscreen');
  p.onerror = () => { if (p.getAttribute('src')) say(tr('Este equipo no puede mostrar el video. Se puede descargar'), '', null, 7000); }; v.tabIndex = -1; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', o.file.name || tr('Video')); v.cerrar = () => { p.pause(); p.removeAttribute('src'); p.load(); v.remove(); }; b(tr('Descargar'), () => bajar(o)); b(tr('Cerrar'), () => v.cerrar(), 'bt si'); v.append(p, m); v.onclick = e => { if (e.target === v) v.cerrar(); }; document.body.append(v); v.focus(); p.src = u; if (t) p.currentTime = t; p.play().catch(() => {});
}
