/* Varios corchos: uno abierto a la vez, cada uno en su propia base de datos (CID, en datos.js) y con su propio repo, si se lo ponen.
   Pasar a otro es guardar, anotar cuál se abre y recargar: así nada de un corcho puede quedar mezclado con otro. */
const enLista = () => LS('lista') || [];
/* el nombre, la última vez y el repo del que está abierto; lo de los demás no se toca */
function anotar(){
  if (!MULTI || !window.ready || YENDO) return; const l = enLista(), i = l.findIndex(c => c.id === CID), repo = nube?.E.cfg?.repo || '', v = {id:CID, name:proj().name || 'Mi corcho', at:now(), repo};
  if (i >= 0 && l[i].name === v.name && (l[i].repo || '') === repo && now() - l[i].at < 6e4) return; i < 0 ? l.push(v) : l[i] = v; LS('lista', l);
}
let YENDO = false;
/* la lista es un resumen: si se perdió, los corchos se vuelven a encontrar por sus bases */
async function buscarPerdidos(){
  if (!MULTI || !indexedDB.databases) return; const borra = LS('borrar') || [], hay = (await indexedDB.databases()).map(d => d.name), l = enLista(), n = [];
  for (const b of hay){ const id = b === 'corcho' ? '' : b.match(/^corcho-(k\w+)$/)?.[1]; if (id === undefined || id === CID || borra.includes(id) || l.some(c => c.id === id)) continue;
    const d = await base(b, ['doc', 'blob', 'meta']), t = d.transaction('doc'), p = await pide(t.objectStore('doc').get('p')), k = await pide(t.objectStore('doc').count()); d.close(); if (p || k) n.push({id, name:p?.name || 'Mi corcho', at:p?.updated > 1 ? p.updated : 0, repo:''}); }
  if (n.length) LS('lista', [...enLista().filter(c => !n.some(x => x.id === c.id)), ...n]);
}
/* arma otro corcho sin tocar el abierto. blobs: función que da el archivo de un id, o nada */
async function crear(items, blob, id = uid('k'), name = items.find(o => o.k === 'p')?.name || 'Mi corcho'){
  const d = await base(nomBase(id), ['doc', 'blob', 'meta']);
  try{
    const ids = blob ? [...new Set(items.filter(o => o.k === 'f').flatMap(o => piezas(o).map(p => p.id)))] : [];
    for (const x of ids) for (const k of [x, 'th-' + x]){ const b = await blob(k); if (b) await cierra(d.transaction('blob', 'readwrite'), t => t.objectStore('blob').put(b, k)); }
    await cierra(d.transaction('doc', 'readwrite'), t => { const s = t.objectStore('doc'); for (const o of items) s.put(o, o.id); });
  } catch(e){ d.close(); indexedDB.deleteDatabase(nomBase(id)); throw e; }
  d.close(); LS('lista', [...enLista().filter(c => c.id !== id), {id, name, at:now(), repo:''}]); return id;
}
/* guarda todo lo del corcho abierto y pasa al otro */
async function irA(id, aviso = '', antes){
  if (id === CID || YENDO) return; if (typeof REC !== 'undefined' && REC) return say(tr('Primero soltá la grabación')); endEdit(); document.querySelector('.tletra')?.blur(); openDrawer('');
  for (let i = 0; i < 100 && (G.busy || G.dirty.size); i++){ if (!G.busy) await flush(); else await new Promise(r => setTimeout(r, 30)); if (G.st === 'err') break; }
  if (G.st === 'err' || G.dirty.size) return say(tr('No se pudo guardar este corcho, así que no lo cierro. Bajá una copia para no perder nada.'), tr('Guardar copia'), saveCopy, 12000);
  await tapeQ; if (nube?.E.cfg && nube.E.pending() && navigator.onLine){ say(tr('Subiendo a GitHub…'), '', null, 6e4); await Promise.race([nube.E.sync(), new Promise(r => setTimeout(r, 6000))]).catch(() => {}); } /* lo que no llegó a subir sube la próxima vez que se abra */
  anotar(); YENDO = true; document.body.classList.add('cambia'); if (!QUIETO.matches) await new Promise(r => setTimeout(r, 190)); clearTimeout(calm); store('vista', V); if (aviso) try{ sessionStorage.setItem('corcho-aviso', aviso); }catch(e){} try{ sessionStorage.setItem('corcho-cambia', '1'); }catch(e){} antes?.(); elegir(id); location.reload();
}
const enBlanco = () => isEmpty() && !nube?.E.cfg;
async function fresh(){
  const n = await ask(tr('Corcho nuevo'), tr('Nombre'), ''); if (!n) return;
  if (!MULTI){ if (!isEmpty()){ const r = await confirm_(tr('Corcho nuevo'), tr('Este navegador guarda un solo corcho, y el nuevo reemplaza al que está abierto.'), [[tr('Cancelar'), ''], [tr('Guardar copia y empezar'), 'copia', 1]]); if (!r || !await saveCopy()) return; } openDrawer(''); await loadProject({items:[{id:'p', k:'p', name:n}, ...misAdh()], assets:[]}); after(); Object.assign(V, {x:0, y:0, s:1}); return view(true); }
  if (enBlanco() && (proj().name || 'Mi corcho') === 'Mi corcho') return act(() => put({...proj(), name:n})); /* el de fábrica, sin usar: es ese mismo */
  try{ await irA(await crear([{id:'p', k:'p', name:n, updated:now()}, ...misAdh()])); }catch(e){ console.warn(e); say(tr('No pude crear el corcho: puede que no quede lugar en el disco')); }
}
async function borrarCorcho(){
  const n = nomC(proj().name), g = nube?.E.cfg, r = await confirm_(tr('Borrar este corcho'), tr`Se borra «${esc(n)}» de este equipo, con su fichero, su papelera y sus archivos. No se puede deshacer.` + (g ? '</p><p>' + (nube.E.pending() ? `<b>${tr('Hay cambios que todavía no se subieron a GitHub.')}</b> ` + tr`Lo demás está en GitHub, en ${esc(g.repo)}, y no se borra.` : tr`Lo que está en GitHub, en ${esc(g.repo)}, no se borra.`) : ''), [[tr('Cancelar'), ''], [tr('Borrar'), 'si'], [tr('Guardar copia y borrar'), 'copia', 1]]); if (!r || r === 'copia' && !await saveCopy()) return;
  let l = enLista().filter(c => c.id !== CID).sort((a, b) => b.at - a.at), id = l[0]?.id ?? await crear([{id:'p', k:'p', name:'Mi corcho', updated:1}]); await irA(id, tr`Se borró «${n}»`, () => { LS('borrar', [...(LS('borrar') || []), CID]); LS('lista', enLista().filter(c => c.id !== CID)); });
}
/* el corcho que «Volver al anterior» guardaba aparte pasa a ser uno más de la lista */
async function mudarAnterior(){
  if (!MULTI || !G.idb) return; const p = await idbTx('meta', 'readonly', m => m.get('prev')); if (!p) return;
  if (p.some(o => o.k !== 'p' && o.k !== 'b')){ const n = p.find(o => o.k === 'p')?.name || 'Mi corcho', name = n === proj().name ? n + tr(' (anterior)') : n, items = [...p.filter(o => o.k !== 'p'), {...p.find(o => o.k === 'p'), id:'p', k:'p', name}]; await crear(items, k => idbTx('blob', 'readonly', s => s.get(k)), 'kanterior' + (CID || '0'), name); }
  await idbTx('meta', 'readwrite', m => m.delete('prev'));
}

/* ---------- la lista: los últimos en el menú, y todos en una ventana con etiquetas de cartón ---------- */
const usados = () => enLista().sort((a, b) => (b.id === CID) - (a.id === CID) || b.at - a.at);
function haceCuanto(t){ if (!t) return ''; const d0 = new Date().setHours(0, 0, 0, 0), d = Math.round((d0 - new Date(t).setHours(0, 0, 0, 0)) / 864e5), n = (k, u, s) => k === 1 ? tr`Hace ${u}` : tr`Hace ${k} ${s}`; return d <= 0 ? tr('Hoy') : d === 1 ? tr('Ayer') : d < 7 ? tr`Hace ${d} días` : d < 30 ? n(d / 7 | 0, tr('una semana'), tr('semanas')) : d < 365 ? n(d / 30 | 0, tr('un mes'), tr('meses')) : n(d / 365 | 0, tr('un año'), tr('años')); }
function filasCorchos(){
  if (!MULTI) return []; anotar(); const l = usados(), f = l.length > 1 ? l.slice(0, 5).map(c => ({t:nomC(c.name), k:c.repo ? 'GitHub' : '', cls:'corc' + (c.id === CID ? ' este' : ''), f:() => irA(c.id)})) : []; if (l.length > 5) f.push({t:tr`Ver los ${l.length}…`, f:verCorchos}); if (f.length) f.push('-'); return f;
}
function verCorchos(){
  const d = mk('corchos', `<input type="search" placeholder="${tr('Buscar un corcho…')}" aria-label="${tr('Buscar un corcho')}" autocomplete="off" spellcheck="false"><div class="lis"></div>`), q = d.firstChild, L = d.lastChild, l = usados();
  const ver = () => { const b = plain(q.value.trim()); L.textContent = ''; for (const c of l){ if (b && !plain(nomC(c.name)).includes(b)) continue; const e = mk(c.id === CID ? 'este' : '', `<b>${esc(nomC(c.name))}</b><small>${c.repo ? `<u title="${tr`En GitHub: ${esc(c.repo)}`}"></u>` : ''}${c.id === CID ? tr('Abierto') : haceCuanto(c.at)}</small>`, 'button'); let h = 0; for (const x of c.id + c.name) h = (h * 31 + x.charCodeAt()) % 997; e.style.setProperty('--r', (h % 15 / 10 - .7) + 'deg'); if (c.id === CID) e.setAttribute('aria-current', 'true'); e.onclick = () => { v.cerrar(); irA(c.id); }; L.append(e); } if (!L.firstChild) L.append(mk('nada', tr('Ningún corcho se llama así'), 'p')); L.scrollTop = 0; };
  const v = sheet(tr('Tus corchos'), d, [[tr('Corcho nuevo'), 'n'], [tr('Listo'), '', 1]], r => r === 'n' && fresh()); q.oninput = ver; q.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); L.querySelector('button')?.click(); } if (e.key === 'ArrowDown'){ e.preventDefault(); L.querySelector('button')?.focus(); } }; ver(); if (TACTIL) q.blur();
}
/* al arrancar, cuando ya se ve el corcho */
async function corchosListos(){
  if (!MULTI) return; let a = ''; try{ a = sessionStorage.getItem('corcho-aviso'); sessionStorage.removeItem('corcho-aviso'); }catch(e){} if (a) say(a); anotar(); await mudarAnterior(); await buscarPerdidos();
}
