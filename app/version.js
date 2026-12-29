/* Acerca de, y versiones nuevas, solo en las apps de Windows y Android (la web se actualiza sola).
   Pregunta al abrir y cada seis horas; nunca baja ni instala nada sin un clic. */
const VERSION = '0.1.24'; /* la misma que en src-tauri: test/corcho.js avisa si no coinciden */
let NUEVA = null;
const escritorio = () => window.__TAURI__?.core;
async function buscarVersion(aMano){
  const T = escritorio(); if (!T && !enCelu()) return;
  try{ NUEVA = await (T ? T.invoke('buscar_version') : celuVersion()); }catch(e){ console.info('versión', e); if (aMano) say(navigator.onLine ? 'No pude buscar versiones nuevas. Probá en un rato' : 'No hay conexión a internet'); return; }
  if (NUEVA) aMano ? ventanaVersion() : say(`Hay una versión nueva, la ${NUEVA.version}`, 'Ver', ventanaVersion, 20000); else if (aMano) say('Ya tenés la última versión');
}
async function guardarTodo(){ for (let i = 0; i < 40 && (G.dirty.size || G.busy); i++){ await flush(); await new Promise(r => setTimeout(r, 100)); } return !G.dirty.size; }
function ventanaVersion(){
  const l = NUEVA.notas.split('\n').filter(l => /^\s*- /.test(l)).map(l => l.replace(/^\s*- |\*\*/g, '').trim()).slice(0, 10), d = mk('gh nueva', (l.length ? `<ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '') + `<p>${enCelu() ? 'Se baja con tu navegador. Cuando termine, abrí el archivo y tocá Actualizar. Tu corcho no se toca.' : 'Tu corcho no se toca. La app se cierra y vuelve a abrirse sola.'}</p>` + '<div class="baja" hidden><i></i></div><p class="error" role="alert"></p><div class="pie"></div>'), er = d.querySelector('.error'), baja = d.querySelector('.baja'), si = mk('bt si', enCelu() ? 'Bajar' : 'Actualizar', 'button'), no = mk('bt', 'Más tarde', 'button'); d.querySelector('.pie').append(no, si);
  let va = false; const v = sheet('Corkodex ' + NUEVA.version, d, []), cerrar = v.cerrar; v.querySelector('.hoja>.pie')?.remove(); si.focus(); v.cerrar = r => { if (!va) cerrar(r); }; no.onclick = () => v.cerrar();
  si.onclick = async () => {
    if (enCelu()){ if (await guardarTodo()){ v.cerrar(); location.href = NUEVA.apk; } else er.textContent = 'No pude guardar tus últimos cambios. Probá de nuevo.'; return; }
    if (va) return; va = si.disabled = no.disabled = true; er.textContent = ''; si.textContent = 'Bajando…';
    try{
      if (!await guardarTodo()) throw new Error('No pude guardar tus últimos cambios, así que no instalé nada.');
      const T = escritorio(), avance = new T.Channel(); baja.hidden = false; avance.onmessage = p => { baja.firstChild.style.width = p + '%'; if (p === 100) si.textContent = 'Instalando…'; }; await T.invoke('actualizar', {avance});
    }catch(e){ const m = String(e?.message || e); console.info('versión', m); er.textContent = /^No pude/.test(m) ? m : /signature|firma/i.test(m) ? 'Lo que bajó no tiene la firma de Corkodex, así que no lo instalé. La app sigue como estaba.' : 'No se pudo actualizar. La app sigue como estaba; probá en un rato.'; baja.hidden = true; baja.firstChild.style.width = 0; si.textContent = 'Reintentar'; }
    va = si.disabled = no.disabled = false;
  };
}
function acercaDe(){
  const T = escritorio(), d = mk('acerca', `<img src="${$('#logo img').src}" alt="" width="76" height="76"><p class="v">Versión ${VERSION}</p><p>${T ? 'Para Windows' : enCelu() ? 'Para Android' : 'En la web, siempre es la última'}</p><p><a href="https://github.com/benabhi/corkodex/releases" target="_blank" rel="noopener">Ver las novedades</a></p>`);
  if (T) d.querySelector('a').onclick = e => { e.preventDefault(); T.invoke('open_page', {page:'novedades'}).catch(() => {}); };
  sheet(APP, d, [(T || enCelu()) && ['Buscar versión nueva', 'buscar'], ['Cerrar', '', 1]].filter(Boolean), r => { if (r === 'buscar') buscarVersion(true); });
}
if (escritorio() || enCelu()){ const ver = () => { if (navigator.onLine && !NUEVA) buscarVersion(); }; setTimeout(ver, 6000); setInterval(ver, 6 * 36e5); }
