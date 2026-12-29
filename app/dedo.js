/* Con el dedo: elegir varias cosas sin teclado. En todos lados: un cartelito para deshacer, que aparece un momento después de cada cambio. */
'use strict';
const BVAR = mk('wood', '<span></span><button class="bt op">Opciones</button><button class="bt fin">Listo</button>'); BVAR.id = 'varias'; BVAR.hidden = true; BVAR.setAttribute('role', 'status'); document.body.append(BVAR);
let habia = 0;
function varias(id){
  endEdit(); closeMenu(); if (HIL) hiloOff(); VARIAS = id !== false; habia = 0; $('#toast').hidden = true; document.body.classList.toggle('eligiendo', VARIAS); BVAR.hidden = !VARIAS;
  if (!VARIAS) return select([]); flechaFuera(); openDrawer(''); select(id ? juntas(id) : []);
}
/* el cartel cuenta lo elegido; al soltar lo último, o al tirarlo o guardarlo todo, se termina solo */
window.variasPinta = () => {
  if (!VARIAS) return; const n = selItems().length; if (habia && !n || ED){ VARIAS = false; habia = 0; document.body.classList.remove('eligiendo'); BVAR.hidden = true; return; }
  habia = n; BVAR.firstChild.textContent = n ? n === 1 ? '1 elegida' : `${n} elegidas` : 'Tocá lo que quieras elegir'; BVAR.querySelector('.op').hidden = !n;
};
BVAR.querySelector('.op').onclick = () => { const o = selItems()[0], r = BVAR.getBoundingClientRect(); if (o) openMenu(o.id, r.left, r.top - 8); };
BVAR.querySelector('.fin').onclick = () => varias(false);

const FLE = mk('', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4 10L9 15M4.500 10H14.500A5 5 0 0 1 14.500 20H11"/></svg><span>Deshacer</span>', 'button'); FLE.id = 'desha'; FLE.hidden = true; FLE.title = TACTIL ? 'Deshacer' : 'Deshacer (Ctrl Z)'; document.body.append(FLE);
let fleT = 0; const flechaFuera = () => { clearTimeout(fleT); FLE.hidden = true; }, flechaUnRato = () => { clearTimeout(fleT); FLE.hidden = !UN.length; fleT = setTimeout(flechaFuera, 5000); };
/* si el cartel de abajo ya ofrece deshacer, no hace falta dos veces */
window.cambio = () => { if (window.ready && !VER) setTimeout(() => { if (ED || DIB || !$('#toast').hidden && /Deshacer/.test($('#toast').textContent)) return flechaFuera(); flechaUnRato(); }); };
FLE.onclick = () => { undo(); flechaUnRato(); };

/* sacar una ficha del fichero con el dedo: deslizar recorre las fichas, así que para llevarla se la aprieta apenas (o se la toca antes, y ya levantada se la arrastra). El menú sale recién al soltarla sin haberla movido: mientras está en la mano, nada interrumpe */
let TOMADA = null;
function tomar(v, e, abrir){
  if (v.pointerType !== 'touch' || v.button) return; const x = v.clientX, y = v.clientY, t0 = performance.now(); let quieta = true;
  const t = setTimeout(() => { TOMADA = e; e.classList.add('tomada'); navigator.vibrate?.(10); }, 160);
  const mv = q => { if (q.pointerId !== v.pointerId || Math.hypot(q.clientX - x, q.clientY - y) < 9) return; clearTimeout(t); quieta = false; };
  const off = q => { if (q.pointerId !== v.pointerId) return; clearTimeout(t); TOMADA = null; e.classList.remove('tomada'); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); if (quieta && q.type === 'pointerup' && performance.now() - t0 > 420) abrir(x, y); };
  addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off);
}

let PULSA = false; for (const t of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'touch') setTimeout(() => { PULSA = t === 'pointerdown'; }, 0); }, true);
