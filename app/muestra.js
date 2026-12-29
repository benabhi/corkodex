/* El corcho para mostrar: un solo archivo .html, para mirar sin cambiar nada.
   armarHtml() mete adentro la app misma, los datos y los archivos. Cuando ese archivo se abre, VER está prendido (datos.js)
   y lo de más abajo reemplaza todo lo que cambiaría algo. No guarda nada ni se conecta a ningún lado. */
'use strict';
const aData = async b => (await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); }));
async function armarHtml(say){
  const baja = async u => { const r = await fetch(u); if (!r.ok) throw new Error('falta ' + u); return r; }, datos = async u => { const b = await (await baja(u)).blob(), t = {webp:'image/webp', png:'image/png', woff2:'font/woff2'}[u.split('.').pop()]; return (await aData(b)).replace(/^data:[^,]*,/, `data:${t};base64,`); };
  const cambiar = async (t, re) => { const l = [...new Set(t.match(re) || [])], d = await Promise.all(l.map(datos)); return t.replace(re, u => d[l.indexOf(u)]); }, seguro = t => t.replace(/<\/(script|style)/gi, '<\\/$1');
  /* va lo que está a la vista y en los ficheros; el block de notas y la papelera, no */
  const usa = new Set([...S.values()].filter(o => o.k === 'c' && !o.del).flatMap(o => o.mk || []).map(m => m.v)), items = [...S.values()].filter(o => 'pcbngflts'.includes(o.k) && !o.del || o.k === 'e' && usa.has('@' + o.id)), adh = items.some(o => o.k === 'c' && o.mk?.some(m => m.k === 'j')), pdf = items.some(o => o.k === 'f' && o.file.type.endsWith('pdf'));
  const doc = new DOMParser().parseFromString(await (await baja('index.html')).text(), 'text/html'), js = [...doc.querySelectorAll('script[src]')].map(s => s.getAttribute('src')).filter(s => /^[\w-]+\.js$/.test(s)); doc.querySelectorAll('script,link,meta').forEach(e => e.remove()); doc.querySelectorAll('#tacho img,#grab img').forEach(e => e.removeAttribute('src'));
  const css = await cambiar(await (await baja('app.css')).text(), /(?:img|fonts)\/[\w-]+\.(?:webp|png|woff2)/g), cuerpo = await cambiar(doc.body.innerHTML, /img\/[\w-]+\.(?:webp|png)/g), partes = [];
  partes.push(`<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' blob:;style-src 'unsafe-inline';img-src data: blob:;font-src data:;media-src blob:;worker-src blob:;connect-src blob:"><title>${esc(proj().name || 'Mi corcho')}</title><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><style>${seguro(css)}</style></head><body class="ver">${cuerpo}\n`);
  partes.push(`<script type="application/json" id="corcho-datos">${JSON.stringify(items).replace(/</g, '\\u003c')}<\/script>\n`); let lost = 0, i = 0; const ya = new Set();
  for (const o of items) if (o.k === 'f') for (const f of piezas(o)) if (!ya.has(f.id)){ ya.add(f.id); say?.(`Guardando archivo ${++i}…`); const b = await getBlob(f.id).catch(() => null); if (!b){ lost++; continue; } partes.push(new Blob([`<script type="text/plain" data-archivo="${esc(f.id)}">${(await aData(b)).split(',')[1] || ''}<\/script>\n`])); }
  for (const u of [adh && 'lib/adhesivos.js', pdf && 'lib/pdf.min.js', pdf && 'lib/pdf.worker.min.js']) if (u) partes.push(`<script type="text/plain" data-lib="${u}">${seguro(await (await baja(u)).text())}<\/script>\n`);
  for (const u of js) partes.push(`<script>${seguro(await cambiar(await (await baja(u)).text(), /(?<=src=")img\/[\w-]+\.webp/g))}<\/script>\n`);
  partes.push('</body></html>'); return {blob:new Blob(partes, {type:'text/html'}), lost};
}
async function guardarMuestra(){
  endEdit(); if (!await confirm_('Guardar para mostrar', 'Arma un archivo que se abre en cualquier navegador, sin instalar nada. Quien lo reciba puede recorrer el corcho, pero no cambiarlo.</p><p>Van también las fichas guardadas en los ficheros. No van el block de notas ni la papelera.', [['Cancelar', ''], ['Guardar', 'si', 1]])) return;
  say('Armando el archivo…', '', null, 6e5); try{ const r = await armarHtml(t => say(t, '', null, 6e5)), mb = r.blob.size / 1048576, ok = await saveAs(r.blob, `${proj().name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'corcho'}.html`); say(!ok ? 'No se guardó el archivo' : r.lost ? `Archivo guardado, pero faltan ${r.lost} cosas que no pude leer` : `Archivo guardado: ${mb < 10 ? mb.toFixed(1).replace('.', ',') : Math.round(mb)} MB`); }catch(e){ console.warn(e); say('No pude armar el archivo'); }
}

if (VER){
  const nada = () => {}, BL = new Map(); let libre = false;
  openStore = async () => { for (const o of clean(JSON.parse($('#corcho-datos').textContent)).filter(o => o && okId(o.id) && OKK[o.k]).map(fixItem)) S.set(o.id, o); };
  getBlob = async id => { if (!BL.has(id)){ const e = document.querySelector(`[data-archivo="${CSS.escape(id)}"]`); if (!e) return null; const t = atob(e.textContent), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); e.remove(); BL.set(id, new Blob([a], {type:[...S.values()].flatMap(piezas).find(p => p.id === id)?.type || ''})); } return BL.get(id); };
  blobUrl = async id => { if (!G.url.has(id)){ const b = await getBlob(id); if (!b) return ''; G.url.set(id, URL.createObjectURL(b)); } return G.url.get(id); };
  /* lo único que se mueve es el orden de las fichas de un clip, para poder hojearlas */
  const act0 = act, put0 = put, clip0 = clipTo; act = f => libre ? act0(f) : undefined; put = o => libre ? put0(o) : S.get(o.id); wipe = nada; flush = async () => {}; window.onSaved = nada; clipTo = id => { libre = true; try{ clip0(id); }finally{ libre = false; } };
  trash = addFiles = textCards = openFile = libres = hilo = dibujar = showMarks = abrirBlock = shelf = drawerMenu = sepMenu = abrirGrab = nada; make = () => ''; guardarYa = async () => {};
  estado = () => { const s = $('#logo small'); s.textContent = 'Solo para mirar'; s.className = 'ok'; $('#cajs').hidden = !all('c').some(o => !o.on); };
  const cambio0 = window.onChange; window.onChange = () => { cambio0(); estado(); };
  let ult = ['', 0]; edit = id => { const o = S.get(id), t = performance.now(), dos = ult[0] === id && t - ult[1] < 450; ult = [id, t]; if (!o) return; select([id]); if (dos) flyItem(id, false); };
  const leer = id => { const o = live(id); if (!o) return; const v = mk('velo leer'), pinta = () => { const [w, h] = SZ[o.size], k = Math.min(2, (innerWidth - 32) / w, (innerHeight - 110) / h), c = mk('fi' + (o.back ? ' conback' : ''), cardHtml(o, 1)); c.style.cssText = cardVars(o) + `position:relative;width:${w}px;height:${h}px;zoom:${k}`; v.replaceChildren(c, p); }, p = mk('pie_'), b = (t, f) => { const e = mk('bt', t, 'button'); e.onclick = f; p.append(e); }; v.cerrar = () => { FLIP.delete(id); v.remove(); }; if (o.back) b('Dar vuelta', () => { FLIP.has(id) ? FLIP.delete(id) : FLIP.add(id); suena('papel'); pinta(); }); b('Cerrar', v.cerrar); v.onclick = e => { if (e.target === v) v.cerrar(); }; pinta(); document.body.append(v); p.lastChild.focus(); };
  takeOut = leer; drawerCardMenu = (id, x, y) => { if (live(id)?.k === 'c') menu(x, y, [{t:'Leer', f:() => leer(id)}]); };
  lift = (e, h, w, a, drop, click) => { if (e.button) return; const x = e.clientX, y = e.clientY, fin = v => { if (v.pointerId !== e.pointerId) return; removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); if (v.type === 'pointerup' && Math.hypot(v.clientX - x, v.clientY - y) < 6) click?.(v); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin); };
  openMenu = (id, x, y) => { const o = S.get(id), l = !o ? [{t:'Ver todo', k:'0', f:seeAll}] : o.k === 'c' && o.back ? [{t:'Dar vuelta', f:() => voltear(id)}] : o.k === 'f' ? [esAudio(o) ? {t:'Escuchar', f:() => escuchar(id)} : {t:'Ver en grande', f:() => seeFile(o)}, {t:'Bajar el archivo', f:() => bajar(o)}] : []; l.length ? menu(x, y, l) : closeMenu(); };
  $('#logo').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.left, r.bottom + 6, [{t:'Ver todo', k:'0', f:seeAll}, !TACTIL && {t:'Pantalla completa', k:'F11', f:() => solo(true)}, {t:SONIDOS ? 'Apagar los sonidos' : 'Prender los sonidos', f:sonidos}]); };
}
