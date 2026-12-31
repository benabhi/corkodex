/* Google Drive como servicio de sincronización: una carpeta "Corkodex" a la vista y, adentro, una por corcho.
   La app solo puede ver los archivos que ella misma creó (permiso drive.file).

   Drive no tiene una forma de decir "guardá solo si nadie guardó antes". Por eso acá nada se pisa: cada guardado
   es un archivo nuevo que nombra al anterior y dice qué versión de cada cosa vale. Si dos equipos guardan a la vez
   quedan dos seguidos del mismo: vale el que Drive recibió primero, en todos los equipos por igual, y el otro
   vuelve atrás, junta lo suyo con lo nuevo y guarda de nuevo. Lo viejo se limpia después de una hora.
   Lo que hace cada función está contado en sincro.js. */
window.servicioDrive = X => {
'use strict';
const API = window.DRIVE_API || 'https://www.googleapis.com', {limit, NET, NubeError} = X;
const VIEJO = 3600e3, RECIEN = 5 * 60e3, CARPETA = 'application/vnd.google-apps.folder';
async function pedir(url, {method = 'GET', body, headers = {}, raw, peso = 0} = {}, otra){
  const llave = await window.CUENTA.llave(otra); let r;
  try{ r = await fetch(url.startsWith('http') ? url : API + url, {method, cache:'no-store', signal:limit(raw ? NET * 10 : NET + peso / 20), headers:{Authorization:'Bearer ' + llave, ...headers}, body}); }
  catch(e){ throw new NubeError(0, tr('sin conexión')); }
  if (r.status === 401 && !otra) return pedir(url, {method, body, headers, raw, peso}, true); // la llave dura una hora: se pide otra
  if (!r.ok){
    const j = await r.json().catch(() => ({})), por = j.error?.errors?.[0]?.reason || '', ra = +r.headers.get('retry-after') * 1000;
    if (r.status === 429 || /ateLimit/.test(por)) throw new NubeError(429, por, Math.max(ra || 0, 60e3));
    if (/quota/i.test(por)) throw new NubeError(-3, tr('No queda lugar en tu Google Drive. Lo tuyo está guardado en este equipo.'), 5 * 60e3);
    throw new NubeError(r.status, j.error?.message || tr`Google Drive respondió ${r.status}`);
  }
  return raw === 'texto' ? r.text() : raw ? r.arrayBuffer() : r.status === 204 ? null : r.headers.get('location') || r.json();
}
const json = {'Content-Type':'application/json; charset=UTF-8'}, CAMPOS = 'id,createdTime,name,appProperties';
async function crear(meta, blob){
  if (!blob) return pedir('/drive/v3/files?fields=' + CAMPOS, {method:'POST', headers:json, body:JSON.stringify(meta)});
  if (blob.size > 4e6){ const a = await pedir('/upload/drive/v3/files?uploadType=resumable&fields=' + CAMPOS, {method:'POST', headers:{...json, 'X-Upload-Content-Type':blob.type || 'application/octet-stream'}, body:JSON.stringify(meta)}); return pedir(a, {method:'PUT', body:blob, peso:blob.size}); }
  const s = 'corkodex' + Math.random().toString(36).slice(2), cuerpo = new Blob([`--${s}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${s}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`, blob, `\r\n--${s}--`]);
  return pedir('/upload/drive/v3/files?uploadType=multipart&fields=' + CAMPOS, {method:'POST', headers:{'Content-Type':'multipart/related; boundary=' + s}, body:cuerpo, peso:blob.size});
}
async function listar(q){
  const l = []; let sig = '';
  do { const j = await pedir(`/drive/v3/files?spaces=drive&pageSize=1000&orderBy=createdTime&fields=nextPageToken,files(${CAMPOS})&q=${encodeURIComponent(q + ' and trashed=false')}${sig && '&pageToken=' + encodeURIComponent(sig)}`); l.push(...j.files); sig = j.nextPageToken || ''; } while (sig);
  return l;
}
const con = (k, v) => `appProperties has { key='${k}' and value='${v}' }`, en = () => `'${X.M.cfg.carpeta}' in parents`;
const bajar = (id, raw = 'texto') => pedir(`/drive/v3/files/${id}?alt=media`, {raw});
const borrar = id => pedir('/drive/v3/files/' + id, {method:'DELETE'}).catch(e => { if (e.status !== 404) throw e; });

/* ---------- los guardados, en orden ---------- */
const chico = f => ({id:f.id, p:f.appProperties?.p || '0', t:Date.parse(f.createdTime)}), antesQue = (a, b) => a.t - b.t || (a.id < b.id ? -1 : 1);
/* la lista de Drive puede llegar con unos segundos de atraso: lo que este equipo ya vio hace un momento, sigue estando.
   Si aun así falta algo en el medio, no se puede saber cuál vale: se mira de nuevo la próxima vez */
async function guardados(){
  const l = (await listar(`${en()} and ${con('t', 'g')}`)).map(chico), hay = new Set(l.map(g => g.id));
  const suma = (X.M.vistos || []).filter(g => !hay.has(g.id) && Date.now() - g.at < RECIEN); l.push(...suma); suma.forEach(g => hay.add(g.id));
  const raices = new Set(l.filter(g => !hay.has(g.p)).map(g => g.p)); l.falta = raices.size > 1 && suma.some(g => raices.has(g.p)); return l;
}
function cadena(l){
  const ids = new Set(l.map(g => g.id)), hijos = new Map(); let g = null; const c = [];
  for (const x of l){ const p = ids.has(x.p) ? x.p : '0', v = hijos.get(p); if (!v || antesQue(x, v) < 0) hijos.set(p, x); }
  for (g = hijos.get('0'); g; g = hijos.get(g.id)) c.push(g); return c;
}
const vistos = (...l) => { const m = new Map((X.M.vistos || []).filter(g => Date.now() - g.at < RECIEN).map(g => [g.id, g])); for (const g of l) m.set(g.id, {...g, at:Date.now()}); return [...m.values()].slice(-30); };
async function punta(){
  const M = X.M, l = await guardados(), c = cadena(l), h = c.at(-1); if (l.falta) return null;
  if (!h){
    const f = await pedir(`/drive/v3/files/${M.cfg.carpeta}?fields=id,trashed`); if (f.trashed) throw new NubeError(404, '');
    return M.head === '0' ? null : {head:'0', datos:{}, mas:{manif:{datos:{}, archivos:{}}}};
  }
  const van = new Set(c.map(g => g.id)), suelta = (M.mios || []).filter(m => Date.now() - m.at < 15 * 60e3 && !van.has(m.id)).map(m => m.id);
  if (h.id === M.head && !suelta.length) return null;
  const manif = JSON.parse(await bajar(h.id)); return {head:h.id, datos:manif.datos, mas:{manif, vistos:vistos(h)}, suelta:suelta.length ? suelta : null};
}
async function guardar(datos, archivos, mensaje, antes){
  const M = X.M, v = M.manif || {datos:{}, archivos:{}}, manif = {v:1, que:mensaje, datos:{...v.datos}, archivos:{...v.archivos, ...archivos}}, nuevos = {}, parents = [M.cfg.carpeta];
  await Promise.all(Object.entries(datos).map(async ([p, t]) => { if (t === null) delete manif.datos[p]; else manif.datos[p] = nuevos[p] = (await crear({name:p.split('/').pop(), parents, appProperties:{t:'d'}}, new Blob([t], {type:'application/x-ndjson'}))).id; }));
  await antes();
  const f = await crear({name:'guardado ' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.json', parents, appProperties:{t:'g', p:M.head || '0'}}, new Blob([JSON.stringify(manif)], {type:'application/json'})), yo = chico(f);
  const l = await guardados(); if (!l.some(g => g.id === yo.id)) l.push(yo);
  if (!l.falta && !cadena(l).some(g => g.id === yo.id)){ for (const id of [yo.id, ...Object.values(nuevos)]) borrar(id).catch(() => {}); return false; }
  if (!l.falta) limpiar(l, yo, manif).catch(e => console.warn('limpiar', e));
  return {head:yo.id, datos:nuevos, mas:{manif, vistos:vistos(yo)}};
}
/* lo que ya nadie va a leer: guardados de hace más de una hora y las versiones que nombraban */
let limpio = 0;
async function limpiar(l, yo, manif){
  if (Date.now() - limpio < VIEJO) return; limpio = Date.now();
  const tope = yo.t - VIEJO, van = cadena(l), c = new Set(van.map(g => g.id)), viejos = l.filter(g => g.t < tope && g.id !== yo.id);
  const usa = new Set(Object.values(manif.datos)); for (const g of l) if (g.t >= tope && g.id !== yo.id){ const m = JSON.parse(await bajar(g.id).catch(() => '{}')); Object.values(m.datos || {}).forEach(id => usa.add(id)); }
  const datos = (await listar(`${en()} and ${con('t', 'd')}`)).filter(f => Date.parse(f.createdTime) < tope && !usa.has(f.id));
  /* primero los que quedaron afuera y después los que valen, del más viejo al más nuevo: así, si se corta, el orden no cambia */
  for (const g of viejos.filter(g => !c.has(g.id)).sort(antesQue).reverse()) await borrar(g.id);
  for (const g of van.filter(g => viejos.includes(g) && g.t < tope - 2 * RECIEN)) await borrar(g.id);
  for (const f of datos) await borrar(f.id);
}

/* ---------- los corchos que hay en Drive ---------- */
const limpioNombre = n => (n || '').trim().slice(0, 120) || 'Corkodex';
const corchos = async () => (await listar(`mimeType='${CARPETA}' and ${con('t', 'corcho')}`)).map(f => ({carpeta:f.id, repo:f.name, en:'drive'}));
async function nuevo(nombre){
  const raiz = (await listar(`mimeType='${CARPETA}' and ${con('t', 'raiz')}`))[0] || await crear({name:'Corkodex', mimeType:CARPETA, appProperties:{t:'raiz'}});
  const f = await crear({name:limpioNombre(nombre), mimeType:CARPETA, parents:[raiz.id], appProperties:{t:'corcho'}}); return {carpeta:f.id, repo:f.name, en:'drive'};
}
return {
  nombre:'Google Drive', sueltas:true, punta, guardar, corchos, nuevo, empezar(){},
  leer:(p, id) => bajar(id),
  subir:async (id, blob) => (await crear({name:id, parents:[X.M.cfg.carpeta], appProperties:{t:'a'}}, blob)).id,
  async traer(id){ const f = X.M.manif?.archivos[id]; return f ? bajar(f, true).catch(e => { if (e.status === 404) return null; throw e; }) : null; },
  malo:e => e.status === 401 ? tr('Google pide que vuelvas a iniciar sesión.') : e.status === 404 ? tr('La carpeta de este corcho ya no está en tu Google Drive.') : e.status === 403 ? tr('Google no deja escribir en esa carpeta.') : ''
};
};
