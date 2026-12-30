/* La app de Android (android/): lo que solo hace falta ahí. En la web y en Windows, `CELU` no existe y esto no hace nada. */
const enCelu = () => window.CELU;
/* el botón de atrás cierra lo que esté abierto, de a una cosa; si no hay nada, contesta que no y la app se minimiza */
window.celuAtras = () => {
  if (LEC && !BLOCK.hidden){ LEC.grande ? agrandar() : abrirBlock(false); return true; } if (LUPA){ lupaOff(); return true; } if (VARIAS && !$('.menu,.velo')){ varias(false); return true; } const esc_ = () => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})), v = $('.velo');
  if (v || $('.menu')){ esc_(); return true; }
  if (document.querySelector('.gru.ab')){ cerrarBandeja(); return true; }
  if (DIB || HIL || ED || !$('#res').hidden || !$('#marcas').hidden){ esc_(); return true; }
  if (REC){ sueltaHabla(true); return true; }
  if (!GRAB.hidden){ abrirGrab(false); return true; }
  if (!BLOCK.hidden){ abrirBlock(false); return true; }
  if (!$('#caj').hidden || document.body.classList.contains('solo') || SEL.size){ esc_(); return true; }
  return false;
};
/* con el teclado abierto, la repisa se guarda para dejarle lugar a lo que se escribe */
window.celuTeclado = on => { if (on === document.body.classList.contains('tecl')) return; document.body.classList.toggle('tecl', on); view(true); tecladoBlock(); if (on && ED?.ta) setTimeout(() => ED?.ta && legible(), 60); };
/* los atajos del ícono: grabar y ficha nueva */
window.celuAccion = async () => {
  for (let i = 0; i < 200 && !window.ready; i++) await new Promise(r => setTimeout(r, 50));
  const a = CELU.accion(); if (!a) return; $('.velo')?.cerrar?.(); closeMenu(); if (DIB) dejarDibujo(); endEdit();
  if (a === 'grabar') abrirGrab(true); else if (a === 'ficha') edit(make('c', ...middle(), 2), undefined, undefined, true);
};
/* guardar un archivo: va en pedazos, y Android pregunta dónde */
let celuFin = null; window.celuGuardado = ok => { celuFin?.(ok); celuFin = null; };
async function celuGuardar(b, name){
  celuFin?.(false); if (!CELU.abre()) return false; const P = 786432; /* múltiplo de 3 */
  for (let i = 0; i < b.size; i += P){ const t = await new Promise((r, mal) => { const f = new FileReader(); f.onload = () => r(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = mal; f.readAsDataURL(b.slice(i, i + P)); }); if (!CELU.suma(t)) return false; }
  return new Promise(r => { celuFin = r; CELU.cierra(name, b.type || (/\.zip$/.test(name) ? 'application/zip' : /\.html$/.test(name) ? 'text/html' : '')); });
}
/* versiones nuevas: se bajan de la página del proyecto y las instala Android */
async function celuVersion(){
  const r = await fetch('https://api.github.com/repos/benabhi/corkodex/releases/latest', {cache:'no-store', signal:AbortSignal.timeout(15000)}); if (!r.ok) throw new Error('GitHub ' + r.status);
  const d = await r.json(), version = String(d.tag_name || '').replace(/^v/, ''), apk = (d.assets || []).find(a => /\.apk$/.test(a.name)), n = v => v.split('.').reduce((s, x) => s * 1000 + +x, 0);
  return apk && /^\d+\.\d+\.\d+$/.test(version) && n(version) > n(VERSION) && apk.browser_download_url.startsWith('https://github.com/benabhi/corkodex/') ? {version, notas:String(d.body || ''), apk:apk.browser_download_url} : null;
}
if (enCelu()){ document.documentElement.classList.add('android'); window.celuAccion(); }
