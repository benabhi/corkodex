/* Corkodex y GitHub: lo que la sincronización lee y guarda en este equipo, y la ventana para conectarla.
   La clave y lo último que se sabe de GitHub van en una base aparte: no salen en las copias. */
/* el renglón debajo del nombre: dice siempre dónde está guardado el corcho, con una luz. "Guardando…" se sostiene un momento para no parpadear al escribir */
let quieto_ = 0, guardando = false;
function estado(){
  if (G.st === 'busy'){ guardando = true; clearTimeout(quieto_); quieto_ = 0; } else if (guardando && !quieto_) quieto_ = setTimeout(() => { guardando = false; quieto_ = 0; estado(); }, 500);
  const g = nube?.estado(), [luz, t, d] = G.st === 'err' || (!G.idb && !G.db && window.ready) ? ['mal', tr('No se está guardando'), tr('El navegador no deja guardar en este equipo. Bajá una copia desde este menú para no perder nada.')]
    : g && g[0] === 'mal' ? g : guardando ? ['va', tr('Guardando…'), ''] : g || (G.db ? ['ok', tr('Guardado en tu cuenta'), ''] : ['ok', tr('Guardado en este equipo'), nube ? tr('GitHub no está conectado. Es opcional: está en este menú.') : '']);
  const s = $('#logo small'); if (s.textContent !== t) s.textContent = t; s.className = luz; s.title = d || '';
}
async function guardarYa(){
  if (document.querySelector('.tletra')) document.querySelector('.tletra').blur(); for (let i = 0; i < 40 && (G.busy || G.dirty.size); i++){ if (!G.busy) await flush(); else await new Promise(r => setTimeout(r, 50)); if (G.st === 'err') break; }
  if (G.st === 'err' || !G.idb && !G.db) return say(tr('No se pudo guardar en este equipo. Bajá una copia para no perder nada.'), tr('Guardar copia'), saveCopy, 12000);
  if (nube?.E.cfg){ if (nube.E.pending()) await nube.E.sync(); const [luz, t] = nube.estado() || ['ok', tr('Guardado')]; return say(luz === 'ok' ? t : tr('Guardado en este equipo. ') + t); }
  say(tr('Guardado'));
}
const nube = (() => {
  if (window.claude || VER) return null;
  let db = null, mine = false, ready_ = null; const FS = new Map(), KS = new Map(); /* archivos: id → {sha, up}; de qué tipo era cada cosa, para cuando se borra */
  const tx = (s, m, f) => new Promise((ok, no) => { const t = db.transaction(s, m), r = f(...[].concat(s).map(x => t.objectStore(x))); t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
  const CAJAS = ['base', 'meta', 'files'];
  const key = o => o.k + ':' + o.id, enUso = () => [...new Set([...S.values()].filter(o => o.k === 'f').flatMap(o => piezas(o).map(p => p.id)).filter(id => id?.startsWith('local-')))];
  const abrir = () => ready_ ||= (async () => {
    db = await base(nomGit(CID), CAJAS);
    const [k, v] = await Promise.all([tx('files', 'readonly', s => s.getAllKeys()), tx('files', 'readonly', s => s.getAll())]); k.forEach((id, i) => FS.set(id, v[i]));
  })();
  const host = {
    api:window.NUBE_API,
    async load(){ await abrir(); const rec = new Map(); for (const o of S.values()){ rec.set(key(o), o); KS.set(o.id, o.k); } const [k, v] = await Promise.all([tx('base', 'readonly', s => s.getAllKeys()), tx('base', 'readonly', s => s.getAll())]); return {rec, base:new Map(k.map((x, i) => [x, v[i]])), meta:await tx('meta', 'readonly', s => s.get('meta')), files:enUso().filter(id => !FS.get(id)?.up)}; },
    async save({rec, base, meta, clearBase}){
      if (rec?.length){ const l = rec.map(([k, o]) => { const id = k.slice(k.indexOf(':') + 1); return [id, o && okId(o.id) && OKK[o.k] ? fixItem(clean(o)) : null]; }); for (const [id, o] of l){ if (o){ S.set(id, o); KS.set(id, o.k); } else S.delete(id); } if (G.idb) await idbTx('doc', 'readwrite', d => { for (const [id, o] of l) o ? d.put(o, id) : d.delete(id); }); /* otro equipo con una versión vieja puede mandar ficheros de más */ if (l.some(([, o]) => o && (o.k === 'b' && o.id !== GEN && !o.del || (o.k === 's' || o.k === 'c' && !o.on) && o.box !== GEN))) setTimeout(() => unFichero() && window.repaint?.(), 400); if (l.some(([, o]) => o?.clip)) setTimeout(() => { if (!(typeof G1 !== 'undefined' && G1) && juntarClips()) window.repaint?.(); }, 450); }
      if (base || meta || clearBase) await tx(['base', 'meta'], 'readwrite', (b, m) => { if (clearBase) b.clear(); for (const [k, o] of base || []) o ? b.put(o, k) : b.delete(k); if (meta) m.put({...meta}, 'meta'); });
    },
    fileIds:async () => enUso(),
    async file(id){ const b = G.idb && await idbTx('blob', 'readonly', s => s.get(id)); if (!b) return null; if (b.size > 40 * 1048576){ say(tr('Un archivo de más de 40 MB no se sube a GitHub: queda solo en este equipo'), '', null, 7000); return null; } return {blob:b, ...FS.get(id)}; },
    async setFile(id, p){ const o = {...FS.get(id), ...p}; FS.set(id, o); await tx('files', 'readwrite', s => s.put(o, id)); },
    changed(){ FIT.clear(); repaint(); }, state(){ pintar(); despierto(); }, active:() => mine
  };
  const E = sincronizar(host, {github:servicioGitHub, drive:servicioDrive});
  /* en el teléfono, al guardarlo en el bolsillo: que no se duerma hasta terminar de subir (la app pone un tope de un minuto) */
  let vela = false; const despierto = () => { const si = document.hidden && !!E.cfg && E.pending() > 0 && E.state !== 'bad'; if (si !== vela) window.CELU?.subiendo?.(vela = si); };
  document.addEventListener('visibilitychange', despierto);
  const TX = () => { const n = E.pending(); return {ok:tr('Guardado en GitHub'), wait:n === 1 ? tr('1 cambio por subir') : tr`${n} cambios por subir`, push:tr('Subiendo a GitHub…'), off:tr('Sin conexión a GitHub'), bad:tr('Revisar GitHub')}[E.state]; };
  const LUZ = {ok:'ok', wait:'va', push:'va', off:'va', bad:'mal'};
  const pintar = () => { estado(); anotar(); const n = $('#ghAhora'); if (n){ n.textContent = E.detail || TX() || ''; n.previousSibling.className = LUZ[E.state] || ''; } };
  /* cada cambio de acá pasa por este aviso; sincroniza una sola pestaña */
  window.onTouch = id => { if (!mine) return; const o = S.get(id), k = o?.k || KS.get(id); if (!k) return; KS.set(id, k); E.local([[k + ':' + id, o || null]]); if (o?.k === 'f') for (const {id} of piezas(o)) if (id.startsWith('local-') && !FS.get(id)?.up) E.addFile(id); };
  const arrancar = async () => { await abrir(); await E.load(); mine = true; pintar(); E.go(); };
  const turno = new Promise(ok => navigator.locks ? navigator.locks.request(nomGit(CID), () => { ok(); return new Promise(() => {}); }).catch(() => ok()) : ok());
  const nomRepo = () => { const n = plain(proj().name || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50); return 'corkodex-' + (!n || n === 'mi-corcho' ? ['es', 'base'].includes(IDI) ? 'datos' : 'data' : n); };
  const URLS = {get repo(){ return 'https://github.com/new?name=' + nomRepo() + '&visibility=private&description=' + encodeURIComponent(tr('Mi corcho de Corkodex')); }, clave:'https://github.com/settings/personal-access-tokens/new?name=Corkodex&description=' + encodeURIComponent(tr('Guardar mi corcho')) + '&expires_in=365&contents=write'};
  async function enchufar(repo, token, paso){
    paso(tr('Buscando el repo…')); await turno; await abrir(); const igual = E.cfg?.repo.toLowerCase() === repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/+$/g, '').toLowerCase(), {cfg, full} = await E.SV.github.look(repo, token); const otro = enLista().find(c => c.id !== CID && c.repo?.toLowerCase() === cfg.repo.toLowerCase());
    if (otro && !igual){ if (await confirm_(tr('Ese repo ya está en tu lista'), tr`Es el de «${esc(nomC(otro.name))}». Cada corcho va en su propio repo.`, [[tr('Cancelar'), ''], [tr`Abrir «${esc(nomC(otro.name))}»`, 'si', 1]])) await irA(otro.id); return 'no'; }
    if (igual){ paso(tr('Poniendo al día el corcho…')); await E.connect(cfg); return ''; }
    if (!full){ paso(tr('Subiendo tu corcho…')); if (!mine) await arrancar(); await E.connect(cfg); return ''; }
    /* el que está abierto no se toca: el de GitHub va aparte, en un corcho nuevo que se conecta al abrirse */
    if (!isEmpty()){
      if (!MULTI) throw new Error(tr('Ese repo ya tiene un corcho, y este navegador no puede guardar otro.'));
      if (!await confirm_(tr('Ese repo ya tiene un corcho'), tr('Se suma a tu lista como otro corcho. El que está abierto queda como está.'), [[tr('Cancelar'), ''], [tr('Abrir el de GitHub'), 'si', 1]])) return 'no';
      const id = await crear([{id:'p', k:'p', name:cfg.repo.split('/')[1], updated:1}]), d = await base(nomGit(id), CAJAS); await cierra(d.transaction('meta', 'readwrite'), t => t.objectStore('meta').put({repo, token}, 'enchufar')); d.close(); await irA(id); return 'no';
    }
    /* se baja sobre un corcho vacío, para no mezclar dos; si algo falla, vuelve el que estaba */
    paso(tr('Bajando el corcho de GitHub…')); const antes = [...S.values()], poner = async l => { S.clear(); KS.clear(); l.forEach(o => S.set(o.id, o)); if (G.idb) await idbTx('doc', 'readwrite', d => { d.clear(); l.forEach(o => d.put(o, o.id)); }); UN.length = RE.length = 0; SEL.clear(); FIT.clear(); };
    await flush(); openDrawer(''); mine = false; await poner([]); await E.load(); mine = true;
    try{ await E.connect(cfg); }catch(e){ await E.disconnect(); mine = false; await poner(antes); await E.load(); mine = true; repaint(); throw e; }
    seed(); after(); setTimeout(seeAll, 60); return '';
  }
  /* las fotos y los videos bajan recién cuando se ven: antes de soltar el repo se baja lo que falte, para que el corcho quede entero acá */
  async function completar(){
    const hay = new Set(G.idb ? await idbTx('blob', 'readonly', s => s.getAllKeys()) : []), l = [...S.values()].filter(o => o.k === 'f').flatMap(piezas).filter(p => p.id?.startsWith('local-') && !hay.has(p.id)); let mal = 0, i = 0;
    for (const p of l){ say(tr`Bajando archivo ${++i} de ${l.length}…`, '', null, 6e5); if (!await bajar(p.id, p.type).catch(() => null)) mal++; } if (l.length) $('#toast').hidden = true;
    return !mal || !!await confirm_(tr('Faltan archivos'), tr`No pude bajar ${mal} ${mal === 1 ? tr('archivo que está') : tr('archivos que están')} solo en GitHub. Si desconectás ahora, acá no se van a ver.`, [[tr('Cancelar'), '', 1], [tr('Desconectar igual'), 'si']]);
  }
  const bajar = async (id, type) => { const b = E.cfg && await E.getFile(id).catch(() => null); if (!b) return null; const f = new Blob([b], {type}); if (G.idb) await idbTx('blob', 'readwrite', s => s.put(f, id)); await host.setFile(id, {up:true}); return f; };
  function ventana(){
    const d = mk('gh'); if (E.cfg && E.state !== 'bad'){
      const r = E.cfg.repo; d.innerHTML = `<div class="cajon"><b style="font-size:${r.length < 26 ? 23 : r.length < 36 ? 19 : 16}px">${esc(r)}</b></div><p class="ahora" role="status"><i></i><span id="ghAhora"></span></p><p class="nota-gh">${tr('Se sube solo, y podés seguir sin conexión.')}<br>${tr('En otro equipo, conectalo a este mismo repo.')}</p>`; sheet('GitHub', d, [[tr('Desconectar'), 'fuera'], [tr('Sincronizar ahora'), 'ya'], [tr('Listo'), '', 1]], r => { if (r === 'fuera') completar().then(si => si && E.disconnect().then(() => say(tr('Desconectado. Tu corcho sigue en este equipo y en GitHub')))); if (r === 'ya') E.sync(); }); return pintar(); }
    const mal = E.cfg && E.state === 'bad';
    d.innerHTML = (mal ? `<p>${esc(E.detail)} ${tr('Tus cambios están guardados en este equipo y se suben cuando lo arregles.')}</p>` : `<p>${tr('Es opcional: el mismo corcho en la web y en Windows, guardado en un repo tuyo.')}</p>`)
      + `<ol>${mal ? '' : `<li><a data-u="repo">${tr('Creá un repo privado')}</a><small>${tr('Dejalo vacío. Es uno por corcho.')}</small></li>`}<li><a data-u="clave">${tr('Creá una clave')}</a><small>${tr('En «Repository access» elegí «Only select repositories» y marcá ese repo. Si ya tenés una clave de otro corcho, podés sumarle este repo y usar la misma.')}</small></li><li>${tr('Pegá las dos cosas acá')}<input name="repo" placeholder="${tr('usuario')}/${nomRepo()}" aria-label="${tr('Repo')}" autocomplete="off" spellcheck="false"><input name="clave" type="password" placeholder="${tr('Clave (github_pat_…)')}" aria-label="${tr('Clave')}" autocomplete="off"><small>${tr('La clave queda solo en este equipo. No va en las copias.')}</small></li></ol><p class="error" role="alert"></p><p class="paso" role="status"></p><div class="pie"></div>`;
    const [ri, ki] = d.querySelectorAll('input'), er = d.querySelector('.error'), pa = d.querySelector('.paso'), b = mk('bt si', tr('Conectar'), 'button'), x = mk('bt', tr('Cancelar'), 'button'); if (mal) ri.value = E.cfg.repo; d.querySelector('.pie').append(...(mal ? [Object.assign(mk('bt', tr('Desconectar'), 'button'), {onclick:() => { v.cerrar(); E.disconnect(); }})] : []), x, b);
    for (const a of d.querySelectorAll('[data-u]')){ a.href = URLS[a.dataset.u]; a.target = '_blank'; a.rel = 'noopener'; const T = window.__TAURI__?.core; if (T) a.onclick = e => { e.preventDefault(); T.invoke('open_page', {page:a.dataset.u, name:nomRepo()}).catch(() => {}); }; }
    const v = sheet(mal ? tr('Hay que revisar GitHub') : tr('Sincronizar con GitHub'), d, []); v.querySelector('.hoja>.pie')?.remove(); x.onclick = () => v.cerrar(); let va = false;
    const ir = async () => { if (va) return; if (!ri.value.trim() || !ki.value.trim()){ er.textContent = tr('Faltan el repo o la clave.'); return; } const anda = si => { va = b.disabled = ri.disabled = ki.disabled = si; b.classList.toggle('anda', si); b.textContent = si ? tr('Conectando…') : tr('Conectar'); if (!si) pa.textContent = ''; }; anda(true); er.textContent = '';
      try{ const r = await enchufar(ri.value, ki.value, t => pa.textContent = t); v.cerrar(); v.remove(); if (!r) say(tr('Listo. Desde ahora se guarda también en GitHub')); }catch(e){ console.warn(e); if (v.isConnected) er.textContent = e.message; else say(e.message, '', null, 8000); } anda(false); };
    b.onclick = ir; ki.onkeydown = ri.onkeydown = e => { if (e.key === 'Enter') ir(); };
  }
  return {E, ventana, estado:() => E.cfg && TX() ? [LUZ[E.state], TX(), E.detail || (E.state === 'ok' ? tr('Conectado a ') + E.cfg.repo : tr('Lo tuyo ya está guardado en este equipo.'))] : null, arrancar:async () => { await turno; await arrancar(); const p = await tx('meta', 'readonly', s => s.get('enchufar')); if (!p) return; if (isEmpty() && !E.cfg){ await enchufar(p.repo, p.token, t => say(t, '', null, 6e4)).then(r => r || say(tr('Listo. Este corcho se guarda también en GitHub')), e => { say(e.message + tr(' Pruebo de nuevo la próxima vez que lo abras.'), '', null, 9000); throw e; }); } await tx('meta', 'readwrite', s => s.delete('enchufar')); }, archivo:bajar, completar};
})();
