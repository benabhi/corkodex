/* Corkodex y GitHub: lo que la sincronización lee y guarda en este equipo, y la ventana para conectarla.
   La clave y lo último que se sabe de GitHub van en una base aparte: no salen en las copias. */
/* el renglón debajo del nombre: dice siempre dónde está guardado el corcho, con una luz. "Guardando…" se sostiene un momento para no parpadear al escribir */
let quieto_ = 0, guardando = false;
function estado(){
  if (G.st === 'busy'){ guardando = true; clearTimeout(quieto_); quieto_ = 0; } else if (guardando && !quieto_) quieto_ = setTimeout(() => { guardando = false; quieto_ = 0; estado(); }, 500);
  const g = nube?.estado(), [luz, t, d] = G.st === 'err' || (!G.idb && !G.db && window.ready) ? ['mal', 'No se está guardando', 'El navegador no deja guardar en este equipo. Bajá una copia desde este menú para no perder nada.']
    : g && g[0] === 'mal' ? g : guardando ? ['va', 'Guardando…', ''] : g || (G.db ? ['ok', 'Guardado en tu cuenta', ''] : ['ok', 'Guardado en este equipo', nube ? 'GitHub no está conectado. Es opcional: está en este menú.' : '']);
  const s = $('#logo small'); if (s.textContent !== t) s.textContent = t; s.className = luz; s.title = d || '';
}
async function guardarYa(){
  if (document.querySelector('.tletra')) document.querySelector('.tletra').blur(); for (let i = 0; i < 40 && (G.busy || G.dirty.size); i++){ if (!G.busy) await flush(); else await new Promise(r => setTimeout(r, 50)); if (G.st === 'err') break; }
  if (G.st === 'err' || !G.idb && !G.db) return say('No se pudo guardar en este equipo. Bajá una copia para no perder nada.', 'Guardar copia', saveCopy, 12000);
  if (nube?.E.cfg){ if (nube.E.pending()) await nube.E.sync(); const [luz, t] = nube.estado() || ['ok', 'Guardado']; return say(luz === 'ok' ? t : 'Guardado en este equipo. ' + t); }
  say('Guardado');
}
const nube = (() => {
  if (window.claude || VER) return null;
  let db = null, mine = false, ready_ = null; const FS = new Map(), KS = new Map(); /* archivos: id → {sha, up}; de qué tipo era cada cosa, para cuando se borra */
  const tx = (s, m, f) => new Promise((ok, no) => { const t = db.transaction(s, m), r = f(...[].concat(s).map(x => t.objectStore(x))); t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
  const key = o => o.k + ':' + o.id, enUso = () => [...new Set([...S.values()].filter(o => o.k === 'f').flatMap(o => piezas(o).map(p => p.id)).filter(id => id?.startsWith('local-')))];
  const abrir = () => ready_ ||= (async () => {
    db = await new Promise((ok, no) => { const r = indexedDB.open('corcho-github', 1); r.onupgradeneeded = () => { for (const s of ['base', 'meta', 'files']) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
    const [k, v] = await Promise.all([tx('files', 'readonly', s => s.getAllKeys()), tx('files', 'readonly', s => s.getAll())]); k.forEach((id, i) => FS.set(id, v[i]));
  })();
  const host = {
    api:window.NUBE_API,
    async load(){ await abrir(); const rec = new Map(); for (const o of S.values()){ rec.set(key(o), o); KS.set(o.id, o.k); } const [k, v] = await Promise.all([tx('base', 'readonly', s => s.getAllKeys()), tx('base', 'readonly', s => s.getAll())]); return {rec, base:new Map(k.map((x, i) => [x, v[i]])), meta:await tx('meta', 'readonly', s => s.get('meta')), files:enUso().filter(id => !FS.get(id)?.up)}; },
    async save({rec, base, meta, clearBase}){
      if (rec?.length){ const l = rec.map(([k, o]) => { const id = k.slice(k.indexOf(':') + 1); return [id, o && okId(o.id) && OKK[o.k] ? fixItem(clean(o)) : null]; }); for (const [id, o] of l){ if (o){ S.set(id, o); KS.set(id, o.k); } else S.delete(id); } if (G.idb) await idbTx('doc', 'readwrite', d => { for (const [id, o] of l) o ? d.put(o, id) : d.delete(id); }); /* otro equipo con una versión vieja puede mandar ficheros de más */ if (l.some(([, o]) => o && (o.k === 'b' && o.id !== GEN && !o.del || (o.k === 's' || o.k === 'c' && !o.on) && o.box !== GEN))) setTimeout(() => unFichero() && window.repaint?.(), 400); }
      if (base || meta || clearBase) await tx(['base', 'meta'], 'readwrite', (b, m) => { if (clearBase) b.clear(); for (const [k, o] of base || []) o ? b.put(o, k) : b.delete(k); if (meta) m.put({...meta}, 'meta'); });
    },
    fileIds:async () => enUso(),
    async file(id){ const b = G.idb && await idbTx('blob', 'readonly', s => s.get(id)); if (!b) return null; if (b.size > 40 * 1048576){ say('Un archivo de más de 40 MB no se sube a GitHub: queda solo en este equipo', '', null, 7000); return null; } return {blob:b, ...FS.get(id)}; },
    async setFile(id, p){ const o = {...FS.get(id), ...p}; FS.set(id, o); await tx('files', 'readwrite', s => s.put(o, id)); },
    changed(){ FIT.clear(); repaint(); }, state(){ pintar(); }, active:() => mine
  };
  const E = nubeGitHub(host);
  const TX = () => { const n = E.pending(); return {ok:'Guardado en GitHub', wait:n === 1 ? '1 cambio por subir' : `${n} cambios por subir`, push:'Subiendo a GitHub…', off:'Sin conexión a GitHub', bad:'Revisar GitHub'}[E.state]; };
  const LUZ = {ok:'ok', wait:'va', push:'va', off:'va', bad:'mal'};
  const pintar = () => { estado(); const n = $('#ghAhora'); if (n){ n.textContent = E.detail || TX() || ''; n.previousSibling.className = LUZ[E.state] || ''; } };
  /* cada cambio de acá pasa por este aviso; sincroniza una sola pestaña */
  window.onTouch = id => { if (!mine) return; const o = S.get(id), k = o?.k || KS.get(id); if (!k) return; KS.set(id, k); E.local([[k + ':' + id, o || null]]); if (o?.k === 'f') for (const {id} of piezas(o)) if (id.startsWith('local-') && !FS.get(id)?.up) E.addFile(id); };
  const arrancar = async () => { await abrir(); await E.load(); mine = true; pintar(); E.go(); };
  const turno = new Promise(ok => navigator.locks ? navigator.locks.request('corcho-github', () => { ok(); return new Promise(() => {}); }).catch(() => ok()) : ok());
  const URLS = {repo:'https://github.com/new?name=corkodex-datos&visibility=private&description=' + encodeURIComponent('Mi corcho de Corkodex'), clave:'https://github.com/settings/personal-access-tokens/new?name=Corkodex&description=' + encodeURIComponent('Guardar mi corcho') + '&expires_in=365&contents=write'};
  async function enchufar(repo, token, paso){
    paso('Buscando el repo…'); await turno; await abrir(); const igual = E.cfg?.repo.toLowerCase() === repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/+$/g, '').toLowerCase(), {cfg, full} = await E.look(repo, token); if (igual){ paso('Poniendo al día el corcho…'); await E.connect(cfg); return ''; }
    if (!full){ paso('Subiendo tu corcho…'); if (!mine) await arrancar(); await E.connect(cfg); return ''; }
    if (!isEmpty() && !await confirm_('Ese repo ya tiene un corcho', `Se abre el que está en GitHub. El de ahora queda guardado en este equipo y podés volver con «Volver al anterior».`, [['Cancelar', ''], ['Abrir el de GitHub', 'si', 1]])) return 'no';
    /* se baja sobre un corcho vacío, para no mezclar dos; si algo falla, vuelve el que estaba */
    paso('Bajando el corcho de GitHub…'); const antes = [...S.values()], poner = async l => { S.clear(); KS.clear(); l.forEach(o => S.set(o.id, o)); if (G.idb) await idbTx('doc', 'readwrite', d => { d.clear(); l.forEach(o => d.put(o, o.id)); }); UN.length = RE.length = 0; SEL.clear(); FIT.clear(); };
    await flush(); openDrawer(''); mine = false; await poner([]); await E.load(); mine = true;
    try{ await E.connect(cfg); }catch(e){ await E.disconnect(); mine = false; await poner(antes); await E.load(); mine = true; repaint(); throw e; }
    if (G.idb && antes.some(o => o.k !== 'p' && o.k !== 'b')) await idbTx('meta', 'readwrite', m => m.put(antes, 'prev')); seed(); after(); setTimeout(seeAll, 60); return '';
  }
  function ventana(){
    const d = mk('gh'); if (E.cfg && E.state !== 'bad'){
      const r = E.cfg.repo; d.innerHTML = `<div class="cajon"><b style="font-size:${r.length < 26 ? 23 : r.length < 36 ? 19 : 16}px">${esc(r)}</b></div><p class="ahora" role="status"><i></i><span id="ghAhora"></span></p><p class="nota-gh">Se sube solo, y podés seguir sin conexión.<br>En otro equipo, conectalo a este mismo repo.</p>`; sheet('GitHub', d, [['Desconectar', 'fuera'], ['Sincronizar ahora', 'ya'], ['Listo', '', 1]], r => { if (r === 'fuera') E.disconnect().then(() => say('Desconectado. Tu corcho sigue en este equipo y en GitHub')); if (r === 'ya') E.sync(); }); return pintar(); }
    const mal = E.cfg && E.state === 'bad';
    d.innerHTML = (mal ? `<p>${esc(E.detail)} Tus cambios están guardados en este equipo y se suben cuando lo arregles.</p>` : '<p>Es opcional: el mismo corcho en la web y en Windows, guardado en un repo tuyo.</p>')
      + `<ol>${mal ? '' : '<li><a data-u="repo">Creá un repo privado</a><small>Dejalo vacío.</small></li>'}<li><a data-u="clave">Creá una clave</a><small>En «Repository access» elegí «Only select repositories» y marcá ese repo.</small></li><li>Pegá las dos cosas acá<input name="repo" placeholder="usuario/corkodex-datos" aria-label="Repo" autocomplete="off" spellcheck="false"><input name="clave" type="password" placeholder="Clave (github_pat_…)" aria-label="Clave" autocomplete="off"><small>La clave queda solo en este equipo. No va en las copias.</small></li></ol><p class="error" role="alert"></p><p class="paso" role="status"></p><div class="pie"></div>`;
    const [ri, ki] = d.querySelectorAll('input'), er = d.querySelector('.error'), pa = d.querySelector('.paso'), b = mk('bt si', 'Conectar', 'button'), x = mk('bt', 'Cancelar', 'button'); if (mal) ri.value = E.cfg.repo; d.querySelector('.pie').append(...(mal ? [Object.assign(mk('bt', 'Desconectar', 'button'), {onclick:() => { v.cerrar(); E.disconnect(); }})] : []), x, b);
    for (const a of d.querySelectorAll('[data-u]')){ a.href = URLS[a.dataset.u]; a.target = '_blank'; a.rel = 'noopener'; const T = window.__TAURI__?.core; if (T) a.onclick = e => { e.preventDefault(); T.invoke('open_page', {page:a.dataset.u}).catch(() => {}); }; }
    const v = sheet(mal ? 'Hay que revisar GitHub' : 'Sincronizar con GitHub', d, []); v.querySelector('.hoja>.pie')?.remove(); x.onclick = () => v.cerrar(); let va = false;
    const ir = async () => { if (va) return; if (!ri.value.trim() || !ki.value.trim()){ er.textContent = 'Faltan el repo o la clave.'; return; } const anda = si => { va = b.disabled = ri.disabled = ki.disabled = si; b.classList.toggle('anda', si); b.textContent = si ? 'Conectando…' : 'Conectar'; if (!si) pa.textContent = ''; }; anda(true); er.textContent = '';
      try{ const r = await enchufar(ri.value, ki.value, t => pa.textContent = t); v.cerrar(); v.remove(); if (!r) say('Listo. Desde ahora se guarda también en GitHub'); }catch(e){ console.warn(e); if (v.isConnected) er.textContent = e.message; else say(e.message, '', null, 8000); } anda(false); };
    b.onclick = ir; ki.onkeydown = ri.onkeydown = e => { if (e.key === 'Enter') ir(); };
  }
  /* abrir otro corcho con este conectado lo reemplazaría en GitHub: primero se desconecta */
  async function soltar(){ if (!E.cfg) return true; if (!await confirm_('Este corcho está en GitHub', 'Para pasar a otro, primero se desconecta. En GitHub queda como está, y podés volver a conectarlo cuando quieras.', [['Cancelar', ''], ['Desconectar y seguir', 'si', 1]])) return false; if (E.pending()) await E.sync(); if (E.pending() && !await confirm_('Hay cambios sin subir', 'No pude llegar a GitHub. Si seguís, esos cambios quedan solo en este equipo, en «Volver al anterior».', [['Cancelar', ''], ['Seguir igual', 'si', 1]])) return false; await E.disconnect(); return true; }
  return {E, ventana, estado:() => E.cfg && TX() ? [LUZ[E.state], TX(), E.detail || (E.state === 'ok' ? 'Conectado a ' + E.cfg.repo : 'Lo tuyo ya está guardado en este equipo.')] : null, soltar, arrancar:async () => { await turno; await arrancar(); }, archivo:async (id, type) => { const b = E.cfg && await E.getFile(id).catch(() => null); if (!b) return null; const f = new Blob([b], {type}); if (G.idb) await idbTx('blob', 'readwrite', s => s.put(f, id)); await host.setFile(id, {up:true}); return f; }};
})();
