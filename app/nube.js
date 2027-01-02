/* La sincronización por dentro de la app: lo que lee y guarda en este equipo, y las ventanas para conectarla.
   La clave y lo último que se sabe del servicio van en una base aparte: no salen en las copias. */
/* el renglón debajo del nombre: dice siempre dónde está guardado el corcho, con una luz. "Guardando…" se sostiene un momento para no parpadear al escribir */
let quieto_ = 0, guardando = false;
function estado(){
  if (G.st === 'busy'){ guardando = true; clearTimeout(quieto_); quieto_ = 0; } else if (guardando && !quieto_) quieto_ = setTimeout(() => { guardando = false; quieto_ = 0; estado(); }, 500);
  const g = nube?.estado(), [luz, t, d] = G.st === 'err' || (!G.idb && window.ready) ? ['mal', tr('No se está guardando'), tr('No se puede guardar en este equipo. Bajá una copia desde este menú para no perder nada.')]
    : g && g[0] === 'mal' ? g : guardando ? ['va', tr('Guardando…'), ''] : g || ['ok', tr('Guardado en este equipo'), nube ? tr('Podés tenerlo también en otros equipos: está en este menú, en «Sincronizar…».') : ''];
  const s = $('#logo small'); if (s.textContent !== t) s.textContent = t; s.className = luz; s.title = d || '';
}
async function guardarYa(){
  if (document.querySelector('.tletra')) document.querySelector('.tletra').blur(); for (let i = 0; i < 40 && (G.busy || G.dirty.size); i++){ if (!G.busy) await flush(); else await new Promise(r => setTimeout(r, 50)); if (G.st === 'err') break; }
  if (G.st === 'err' || !G.idb) return say(tr('No se pudo guardar en este equipo. Bajá una copia para no perder nada.'), tr('Guardar copia'), saveCopy, 12000);
  if (nube?.E.cfg){ if (nube.E.pending()) await nube.E.sync(); const [luz, t] = nube.estado() || ['ok', tr('Guardado')]; return say(luz === 'ok' ? t : tr('Guardado en este equipo. ') + t); }
  say(tr('Guardado'));
}
const nube = (() => {
  if (VER) return null;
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
    /* lo guardado acá pasó por fixItem: lo último en común también, para no tomar por cambio lo que solo se acomodó */
    async load(){ await abrir(); const rec = new Map(); for (const o of S.values()){ rec.set(key(o), o); KS.set(o.id, o.k); } const [k, v] = await Promise.all([tx('base', 'readonly', s => s.getAllKeys()), tx('base', 'readonly', s => s.getAll())]); return {rec, base:new Map(k.map((x, i) => [x, v[i] && okId(v[i].id) && OKK[v[i].k] ? fixItem(clean(v[i])) : v[i]])), meta:await tx('meta', 'readonly', s => s.get('meta')), files:enUso().filter(id => !FS.get(id)?.up)}; },
    async save({rec, base, meta, clearBase}){
      if (rec?.length){ const l = rec.map(([k, o]) => { const id = k.slice(k.indexOf(':') + 1); return [id, o && okId(o.id) && OKK[o.k] ? fixItem(clean(o)) : null]; }); for (const [id, o] of l){ if (o){ S.set(id, o); KS.set(id, o.k); } else S.delete(id); } if (G.idb) await idbTx('doc', 'readwrite', d => { for (const [id, o] of l) o ? d.put(o, id) : d.delete(id); }); /* otro equipo con una versión vieja puede mandar ficheros de más */ if (l.some(([, o]) => o && (o.k === 'b' && o.id !== GEN && !o.del || (o.k === 's' || o.k === 'c' && !o.on) && o.box !== GEN))) setTimeout(() => unFichero() && window.repaint?.(), 400); if (l.some(([, o]) => o?.clip)) setTimeout(() => { if (!(typeof G1 !== 'undefined' && G1) && juntarClips()) window.repaint?.(); }, 450); }
      if (base || meta || clearBase) await tx(['base', 'meta'], 'readwrite', (b, m) => { if (clearBase) b.clear(); for (const [k, o] of base || []) o ? b.put(o, k) : b.delete(k); if (meta) m.put({...meta}, 'meta'); });
    },
    fileIds:async () => enUso(),
    async file(id){ const b = G.idb && await idbTx('blob', 'readonly', s => s.get(id)); if (!b) return null; if (E.cfg?.en !== 'drive' && b.size > 40 * 1048576){ say(tr('Un archivo de más de 40 MB no se sube a GitHub: queda solo en este equipo'), '', null, 7000); return null; } return {blob:b, ...FS.get(id)}; },
    async setFile(id, p){ const o = {...FS.get(id), ...p}; FS.set(id, o); await tx('files', 'readwrite', s => s.put(o, id)); },
    changed(){ FIT.clear(); repaint(); document.querySelector('.lector')?.alDia?.(); }, state(){ pintar(); despierto(); }, active:() => mine
  };
  const E = sincronizar(host, {github:servicioGitHub, drive:servicioDrive});
  /* en el teléfono, al guardarlo en el bolsillo: que no se duerma hasta terminar de subir (la app pone un tope de un minuto) */
  let vela = false; const despierto = () => { const si = document.hidden && !!E.cfg && E.pending() > 0 && E.state !== 'bad'; if (si !== vela) window.CELU?.subiendo?.(vela = si); };
  document.addEventListener('visibilitychange', despierto);
  const NOMS = {github:'GitHub', drive:'Google Drive'}, nom = () => NOMS[E.cfg?.en] || 'GitHub';
  const TX = () => { const n = E.pending(); const s = nom(); return {ok:tr`Guardado en ${s}`, wait:n === 1 ? tr('1 cambio por subir') : tr`${n} cambios por subir`, push:tr`Subiendo a ${s}…`, off:tr`Sin conexión a ${s}`, bad:tr`Revisar ${s}`, mudado:tr('Cambió de lugar')}[E.state]; };
  const LUZ = {ok:'ok', wait:'va', push:'va', off:'va', bad:'mal', mudado:'mal'};
  let dicho = false; const avisoMudado = () => { if (!E.mudado) return; say(tr`Este corcho ahora está en ${NOMS[E.mudado.en]}`, tr('Conectar'), ventana, 15000); const e = mk('v-mudo', `<div class="v-et"><div>${logo(E.mudado.en)}</div><i></i></div>`); e.setAttribute('aria-hidden', 'true'); $('#toast').prepend(e); };
  const pintar = () => { if (E.state === 'mudado' && !dicho && window.ready){ dicho = true; setTimeout(avisoMudado, 600); } estado(); anotar(); const n = $('#ghAhora'); if (n){ n.textContent = E.detail || TX() || ''; n.previousSibling.className = LUZ[E.state] || ''; } if (E.state === 'push') viaje?.(E.detail); };
  /* cada cambio de acá pasa por este aviso; sincroniza una sola pestaña */
  window.onTouch = id => { if (!mine) return; const o = S.get(id), k = o?.k || KS.get(id); if (!k) return; KS.set(id, k); E.local([[k + ':' + id, o || null]]); if (o?.k === 'f') for (const {id} of piezas(o)) if (id.startsWith('local-') && !FS.get(id)?.up) E.addFile(id); };
  const arrancar = async () => { await abrir(); await E.load(); mine = true; pintar(); E.go(); };
  const turno = new Promise(ok => navigator.locks ? navigator.locks.request(nomGit(CID), () => { ok(); return new Promise(() => {}); }).catch(() => ok()) : ok());
  const nomRepo = () => { const n = plain(proj().name || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50); return 'corkodex-' + (!n || n === 'mi-corcho' ? ['es', 'base'].includes(IDI) ? 'datos' : 'data' : n); };
  const URLS = {get repo(){ return 'https://github.com/new?name=' + nomRepo() + '&visibility=private&description=' + encodeURIComponent(tr('Mi corcho de Corkodex')); }, clave:'https://github.com/settings/personal-access-tokens/new?name=Corkodex&description=' + encodeURIComponent(tr('Guardar mi corcho')) + '&expires_in=365&contents=write'};
  const mismo = (c, cfg) => (c.en || 'github') === (cfg.en || 'github') && (cfg.carpeta ? c.carpeta === cfg.carpeta : c.repo?.toLowerCase() === cfg.repo.toLowerCase());
  async function enchufar(repo, token, paso){ paso(tr('Buscando el repo…')); await turno; await abrir(); const {cfg, full} = await E.SV.github.look(repo, token); return unir(cfg, full, paso); }
  /* junta el corcho abierto con un lugar de GitHub o de Drive. full: ahí ya hay un corcho. Devuelve '' si quedó conectado */
  async function unir(cfg, full, paso){
    await turno; await abrir(); const s = NOMS[cfg.en || 'github'], igual = E.cfg && mismo(E.cfg, cfg), otro = enLista().find(c => c.id !== CID && c.repo && mismo(c, cfg));
    if (otro && !igual){ if (await confirm_(tr('Ese corcho ya está en tu lista'), tr`Es «${esc(nomC(otro.name))}».`, [[tr('Cancelar'), ''], [tr`Abrir «${esc(nomC(otro.name))}»`, 'si', 1]])) await irA(otro.id); return 'no'; }
    if (igual){ paso(tr('Poniendo al día el corcho…')); await E.connect(cfg); return ''; }
    if (!full){ paso(tr('Subiendo tu corcho…')); if (!mine) await arrancar(); await E.connect(cfg); return ''; }
    /* el que está abierto no se toca: el que viene va aparte, en un corcho nuevo que se conecta al abrirse */
    if (!isEmpty()){
      if (!await confirm_(tr('Ahí ya hay un corcho'), tr('Se suma a tu lista como otro corcho. El que está abierto queda como está.'), [[tr('Cancelar'), ''], [tr`Abrir el de ${s}`, 'si', 1]])) return 'no';
      await abrirAparte(cfg); return 'no';
    }
    /* se baja sobre un corcho vacío, para no mezclar dos; si algo falla, vuelve el que estaba */
    paso(tr`Bajando el corcho de ${s}…`); const antes = [...S.values()], poner = async l => { S.clear(); KS.clear(); l.forEach(o => S.set(o.id, o)); if (G.idb) await idbTx('doc', 'readwrite', d => { d.clear(); l.forEach(o => d.put(o, o.id)); }); UN.length = RE.length = 0; SEL.clear(); FIT.clear(); };
    await flush(); openDrawer(''); mine = false; await poner([]); await E.load(); mine = true;
    try{ await E.connect(cfg); }catch(e){ await E.disconnect(); mine = false; await poner(antes); await E.load(); mine = true; repaint(); throw e; }
    seed(); after(); setTimeout(seeAll, 60); return '';
  }
  async function abrirAparte(cfg){ const id = await crear([{id:'p', k:'p', name:cfg.repo.split('/').pop(), updated:1}]), d = await base(nomGit(id), CAJAS); await cierra(d.transaction('meta', 'readwrite'), t => t.objectStore('meta').put({cfg}, 'enchufar')); d.close(); await irA(id); }
  /* ---------- pasar un corcho de un servicio al otro ----------
     En el de antes queda el corcho entero y un aviso (p.mud): los otros equipos lo leen, dejan de guardar ahí y ofrecen conectarse al nuevo */
  const marcar = async m => { put({...proj(), mud:m || undefined}); await flush(); };
  async function pasar(hacer, paso){
    paso(tr`Poniendo al día lo que hay en ${nom()}…`); await E.sync(); if (E.state !== 'ok') throw new Error(E.detail || TX()); const viejo = E.entero;
    if (!await completar()) return 'no'; const cfg = await hacer(), aviso = {en:cfg.en || 'github', repo:cfg.repo, ...(cfg.carpeta && {carpeta:cfg.carpeta}), at:now()};
    try{ await marcar(aviso); await E.sync(); if (!E.mudado) throw new Error(E.detail || TX()); await completar(); paso(tr`Subiendo tu corcho a ${NOMS[aviso.en]}…`); await E.connect(cfg); }
    catch(e){ console.warn(e); paso(tr`Dejando todo como estaba…`); await marcar(null); await E.connect(viejo).catch(() => {}); throw e; }
    return '';
  }
  /* las fotos y los videos bajan recién cuando se ven: antes de soltar el repo se baja lo que falte, para que el corcho quede entero acá */
  async function completar(){
    const hay = new Set(G.idb ? await idbTx('blob', 'readonly', s => s.getAllKeys()) : []), l = [...S.values()].filter(o => o.k === 'f').flatMap(piezas).filter(p => p.id?.startsWith('local-') && !hay.has(p.id)); let mal = 0, i = 0;
    for (const p of l){ say(tr`Bajando archivo ${++i} de ${l.length}…`, '', null, 6e5); if (!await bajar(p.id, p.type).catch(() => null)) mal++; } if (l.length) $('#toast').hidden = true;
    return !mal || !!await confirm_(tr('Faltan archivos'), tr`No pude bajar ${mal} ${mal === 1 ? tr('archivo que está') : tr('archivos que están')} solo en ${nom()}. Si seguís, acá no se van a ver.`, [[tr('Cancelar'), '', 1], [tr('Seguir igual'), 'si']]);
  }
  const bajar = async (id, type) => { const b = E.cfg && await E.getFile(id).catch(() => null); if (!b) return null; const f = new Blob([b], {type}); if (G.idb) await idbTx('blob', 'readwrite', s => s.put(f, id)); await host.setFile(id, {up:true}); return f; };
  /* la tira de corcho de arriba: el corcho, en chiquito, cuelga de un hilo entre dos lugares, y viaja mientras se sube.
     corte: el hilo está cortado de ese lado (0 el primero, 1 el segundo) */
  const PUNTA = {eq:() => ['aca', tr('Este equipo')], github:() => ['github', 'GitHub'], drive:() => ['drive', 'Google Drive']};
  const escena = (de, a, {t = .5, corte = -1, verde} = {}) => {
    const et = (k, i) => { const [l, n] = PUNTA[k](); return `<div class="v-et${i === corte ? ' v-apag' : ''}"><div>${logo(l)}<span>${esc(n)}</span></div><i></i></div>`; }, L = 'M0 0C6 34 10 62 24 74', C = 'M100 0C95 26 95 58 85 82';
    const l = corte < 0 ? ['M0 0Q50 56 100 0'] : corte ? ['M0 0Q12 26 25 19', C] : ['M100 0Q88 26 75 19', L];
    return `<div class="viaje${verde ? ' v-verde' : ''}" aria-hidden="true" style="--t:${t}">${et(de, 0)}${et(a, 1)}<div class="v-tramo"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${l.map(d => `<path class="v-so" d="${d}"/>`).join('')}${l.map(d => `<path d="${d}"/>`).join('')}</svg><div class="v-mini"><b><i></i><i></i><i></i></b></div></div></div>`;
  };
  let viaje = null; /* la ventana que está trabajando: los archivos que suben mueven el corcho */
  function ventana(){
    if (!$('#toast button')) $('#toast').hidden = true; /* que un aviso viejo no tape los botones */
    if (E.mudado) return vMudado(); if (!E.cfg) return vElegir(); const en = E.cfg.en; if (E.state === 'bad') return en === 'drive' ? vDrive() : vGitHub(); const r = E.cfg.repo, a = en === 'drive' ? 'github' : 'drive';
    const d = mk('gh', `${escena('eq', en, {verde:1})}<p class="donde">${esc(r)}</p><p class="ahora" role="status"><i></i><span id="ghAhora"></span></p><p class="nota-gh">${tr('Se sube solo, y podés seguir sin conexión.')}<br>${en === 'drive' ? tr('En otro equipo, iniciá sesión con la misma cuenta de Google.') : tr('En otro equipo, conectalo a este mismo repo.')}</p><button class="liga">${logo(a)}${tr`Pasarlo a ${NOMS[a]}…`}</button>`);
    const v = sheet(nom(), d, [[tr('Desconectar'), 'fuera'], [tr('Sincronizar ahora'), 'ya'], [tr('Listo'), '', 1]], r => { if (r === 'fuera'){ const s = nom(); completar().then(si => si && E.disconnect().then(() => say(tr`Desconectado. Tu corcho sigue en este equipo y en ${s}`))); } if (r === 'ya') E.sync(); });
    d.querySelector('.liga').onclick = () => { v.cerrar(); a === 'drive' ? vDrive(1) : vGitHub(1); }; pintar();
  }
  function vElegir(){
    const s = (k, t) => `<button data-s="${k}">${logo(k)}<b>${NOMS[k]}</b><small>${t}</small></button>`, d = mk('gh', `<p>${tr('Tu corcho siempre se guarda en este equipo. Si lo conectás, también lo tenés en los demás.')}</p><div class="servs">${s('drive', tr('Iniciás sesión con tu cuenta y listo'))}${s('github', tr('Para quien ya lo usa: un repo privado y una clave'))}</div>`);
    const v = sheet(tr('Sincronizar'), d, [[tr('Cancelar'), '']]); for (const b of d.querySelectorAll('[data-s]')) b.onclick = () => { v.cerrar(); b.dataset.s === 'drive' ? vDrive() : vGitHub(); };
  }
  /* una ventana que trabaja: el botón gira, los campos se traban y abajo dice por dónde va */
  function tarea(v, d, b){
    const er = d.querySelector('.error'), pa = d.querySelector('.paso'), ti = d.querySelector('.viaje'), t0 = b.textContent, T0 = ti?.style.getPropertyValue('--t'); let va = false, por = 0; const anda_ = x => ti?.style.setProperty('--t', por = Math.max(por, x));
    return async (f, dice) => { if (va) return; const anda = si => { va = si; for (const x of d.querySelectorAll('input,button:not(.no)')) x.disabled = si; b.classList.toggle('anda', si); b.textContent = si ? dice : t0; d.classList.toggle('v-anda', si); por = 0; viaje = si ? x => { const m = /(\d+)\D+(\d+)/.exec(x); if (m){ pa.textContent = x; anda_(.4 + .5 * m[1] / m[2]); } } : null; if (!si){ pa.textContent = ''; ti?.style.setProperty('--t', T0); } }; anda(true); er.textContent = ''; let r;
      try{ r = await f(t => { pa.textContent = t; anda_(por ? por + (.85 - por) * .4 : .2); }); if (r === '' && ti && v.isConnected && !QUIETO.matches){ anda_(1); d.classList.add('v-llego'); suena('chinche'); await new Promise(r => setTimeout(r, 750)); } if (r !== undefined){ v.cerrar(); v.remove(); if (!r) say(tr`Listo. Desde ahora se guarda también en ${nom()}`); } }catch(e){ console.warn(e); if (v.isConnected) er.textContent = e.message; else say(e.message, '', null, 8000); } anda(false); return r; };
  }
  const ARMADO = '<p class="error" role="alert"></p><p class="paso" role="status"></p><div class="pie"></div>';
  function vDrive(muda){
    const D = E.SV.drive, mal = E.cfg?.en === 'drive' && E.state === 'bad', d = mk('gh', escena(muda ? E.cfg.en : 'eq', 'drive', {t:mal ? .88 : .1, ...(mal && {corte:1, t:.12})}) + `<p>${mal ? esc(E.detail) + ' ' + tr('Tus cambios están guardados en este equipo y se suben cuando lo arregles.') : tr('Corkodex crea una carpeta con su nombre en tu Drive y guarda ahí el corcho. Solo puede ver los archivos que crea: el resto de tu Drive no lo ve.')}</p>${muda ? `<p>${tr`En ${nom()} queda una copia, y tus otros equipos te avisan que el corcho cambió de lugar.`}</p>` : ''}<p class="cuenta" hidden><span></span> <button class="liga">${tr('Cambiar de cuenta')}</button></p><div class="corchos" hidden><p>${tr('O abrí uno que ya está en tu Drive:')}</p><div class="lis"></div></div>` + ARMADO);
    const b = mk('bt si', '', 'button'), x = mk('bt no', tr('Cancelar'), 'button'), v = sheet(mal ? tr`Hay que revisar ${'Google Drive'}` : 'Google Drive', d, []); v.querySelector('.hoja>.pie')?.remove(); d.querySelector('.pie').append(...(mal ? [Object.assign(mk('bt', tr('Desconectar'), 'button'), {onclick:() => { v.cerrar(); E.disconnect(); }})] : []), x, b); x.onclick = () => { CUENTA.cortar(); v.cerrar(); };
    const cu = d.querySelector('.cuenta'), co = d.querySelector('.corchos'), nombre = () => nomC(proj().name || 'Mi corcho');
    const guardar = paso => muda ? pasar(() => D.nuevo(nombre()), paso) : (paso(tr('Creando la carpeta en tu Drive…')), D.nuevo(nombre()).then(c => unir(c, false, paso)));
    /* con la cuenta puesta: se ofrece guardar este, o abrir uno de los que ya hay */
    async function conCuenta(recien, paso){
      if (mal){ await E.connect(E.entero); return ''; } paso?.(tr('Mirando tu Drive…')); const l = muda ? [] : await D.corchos().catch(e => { if (e.status === 401) CUENTA.salir(); throw e; });
      if (recien && !l.length) return guardar(paso); pinta(l);
    }
    const pinta = l => { ult = l; const si = CUENTA.hay(); cu.hidden = !si || !CUENTA.correo(); cu.firstChild.textContent = CUENTA.correo(); b.textContent = si && !mal ? muda ? tr('Pasar a Google Drive') : tr('Guardar este corcho en Drive') : tr('Iniciar sesión con Google'); co.hidden = !l?.length; const L = co.lastChild; L.textContent = ''; for (const c of l || []){ const e = mk('', `<b>${esc(nomC(c.repo))}</b>`, 'button'); e.onclick = () => tarea(v, d, b)(paso => unir(c, true, paso), tr('Conectando…')); L.append(e); } };
    let ult = null; const entrar = elegir => { const p = CUENTA.entrar(elegir); return tarea(v, d, b)(async paso => { paso(tr('Terminá de iniciar sesión en la página de Google…')); await p; if (!v.isConnected) return 'no'; pinta(); return conCuenta(true, paso); }, tr('Esperando…')).then(() => pinta(ult)); };
    b.onclick = () => CUENTA.hay() && !mal ? tarea(v, d, b)(guardar, tr('Conectando…')) : entrar(); cu.querySelector('button').onclick = () => entrar(true); pinta(); b.focus();
    if (CUENTA.hay() && !mal && !muda) tarea(v, d, b)(paso => conCuenta(false, paso), tr('Esperando…'));
  }
  function vMudado(){
    const m = E.mudado, s = NOMS[m.en], d = mk('gh', escena(E.cfg.en, m.en, {t:.88, corte:0}) + `<p>${tr`Este corcho ahora está en ${s}, en «${esc(m.repo)}», y este equipo dejó de guardar en ${nom()}.`}</p><p>${tr('Lo que cambies queda guardado acá y se junta con lo demás cuando lo conectes.')}</p>` + ARMADO), b = mk('bt si', tr`Conectar con ${s}`, 'button'), x = mk('bt no', tr('Ahora no'), 'button');
    if (m.en !== 'drive') return vGitHub(0, m); const v = sheet(tr('El corcho cambió de lugar'), d, []); v.querySelector('.hoja>.pie')?.remove(); d.querySelector('.pie').append(x, b); x.onclick = () => { CUENTA.cortar(); v.cerrar(); }; b.focus(); let otra = false;
    b.onclick = () => { const p = CUENTA.hay() && !otra ? null : CUENTA.entrar(otra); tarea(v, d, b)(async paso => { if (p) paso(tr('Terminá de iniciar sesión en la página de Google…')); await p; paso(tr('Poniendo al día el corcho…'));
      try{ await E.connect({en:'drive', carpeta:m.carpeta, repo:m.repo}, true); return ''; }catch(e){ otra = true; if (E.mudado) throw new Error(e.message + ' ' + tr('Iniciá sesión con la misma cuenta que usás en tu otro equipo.')); throw e; } }, tr('Conectando…')); };
  }
  function vGitHub(muda, sigue){
    const d = mk('gh');
    const mal = E.cfg?.en === 'github' && E.state === 'bad' && !sigue, corto = mal || sigue;
    d.innerHTML = escena(sigue || muda ? E.cfg.en : 'eq', 'github', sigue ? {t:.88, corte:0} : mal ? {t:.12, corte:1} : {t:.1}) + (mal ? `<p>${esc(E.detail)} ${tr('Tus cambios están guardados en este equipo y se suben cuando lo arregles.')}</p>` : sigue ? `<p>${tr`Este corcho ahora está en ${'GitHub'}, en «${esc(sigue.repo)}», y este equipo dejó de guardar en ${nom()}.`} ${tr('Lo que cambies queda guardado acá y se junta con lo demás cuando lo conectes.')}</p>` : `<p>${tr('El corcho se guarda en un repo privado tuyo. Necesitás una cuenta de GitHub.')}</p>`)
      + `<ol>${corto ? '' : `<li><a data-u="repo">${tr('Creá un repo privado')}</a><small>${tr('Dejalo vacío. Es uno por corcho.')}</small></li>`}<li><a data-u="clave">${tr('Creá una clave')}</a><small>${tr('En «Repository access» elegí «Only select repositories» y marcá ese repo. Si ya tenés una clave de otro corcho, podés sumarle este repo y usar la misma.')}</small></li><li>${tr('Pegá las dos cosas acá')}<input name="repo" placeholder="${tr('usuario')}/${nomRepo()}" aria-label="${tr('Repo')}" autocomplete="off" spellcheck="false"><input name="clave" type="password" placeholder="${tr('Clave (github_pat_…)')}" aria-label="${tr('Clave')}" autocomplete="off"><small>${tr('La clave queda solo en este equipo. No va en las copias.')}</small></li></ol>` + ARMADO;
    const [ri, ki] = d.querySelectorAll('input'), er = d.querySelector('.error'), b = mk('bt si', tr('Conectar'), 'button'), x = mk('bt no', tr('Cancelar'), 'button'); if (corto) ri.value = (sigue || E.cfg).repo; d.querySelector('.pie').append(...(mal ? [Object.assign(mk('bt', tr('Desconectar'), 'button'), {onclick:() => { v.cerrar(); E.disconnect(); }})] : []), x, b);
    for (const a of d.querySelectorAll('[data-u]')){ a.href = URLS[a.dataset.u]; a.target = '_blank'; a.rel = 'noopener'; const T = window.__TAURI__?.core; if (T) a.onclick = e => { e.preventDefault(); T.invoke('open_page', {page:a.dataset.u, name:nomRepo()}).catch(() => {}); }; }
    const v = sheet(mal ? tr`Hay que revisar ${'GitHub'}` : sigue ? tr('El corcho cambió de lugar') : tr('Sincronizar con GitHub'), d, []); v.querySelector('.hoja>.pie')?.remove(); x.onclick = () => v.cerrar(); const hace = tarea(v, d, b); if (!corto) d.classList.add('pasos');
    const look = async () => { const r = await E.SV.github.look(ri.value, ki.value); if (muda && r.full) throw new Error(tr('Ese repo ya tiene un corcho. Para pasar este, usá uno vacío.')); return r.cfg; };
    const ir = () => { if (!ri.value.trim() || !ki.value.trim()){ er.textContent = tr('Faltan el repo o la clave.'); return; } hace(async paso => { if (sigue){ paso(tr('Buscando el repo…')); await E.connect(await look(), true); return ''; } if (muda){ paso(tr('Buscando el repo…')); const c = await look(); return pasar(() => c, paso); } return enchufar(ri.value, ki.value, paso); }, tr('Conectando…')); };
    b.onclick = ir; ki.onkeydown = ri.onkeydown = e => { if (e.key === 'Enter') ir(); };
  }
  return {E, ventana, nom, estado:() => E.cfg && TX() ? [LUZ[E.state], TX(), E.detail || (E.state === 'ok' ? tr('Conectado a ') + E.cfg.repo : tr('Lo tuyo ya está guardado en este equipo.'))] : null, arrancar:async () => { await turno; await arrancar(); const p = await tx('meta', 'readonly', s => s.get('enchufar')); if (!p) return; if (isEmpty() && !E.cfg){ const paso = t => say(t, '', null, 6e4); await (p.cfg ? unir(p.cfg, true, paso) : enchufar(p.repo, p.token, paso)).then(r => r || say(tr`Listo. Este corcho se guarda también en ${nom()}`), e => { say(e.message + tr(' Pruebo de nuevo la próxima vez que lo abras.'), '', null, 9000); throw e; }); } await tx('meta', 'readwrite', s => s.delete('enchufar')); }, archivo:bajar, completar};
})();
