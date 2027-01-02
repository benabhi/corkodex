/* ==========================================================================
   La sincronización: qué cambió acá, qué cambió en los otros equipos y cómo se juntan. Es opcional.
   Con quién habla lo pone cada servicio: github.js (un repo privado) o drive.js (una carpeta de Google Drive).

   - W  es la copia de trabajo: lo que la persona ve.
   - B  es lo último que se sabe que tiene el servicio.
   - Lo pendiente es lo que en W difiere de B. Se sube por tandas, un commit por tanda.
   - Al bajar se combinan los tres lados (W, B y lo remoto), cosa por cosa y dato por dato:
     si en un equipo moviste una ficha y en otro la escribiste, quedan los dos cambios.

   Las claves son "tipo:id" (c:abc). Quien la usa (nube.js) le pasa dónde guardar:

     load()          -> {rec:Map, base:Map, meta, files:[ids sin subir]}
     save({rec, base, meta, clearBase})   rec y base son [[clave, objeto o null]]; null borra
     fileIds()       -> ids de todos los archivos guardados
     file(id)        -> {blob, sha} o null
     setFile(id, {sha, up})
     changed(claves) llegaron cambios de otro equipo
     state(estado, detalle)   local | ok | wait | push | off | bad
     active()        -> si esta pestaña es la que sincroniza
   ========================================================================== */
/* a: lo más nuevo, z: lo otro, b: lo último en común. Lo que uno sacó y el otro no tocó, se va; lo editado se queda. Si los dos reescribieron la misma nota, quedan las dos */
function juntarPegados(a, z, b){
  const ix = l => new Map(l.map(x => [x.id, x])), A = ix(a), Z = ix(z), B = ix(b), out = [];
  for (const x of a){ const y = Z.get(x.id), q = B.get(x.id); if (!y){ if (!q || !igualP(x, q)) out.push(x); continue; } if (igualP(x, y) || q && igualP(y, q)){ out.push(x); continue; } if (q && igualP(x, q)){ out.push(y); continue; }
    const r = {...x}, lugar = ['p', 'x', 'y', 'a', 'm'], movio = o => !q || lugar.some(k => !igualP(o[k], q[k])); if (!movio(x) && movio(y)) for (const k of lugar) if (k in y) r[k] = y[k]; else delete r[k];
    if (q) for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (!lugar.includes(k) && igualP(x[k], q[k]) && !igualP(y[k], q[k])){ if (k in y) r[k] = y[k]; else delete r[k]; } out.push(r);
    if (x.t !== y.t && y.t && 'x' in y && (!q || x.t !== q.t && y.t !== q.t)){ const id = (x.id + 'b').slice(-40); if (!A.has(id) && !Z.has(id)) out.push({...y, id, y:Math.min(1, y.y + .04)}); } }
  for (const y of z) if (!A.has(y.id)){ const q = B.get(y.id); if (!q || !igualP(y, q)) out.push(y); } return out;
}
const igualP = (a, b) => { const f = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).sort((a, b) => a[0] < b[0] ? -1 : 1) : o; return a === b || JSON.stringify(f(a)) === JSON.stringify(f(b)); };
window.sincronizar = (host, servicios) => {
'use strict';
const QUIET = 4e3, GAP = 30e3, MAXWAIT = 60e3, POLL = 30e3, NET = 30e3;
const FILES = {c:'fichas', b:'ficheros', s:'separadores', n:'notas', g:'cartones', f:'fotos', l:'cordeles', t:'hilos', h:'block', p:'corcho'};
const KIND = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [v, k]));
const LABEL = {c:['ficha','fichas'], b:['fichero','ficheros'], s:['separador','separadores'], n:['nota','notas'], g:['cartón','cartones'], f:['foto o documento','fotos y documentos'], l:['cordel','cordeles'], t:['hilo','hilos'], h:['hoja del block','hojas del block']};
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- copia de trabajo ---------- */
let W = new Map(), B = new Map(), M = {cfg:null, head:null, shas:{}};
const put = (map, l) => { for (const [k, o] of l) if (o) map.set(k, o); else map.delete(k); };
const dirty = new Set(), files = new Set();           // claves y archivos por subir
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => [k, sorted(v[k])])) : v;
const str = o => o ? JSON.stringify(sorted(o)) : '';
const same = (a, b) => a === b || str(a) === str(b);
const kindOf = key => key.slice(0, key.indexOf(':'));
const pathOf = key => `datos/${FILES[kindOf(key)]}.jsonl`, kindOfPath = p => KIND[/^datos\/(\w+)\.jsonl$/.exec(p)?.[1]];
const mark = key => { if (same(W.get(key), B.get(key))) dirty.delete(key); else dirty.add(key); };

/* ---------- el servicio ----------
   punta()                 -> null si no hay nada nuevo; {vacio:true}; o {head, datos:{camino:versión}, mas, suelta}
   leer(camino, versión)   -> el texto de un archivo de datos
   empezar()               prepara uno vacío
   subir(id, blob)         -> la versión de un archivo ya subido (todavía sin nombrar en ningún guardado)
   guardar(datos, archivos, mensaje) -> {head, datos, mas}, o false si otro equipo guardó primero
   traer(id)               -> los bytes de un archivo, o null */
class NubeError extends Error { constructor(status, msg, wait){ super(msg); this.status = status; this.wait = wait; } }
/* una conexión colgada no puede frenar todo: se corta y se reintenta. Con archivos se espera según lo que pesan */
const limit = ms => AbortSignal.timeout?.(ms);
const X = {get M(){ return M; }, host, limit, NET, NubeError}, SV = Object.fromEntries(Object.entries(servicios).map(([k, f]) => [k, f(X)]));
const N = () => SV[M.cfg?.en || 'github'], nom = () => N().nombre;
function parse(path, text){
  const kind = kindOfPath(path), out = new Map(); if (!kind) return out;
  text.split('\n').forEach((l, i) => { if (!l.trim()) return; let o; try{ o = JSON.parse(l); }catch(e){ throw new NubeError(-1, tr`el archivo ${path} tiene un error en el renglón ${i + 1}`); } if (o && typeof o.id === 'string' && /^[\w-]{1,80}$/.test(o.id) && o.k === kind) out.set(kind + ':' + o.id, o); });
  return out;
}

/* ---------- combinar ---------- */
/* cambió en los dos lados: de cada dato queda el que cambió; si cambiaron los dos, el de la versión más nueva */
function merge(w, r, b){
  const [a, z] = (+w.updated || 0) >= (+r.updated || 0) ? [w, r] : [r, w]; if (!b) return a; const o = {...a};
  /* el lugar es uno solo: si en la más nueva se movió, no se mezcla la x de un equipo con la y del otro. Lo mismo el tamaño */
  const junto = [['x', 'y', 'on', 'line', 'clip', 'cz'], ['w', 'h'], ['px', 'py']].filter(g => g.some(k => !same2(a[k], b[k]))).flat();
  for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) if (k !== 'updated' && !junto.includes(k) && same2(a[k], b[k]) && !same2(z[k], b[k])){ if (z[k] === undefined) delete o[k]; else o[k] = z[k]; }
  /* lo que está pegado en las hojas de un PDF se junta de a uno: cada equipo puede haber puesto lo suyo */
  for (const k of ['nts', 'sub', 'mar']) if ((a[k] || z[k]) && !same2(a[k], b[k]) && !same2(z[k], b[k]) && !same2(a[k], z[k])){ const l = juntarPegados(a[k] || [], z[k] || [], b[k] || []); if (l.length) o[k] = l; else delete o[k]; }
  return same(o, a) ? a : {...o, updated:Math.max(+a.updated || 0, +z.updated || 0) + 1};
}
const same2 = (a, b) => a === b || JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
/* la misma hoja del block escrita en dos equipos sigue siendo una sola: se juntan los renglones de los dos.
   a es el texto más nuevo, z el otro y b lo último que tenían en común. Solo donde los dos tocaron lo mismo quedan las dos versiones, una debajo de la otra */
function parejas(x, y){
  const m = new Map(); let i = 0, p = x.length, q = y.length; while (i < p && i < q && x[i] === y[i]){ m.set(i, i); i++; } while (p > i && q > i && x[p - 1] === y[q - 1]) m.set(--p, --q);
  const n = p - i, k = q - i; if (!n || !k || n * k > 4e6) return m;
  const T = Array.from({length:n + 1}, () => new Uint32Array(k + 1)); for (let r = n - 1; r >= 0; r--) for (let c = k - 1; c >= 0; c--) T[r][c] = x[i + r] === y[i + c] ? T[r + 1][c + 1] + 1 : Math.max(T[r + 1][c], T[r][c + 1]);
  for (let r = 0, c = 0; r < n && c < k;) if (x[i + r] === y[i + c]) m.set(i + r++, i + c++); else if (T[r + 1][c] >= T[r][c + 1]) r++; else c++;
  return m;
}
function juntar(a, z, b){
  if (a === z || z === b) return a; if (a === b) return z;
  const A = a.split('\n'), Z = z.split('\n'); if (b === undefined){ const m = parejas(A, Z); b = A.filter((_, i) => m.has(i)).join('\n'); if (!m.size) return [...A, ...Z].join('\n'); }
  const O = b.split('\n'), ma = parejas(O, A), mz = parejas(O, Z), out = []; let o = 0, i = 0, j = 0;
  const tramo = (o2, i2, j2) => {
    const x = O.slice(o, o2), p = A.slice(i, i2), q = Z.slice(j, j2), s = l => l.join('\n') + '|' + l.length;
    if (s(p) === s(q) || s(q) === s(x)) return out.push(...p); if (s(p) === s(x)) return out.push(...q);
    const r = [...p]; for (const l of q){ if (x.includes(l) || r.some(v => v.includes(l))) continue; const n = r.findIndex(v => v.trim() && l.includes(v)); if (n >= 0) r[n] = l; else r.push(l); } out.push(...r);
  };
  for (let n = 0; n <= O.length; n++) if (n === O.length) tramo(n, A.length, Z.length); else if (ma.has(n) && mz.has(n)){ tramo(n, ma.get(n), mz.get(n)); out.push(O[n]); o = n + 1; i = ma.get(n) + 1; j = mz.get(n) + 1; }
  return out.join('\n');
}
/* escribieron las dos sobre la misma ficha: gana la más nueva y el otro texto queda en una ficha al lado */
function keepLoser(key, w, r, b, won, touched){
  if (kindOf(key) !== 'c') return; const lost = (+w.updated || 0) >= (+r.updated || 0) ? r : w, t = lost.text || ''; if (!t.trim() || (won.text || '').includes(t) || t === (b?.text || '')) return;
  const id = 'c-' + Math.random().toString(36).slice(2, 12), o = {...lost, id, x:(+won.x || 0) + 40, y:(+won.y || 0) + 40, z:(+won.z || 0) + 1, on:won.on, clip:'', line:'', updated:Date.now()}; delete o.fijo; touched.set('c:' + id, o);
}
async function pull(){
  const P = await N().punta(); if (!P) return; if (P.vacio){ await N().empezar(); M.head = null; const Q = await N().punta(); return Q && !Q.vacio ? traer(Q) : undefined; } return traer(P);
}
async function traer(P){
  /* lo último que subió este equipo quedó afuera, porque otro había guardado un instante antes: se vuelve atrás y se sube de nuevo, junto con lo del otro */
  if (P.suelta){ const v = (M.mios || []).filter(m => P.suelta.includes(m.id)).reverse(); for (const m of v){ put(B, m.antes); for (const [k] of m.antes) mark(k); } await host.save({base:v.flatMap(m => m.antes)}); M = {...M, shas:{}, mios:[]}; }
  const head = P.head, now = {}; for (const p in P.datos) if (kindOfPath(p)) now[p] = P.datos[p];
  /* si alguien vació el repo no se borra nada de acá: se vuelve a subir */
  if (!Object.keys(now).length && B.size){ await host.save({clearBase:true}); B.clear(); M.shas = {}; for (const k of W.keys()) mark(k); await resend(); }
  const changed = new Set([...Object.keys(now).filter(p => M.shas[p] !== now[p]), ...Object.keys(M.shas).filter(p => !now[p])]), R = new Map();
  const list = [...changed].filter(p => now[p]); let i = 0;
  await Promise.all(Array.from({length:6}, async () => { while (i < list.length){ const p = list[i++]; for (const [k, o] of parse(p, await N().leer(p, now[p]))) { const q = R.get(k); if (!q || (+q.updated || 0) <= (+o.updated || 0)) R.set(k, o); } } }));
  const keys = new Set(R.keys()); for (const [k, o] of B) if (changed.has(pathOf(k))) keys.add(k);
  const touched = new Map(), base = [], mio = new Map(M.vuelo || []);
  for (const k of keys){
    const r = R.get(k), b = B.get(k), w = W.get(k); if (same(r, b)) continue;
    if (mio.has(k) && same(r, mio.get(k))){ base.push([k, r]); continue; } // lo subió este equipo y la respuesta no llegó: no es un cambio de otro
    let v = w;
    if (same(w, b)) v = r; else if (!same(w, r) && r) v = w ? merge(w, r, b) : r; // borrada en un lado y editada en el otro: se conserva
    if (w && r && kindOf(k) === 'h' && !same(w, b) && !same(w, r)){ const [a, z] = (+w.updated || 0) >= (+r.updated || 0) ? [w, r] : [r, w], text = juntar(a.text || '', z.text || '', b?.text); if (text !== v.text) v = {...v, text, updated:Math.max(+w.updated || 0, +r.updated || 0) + 1}; }
    base.push([k, r]); if (!same(v, w)) touched.set(k, v);
    if (w && r && !same(w, b) && !same(w, r)) keepLoser(k, w, r, b, v, touched);
  }
  const next = {...M, ...P.mas, head, shas:now, vuelo:null};
  /* primero en memoria, sin esperas de por medio: así un cambio hecho mientras se guarda no se pisa */
  const old = {B:base.map(([k]) => [k, B.get(k)]), W:[...touched.keys()].map(k => [k, W.get(k)]), M};
  put(B, base); put(W, touched); M = next;
  try{ await host.save({rec:[...touched], base, meta:M}); }
  catch(e){ // no se guardó: se vuelve atrás para bajarlo de nuevo, salvo lo que la persona tocó mientras tanto
    M = {...old.M, etag:null}; put(B, old.B); put(W, old.W.filter(([k]) => W.get(k) === (touched.get(k) || undefined)));
    for (const k of [...base.map(x => x[0]), ...touched.keys()]) mark(k); console.warn('guardar', e); throw new NubeError(-2, tr('no pude guardar en este equipo'));
  }
  for (const k of [...base.map(x => x[0]), ...touched.keys()]) mark(k);
  if (touched.size) host.changed([...touched.keys()]);
}
/* repo nuevo o vaciado: los archivos que hay acá se vuelven a mandar */
async function resend(){ for (const id of await host.fileIds()){ await host.setFile(id, {sha:null, up:false}); files.add(id); } }
const count = keys => { const n = {}; for (const k of keys){ const t = kindOf(k); if (LABEL[t]) n[t] = (n[t] || 0) + 1; } return Object.entries(n).map(([k, v]) => `${v} ${tr(LABEL[k][v === 1 ? 0 : 1])}`).join(', '); };
async function push(){
  if (!dirty.size && !files.size) return true;
  const sent = new Map([...dirty].map(k => [k, W.get(k)])), paths = new Set();
  for (const [k, o] of sent){ if (o) paths.add(pathOf(k)); const b = B.get(k); if (b) paths.add(pathOf(k)); }
  const by = new Map([...paths].map(p => [p, []])), datos = {}; for (const [k, o] of W) by.get(pathOf(k))?.push([k, o]);
  for (const [p, l] of by) datos[p] = l.length ? l.sort((x, y) => x[0] < y[0] ? -1 : 1).map(x => str(x[1])).join('\n') + '\n' : null;
  const ups = [...files], subidos = {}; let n = 0;
  for (const id of ups){
    const f = await host.file(id); if (!f){ files.delete(id); continue; }
    state('push', ups.length > 1 ? tr`Subiendo archivo ${++n} de ${ups.length}…` : tr('Subiendo archivo…'));
    if (!f.sha){ f.sha = await N().subir(id, f.blob); await host.setFile(id, {sha:f.sha}); }
    subidos[id] = f.sha;
  }
  if (paths.size || Object.keys(subidos).length){
    const what = [count(sent.keys()), ups.length ? `${ups.length} ${ups.length === 1 ? tr('archivo') : tr('archivos')}` : ''].filter(Boolean).join(', ') || tr('el corcho');
    const r = await N().guardar(datos, subidos, 'Corkodex: ' + what, async () => { M.vuelo = [...sent]; await host.save({meta:M}); }); if (!r) return false; // otro equipo subió primero: se combina y se reintenta
    const shas = {...M.shas}; for (const p in datos) if (r.datos[p]) shas[p] = r.datos[p]; else delete shas[p];
    M = {...M, ...r.mas, head:r.head, shas, vuelo:null}; if (N().sueltas) M.mios = [...(M.mios || []).filter(m => Date.now() - m.at < 15 * 60e3), {id:r.head, at:Date.now(), antes:[...sent.keys()].map(k => [k, B.get(k) || null])}].slice(-12);
  }
  await host.save({base:[...sent], meta:M}); put(B, sent);
  for (const id of ups) if (files.has(id)) await host.setFile(id, {up:true});
  for (const k of sent.keys()) mark(k); ups.forEach(id => files.delete(id)); return true;
}

/* ---------- cuándo subir ----------
   Cuatro segundos después del último cambio, con al menos medio minuto entre commits y nunca más de un minuto
   de espera. Además, sin esperar nada: al esconder la app (el teléfono la puede congelar enseguida), al volver la conexión y a mano (Ctrl+S o tocando el indicador). */
let timer = 0, due = 0, busy = null, again = false, first = 0, last = 0, fails = 0, st = 'local', detail = '';
const pending = () => dirty.size + files.size;
function state(s, d = ''){ st = s; detail = d; host.state(s, d); }
function plan(){
  if (!M.cfg || !host.active()){ state(M.cfg ? st : 'local'); return; }
  if (mudado()){ clearTimeout(timer); if (!busy) state('mudado'); return; }
  if (!pending()){ first = 0; if (!busy) state(st === 'off' || st === 'bad' ? st : 'ok', detail); return; }
  const now = Date.now(); first = first || now;
  if (busy){ again = true; state(st, detail); return; } if (st === 'bad'){ state(st, detail); return; }
  if (st === 'off'){ state(st, detail); return; } // ya hay un reintento en camino
  const at = Math.max(now, Math.min(Math.max(now + QUIET, last + GAP), Math.max(first + MAXWAIT, last + GAP)));
  clearTimeout(timer); due = at; timer = setTimeout(sync, at - now); state('wait');
}
function sync(){ if (busy) { again = true; return busy; } if (!M.cfg || !host.active()) return Promise.resolve(); return busy = run().finally(() => { busy = null; if (mudado()) again = false; else if (again || pending()){ again = false; if (document.hidden && pending() && st === 'ok') sync(); else plan(); } }); }
/* el corcho se pasó a otro servicio desde otro equipo: el dato p.mud dice a cuál. Acá se sigue mirando, pero ya no se sube nada */
const lugar = c => c && (c.en || 'github') + '/' + (c.carpeta || c.repo);
const mudado = () => { const m = M.cfg && W.get('p:p')?.mud; const yo = m && lugar(M.cfg), b = m && B.get('p:p')?.mud; return b && lugar(b) !== yo && lugar(m) !== yo ? m : null; };
async function run(){
  clearTimeout(timer); again = false;
  if (!navigator.onLine){ state('off', tr('Sin conexión. Se sube solo cuando vuelva.')); return; }
  try{
    if (pending()) state('push', tr`Subiendo a ${nom()}…`);
    let ok = false; for (let i = 0; i < 5 && !ok; i++){ if (i) await wait(300 * i + Math.random() * 400); await pull(); if (mudado()) break; ok = await push(); }
    if (mudado()){ last = Date.now(); fails = 0; state('mudado'); return; }
    if (!ok) throw new NubeError(0, tr('otro dispositivo está guardando al mismo tiempo'));
    last = Date.now(); first = 0; fails = 0; M.at = last; await host.save({meta:M}); state('ok');
  }catch(e){
    console.warn('nube', e); fails++;
    if (e.status === 422) for (const id of files)await host.setFile(id, {sha:null}); // el servicio ya no tiene un archivo a medio subir
    const m = N().malo(e); if (m) state('bad', m);
    else if (e.status === -1) state('bad', tr('No pude leer lo guardado: ') + e.message + '.');
    else { state('off', e.status === -2 ? tr('No pude guardar en este equipo. Fijate que haya lugar libre; lo vuelvo a intentar solo.') : e.status === 429 ? tr`${nom()} pidió esperar un rato. Se sube solo después.` : navigator.onLine ? e.status === -3 ? e.message : tr`No pude llegar a ${nom()}. Lo vuelvo a intentar solo.` : tr('Sin conexión. Se sube solo cuando vuelva.')); const ms = e.wait || Math.min(5e3 * 2 ** fails, 5 * 60e3); clearTimeout(timer); timer = setTimeout(sync, ms); }
  }
}
addEventListener('online', () => { if (st !== 'bad') sync(); });
addEventListener('offline', () => { if (M.cfg) state('off', tr('Sin conexión. Se sube solo cuando vuelva.')); });
let lastLook = 0;
/* al volver a la app o a la ventana se mira enseguida si el otro equipo subió algo; lo que quedó a medio subir sigue ahí mismo */
const mirar = () => { if (M.cfg && st !== 'bad' && (pending() || Date.now() - lastLook > 15e3)){ lastLook = Date.now(); sync(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); else if (pending() && st !== 'bad') sync(); });
addEventListener('focus', () => { if (!document.hidden && Date.now() - lastLook > 15e3) mirar(); });
setInterval(() => { if (!document.hidden && M.cfg && st !== 'bad' && (!pending() || mudado()) && navigator.onLine) sync(); }, POLL);
/* ---------- conectar y desconectar ---------- */
/* sigue: es el mismo corcho, que se pasó de servicio desde otro equipo. Se conserva lo último en común, así lo que se cambió en cada lado se junta y lo borrado queda borrado */
async function connect(cfg, sigue){
  const antes = M, p = W.get('p:p'); if (!sigue && p?.mud && lugar(p.mud) !== lugar(cfg)){ const q = {...p, updated:Math.max(Date.now(), p.updated + 1 || 0)}; delete q.mud; W.set('p:p', q); mark('p:p'); await host.save({rec:[['p:p', q]]}); }
  if (sigue){ if (busy) await busy.catch(() => {}); M = {cfg, head:null, shas:Object.fromEntries([...B.keys()].map(k => [pathOf(k), 'x']))}; for (const id of files) await host.setFile(id, {sha:null}); }
  else if (lugar(M.cfg) !== lugar(cfg) || !M.head){ B.clear(); await host.save({clearBase:true}); M = {cfg, head:null, shas:{}}; await resend(); for (const k of W.keys()) mark(k); }
  else M = {...M, cfg, etag:null};
  await host.save({meta:M}); st = 'wait'; last = 0; await sync();
  if (st === 'bad' || st === 'off'){ const why = detail; if (st === 'bad'){ M = sigue ? {...antes, shas:{}, etag:null} : {...M, cfg:null}; await host.save({meta:M}); state(sigue ? 'mudado' : 'local'); } throw new Error(why); }
}
async function disconnect(){
  clearTimeout(timer); if (busy) await busy.catch(() => {}); M = {cfg:null, head:null, shas:{}}; B.clear(); dirty.clear();
  await host.save({clearBase:true, meta:M}); state('local');
}

/* ---------- para quien la usa ---------- */
return {
  FILES, SV, sync, connect, disconnect, pending,
  async load(){ const d = await host.load(); W = d.rec; B = d.base; M = d.meta || M; for (const k of new Set([...W.keys(), ...B.keys()])) mark(k); for (const id of d.files) files.add(id); if (M.cfg) st = 'wait'; },
  /* un cambio hecho acá */
  local(l){ put(W, l); for (const [k] of l) mark(k); plan(); },
  addFile(id){ files.add(id); plan(); },
  /* baja un archivo del servicio; null si no está */
  getFile:id => M.cfg && /^[\w.-]+$/.test(id) ? N().traer(id) : null,
  go(){ if (M.cfg) sync(); else state('local'); }, stop(){ clearTimeout(timer); },
  keys:() => [...dirty, ...files], snapshot:() => W,
  get cfg(){ return M.cfg && {repo:M.cfg.repo, en:M.cfg.en || 'github', carpeta:M.cfg.carpeta}; }, get entero(){ return M.cfg; }, get mudado(){ return mudado(); }, get at(){ return M.at; }, get state(){ return st; }, get detail(){ return detail; }
};
};
