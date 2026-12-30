/* ==========================================================================
   Sincronización con un repo privado de GitHub. Es opcional y anda igual en la web y en Windows.

   - W  es la copia de trabajo: lo que la persona ve.
   - B  es lo último que se sabe que tiene GitHub.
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
window.nubeGitHub = host => {
'use strict';
const API = host.api || 'https://api.github.com';
const QUIET = 4e3, GAP = 30e3, MAXWAIT = 60e3, POLL = 30e3, NET = 30e3, MAXFILE = 40 * 1048576;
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
const kindOf = key => key.slice(0, key.indexOf(':')), idOf = key => key.slice(key.indexOf(':') + 1);
const pathOf = key => `datos/${FILES[kindOf(key)]}.jsonl`, kindOfPath = p => KIND[/^datos\/(\w+)\.jsonl$/.exec(p)?.[1]];
const mark = key => { if (same(W.get(key), B.get(key))) dirty.delete(key); else dirty.add(key); };

/* ---------- GitHub ---------- */
class GhError extends Error { constructor(status, msg, wait){ super(msg); this.status = status; this.wait = wait; } }
/* una conexión colgada no puede frenar todo: se corta y se reintenta. Con archivos se espera según lo que pesan */
const limit = ms => AbortSignal.timeout?.(ms);
async function gh(path, {method = 'GET', body, raw, cfg = M.cfg, etag} = {}){
  let r;
  try{ const b = body && JSON.stringify(body); r = await fetch(API + path, {method, cache:'no-store', signal:limit(raw ? NET * 10 : NET + (b ? b.length / 20 : 0)), headers:{Authorization:'Bearer ' + cfg.token, Accept:raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(etag ? {'If-None-Match':etag} : {}), ...(body ? {'Content-Type':'application/json'} : {})}, body:b || undefined}); }
  catch(e){ throw new GhError(0, tr('sin conexión')); }
  if (r.status === 304) return {same:true};
  if (!r.ok){
    const j = await r.json().catch(() => ({})), left = r.headers.get('x-ratelimit-remaining'), reset = +r.headers.get('x-ratelimit-reset') * 1000, ra = +r.headers.get('retry-after') * 1000;
    const slow = r.status === 429 || ra || (r.status === 403 && (left === '0' || /rate limit/i.test(j.message || '')));
    throw new GhError(slow ? 429 : r.status, j.message || tr('GitHub respondió ') + r.status, slow ? Math.max(ra || 0, left === '0' ? reset - Date.now() : 0, 60e3) : 0);
  }
  if (raw) return r.text();
  const j = await r.json(); if (r.headers.get('etag')) Object.defineProperty(j, 'etag', {value:r.headers.get('etag')}); return j;
}
const repo = (p, o = {}) => gh(`/repos/${(o.cfg || M.cfg).repo}${p}`, o);
const enc = new TextEncoder();
async function gitSha(text){
  const b = enc.encode(text), h = enc.encode(`blob ${b.length}\0`), all = new Uint8Array(h.length + b.length); all.set(h); all.set(b, h.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
function parse(path, text){
  const kind = kindOfPath(path), out = new Map(); if (!kind) return out;
  text.split('\n').forEach((l, i) => { if (!l.trim()) return; let o; try{ o = JSON.parse(l); }catch(e){ throw new GhError(-1, tr`el archivo ${path} tiene un error en el renglón ${i + 1}`); } if (o && typeof o.id === 'string' && /^[\w-]{1,80}$/.test(o.id) && o.k === kind) out.set(kind + ':' + o.id, o); });
  return out;
}

/* ---------- combinar ---------- */
/* cambió en los dos lados: de cada dato queda el que cambió; si cambiaron los dos, el de la versión más nueva */
function merge(w, r, b){
  const [a, z] = (+w.updated || 0) >= (+r.updated || 0) ? [w, r] : [r, w]; if (!b) return a; const o = {...a};
  /* el lugar es uno solo: si en la más nueva se movió, no se mezcla la x de un equipo con la y del otro. Lo mismo el tamaño */
  const junto = [['x', 'y', 'on', 'line', 'clip', 'cz'], ['w', 'h'], ['px', 'py']].filter(g => g.some(k => !same2(a[k], b[k]))).flat();
  for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) if (k !== 'updated' && !junto.includes(k) && same2(a[k], b[k]) && !same2(z[k], b[k])){ if (z[k] === undefined) delete o[k]; else o[k] = z[k]; }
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
/* GitHub a veces contesta con una versión de hace un momento, por la que ya se pasó: no es una novedad, y tomarla traería de vuelta lo borrado */
const paso = () => { const t = Date.now() - 3 * 60e3; return [...(M.pasados || []).filter(p => p[1] > t), ...(M.head ? [[M.head, Date.now()]] : [])].slice(-20); };
async function pull(){
  let ref; try{ ref = await repo(`/git/ref/heads/${M.cfg.branch}`, {etag:M.etag}); }
  catch(e){ if (e.status === 409 || (e.status === 404 && !M.head)) return start(); throw e; }
  if (ref.same || ref.object.sha === M.head){ if (ref.etag) M.etag = ref.etag; return; }
  if (M.pasados?.some(p => p[0] === ref.object.sha && Date.now() - p[1] < 3 * 60e3)) return;
  const head = ref.object.sha, commit = await repo(`/git/commits/${head}`), tree = await repo(`/git/trees/${commit.tree.sha}?recursive=1`);
  if (tree.truncated) throw new GhError(-1, tr('el repo tiene demasiados archivos'));
  const now = {}; for (const f of tree.tree) if (f.type === 'blob' && f.path.startsWith('datos/') && kindOfPath(f.path)) now[f.path] = f.sha;
  /* si alguien vació el repo no se borra nada de acá: se vuelve a subir */
  if (!Object.keys(now).length && B.size){ await host.save({clearBase:true}); B.clear(); M.shas = {}; for (const k of W.keys()) mark(k); await resend(); }
  const changed = new Set([...Object.keys(now).filter(p => M.shas[p] !== now[p]), ...Object.keys(M.shas).filter(p => !now[p])]), R = new Map();
  const list = [...changed].filter(p => now[p]); let i = 0;
  await Promise.all(Array.from({length:6}, async () => { while (i < list.length){ const p = list[i++]; for (const [k, o] of parse(p, await repo(`/git/blobs/${now[p]}`, {raw:true}))) { const q = R.get(k); if (!q || (+q.updated || 0) <= (+o.updated || 0)) R.set(k, o); } } }));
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
  const next = {...M, head, arbol:commit.tree.sha, shas:now, etag:ref.etag, pasados:paso(), vuelo:null};
  /* primero en memoria, sin esperas de por medio: así un cambio hecho mientras se guarda no se pisa */
  const old = {B:base.map(([k]) => [k, B.get(k)]), W:[...touched.keys()].map(k => [k, W.get(k)]), M};
  put(B, base); put(W, touched); M = next;
  try{ await host.save({rec:[...touched], base, meta:M}); }
  catch(e){ // no se guardó: se vuelve atrás para bajarlo de nuevo, salvo lo que la persona tocó mientras tanto
    M = {...M, head:old.M.head, arbol:old.M.arbol, shas:old.M.shas, etag:null, vuelo:old.M.vuelo}; put(B, old.B); put(W, old.W.filter(([k]) => W.get(k) === (touched.get(k) || undefined)));
    for (const k of [...base.map(x => x[0]), ...touched.keys()]) mark(k); console.warn('guardar', e); throw new GhError(-2, tr('no pude guardar en este equipo'));
  }
  for (const k of [...base.map(x => x[0]), ...touched.keys()]) mark(k);
  if (touched.size) host.changed([...touched.keys()]);
}
/* repo nuevo o vaciado: los archivos que hay acá se vuelven a mandar */
async function resend(){ for (const id of await host.fileIds()){ await host.setFile(id, {sha:null, up:false}); files.add(id); } }
const README = `# Mi corcho de Corkodex

Este repo lo escribe [Corkodex](https://github.com/benabhi/corkodex). Cada guardado es un commit, así que acá está todo el historial.

- \`datos/\`: fichas, hilos, ficheros y demás. Un archivo por tipo, con una cosa por renglón.
- \`archivos/\`: fotos, PDF y audios.

**Dejalo privado**: cualquiera que lo vea puede leer tus fichas.
`;
/* repo vacío: el primer archivo crea la rama */
async function start(){ await repo('/contents/README.md', {method:'PUT', body:{message:tr('Empezar'), content:await b64(new Blob([tr(README)]))}}); M.etag = null; M.head = null; return pull(); }

const count = keys => { const n = {}; for (const k of keys){ const t = kindOf(k); if (LABEL[t]) n[t] = (n[t] || 0) + 1; } return Object.entries(n).map(([k, v]) => `${v} ${tr(LABEL[k][v === 1 ? 0 : 1])}`).join(', '); };
async function push(){
  if (!dirty.size && !files.size) return true;
  const sent = new Map([...dirty].map(k => [k, W.get(k)])), paths = new Set(), tree = [], shas = {};
  for (const [k, o] of sent){ if (o) paths.add(pathOf(k)); const b = B.get(k); if (b) paths.add(pathOf(k)); }
  const by = new Map([...paths].map(p => [p, []])); for (const [k, o] of W) by.get(pathOf(k))?.push([k, o]);
  for (const [p, l] of by){
    if (!l.length){ if (M.shas[p]) tree.push({path:p, mode:'100644', type:'blob', sha:null}); shas[p] = null; continue; }
    const content = l.sort((x, y) => x[0] < y[0] ? -1 : 1).map(x => str(x[1])).join('\n') + '\n'; tree.push({path:p, mode:'100644', type:'blob', content}); shas[p] = await gitSha(content);
  }
  const ups = [...files]; let n = 0;
  for (const id of ups){
    const f = await host.file(id); if (!f){ files.delete(id); continue; }
    state('push', ups.length > 1 ? tr`Subiendo archivo ${++n} de ${ups.length}…` : tr('Subiendo archivo…'));
    if (!f.sha){ f.sha = (await repo('/git/blobs', {method:'POST', body:{content:await b64(f.blob), encoding:'base64'}})).sha; await host.setFile(id, {sha:f.sha}); }
    tree.push({path:'archivos/' + id, mode:'100644', type:'blob', sha:f.sha});
  }
  if (tree.length){
    const base_tree = M.arbol || (await repo(`/git/commits/${M.head}`)).tree.sha, t = await repo('/git/trees', {method:'POST', body:{base_tree, tree}});
    const what = [count(sent.keys()), ups.length ? `${ups.length} ${ups.length === 1 ? tr('archivo') : tr('archivos')}` : ''].filter(Boolean).join(', ') || tr('el corcho');
    const c = await repo('/git/commits', {method:'POST', body:{message:'Corkodex: ' + what, tree:t.sha, parents:[M.head]}});
    M.vuelo = [...sent]; await host.save({meta:M});
    try{ await repo(`/git/refs/heads/${M.cfg.branch}`, {method:'PATCH', body:{sha:c.sha, force:false}}); }
    catch(e){ if (e.status === 422 || e.status === 409) return false; throw e; } // otro dispositivo subió primero: se combina y se reintenta
    M.pasados = paso(); M.head = c.sha; M.arbol = t.sha; M.etag = null; M.vuelo = null;
  }
  for (const p in shas) if (shas[p]) M.shas[p] = shas[p]; else delete M.shas[p];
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
  if (!pending()){ first = 0; if (!busy) state(st === 'off' || st === 'bad' ? st : 'ok', detail); return; }
  const now = Date.now(); first = first || now;
  if (busy){ again = true; state(st, detail); return; } if (st === 'bad'){ state(st, detail); return; }
  if (st === 'off'){ state(st, detail); return; } // ya hay un reintento en camino
  const at = Math.max(now, Math.min(Math.max(now + QUIET, last + GAP), Math.max(first + MAXWAIT, last + GAP)));
  clearTimeout(timer); due = at; timer = setTimeout(sync, at - now); state('wait');
}
function sync(){ if (busy) { again = true; return busy; } if (!M.cfg || !host.active()) return Promise.resolve(); return busy = run().finally(() => { busy = null; if (again || pending()){ again = false; if (document.hidden && pending() && st === 'ok') sync(); else plan(); } }); }
async function run(){
  clearTimeout(timer); again = false;
  if (!navigator.onLine){ state('off', tr('Sin conexión. Se sube solo cuando vuelva.')); return; }
  try{
    if (pending()) state('push', tr('Subiendo a GitHub…'));
    let ok = false; for (let i = 0; i < 5 && !ok; i++){ if (i) await wait(300 * i + Math.random() * 400); await pull(); ok = await push(); }
    if (!ok) throw new GhError(0, tr('otro dispositivo está guardando al mismo tiempo'));
    last = Date.now(); first = 0; fails = 0; M.at = last; await host.save({meta:M}); state('ok');
  }catch(e){
    console.warn('github', e); fails++;
    if (e.status === 422) for (const id of files)await host.setFile(id, {sha:null}); // GitHub ya no tiene un archivo a medio subir
    if (e.status === 401) state('bad', tr('GitHub no acepta la clave: venció o la borraste. Poné una nueva.'));
    else if (e.status === 404 || e.status === 403) state('bad', tr('La clave no tiene permiso para escribir en ') + M.cfg.repo + '.');
    else if (e.status === -1) state('bad', tr('No pude leer el repo: ') + e.message + '.');
    else { state('off', e.status === -2 ? tr('No pude guardar en este equipo. Fijate que haya lugar libre; lo vuelvo a intentar solo.') : e.status === 429 ? tr('GitHub pidió esperar un rato. Se sube solo después.') : navigator.onLine ? tr('No pude llegar a GitHub. Lo vuelvo a intentar solo.') : tr('Sin conexión. Se sube solo cuando vuelva.')); const ms = e.wait || Math.min(5e3 * 2 ** fails, 5 * 60e3); clearTimeout(timer); timer = setTimeout(sync, ms); }
  }
}
addEventListener('online', () => { if (st !== 'bad') sync(); });
addEventListener('offline', () => { if (M.cfg) state('off', tr('Sin conexión. Se sube solo cuando vuelva.')); });
let lastLook = 0;
/* al volver a la app o a la ventana se mira enseguida si el otro equipo subió algo; lo que quedó a medio subir sigue ahí mismo */
const mirar = () => { if (M.cfg && st !== 'bad' && (pending() || Date.now() - lastLook > 15e3)){ lastLook = Date.now(); sync(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); else if (pending() && st !== 'bad') sync(); });
addEventListener('focus', () => { if (!document.hidden && Date.now() - lastLook > 15e3) mirar(); });
setInterval(() => { if (!document.hidden && M.cfg && st !== 'bad' && !pending() && navigator.onLine) sync(); }, POLL);
/* ---------- conectar y desconectar ---------- */
/* ¿ese repo sirve?, ¿ya tiene un corcho? */
async function look(repoName, token){
  const name = repoName.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/+$/g, ''); if (!/^[\w.-]+\/[\w.-]+$/.test(name)) throw new Error(tr('El repo va como usuario/nombre.'));
  const cfg = {repo:name, token:token.trim(), branch:'main'}; let info;
  try{ info = await gh('/repos/' + name, {cfg}); }
  catch(e){ throw new Error(e.status === 401 ? tr('GitHub no acepta esa clave.') : e.status === 404 ? tr('No encuentro ese repo con esa clave. Fijate que exista y que la clave lo incluya.') : e.status === 0 ? tr('No pude llegar a GitHub.') : e.message); }
  if (!info.private) throw new Error(tr('Ese repo es público y cualquiera podría leer tus fichas. Usá uno privado.'));
  cfg.branch = info.default_branch || 'main'; cfg.repo = info.full_name; let full = false;
  try{ await gh(`/repos/${cfg.repo}/contents/datos/corcho.jsonl?ref=${encodeURIComponent(cfg.branch)}`, {cfg, raw:true}); full = true; }catch(e){ if (e.status !== 404 && e.status !== 409) throw new Error(e.status ? e.message : tr('No pude llegar a GitHub.')); }
  return {cfg, full};
}
async function connect(cfg){
  if (M.cfg?.repo !== cfg.repo || !M.head){ B.clear(); await host.save({clearBase:true}); M = {cfg, head:null, shas:{}}; await resend(); for (const k of W.keys()) mark(k); }
  else M = {...M, cfg, etag:null};
  await host.save({meta:M}); st = 'wait'; last = 0; await sync();
  if (st === 'bad' || st === 'off'){ const why = detail; if (st === 'bad'){ M = {...M, cfg:null}; await host.save({meta:M}); state('local'); } throw new Error(why); }
}
async function disconnect(){
  clearTimeout(timer); if (busy) await busy.catch(() => {}); M = {cfg:null, head:null, shas:{}}; B.clear(); dirty.clear();
  await host.save({clearBase:true, meta:M}); state('local');
}

/* ---------- para quien la usa ---------- */
return {
  FILES, sync, look, connect, disconnect, pending,
  async load(){ const d = await host.load(); W = d.rec; B = d.base; M = d.meta || M; for (const k of new Set([...W.keys(), ...B.keys()])) mark(k); for (const id of d.files) files.add(id); if (M.cfg) st = 'wait'; },
  /* un cambio hecho acá */
  local(l){ put(W, l); for (const [k] of l) mark(k); plan(); },
  addFile(id){ files.add(id); plan(); },
  /* baja un archivo del repo; null si no está */
  async getFile(id){ if (!M.cfg || !/^[\w.-]+$/.test(id)) return null; const r = await fetch(`${API}/repos/${M.cfg.repo}/contents/archivos/${id}?ref=${encodeURIComponent(M.cfg.branch)}`, {cache:'no-store', signal:limit(NET * 10), headers:{Authorization:'Bearer ' + M.cfg.token, Accept:'application/vnd.github.raw+json'}}); return r.ok ? r.arrayBuffer() : null; },
  go(){ if (M.cfg) sync(); else state('local'); }, stop(){ clearTimeout(timer); },
  keys:() => [...dirty, ...files], snapshot:() => W,
  get cfg(){ return M.cfg && {repo:M.cfg.repo}; }, get at(){ return M.at; }, get state(){ return st; }, get detail(){ return detail; }
};
};
