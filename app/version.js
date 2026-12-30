/* Acerca de, y versiones nuevas, solo en las apps de Windows y Android (la web se actualiza sola).
   Pregunta al abrir y cada seis horas; nunca baja ni instala nada sin un clic. */
const VERSION = '0.1.42'; /* la misma que en src-tauri: test/corcho.js avisa si no coinciden */
let NUEVA = null;
const escritorio = () => window.__TAURI__?.core;
async function buscarVersion(aMano){
  const T = escritorio(); if (!T && !enCelu()) return;
  try{ NUEVA = await (T ? T.invoke('buscar_version') : celuVersion()); }catch(e){ console.info('versión', e); if (aMano) say(navigator.onLine ? tr('No pude buscar versiones nuevas. Probá en un rato') : tr('No hay conexión a internet')); return; }
  if (NUEVA) aMano ? ventanaVersion() : say(tr`Hay una versión nueva, la ${NUEVA.version}`, tr('Ver'), ventanaVersion, 20000); else if (aMano) say(tr('Ya tenés la última versión'));
}
async function guardarTodo(){ for (let i = 0; i < 40 && (G.dirty.size || G.busy); i++){ await flush(); await new Promise(r => setTimeout(r, 100)); } return !G.dirty.size; }
/* la hoja con las novedades; lo que va en negrita al principio de cada una es su título */
function tabla({version, notas}, abajo = ''){
  const l = notas.split('\n').filter(l => /^\s*- /.test(l)).map(l => { const t = l.replace(/^\s*- /, '').trim(), m = /^\*\*([^*]+[.:])\*\*\s*(.*)$/.exec(t), s = x => esc(x.replace(/\*\*/g, '')); return m ? `<b>${esc(m[1])}</b> ${s(m[2])}` : s(t); }).slice(0, 12);
  return mk('tabla nueva', `<img class="pinza" src="img/broche.webp" alt=""><div class="pap"><div class="h1" tabindex="0"><h3>${tr`Novedades de la ${esc(version)}`}</h3>${l.length ? `<ul>${l.map(t => `<li>${t}</li>`).join('')}</ul>` : `<ul><li>${tr('Arreglos y mejoras.')}</li></ul>`}${abajo && `<p>${abajo}</p>`}</div></div><div class="baja" hidden><i></i></div><p class="error" role="alert"></p><div class="pie"></div>`);
}
/* las de la versión que se está usando */
async function novedades(){
  let r; try{ r = await fetch('https://api.github.com/repos/benabhi/corkodex/releases/tags/v' + VERSION, {signal:AbortSignal.timeout(12000)}); if (!r.ok) throw new Error('GitHub ' + r.status); r = await r.json(); }catch(e){ console.info('novedades', e); return say(navigator.onLine ? tr('No pude traer las novedades. Probá en un rato') : tr('No hay conexión a internet')); }
  const d = tabla({version:VERSION, notas:String(r.body || '')}), v = sheet(tr`Novedades de la ${VERSION}`, d, []), b = mk('bt', tr('Cerrar'), 'button'); v.querySelector('.hoja>.pie')?.remove(); d.querySelector('.pie').append(b); b.onclick = () => v.cerrar(); b.focus();
}
function ventanaVersion(){
  const d = tabla(NUEVA, enCelu() ? tr('Se baja con tu navegador. Cuando termine, abrí el archivo y tocá Actualizar. Tu corcho no se toca.') : tr('Tu corcho no se toca. La app se cierra y vuelve a abrirse sola.')), er = d.querySelector('.error'), baja = d.querySelector('.baja'), si = mk('bt si', enCelu() ? tr('Bajar') : tr('Actualizar'), 'button'), no = mk('bt', tr('Más tarde'), 'button'); d.querySelector('.pie').append(no, si);
  let va = false; const v = sheet('Corkodex ' + NUEVA.version, d, []), cerrar = v.cerrar; v.querySelector('.hoja>.pie')?.remove(); si.focus(); v.cerrar = r => { if (!va) cerrar(r); }; no.onclick = () => v.cerrar();
  si.onclick = async () => {
    if (enCelu()){ if (await guardarTodo()){ v.cerrar(); location.href = NUEVA.apk; } else er.textContent = tr('No pude guardar tus últimos cambios. Probá de nuevo.'); return; }
    if (va) return; va = si.disabled = no.disabled = true; er.textContent = ''; si.textContent = tr('Bajando…');
    try{
      if (!await guardarTodo()) throw Object.assign(new Error(tr('No pude guardar tus últimos cambios, así que no instalé nada.')), {nuestro:1});
      const T = escritorio(), avance = new T.Channel(); baja.hidden = false; avance.onmessage = p => { baja.firstChild.style.width = p + '%'; if (p === 100) si.textContent = tr('Instalando…'); }; await T.invoke('actualizar', {avance});
    }catch(e){ const m = String(e?.message || e); console.info('versión', m); er.textContent = e?.nuestro ? m : /signature|firma/i.test(m) ? tr('Lo que bajó no tiene la firma de Corkodex, así que no lo instalé. La app sigue como estaba.') : tr('No se pudo actualizar. La app sigue como estaba; probá en un rato.'); baja.hidden = true; baja.firstChild.style.width = 0; si.textContent = tr('Reintentar'); }
    va = si.disabled = no.disabled = false;
  };
}
function acercaDe(){
  const T = escritorio(), d = mk('acerca', `<img src="${$('#logo img').src}" alt="" width="76" height="76"><p class="v">${tr`Versión ${VERSION}`}</p><p>${T ? tr('Para Windows') : enCelu() ? tr('Para Android') : tr('En la web, siempre es la última')}</p><p><a href="https://github.com/benabhi/corkodex/releases" target="_blank" rel="noopener">${tr('Ver las novedades')}</a></p>`);
  d.querySelector('a').onclick = e => { e.preventDefault(); novedades(); };
  sheet(APP, d, [(T || enCelu()) && [tr('Buscar versión nueva'), 'buscar'], [tr('Cerrar'), '', 1]].filter(Boolean), r => { if (r === 'buscar') buscarVersion(true); });
}
if (escritorio() || enCelu()){ const ver = () => { if (navigator.onLine && !NUEVA) buscarVersion(); }; setTimeout(ver, 6000); setInterval(ver, 6 * 36e5); }
