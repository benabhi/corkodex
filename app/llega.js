/* Archivos que llegan: mientras se arrastran se ve el objeto, translúcido, justo donde va a caer; al soltarlos queda ahí,
   con una tirita de papel que se llena a medida que se lee y se guarda. */
'use strict';
const LLEGA = mk('llegan'); document.getElementById('w').append(LLEGA);
const NADA = 'local-nada', PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
G.url.set(NADA, PX); THUMB.set(NADA, Promise.resolve('')); TAPAS.set(NADA, Promise.resolve(''));
/* qué objeto va a ser: foto, PDF, casete o película */
const claseArch = (tipo, nombre = '') => tipo.startsWith('image/') ? 'foto' : tipo === 'application/pdf' || /\.pdf$/i.test(nombre) ? 'pdf' : tipo.startsWith('audio/') ? 'audio' : tipo.startsWith('video/') || !tipo && /\.(mp4|m4v|mov|webm|3gp|mkv)$/i.test(nombre) ? 'video' : '';
const MOLDE = {foto:['image/png', 338, 291], pdf:['application/pdf', 300, 420], audio:['audio/wav', ...CAS], video:['video/mp4', 380, 264]};
function sombra(clase, x, y, id, nombre = '', w, h, u){
  const [type, mw, mh] = MOLDE[clase]; w ||= mw; h ||= mh; const limpio = nombre.replace(/\.\w{2,5}$/, '').slice(0, 60);
  const o = {id, k:'f', file:{id:u ? 'local-ve' + id : NADA, type, name:clase === 'pdf' ? nombre : ''}, txt:clase === 'audio' ? limpio : '', ...(clase === 'foto' && {pol:1, hold:'cinta'}), ...(clase === 'audio' && {pins:[{id:'ca', ...CUBO.ca, c:'roja'}]}), x:rnd(x - w / 2), y:rnd(y - h / 2), w, h, z:1, pc:'roja'};
  if (u) G.url.set(o.file.id, u); const e = build(o, 0); place(e, o, 0); e.classList.add('llega', 'de-' + clase); delete e.dataset.id; e.querySelectorAll('button').forEach(b => b.tabIndex = -1); return {e, o};
}

/* ---------- arrastrando ---------- */
/* cuelga debajo del cursor: arriba, Windows dibuja un cuadrado con el archivo, que una página no puede sacar */
let LLE = null; const BAJO = 14;
const llegaFuera = () => { if (!LLE) return; clearTimeout(LLE.t); LLE.e.remove(); LLE = null; hayLlega(); };
/* la bienvenida del corcho vacío se corre para que se vea lo que llega */
const hayLlega = () => document.body.classList.toggle('llegando', !!LLEGA.firstChild);
function llegaSobre(v){
  const d = v.dataTransfer; if (!d || ![...d.types].includes('Files') || VER) return; if (v.target.closest?.('#marcas .adh,.velo')) return llegaFuera(); d.dropEffect = 'copy';
  const l = [...d.items].filter(i => i.kind === 'file').map(i => claseArch(i.type)).filter(Boolean), k = l.join(); if (!l.length) return llegaFuera();
  if (LLE?.k !== k){ llegaFuera(); const e = mk('trae'); l.slice(0, 6).forEach((c, i) => e.append(sombra(c, i * 40, i * 40 + MOLDE[c][2] / 2, 'llega' + i).e)); LLEGA.append(e); LLE = {k, e}; hayLlega(); }
  const [x, y] = toWorld(v.clientX, v.clientY + BAJO); LLE.e.style.transform = `translate(${x}px,${y}px)`; clearTimeout(LLE.t); LLE.t = setTimeout(llegaFuera, 900);
}
document.addEventListener('dragover', llegaSobre); document.addEventListener('drop', llegaFuera, true); document.addEventListener('dragleave', v => { if (!v.relatedTarget && (v.clientX <= 0 || v.clientY <= 0 || v.clientX >= innerWidth || v.clientY >= innerHeight)) llegaFuera(); });

/* ---------- cargando ---------- */
/* la tirita va pegada al borde de abajo, así no tapa nada que se toque */
function llegando(clase, x, y, id, nombre, cuelga){
  const s = sombra(clase, x, cuelga ? y + MOLDE[clase][2] / 2 : y, id, nombre), t = mk('tirita', '<i></i>'), b = t.firstChild; let v = 0, fin = false; t.setAttribute('role', 'progressbar'); t.setAttribute('aria-label', tr('Cargando ') + (nombre || 'archivo')); s.e.classList.add('cargando');
  const ubica = o => { let x = o.w / 2, y = o.h + (esAudio(o) ? 13 : 8); if (esAudio(o)){ /* el casete cuelga torcido de su chinche: la tirita sigue su borde */ const g = cae(o), a = g * Math.PI / 180, px = CUBO.ca.x * o.w, py = CUBO.ca.y * o.h, dx = x - px, dy = y - py; x = px + dx * Math.cos(a) - dy * Math.sin(a); y = py + dx * Math.sin(a) + dy * Math.cos(a); t.style.rotate = g - 1.2 + 'deg'; } t.style.left = o.x + x + 'px'; t.style.top = o.y + y - 14 + 'px'; }; ubica(s.o); LLEGA.append(s.e, t); hayLlega();
  const va = n => { v = Math.max(v, Math.min(1, n)); b.style.setProperty('--v', v); t.setAttribute('aria-valuenow', Math.round(v * 100)); };
  /* guardar no avisa cuánto falta: la tirita sigue de a poquito para que se note que no se trabó, y recién se completa al terminar */
  const paso = setInterval(() => { if (v >= .05) va(v + (.97 - v) * .03); }, 200); requestAnimationFrame(() => va(.06));
  return {va, foto(u, w, h){ if (fin) return; const n = sombra(clase, x, cuelga ? y + h / 2 : y, id, nombre, w, h, u); n.e.classList.add('cargando'); s.e.replaceWith(n.e); s.e = n.e; ubica(n.o); },
    listo(o){ if (fin) return; fin = true; clearInterval(paso); if (o) ubica(o); va(1); s.e.remove(); t.classList.add('va'); setTimeout(() => { t.remove(); hayLlega(); }, 900); },
    mal(){ if (fin) return; fin = true; clearInterval(paso); s.e.remove(); t.remove(); hayLlega(); }};
}
/* leer de a partes: se sabe cuánto falta, y si el archivo cambia o se saca el pendrive, lo leído ya está */
async function leerArch(f, va){
  const N = 4 << 20; if (f.size <= N) return f; const l = []; for (let i = 0; i < f.size; i += N){ l.push(new Blob([await f.slice(i, i + N).arrayBuffer()])); va(.06 + .69 * Math.min(1, (i + N) / f.size)); } return new File(l, f.name, {type:f.type});
}
const medida = u => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = u; });
/* cuelga: ese punto es el borde de arriba y no el centro */
async function addFiles(fs, x, y, cuelga){
  if (x === undefined) [x, y] = middle(); const l = [];
  for (const f of fs){ const c = claseArch(f.type, f.name); if (!c){ say(tr`«${f.name}» no se puede poner: van fotos, videos, PDF y audios`); continue; } const n = l.length * 40, id = uid('f'); l.push({f, c, id, x:x + n, y:y + n, s:llegando(c, x + n, y + n, id, f.name || '', cuelga)}); }
  for (const {f:orig, c, id, x, y, s} of l){
    let u = ''; try{
      if (c === 'foto'){ u = URL.createObjectURL(orig); const m = await medida(u); if (m){ const k = Math.min(1, 380 / Math.max(...m)); s.foto(u, rnd(m[0] * k) + 18, rnd(m[1] * k) + 51); } }
      const f = await leerArch(orig, s.va); s.va(.4); const nom = f.name || '';
      if (c === 'video') await nuevoVideo(f, x, y, id, cuelga);
      else if (c === 'audio'){ const s = await cuantoDura(f); nuevoCasete({id:await saveBlob(f), type:f.type, name:(nom || tr('Audio')).slice(0, 120), s}, x, cuelga ? y + CAS[1] / 2 : y, id); }
      else { let b = f, w, h, type = 'application/pdf', extra = {};
        if (c === 'foto'){ const r = await shrink(f); b = r.b; type = b.type; const k = Math.min(1, 380 / Math.max(r.w, r.h)); w = rnd(r.w * k) + 18; h = rnd(r.h * k) + 51; }
        else { const p = await readPdf(f), r = p.w / p.h; extra = p.meta; w = r > 1.1 ? 360 : 300; /* un libro, algo más grande que un casete */ h = rnd((w - 18) / r) + 37; s.foto('', w, h); }
        const fid = await saveBlob(b); act(() => put({id, k:'f', file:{id:fid, type, name:nom, ...extra}, ...(c === 'foto' && {pol:1, txt:'', hold:'cinta'}), x:rnd(x - w / 2), y:rnd(cuelga ? y : y - h / 2), w, h, z:++topZ, pc:'roja', created:now()})); }
      s.listo(S.get(id));
    }catch(e){ console.warn(e); s.mal(); say(tr`No pude guardar «${orig.name || tr('la foto')}»`); } if (u) setTimeout(() => { G.url.delete('local-ve' + id); URL.revokeObjectURL(u); }, 4000);
  }
}
