/* GitHub como servicio de sincronización: cada guardado es un commit en un repo privado de la persona.
   Lo que hace cada función está contado en sincro.js. */
window.servicioGitHub = X => {
'use strict';
const API = X.host.api || 'https://api.github.com';
const {limit, NET, NubeError} = X;
async function gh(path, {method = 'GET', body, raw, cfg = X.M.cfg, etag} = {}){
  let r;
  try{ const b = body && JSON.stringify(body); r = await fetch(API + path, {method, cache:'no-store', signal:limit(raw ? NET * 10 : NET + (b ? b.length / 20 : 0)), headers:{Authorization:'Bearer ' + cfg.token, Accept:raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(etag ? {'If-None-Match':etag} : {}), ...(body ? {'Content-Type':'application/json'} : {})}, body:b || undefined}); }
  catch(e){ throw new NubeError(0, tr('sin conexión')); }
  if (r.status === 304) return {same:true};
  if (!r.ok){
    const j = await r.json().catch(() => ({})), left = r.headers.get('x-ratelimit-remaining'), reset = +r.headers.get('x-ratelimit-reset') * 1000, ra = +r.headers.get('retry-after') * 1000;
    const slow = r.status === 429 || ra || (r.status === 403 && (left === '0' || /rate limit/i.test(j.message || '')));
    throw new NubeError(slow ? 429 : r.status, j.message || tr('GitHub respondió ') + r.status, slow ? Math.max(ra || 0, left === '0' ? reset - Date.now() : 0, 60e3) : 0);
  }
  if (raw) return r.text();
  const j = await r.json(); if (r.headers.get('etag')) Object.defineProperty(j, 'etag', {value:r.headers.get('etag')}); return j;
}
const repo = (p, o = {}) => gh(`/repos/${(o.cfg || X.M.cfg).repo}${p}`, o);
const enc = new TextEncoder();
async function gitSha(text){
  const b = enc.encode(text), h = enc.encode(`blob ${b.length}\0`), all = new Uint8Array(h.length + b.length); all.set(h); all.set(b, h.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const README = `# Mi corcho de Corkodex

Este repo lo escribe [Corkodex](https://github.com/benabhi/corkodex). Cada guardado es un commit, así que acá está todo el historial.

- \`datos/\`: fichas, hilos, ficheros y demás. Un archivo por tipo, con una cosa por renglón.
- \`archivos/\`: fotos, PDF y audios.

**Dejalo privado**: cualquiera que lo vea puede leer tus fichas.
`;
/* repo vacío: el primer archivo crea la rama */
async function empezar(){ await repo('/contents/README.md', {method:'PUT', body:{message:tr('Empezar'), content:await b64(new Blob([tr(README)]))}}); X.M.etag = null; }
/* GitHub a veces contesta con una versión de hace un momento, por la que ya se pasó: no es una novedad, y tomarla traería de vuelta lo borrado */
const paso = () => { const t = Date.now() - 3 * 60e3; return [...(X.M.pasados || []).filter(p => p[1] > t), ...(X.M.head ? [[X.M.head, Date.now()]] : [])].slice(-20); };
async function punta(){
  const M = X.M; let ref; try{ ref = await repo(`/git/ref/heads/${M.cfg.branch}`, {etag:M.etag}); }
  catch(e){ if (e.status === 409 || (e.status === 404 && !M.head)) return {vacio:true}; throw e; }
  if (ref.same || ref.object.sha === M.head){ if (ref.etag) M.etag = ref.etag; return null; }
  if (M.pasados?.some(p => p[0] === ref.object.sha && Date.now() - p[1] < 3 * 60e3)) return null;
  const head = ref.object.sha, commit = await repo(`/git/commits/${head}`), tree = await repo(`/git/trees/${commit.tree.sha}?recursive=1`);
  if (tree.truncated) throw new NubeError(-1, tr('el repo tiene demasiados archivos'));
  const datos = {}; for (const f of tree.tree) if (f.type === 'blob' && f.path.startsWith('datos/')) datos[f.path] = f.sha;
  return {head, datos, mas:{arbol:commit.tree.sha, etag:ref.etag, pasados:paso()}};
}
async function guardar(datos, archivos, message, antes){
  const M = X.M, tree = [], shas = {};
  for (const p in datos){ if (datos[p] === null){ if (M.shas[p]) tree.push({path:p, mode:'100644', type:'blob', sha:null}); } else { tree.push({path:p, mode:'100644', type:'blob', content:datos[p]}); shas[p] = await gitSha(datos[p]); } }
  for (const id in archivos) tree.push({path:'archivos/' + id, mode:'100644', type:'blob', sha:archivos[id]});
  if (!tree.length) return {head:M.head, datos:shas, mas:{}};
  const base_tree = M.arbol || (await repo(`/git/commits/${M.head}`)).tree.sha, t = await repo('/git/trees', {method:'POST', body:{base_tree, tree}});
  const c = await repo('/git/commits', {method:'POST', body:{message, tree:t.sha, parents:[M.head]}});
  await antes();
  try{ await repo(`/git/refs/heads/${M.cfg.branch}`, {method:'PATCH', body:{sha:c.sha, force:false}}); }
  catch(e){ if (e.status === 422 || e.status === 409) return false; throw e; } // otro dispositivo subió primero
  return {head:c.sha, datos:shas, mas:{arbol:t.sha, etag:null, pasados:paso()}};
}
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
return {
  nombre:'GitHub', punta, empezar, guardar, look,
  leer:(p, sha) => repo(`/git/blobs/${sha}`, {raw:true}),
  subir:async (id, blob) => (await repo('/git/blobs', {method:'POST', body:{content:await b64(blob), encoding:'base64'}})).sha,
  async traer(id){ const M = X.M, r = await fetch(`${API}/repos/${M.cfg.repo}/contents/archivos/${id}?ref=${encodeURIComponent(M.cfg.branch)}`, {cache:'no-store', signal:limit(NET * 10), headers:{Authorization:'Bearer ' + M.cfg.token, Accept:'application/vnd.github.raw+json'}}); return r.ok ? r.arrayBuffer() : null; },
  malo:e => e.status === 401 ? tr('GitHub no acepta la clave: venció o la borraste. Poné una nueva.') : e.status === 404 || e.status === 403 ? tr('La clave no tiene permiso para escribir en ') + X.M.cfg.repo + '.' : ''
};
};
