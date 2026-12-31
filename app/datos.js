/* Datos: qué hay en el corcho y en el fichero, dónde se guarda, el archivo del proyecto y lo que se trae de la app anterior.
   Cada cosa es un objeto suelto {id, k, updated, …}. k: c ficha, b fichero, n nota, g cartón, f foto/PDF/audio, l cordel, t hilo, s separador, h hoja del block, e adhesivo propio, p proyecto.
   Los objetos no se modifican: put() guarda uno nuevo, así el dibujo compara por referencia. */
'use strict';
const APP = 'Corkodex', VER = !!document.getElementById('corcho-datos'); /* VER: es el archivo para mostrar, no la app */
/* cuál corcho está abierto. El primero es '' y usa las bases de siempre; los demás, «corcho-k…». Cada pestaña recuerda el suyo (corchos.js) */
const LS = (k, v) => { try{ if (v === undefined) return JSON.parse(localStorage.getItem('corcho-' + k)); localStorage.setItem('corcho-' + k, JSON.stringify(v)); }catch(e){} return null; };
const MULTI = !VER && !window.claude && (() => { try{ localStorage.setItem('corcho-prueba', '1'); localStorage.removeItem('corcho-prueba'); return !!indexedDB; }catch(e){ return false; } })();
const CID = !MULTI ? '' : (() => { let s = null; try{ s = sessionStorage.getItem('corcho-este'); }catch(e){} const l = LS('lista'), b = LS('borrar') || [], va = id => typeof id === 'string' && /^(k\w+)?$/.test(id) && !b.includes(id) && (!l?.length || l.some(c => c.id === id)); return va(s) ? s : va(LS('este')) ? LS('este') : va('') ? '' : [...l || []].sort((x, y) => y.at - x.at).find(c => va(c.id))?.id ?? ''; })();
const elegir = id => { try{ sessionStorage.setItem('corcho-este', id); }catch(e){} LS('este', id); };
/* al pasar de un corcho a otro, el corcho queda y los papeles se funden: los nuevos aparecen cuando ya están todos */
if (MULTI) try{ if (sessionStorage.getItem('corcho-cambia')){ sessionStorage.removeItem('corcho-cambia'); document.body.classList.add('cambia'); } }catch(e){}
const nomBase = id => 'corcho' + (id && '-' + id), nomGit = id => 'corcho-github' + (id && '-' + id);
const pide = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const cierra = (t, f) => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); f(t); });
const base = (n, l) => new Promise((ok, no) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => { for (const s of l) r.result.createObjectStore(s); }; r.onsuccess = () => { const d = r.result; d.onversionchange = () => d.close(); ok(d); }; r.onerror = r.onblocked = () => no(r.error); });
/* los corchos borrados se van al arrancar, cuando ya nadie los tiene abiertos */
function limpiarBorrados(){ for (const id of MULTI ? LS('borrar') || [] : []) Promise.all([nomBase(id), nomGit(id)].map(n => pide(indexedDB.deleteDatabase(n)))).then(() => { for (const k of ['vista', 'hoja']) localStorage.removeItem('corcho-' + (id && id + '-') + k); LS('borrar', (LS('borrar') || []).filter(x => x !== id)); }).catch(e => console.warn('borrar', e)); }
const S = new Map(), now = () => Date.now(), uid = k => k + now().toString(36) + Math.random().toString(36).slice(2, 7);
const SZ = {1:[300,180], 2:[360,240], 3:[480,300]}, SZN = {1:'Chica', 2:'Mediana', 3:'Grande'};
const FONTS = [['remington','Remington',"'Courier Prime'",1], ['olivetti','Olivetti',"'Special Elite'",.98], ['birome','Birome','Kalam',1.02], ['lapiz','Lápiz','Caveat',1.3], ['prolija','Prolija',"'Patrick Hand'",1.12], ['apurada','Apurada',"'Reenie Beanie'",1.42], ['dibujo','Dibujo',"'Architects Daughter'",1], ['fibron','Fibrón',"'Permanent Marker'",.94]];
const fontOf = id => FONTS.find(f => f[0] === id) || FONTS[1];
const PAPER = {blanca:'#fbfaf4', manila:'#f1e0ae', celeste:'#bcd8ee', rosa:'#f3c9d2', verde:'#bfe0c5', amarilla:'#f6ec94', salmon:'#f3c4a0'};
const INK = {negra:'#24211e', azul:'#1f3c88', roja:'#b3261e', grafito:'#5a5650'};
const HILO = {roja:'#d0241a', azul:'#2457c5', verde:'#2f8a3c', amarilla:'#e7b416', negra:'#2b2826', blanca:'#f1ece0'};
const NOTA = {amarilla:'#f3df74', rosa:'#f3b3c4', verde:'#bfe08f', celeste:'#a9d5ef', naranja:'#f6bf7b'};
const SOBRE = {kraft:'#d3b083', blanco:'#e6e1d6', celeste:'#a3bed0', verde:'#a0b892', rosa:'#deacaa'}; /* un sobre es una nota de otro material */ const esSobre = o => o?.k === 'n' && o.mat === 'sobre';
const BAND = {roja:'#e4483b', naranja:'#f0a02c', amarilla:'#f2d545', verde:'#5fae5a', azul:'#4a8fd0', violeta:'#a06cc0'}, TINTA = {azul:'#24509a', roja:'#b3261e', verde:'#2f7d3a', negra:'#2a2522'};
const GEN = 'b-general', MES = 30 * 864e5;
const proj = () => S.get('p') || {id:'p', k:'p', name:'Mi corcho'};
const all = k => { const l = []; for (const o of S.values()) if (o.k === k && !o.del) l.push(o); return l; };
const live = id => { const o = S.get(id); return o && !o.del ? o : null; };

/* ---------- guardado: IndexedDB siempre; dentro de Claude, también en la cuenta ---------- */
const G = {idb:null, db:null, as:null, uid:'', dirty:new Set(), t:0, st:'local', url:new Map(), busy:false};
const idbTx = (s, m, f) => new Promise((ok, no) => { const t = G.idb.transaction(s, m); const r = f(...[].concat(s).map(x => t.objectStore(x))); t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
async function openStore(){
  try{
    G.idb = await base(nomBase(CID), ['doc', 'blob', 'meta']); limpiarBorrados();
    for (const o of await idbTx('doc', 'readonly', s => s.getAll())) S.set(o.id, o);
    (await idbTx('meta', 'readonly', s => s.get('dirty')) || []).forEach(id => G.dirty.add(id)); G.synced = await idbTx('meta', 'readonly', s => s.get('synced'));
  }catch(e){ console.warn(tr('sin IndexedDB'), e); G.idb = null; }
}
const touched = id => { G.dirty.add(id); window.onTouch?.(id); if (G.st !== 'err') setSt('busy'); clearTimeout(G.t); G.t = setTimeout(flush, 250); };
let pend = new Set();
async function flush(){
  clearTimeout(G.t); if (G.busy){ G.t = setTimeout(flush, 300); return; } G.busy = true;
  const ids = [...G.dirty];
  try{
    if (G.idb && ids.length) await idbTx(['doc', 'meta'], 'readwrite', (d, m) => { for (const id of ids){ const o = S.get(id); o ? d.put(o, id) : d.delete(id); } m.put(G.db ? ids : [...G.dirty], 'dirty'); });
    if (G.db){
      const q = ids.map(id => [id, S.get(id)]); let bad = 0;
      const run = async () => { while (q.length){ const [id, o] = q.shift(), ref = G.db.doc(`data/users/${G.uid}/${id}`); try{ o ? await ref.set(o) : await ref.delete(); if (S.get(id) === o) G.dirty.delete(id); }catch(e){ bad++; console.warn(tr('no se subió'), id, e?.code || e); if (bad > 5) q.length = 0; } } };
      await Promise.all([run(), run(), run(), run()]);
      if (G.idb) await idbTx('meta', 'readwrite', m => m.put([...G.dirty], 'dirty'));
      setSt(bad ? 'off' : 'ok'); if (bad) G.t = setTimeout(flush, 8000);
    } else if (G.idb){ for (const id of ids) G.dirty.delete(id); setSt('ok'); } else setSt('err');
  }catch(e){ console.warn(e); if (!G.db) setSt('err'); }
  G.busy = false; if (G.dirty.size && G.st !== 'off' && (G.idb || G.db)) G.t = setTimeout(flush, G.st === 'err' ? 3000 : 250);
}
function setSt(s){ G.st = s; window.onSaved?.(s); }
async function connect(changed){
  const C = window.claude; if (!C?.use) return;
  G.as = await C.use('assets').catch(() => null);
  try{
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]), id = db && user && await user.id(); if (!id) return;
    G.uid = id; setSt('busy');
    db.collection('data/users/' + id).onSnapshot(sn => {
      let ch = false; const seen = new Set();
      for (const d of sn.docs){ const o = d.data(); seen.add(d.id); if (!o?.k || G.dirty.has(d.id)) continue; const h = S.get(d.id); if (!h || (h.updated !== o.updated && h.updated < o.updated)){ S.set(d.id, {...o, id:d.id}); ch = true; } }
      if (!sn.metadata?.fromCache){
        /* la primera vez en este navegador se sube lo que ya había; después, lo que falta es porque se borró en otro lado */
        if (!G.db && G.synced !== id) for (const k of S.keys()) if (!seen.has(k)) G.dirty.add(k);
        G.db = db; if (G.synced !== id){ G.synced = id; G.idb && idbTx('meta', 'readwrite', m => m.put(id, 'synced')); }
        for (const k of [...S.keys()]) if (!seen.has(k) && !G.dirty.has(k)){ S.delete(k); ch = true; }
        flush();
      }
      if (ch) changed();
    }, e => { console.warn(e); setSt('off'); });
  }catch(e){ console.warn(e); }
}
addEventListener('pagehide', () => flush()); document.addEventListener('visibilitychange', () => document.hidden && flush());

/* ---------- cambios con deshacer: todo lo que pasa dentro de act() es un solo paso ---------- */
const UN = [], RE = []; let batch = null;
function put(o){ const old = S.get(o.id); if (batch && !batch.has(o.id)) batch.set(o.id, old); S.set(o.id, {...o, updated:Math.max(now(), (old?.updated || 0) + 1)}); touched(o.id); pend.add(o.id); return S.get(o.id); }
const up = (id, p) => { const o = S.get(id); return o ? put({...o, ...p}) : null; };
function wipe(id){ if (batch && !batch.has(id)) batch.set(id, S.get(id)); S.delete(id); touched(id); pend.add(id); }
function act(f){ if (batch) return f(); batch = new Map(); let r; try{ r = f(); } finally { const b = batch; batch = null; if (b.size){ UN.push(b); if (UN.length > 200) UN.shift(); RE.length = 0; window.cambio?.(); } window.repaint?.(); } return r; }
function swing(from, to){ const b = from.pop(); if (!b) return false; const inv = new Map(); for (const [id, o] of b){ inv.set(id, S.get(id)); if (o) S.set(id, {...o, ...(id === 'p' && {mud:S.get('p')?.mud}), updated:Math.max(now(), (S.get(id)?.updated || 0) + 1)}); else S.delete(id); touched(id); } to.push(inv); window.repaint?.(); return true; }

/* ---------- archivos: fotos, PDF y audios ---------- */
/* suma un .js cuando hace falta; en el archivo para mostrar ya viene adentro */
const enLibro = u => URL.createObjectURL(new Blob([document.querySelector(`[data-lib="${u}"]`)?.textContent || ''], {type:'text/javascript'}));
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = VER ? enLibro(u) : u; s.onload = ok; s.onerror = no; document.head.append(s); });
async function saveBlob(b){
  if (G.as){ try{ return (await G.as.upload(b)).id; }catch(e){ console.warn(e); if (e?.code === 'unsupported_type') throw new Error(e.message); } }
  if (!G.idb) throw new Error(tr('acá no se pueden guardar archivos')); const id = 'local-' + uid(''); await idbTx('blob', 'readwrite', s => s.put(b, id)); return id;
}
/* si el archivo no está en este equipo, se baja una sola vez del repo conectado */
const BAJA = new Map(), deLaNube = id => { if (!BAJA.has(id)) BAJA.set(id, (typeof nube === 'object' && nube?.archivo(id, [...S.values()].flatMap(piezas).find(p => p.id === id)?.type || '') || Promise.resolve(null)).then(b => { if (!b) BAJA.delete(id); return b; })); return BAJA.get(id); };
async function getBlob(id){ if (id.startsWith('local-')) return G.idb && await idbTx('blob', 'readonly', s => s.get(id)) || await deLaNube(id); const r = await fetch('/_blob/' + encodeURIComponent(id)); return r.ok ? r.blob() : null; }
async function blobUrl(id){ if (!id.startsWith('local-')) return '/_blob/' + encodeURIComponent(id); if (!G.url.has(id)){ const b = await getBlob(id); if (!b) return ''; G.url.set(id, URL.createObjectURL(b)); } return G.url.get(id); }

/* ---------- .zip sin comprimir ---------- */
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
async function zip(files){
  const parts = [], dir = [], D = new Date(), dt = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate(), tm = D.getHours() << 11 | D.getMinutes() << 5 | D.getSeconds() >> 1; let off = 0;
  const head = (sig, nm, c, n, at) => { const b = new DataView(new ArrayBuffer(at === undefined ? 30 : 46)); let p = 0; const w = (v, z) => { z === 4 ? b.setUint32(p, v >>> 0, true) : b.setUint16(p, v, true); p += z; }; w(sig, 4); if (at !== undefined) w(20, 2); w(20, 2); w(0x800, 2); w(0, 2); w(tm, 2); w(dt, 2); w(c, 4); w(n, 4); w(n, 4); w(nm.length, 2); w(0, 2); if (at !== undefined){ w(0, 2); w(0, 2); w(0, 2); w(0, 4); w(at, 4); } return b.buffer; };
  for (const [name, data] of files){ const bl = data instanceof Blob ? data : new Blob([data]), u = new Uint8Array(await bl.arrayBuffer()), c = crc(u), nm = new TextEncoder().encode(name); parts.push(head(0x04034b50, nm, c, u.length), nm, bl); dir.push(head(0x02014b50, nm, c, u.length, off), nm); off += 30 + nm.length + u.length; }
  const n = files.length, sz = dir.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, sz, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, e.buffer], {type:'application/zip'});
}
async function unzip(b){
  const t = new DataView(await b.slice(Math.max(0, b.size - 65557)).arrayBuffer()); let e = t.byteLength - 22; while (e >= 0 && t.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0;
  const n = t.getUint16(e + 10, true), off = t.getUint32(e + 16, true), c = new DataView(await b.slice(off, off + t.getUint32(e + 12, true)).arrayBuffer()), out = new Map(); let p = 0;
  for (let i = 0; i < n; i++){ const m = c.getUint16(p + 10, true), cs = c.getUint32(p + 20, true), nl = c.getUint16(p + 28, true), lo = c.getUint32(p + 42, true), nm = new TextDecoder().decode(new Uint8Array(c.buffer, p + 46, nl)); p += 46 + nl + c.getUint16(p + 30, true) + c.getUint16(p + 32, true);
    out.set(nm, async type => { const h = new DataView(await b.slice(lo, lo + 30).arrayBuffer()), at = lo + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = b.slice(at, at + cs, type || ''); if (!m) return raw; return new Blob([await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], {type:type || ''}); }); }
  return out;
}
/* lo que viene de un archivo no es de fiar: solo números finitos, textos cortos y claves simples */
function clean(o, d = 0){ if (typeof o === 'number') return Number.isFinite(o) ? o : 0; if (typeof o === 'string') return o.slice(0, 4e5); if (typeof o === 'boolean' || o == null) return o; if (d > 6) return null; if (Array.isArray(o)) return o.slice(0, 5e4).map(x => clean(x, d + 1)); const r = {}; for (const k of Object.keys(o)) if (/^\w{1,24}$/.test(k) && k !== '__proto__') r[k] = clean(o[k], d + 1); return r; }
const okId = s => typeof s === 'string' && /^[\w.-]{1,80}$/.test(s);
const OKK = {c:1, b:1, n:1, g:1, f:1, l:1, t:1, p:1, s:1, h:1, e:1};

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], fechaDe = t => { const [a, m, d] = t.split('-').map(Number); return `${d} ${MESES[m - 1] || 'ENE'} ${a}`; };
const EXT = {'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'image/gif':'gif', 'application/pdf':'pdf', 'audio/mpeg':'mp3', 'audio/mp4':'m4a', 'audio/ogg':'ogg', 'audio/wav':'wav', 'audio/webm':'weba', 'video/mp4':'mp4', 'video/webm':'webm', 'video/ogg':'ogv', 'video/3gpp':'3gp', 'video/x-matroska':'mkv'};
/* los archivos de una foto, un documento o un casete; el casete puede tener varias partes */
const piezas = o => o?.file ? [{id:o.file.id, type:o.file.type, s:o.file.s}, ...o.file.mas || [], ...(o.file.tapa ? [o.file.tapa] : [])] : [];
async function exportFile(say){
  const files = [], assets = []; let lost = 0, i = 0;
  for (const o of S.values()) if (o.k === 'f') for (const f of piezas(o)) if (!assets.some(a => a.id === f.id)){ say?.(tr`Guardando archivo ${++i}…`); const b = await getBlob(f.id).catch(() => null); if (!b){ lost++; continue; } const type = f.type || b.type, path = `archivos/${String(i).padStart(3, '0')}.${EXT[type] || 'bin'}`; files.push([path, b]); assets.push({id:f.id, path, type}); }
  files.unshift(['datos.json', JSON.stringify({app:'corcho', v:1, at:now(), items:[...S.values()], assets})]); return {blob:await zip(files), lost};
}
/* lee un archivo del corcho o un respaldo de la app anterior y devuelve {items, assets, zip, notas} */
async function readFile(f){
  let z = null, d; const bad = new Error(tr('no es un corcho guardado ni un respaldo de la app anterior'));
  try{ z = await unzip(f); d = JSON.parse(await (await z.get('datos.json')()).text()); }catch(e){ try{ d = JSON.parse(await f.text()); }catch(x){ throw bad; } }
  const assets = (Array.isArray(d?.assets) ? d.assets : []).filter(a => a && typeof a.id === 'string' && typeof a.path === 'string');
  if (d?.app === 'corcho' && Array.isArray(d.items)) return {items:clean(d.items).filter(o => o && okId(o.id) && OKK[o.k]).map(fixItem), assets, zip:z, info:null};
  if (d?.app === 'devilcards' && Array.isArray(d.cards)){ const r = fromDevil(clean(d)); return {items:r.items.map(fixItem), assets, zip:z, info:r.info}; }
  throw bad;
}
const N = (v, d = 0) => Number.isFinite(+v) ? Math.max(-1e6, Math.min(1e6, +v)) : d, T = (v, n) => String(v ?? '').slice(0, n), has = (t, v, d) => Object.hasOwn(t, v) ? v : d;
/* un adhesivo propio es una imagen chica que viaja adentro del proyecto */
const esAdhesivo = v => typeof v === 'string' && v.length < 140000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v);
/* marcadores de un PDF: p página, a altura en la página, y altura en el corcho si se corrió a mano */
const limpiarMar = l => l.slice(0, 60).filter(m => m && m.id).map(m => ({id:T(m.id, 40), p:Math.max(1, Math.round(N(m.p, 1))), a:Math.max(0, Math.min(1, N(m.a))), c:has(PAPELITO, m.c, 'amarillo'), t:T(m.t, 40), ...(m.y != null && {y:Math.max(0, Math.min(1, N(m.y)))})}));
const PAPELITO = {amarillo:'#f2c230', coral:'#ef7f6d', celeste:'#79b8dd', verde:'#8fc06a', lila:'#b9a0dc'};
const limpiarMk = l => (Array.isArray(l) ? l : []).slice(0, 40).filter(m => m && 'fsjh'.includes(m.k)).map(m => ({k:m.k, v:T(m.v, 40), c:T(m.c, 12), x:N(m.x, .5), y:N(m.y, .5), r:N(m.r), ...(m.k !== 'f' && m.t && +m.t !== 1 && {t:Math.max(.5, Math.min(8, N(m.t, 1)))})}));
function fixItem(o){
  const b = {...o, updated:N(o.updated) || now(), created:Number.isFinite(o.created) ? o.created : now()}; b.updated = Number.isFinite(o.updated) ? o.updated : now(); if (o.del) b.del = +o.del || now(); else delete b.del;
  if ('x' in o) b.x = N(o.x); if ('y' in o) b.y = N(o.y); if ('w' in o) b.w = Math.max(60, N(o.w, 200)); if ('h' in o) b.h = Math.max(40, N(o.h, 200)); b.z = N(o.z);
  if (o.k === 'c') Object.assign(b, {title:T(o.title, 120), text:T(o.text, 4000), back:T(o.back, 4000), ...(o.mt?.length && {mt:limpiarMarcas(o.mt, T(o.text, 4000))}), ...(o.mb?.length && {mb:limpiarMarcas(o.mb, T(o.back, 4000))}), size:SZ[o.size] ? o.size : 2, box:okId(o.box) ? o.box : GEN, sto:+o.sto || 0, paper:has(PAPER, o.paper, 'blanca'), ink:has(INK, o.ink, 'negra'), font:fontOf(o.font)[0], pc:has(HILO, o.pc, 'roja'), mk:limpiarMk(o.mk)});
  if (o.k === 'n') Object.assign(b, {text:T(o.text, 2000), ...(o.mt?.length && {mt:limpiarMarcas(o.mt, T(o.text, 2000))}), color:o.mat === 'sobre' ? has(SOBRE, o.color, 'kraft') : has(NOTA, o.color, 'amarilla'), hold:o.hold === 'chinche' ? 'chinche' : '', mat:o.mat === 'cinta' || o.mat === 'sobre' ? o.mat : undefined, tz:o.tz ? Math.max(.5, Math.min(5, N(o.tz, 1))) : undefined, rot:o.rot == null ? undefined : Math.max(-180, Math.min(180, N(o.rot))), pc:has(HILO, o.pc, 'roja')}); if (o.k === 'n') for (const [k, a] of [['w', 120], ['h', 100]]) o[k] ? b[k] = Math.max(a, Math.min(600, rnd(N(o[k], 170)))) : delete b[k]; if (o.k === 'b') b.name = T(o.name, 40) || tr('Fichero'); if (o.k === 'g' || o.k === 'l' || o.k === 'p') b.name = T(o.name, 60);
  if (esSobre(o)) Object.assign(b, {mk:limpiarMk(o.mk), on:o.on === 0 ? 0 : 1, box:GEN, sto:+o.sto || 0}); if (o.sob && 'cnf'.includes(o.k) && !esSobre(o) && okId(o.sob)){ b.sob = o.sob; b.so = N(o.so); } else { delete b.sob; delete b.so; }
  if (o.k === 't') Object.assign(b, {color:has(HILO, o.color, 'roja'), slack:Math.max(0, Math.min(1, N(o.slack, .5))), label:T(o.label, 80), arrow:o.arrow ? 1 : 0, a:String(o.a), b:String(o.b)});
  if (o.k === 's') Object.assign(b, {name:T(o.name, 40) || tr('Separador'), box:okId(o.box) ? o.box : GEN, sto:+o.sto || b.created});
  if (o.k === 'e') Object.assign(b, {name:T(o.name, 60), img:esAdhesivo(o.img) ? o.img : '', ...(o.fuera && {fuera:1})});
  if (o.k === 'h') Object.assign(b, {text:T(o.text, 4000), ord:N(o.ord)});
  if ('ink' in o) o.k === 'g' || o.k === 'f' ? b.ink = limpiarTinta(o.ink) : delete b.ink;
  if (o.fijo) b.fijo = 1; else delete b.fijo;
  if (o.k === 't'){ b.arrow = o.arrow === 2 || o.arrow === 3 ? o.arrow : o.arrow ? 1 : 0; if ('fp' in o) b.fp = Math.max(.04, Math.min(.96, N(o.fp, .5))); if ('lp' in o) b.lp = Math.max(.06, Math.min(.94, N(o.lp, .5))); if (Number.isFinite(o.px) && Number.isFinite(o.py)){ b.px = N(o.px); b.py = N(o.py); } else { delete b.px; delete b.py; } }
  if (o.k === 't') for (const k of ['ap', 'bp']) o[k] ? b[k] = T(o[k], 40) : delete b[k];
  const clavos = f => (Array.isArray(o.pins) ? o.pins : []).slice(0, 40).filter(p => p?.id).map(p => ({id:T(p.id, 40), x:f(p.x), y:f(p.y), c:has(HILO, p.c, 'roja'), ...(T(p.t, 40).trim() && {t:T(p.t, 40).trim()})})); /* en la foto, en proporción; en el cartón, en px */
  if (o.k === 'f'){ const c = o.crop, f = v => Math.max(0, Math.min(1, N(v))); b.txt = T(o.txt, 60); b.pol = o.pol ? 1 : 0; b.hold = o.hold === 'cinta' ? 'cinta' : ''; if (c && f(c.w) > .02 && f(c.h) > .02) b.crop = {x:f(c.x), y:f(c.y), w:f(c.w), h:f(c.h)}; else delete b.crop; b.pins = clavos(f); }
  if (o.k === 'g'){ b.mat = o.mat === 'hilo' ? 'hilo' : 'kraft'; if (o.mat === 'hilo') b.pc = has(HILO, o.pc, 'roja'); if (o.mk?.length) b.mk = limpiarMk(o.mk); else delete b.mk; if (o.pins?.length) b.pins = clavos(v => Math.max(0, Math.min(20000, rnd(N(v))))); else delete b.pins; }
  if (o.k === 'f') if (Array.isArray(o.sub) && o.sub.length) b.sub = o.sub.slice(0, 2000).filter(s => s && Array.isArray(s.r)).map(s => ({id:T(s.id, 40) || uid('s'), p:Math.max(1, Math.round(N(s.p, 1))), r:s.r.slice(0, 80).filter(Array.isArray).map(q => [0, 1, 2, 3].map(i => Math.max(0, Math.min(1, N(q[i]))))), c:has(RESALTA, s.c, 'amarillo'), t:T(s.t, 6000), ...(s.v && {v:T(s.v, 200)})})); else delete b.sub;
  if (o.k === 'f') if (Array.isArray(o.mar) && o.mar.length) b.mar = limpiarMar(o.mar); else delete b.mar;
  if (o.k === 'f') b.file = {id:String(o.file?.id || ''), type:T(o.file?.type, 60), name:T(o.file?.name, 120), ...(Array.isArray(o.file?.pags) ? {pags:o.file.pags.map(p => T(p, 6000))} : {}), ...(o.file?.n ? {n:N(o.file.n)} : {}), ...(o.file?.s ? {s:Math.max(0, N(o.file.s))} : {}), ...(Array.isArray(o.file?.mas) && o.file.mas.length ? {mas:o.file.mas.slice(0, 500).filter(p => p?.id).map(p => ({id:String(p.id), type:T(p.type, 60), s:Math.max(0, N(p.s))}))} : {}), ...(o.file?.tapa?.id ? {tapa:{id:String(o.file.tapa.id), type:T(o.file.tapa.type, 60)}} : {})};
  return b;
}

/* ---------- app anterior → corcho ----------
   Cada pila, fichero y tablero pasa a ser un separador del fichero (unFichero). Lo que estaba clavado en cada pizarra queda en el corcho, una al lado de la otra,
   sobre un cartón con su nombre. Nada se borra del respaldo: esto solo lo lee. */
/* negrita, cursiva, subrayado y resaltados: rangos sobre el texto */
const RESALTA = {amarillo:'#ffe24a', verde:'#8ee26b', rosa:'#ff8fc0', celeste:'#6fd3f2'};
/* una dirección de internet bien escrita, o nada: solo http y https, y sin usuario ni clave adentro */
const direccion = s => { try{ s = String(s || '').trim(); if (!s || s.length > 2000 || /\s/.test(s)) return ''; const u = new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && /[^.]\.[^.]|^localhost$/.test(u.hostname) && !u.username && !u.password ? u.href : ''; }catch(e){ return ''; } };
const limpiarMarcas = (l, texto) => (Array.isArray(l) ? l : []).slice(0, 300).filter(m => m && 'nisrl'.includes(m.t) && m.t && (m.t !== 'l' || direccion(m.u))).map(m => ({a:Math.max(0, Math.round(N(m.a))), b:Math.min(texto.length, Math.round(N(m.b))), t:m.t[0], ...(m.t[0] === 'l' && {u:direccion(m.u)}), ...(m.t === 'r' && {c:has(RESALTA, m.c, 'amarillo'), ...(m.v && {v:T(m.v, 200)})})})).filter(m => m.b > m.a);
const pasarTinta = (l, k, dx, dy, z) => (Array.isArray(l) ? l : []).filter(s => s && typeof s === 'object').map(s => { const X = v => N(v) * k + dx, Y = v => N(v) * k + dy, b = {...s, z:z * (N(s.z, 1) || 1)}; if (s.k === 't') return {...b, x:X(s.x), y:Y(s.y), fs:(N(s.fs) || (s.s === 'fino' ? 22 : 32)) * z}; if (s.k === 's') return {...b, x1:X(s.x1), y1:Y(s.y1), x2:X(s.x2), y2:Y(s.y2)}; return {...b, p:(Array.isArray(s.p) ? s.p : []).filter(Array.isArray).map(q => [X(q[0]), Y(q[1])])}; });
function fromDevil(d){
  const out = [], L = k => (Array.isArray(d[k]) ? d[k] : []).filter(o => o && typeof o.id === 'string'), K = 1.62, info = {fichas:0, ficheros:0, cosas:0, hilos:0, no:{}}, no = k => info.no[k] = (info.no[k] || 0) + 1;
  const norm = s => s.replace(/[^\w.-]/g, '_').slice(0, 70), ws = o => o.ws || 'main', boards = new Map([['main', tr('Tablero')], ...L('boards').map(b => [b.id, b.name || tr('Tablero')])]), many = boards.size > 1 && L('cards').some(c => ws(c) !== 'main');
  const st = new Map(L('stacks').map(s => [s.id, s])), fl = new Map(L('files').map(f => [f.id, f])), boxes = new Map(), names = new Set(); let ord = 0;
  const box = (key, name) => { if (!boxes.has(key)){ let n = T(name, 40) || tr('Fichero'), i = 2; while (names.has(n.toLowerCase())) n = T(name, 36) + ' ' + i++; names.add(n.toLowerCase()); const id = key === 'main' ? GEN : norm('b-' + key); boxes.set(key, id); out.push({id, k:'b', name:n, ord:ord++, created:now()}); info.ficheros++; } return boxes.get(key); };
  const home = c => c.stack && st.has(c.stack) ? box(c.stack, st.get(c.stack).name) : typeof c.file === 'string' && fl.has(c.file) ? box(c.file, fl.get(c.file).name) : box(ws(c), ws(c) === 'main' ? tr('General') : boards.get(ws(c)) || tr('Tablero')); box('main', tr('General'));
  /* pizarras: tablero de cada espacio, cada pila y cada hoja extra */
  const regs = new Map(), reg = (key, name) => { if (!regs.has(key)) regs.set(key, {name, it:[]}); return regs.get(key); }, sheets = new Map(L('sheets').map(s => [s.id, s]));
  const scopeKey = (sc, o) => !sc || sc === 'bandeja' ? 'r:' + ws(o) : 's:' + sc, scopeName = (sc, o) => !sc || sc === 'bandeja' ? boards.get(ws(o)) || tr('Tablero') : sheets.get(sc)?.name || st.get(sc)?.name || fl.get(sc)?.name || tr('Pizarra'), put = (sc, o, it) => reg(scopeKey(sc, o), scopeName(sc, o)).it.push(it);
  const lines = new Map(L('lines').map(l => [l.id, l])), cards = new Map(), marks = m => { const r = []; (m?.f || []).forEach((f, i) => r.push({k:'f', c:f.c, v:T(f.t, 2), x:1, y:.32 + i * .16})); (m?.s || []).forEach(s => { r.push({k:'s', c:s.c, v:T(s.t, 24), x:s.x ?? .6, y:s.y ?? .66, r:s.r}); if (/^\d{4}-\d\d-\d\d$/.test(s.d)) r.push({k:'s', c:s.c, v:fechaDe(s.d), x:s.x ?? .6, y:Math.min(.94, (s.y ?? .66) + .17), r:s.r}); }); (m?.x || []).forEach(x => { if (x.k === 'h' || x.k === 'j') r.push({k:x.k, v:x.v, x:x.x ?? .82, y:x.y ?? .62, r:x.r}); else if (x.k === 'd' && /^\d{4}-\d\d-\d\d$/.test(x.v)) r.push({k:'s', c:has(TINTA, x.c, 'roja'), v:fechaDe(x.v), x:x.x ?? .7, y:x.y ?? .7, r:x.r}); else no(tr('Marcas de otro tipo')); }); (m?.p || []).forEach(() => no(tr('Marcas de otro tipo'))); return r; };
  const mkCard = c => { let [t, ...r] = String(c.text || '').split('\n'), text = r.join('\n').trimEnd(); const font = fontOf(c.font)[0]; if (!titleOk(t, 3, font)){ text = t + '\n' + text; t = ''; } let size = 1; while (size < 3 && !(fit(text, size, font).ok && titleOk(t, size, font))) size++; if (c.links?.length) no(tr('Vínculos del dorso')); if (c.aka?.length) no(tr('Alias')); const dm = text.length - r.join('\n').trimEnd().length, mt = limpiarMarcas((Array.isArray(c.marks) ? c.marks : []).map(m => m && {a:N(m.s) + dm, b:N(m.e) + dm, t:'r', c:m.c === 'naranja' ? 'amarillo' : m.c, v:m.n}), text);
    return {id:norm('c-' + c.id), k:'c', title:t, text, back:'', ...(mt.length && {mt}), size, paper:c.paper, ink:c.ink, font, box:home(c), on:0, x:0, y:0, z:N(c.zt), pc:c.pc, mk:marks(c.mk), created:c.created, updated:c.updated}; };
  /* un texto que no entra ni en una grande sigue en otra ficha */
  const add = c => { const o = mkCard(c), extra = []; let rest = o.text; if (!fit(rest, 3, o.font).ok){ const parts = cut(rest, 3, o.font); o.text = parts[0]; parts.slice(1).forEach((p, i) => extra.push({...o, id:o.id + '-' + (i + 2), title:T((o.title || tr('Ficha')) + ` (${i + 2})`, 120), text:p, mk:[], mt:[]})); } out.push(o, ...extra); info.fichas++; cards.set(c.id, o); return o; };
  for (const c of L('cards')){ const o = add(c); const file = typeof c.file === 'string' && fl.has(c.file); if (Number.isFinite(c.bx) && Number.isFinite(c.by)) put(c.stack && st.has(c.stack) ? c.stack : file ? c.file : '', c, {o, x:c.bx, y:c.by, on:1}); else if (c.ln && lines.has(c.ln)) put(lines.get(c.ln).scope, c, {o, x:(lines.get(c.ln).x1 || 0) + 40, y:lines.get(c.ln).y1 || 0, on:1}); if (c.clip) o._cl = c.clip; }
  for (const n of L('notes')){ const x = N(n.x), y = N(n.y), id = norm('n-' + n.id);
    if (n.ref){ const o = cards.get(n.ref); if (o && !o._reg){ put(n.scope, n, {o, x, y, on:1}); } continue; } if (n.ring){ no(tr('Argollas')); continue; }
    if (n.img?.id || n.file?.id){ const f = n.img || n.file, type = n.img ? 'image/jpeg' : n.file.kind === 'pdf' ? 'application/pdf' : 'audio/mpeg', pdf = type.endsWith('pdf'); let tin; const r = n.img ? N(n.img.w, 4) / Math.max(1, N(n.img.h, 3)) : 1; if (n.ink?.length) { /* se medían sobre la vista de siempre, en milésimas de su ancho */ const pol = n.img && (n.frame || 'polaroid') === 'polaroid', bw = pol && r > 1 ? 1 / r : 1, bh = pol && r < 1 ? r : 1; tin = n.img && pasarTinta(n.ink, bw, (1 - bw) * 500, (1 - bh) * 500 / r, 2.4 * bw); } const o = {id, k:'f', file:{id:String(f.id), type, name:T(f.name, 120)}, w:type.startsWith('audio') ? 250 : pdf ? 200 : Math.min(460, 300 * Math.max(.7, Math.min(1.5, r))), h:type.startsWith('audio') ? 92 : 290, z:N(n.zt), created:n.created, updated:n.updated};
      if (n.img){ /* las polaroid mostraban el cuadrado del centro, y las chinches se medían sobre eso */
        const pol = (n.frame || 'polaroid') === 'polaroid', bw = pol && r > 1 ? 1 / r : 1, bh = pol && r < 1 ? r : 1, B = {x:(1 - bw) / 2, y:(1 - bh) / 2, w:bw, h:bh}, c = n.crop || B, q = Math.max(.3, Math.min(4, N(c.w, 1) * r / Math.max(.02, N(c.h, 1)))); o.w = Math.round(Math.min(460, 300 * Math.max(.7, Math.min(1.5, q)))); o.h = Math.round((o.w - 18) / q) + (pol ? 51 : 18);
        Object.assign(o, {pol:pol ? 1 : 0, txt:T(n.text, 60), pc:n.pc, hold:(n.hold || (pol ? 'pin' : 'tape')) === 'tape' ? 'cinta' : '', pins:(Array.isArray(n.pins) ? n.pins : []).map(p => ({id:p.id, x:B.x + N(p.x) * B.w, y:B.y + N(p.y) * B.h, c:p.c || p.pc, t:p.t || p.v || p.name}))}); if (c.w < .99 || c.h < .99) o.crop = c; if (tin) o.ink = tin; }
      out.push(o); put(n.scope, n, {o, x, y}); info.cosas++; continue; }
    const o = {id, k:'n', text:T(n.text, 160), color:n.color, hold:n.hold === 'pin' ? 'chinche' : '', pc:n.pc, z:N(n.zt), created:n.created, updated:n.updated}; out.push(o); put(n.scope, n, {o, x, y}); info.cosas++; }
  for (const g of L('cartons')){ const o = {id:norm('g-' + g.id), k:'g', name:g.name, mat:g.mat, w:N(g.w, 300) * K, h:N(g.h, 200) * K, z:0, created:now(), ...(g.ink?.length ? {ink:pasarTinta(g.ink, K, 0, 0, K)} : {})}; out.push(o); put(g.scope, g, {o, x:N(g.x), y:N(g.y)}); info.cosas++; }
  for (const l of L('lines')){ const o = {id:norm('l-' + l.id), k:'l', name:l.name, w:Math.max(200, (N(l.x2) - N(l.x1)) * K), h:60, z:0, created:now()}; out.push(o); put(l.scope, l, {o, x:N(l.x1), y:N(l.y1)}); info.cosas++; }
  /* cada pizarra a la derecha de la anterior */
  let X = 0; const dim = o => o.k === 'c' ? SZ[o.size] : o.k === 'n' ? [170, 170] : [o.w, o.h], rs = [...regs.values()].filter(r => r.it.length);
  for (const r of rs){ let x0 = 1/0, y0 = 1/0, x1 = -1/0, y1 = -1/0; r.it = r.it.filter(i => !i.o._reg && (i.o._reg = 1)); if (!r.it.length) continue; for (const i of r.it){ i.x *= K; i.y *= K; const [w, h] = dim(i.o); x0 = Math.min(x0, i.x); y0 = Math.min(y0, i.y); x1 = Math.max(x1, i.x + w); y1 = Math.max(y1, i.y + h); }
    for (const i of r.it){ i.o.x = Math.round(X + i.x - x0); i.o.y = Math.round(i.y - y0); if (i.on) i.o.on = 1; } if (rs.length > 1) out.push({id:uid('n'), k:'n', text:r.name, color:'celeste', x:X, y:-260, z:1, created:now()}); X += x1 - x0 + 700; }
  const cl = new Map(); for (const o of cards.values()) if (o._cl && o.on) (cl.get(o._cl) || cl.set(o._cl, []).get(o._cl)).push(o); for (const [id, l] of cl) if (l.length > 1) l.sort((a, b) => b.z - a.z).forEach((o, i) => Object.assign(o, {clip:norm(id), cz:i, x:l[0].x, y:l[0].y}));
  const ids = new Map(out.map(o => [o.id, o])), clavo = (e, id) => { const p = String(e).split('@')[1]; return p && ids.get(id).pins?.some(q => q.id === p) ? p : ''; }, end = e => { const s = String(e).split('@')[0]; if (s.includes('~')) return ''; return ['c-', 'n-', 'g-'].map(p => norm(p + s)).find(x => ids.has(x)) || ''; };
  for (const t of L('threads')){ const a = end(t.a), b = end(t.b); if (!a || !b || a === b){ no(tr('Hilos a pilas o a carteles')); continue; } out.push({id:norm('t-' + t.id), k:'t', a, b, ap:clavo(t.a, a), bp:clavo(t.b, b), color:t.color, slack:N(t.slack, .5), label:T((t.labels || []).map(l => l.v).filter(Boolean).join(' · ') || t.label, 80), arrow:t.arrow, ...((t.labels || []).length === 1 && Number.isFinite(t.labels[0].lp) ? {lp:t.labels[0].lp} : {}), created:now()}); info.hilos++; }
  for (const c of L('trash')) if (!c.tk){ const o = mkCard(c); out.push({...o, id:o.id + '-x', del:c.trashed || now()}); }
  for (const p of L('pads')) for (const [i, g] of (p.pages || []).entries()) if (g?.text?.trim()) out.push({id:norm(`h-${p.id}-${g.id || i}`), k:'h', text:g.text, ord:out.length, created:now()});
  if (L('hist').length) no(tr('Versiones anteriores')); out.forEach(o => { delete o._cl; delete o._reg; });
  out.push({id:'p', k:'p', name:'Mi corcho'}); return {items:out, info};
}
/* pone en el corcho abierto lo que trae el archivo, en lugar de lo que haya */
async function traerArchivos(R, say, guarda){
  const map = new Map(); let i = 0, lost = 0; const need = new Set(R.items.filter(o => o.k === 'f').flatMap(o => piezas(o).map(p => p.id)));
  for (const id of need){ say?.(tr`Archivo ${++i} de ${need.size}…`); const a = R.assets.find(x => x.id === id), g = a && R.zip?.get(a.path); let ok = false; try{ if (g){ map.set(id, await guarda(await g(T(a.type, 60)))); ok = true; } }catch(e){ console.warn(e); } if (!ok) lost++; }
  for (const o of R.items) if (o.k === 'f'){ const n = id => map.get(id) || id; o.file = {...o.file, id:n(o.file.id), ...(o.file.mas && {mas:o.file.mas.map(p => ({...p, id:n(p.id)}))}), ...(o.file.tapa && {tapa:{...o.file.tapa, id:n(o.file.tapa.id)}})}; }
  return lost;
}
async function loadProject(R, say){
  const lost = await traerArchivos(R, say, saveBlob); UN.length = RE.length = 0; const mud = S.get('p')?.mud; for (const id of [...S.keys()]) wipe(id); for (const o of R.items) put(o.k === 'p' ? {...o, mud} : o);
  if (!S.has('p')) put({id:'p', k:'p', name:'Mi corcho'}); seed(); await flush(); return lost;
}
/* lo de fábrica no se marca como cambio: así, en un equipo nuevo, no pisa lo que ya está en la cuenta */
function seed(){ if (!S.has('p')) S.set('p', {id:'p', k:'p', name:'Mi corcho', updated:1}); if (!live(GEN)) S.set(GEN, {id:GEN, k:'b', name:tr('General'), ord:-1, created:1, updated:1}); unFichero(); for (const o of [...S.values()]) if (o.del && now() - o.del > MES) borrarDeVeras(o.id); }
/* hay un solo fichero. Los que se crearon antes, o los que trae un respaldo, pasan a ser separadores con su nombre y sus fichas detrás;
   lo que ya estaba en el principal queda adelante de todo, con su propia pestaña. Los ids salen del fichero viejo: dos equipos llegan a lo mismo */
/* las fichas de un clip comparten el lugar: si una quedó corrida, vuelve con las demás */
function juntarClips(){
  const g = new Map(); for (const o of S.values()) if (o.k === 'c' && o.on && !o.del && o.clip) (g.get(o.clip) || g.set(o.clip, []).get(o.clip)).push(o); let n = 0;
  for (const l of g.values()){ if (l.length < 2) continue; l.sort((a, b) => (a.cz || 0) - (b.cz || 0)); const v = o => l.filter(p => p.x === o.x && p.y === o.y).length, m = l.reduce((a, o) => v(o) > v(a) ? o : a); for (const o of l) if (o.x !== m.x || o.y !== m.y || (o.line || '') !== (m.line || '')){ up(o.id, {x:m.x, y:m.y, line:m.line || ''}); n++; } }
  return n;
}
function unFichero(){
  const v = o => o.sto || o.created, g = new Map(), l = [...S.values()]; for (const o of l) if (o.k === 'b' && o.id !== GEN && !o.del) g.set(o.id, []);
  for (const o of l) if (!o.del && (o.k === 's' || o.k === 'c' && !o.on) && o.box !== GEN && S.get(o.box)?.k === 'b') (g.get(o.box) || g.set(o.box, []).get(o.box)).push(o); if (!g.size) return false;
  const propias = l.filter(o => !o.del && (o.k === 's' || o.k === 'c' && !o.on) && !g.has(o.box)).sort((a, b) => v(a) - v(b)), nuevas = [], b0 = S.get(GEN);
  for (const b of [...g.keys()].map(id => S.get(id)).sort((a, b) => a.ord - b.ord || a.created - b.created)){
    const id = ('s-' + b.id).slice(0, 80), cs = g.get(b.id).sort((a, c) => v(a) - v(c)), s = S.get(id);
    if (s && !s.del){ const i = propias.indexOf(s), lo = v(s), hi = propias[i + 1] ? v(propias[i + 1]) : lo + cs.length + 1; cs.forEach((o, j) => up(o.id, {box:GEN, sto:lo + (hi - lo) * (j + 1) / (cs.length + 1)})); }
    else nuevas.push({id, k:'s', name:b.name, created:b.created || now()}, ...cs); if (!b.del) up(b.id, {del:now()});
  }
  if (nuevas.length){ const lo = propias.length ? v(propias[0]) : Math.max(...nuevas.map(v)) + nuevas.length + 2; nuevas.forEach((o, i) => put({...o, box:GEN, sto:lo - nuevas.length - 1 + i})); if (!S.has('s-general')) put({id:'s-general', k:'s', name:b0.name, box:GEN, sto:lo - .5, created:now()}); }
  return true;
}

/* ---------- cuánto entra en una ficha: la letra se achica hasta un mínimo que siempre se lee ---------- */
const MIN = 14, MAX = 20, FIT = new Map();
/* la regla vive aparte (shadow) para que medir no haga rehacer los estilos de todo el corcho */
let regla = null;
function measure(text, w, ff, fs, lh){
  if (!regla){ regla = document.createElement('div'); document.getElementById('med').attachShadow({mode:'open'}).append(regla); }
  regla.style.cssText = `white-space:pre-wrap;overflow-wrap:break-word;width:${w}px;font:${fs}px/${lh}px ${ff}`; regla.textContent = text + '\u200b'; return regla.scrollHeight;
}
function fit(text, size, font, back){
  const key = size + font + (back ? 1 : 0) + text, hit = FIT.get(key); if (hit) return hit; const [w, h] = SZ[size], [, , ff, s] = fontOf(font), H = h - (back ? 15 : 42); let r;
  for (let k = MAX;; k -= 1){ const lh = Math.round(k * 1.34), fs = Math.round(k * s * 10) / 10; if (measure(text, w - 28, ff, fs, lh) <= Math.floor(H / lh) * lh){ r = {fs, lh, ok:true}; break; } if (k <= MIN){ r = {fs, lh, ok:false}; break; } }
  if (FIT.size > 6000) FIT.clear(); FIT.set(key, r); return r;
}
/* parte un texto en pedazos que entran, sin cortar palabras */
function most(text, size, font, back){ if (fit(text, size, font, back).ok) return text.length; let lo = 0, hi = text.length; while (lo < hi){ const m = (lo + hi + 1) >> 1; fit(text.slice(0, m), size, font, back).ok ? lo = m : hi = m - 1; } const sp = text.slice(0, lo + 1).search(/\s\S*$/); return sp > lo * .6 ? sp : lo; }
function cut(text, size, font){ const l = []; while (text && l.length < 60){ const n = Math.max(1, most(text, size, font)); l.push(text.slice(0, n).trimEnd()); text = text.slice(n).trimStart(); } return l.length ? l : ['']; }
/* la nota mide lo que le des (170 × 170 de entrada); la letra se achica hasta un mínimo legible */
function fitNote(text, w = 170, h = 170){ for (let k = 25;; k--){ const lh = Math.round(k * 1.1); if (measure(text, w - 26, 'Caveat', k, lh) <= h - 24) return {fs:k, lh, ok:true}; if (k <= 17) return {fs:k, lh, ok:false}; } }
/* lo escrito con fibrón en un sobre: varios renglones debajo de los botones. De lejos crece, siempre debajo del cierre */
const FITS = new Map(); function fitSobre(t){ let r = FITS.get(t); if (r) return r; for (let k = 42;; k--){ const lh = Math.round(k * 1.2); r = {fs:k, lh, ok:measure(t, 438, "'Permanent Marker'", k, lh) <= ALTO_SOB}; if (r.ok || k <= 15) break; } if (FITS.size > 900) FITS.clear(); FITS.set(t, r); return r; }
const LEJS = new Map(); function sobreLejos(t){ let r = LEJS.get(t); if (r) return r; const l = t.split(/\s+/).filter(Boolean); let a = 16, b = 122; while (a < b){ const k = (a + b + 1) >> 1; measure(t, 446, "'Permanent Marker'", k, k * 1.08) <= 162 && l.every(p => measure(p, 446, "'Permanent Marker'", k, k * 1.08) < k * 1.6) ? a = k : b = k - 1; } if (LEJS.size > 900) LEJS.clear(); LEJS.set(t, a); return a; }
/* de lejos la letra crece para leerse: esta es la más grande con la que el texto entra entero */
const LEJ = new Map(); function notaLejos(text, w = 170, h = 170){ const key = w + 'x' + h + text; let r = LEJ.get(key); if (r) return r; let a = 14, b = 90; while (a < b){ const k = (a + b + 1) >> 1; measure(text, w - 18, 'Caveat', k, k * 1.05) <= h - 20 ? a = k : b = k - 1; } if (LEJ.size > 3000) LEJ.clear(); LEJ.set(key, a); return a; }
/* lo mismo para el nombre de una ficha: entero, sin cortar palabras y sin pisar la chinche */
function fichaLejos(t, size, font){ if (!t) return 20; const key = 'c' + size + font + t; let r = LEJ.get(key); if (r) return r; const [w, h] = SZ[size], ff = fontOf(font)[2], l = t.split(/\s+/); let a = 12, b = 90; while (a < b){ const k = (a + b + 1) >> 1; l.every(p => titleW(p, font, k) <= w - 34) && measure(t, w - 44, ff, k * fontOf(font)[3], k * 1.12) <= h - 46 ? a = k : b = k - 1; } a *= fontOf(font)[3] * .97; if (LEJ.size > 3000) LEJ.clear(); LEJ.set(key, a); return a; }
let cvs = null; const TIT = new Map();
/* el título va en un renglón: se achica un poco y, si no entra, no se puede seguir escribiendo */
function titleW(t, font, fs){ cvs ||= document.createElement('canvas').getContext('2d'); const [, , ff, s] = fontOf(font); cvs.font = `700 ${fs * s}px ${ff}`; return cvs.measureText(t).width; }
function fitTitle(t, size, font, punta){ const key = size + font + (punta ? 1 : 0) + t; if (TIT.has(key)) return TIT.get(key); const w = SZ[size][0] - (punta ? 42 : 30); let fs = 17; while (fs > (punta ? 11 : 12) && titleW(t, font, fs) > w) fs--; const r = Math.round(fs * fontOf(font)[3] * 10) / 10; if (TIT.size > 6000) TIT.clear(); TIT.set(key, r); return r; }
const titleOk = (t, size, font) => titleW(t, font, 12) <= SZ[size][0] - 30;

/* si el sobre ya no existe (se vació la papelera en otro equipo), lo que tenía vuelve al corcho: nada queda escondido */
const sinSobre = o => o.sob && !esSobre(S.get(o.sob));
function rescatar(){ for (const o of [...S.values()]) if (!o.del && sinSobre(o)) up(o.id, {sob:undefined}); }
/* de la papelera para siempre: el sobre se lleva lo que tenía */
function borrarDeVeras(id){ if (esSobre(S.get(id))) for (const o of [...S.values()]) if (o.sob === id) wipe(o.id); wipe(id); }
