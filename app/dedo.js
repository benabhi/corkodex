/* Con el dedo: elegir varias cosas sin teclado. En todos lados: un cartelito para deshacer, que aparece un momento después de cada cambio. */
'use strict';
const BVAR = mk('wood', '<span></span><button class="bt op">Opciones</button><button class="bt fin">Listo</button>'); BVAR.id = 'varias'; BVAR.hidden = true; BVAR.setAttribute('role', 'status'); document.body.append(BVAR); fijos(BVAR);
let habia = 0;
function varias(id){
  endEdit(); closeMenu(); if (HIL) hiloOff(); VARIAS = id !== false; habia = 0; $('#toast').hidden = true; document.body.classList.toggle('eligiendo', VARIAS); BVAR.hidden = !VARIAS;
  if (!VARIAS) return select([]); flechaFuera(); openDrawer(''); select(id ? juntas(id) : []);
}
/* el cartel cuenta lo elegido; al soltar lo último, o al tirarlo o guardarlo todo, se termina solo */
window.variasPinta = () => {
  if (!VARIAS) return; const n = selItems().length; if (habia && !n || ED){ VARIAS = false; habia = 0; document.body.classList.remove('eligiendo'); BVAR.hidden = true; return; }
  habia = n; BVAR.firstChild.textContent = n ? n === 1 ? tr('1 elegida') : tr`${n} elegidas` : tr('Tocá lo que quieras elegir'); BVAR.querySelector('.op').hidden = !n;
};
BVAR.querySelector('.op').onclick = () => { const o = selItems()[0], r = BVAR.getBoundingClientRect(); if (o) openMenu(o.id, r.left, r.top - 8); };
BVAR.querySelector('.fin').onclick = () => varias(false);

const FLE = mk('', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4 10L9 15M4.500 10H14.500A5 5 0 0 1 14.500 20H11"/></svg><span>Deshacer</span>', 'button'); FLE.id = 'desha'; FLE.hidden = true; FLE.title = TACTIL ? 'Deshacer' : 'Deshacer (Ctrl Z)'; document.body.append(FLE); fijos(FLE);
let fleT = 0; const flechaFuera = () => { clearTimeout(fleT); FLE.hidden = true; }, flechaUnRato = () => { clearTimeout(fleT); FLE.hidden = !UN.length; const va = () => { if ($('.velo')) fleT = setTimeout(va, 2500); else flechaFuera(); }; fleT = setTimeout(va, 5000); }, tapada = () => !!$('.velo') || getComputedStyle(FLE).display === 'none';
/* el deshacer es siempre este papelito, también al tirar algo a la papelera; el botón queda en el mensaje de abajo solo si al papelito lo tapa otra ventana, o si deshace de otra manera */
window.cambio = () => { if (window.ready && !VER) setTimeout(() => { const b = !$('#toast').hidden && [...$('#toast').querySelectorAll('.bt')].find(b => b.textContent === tr('Deshacer')); if (ED || DIB || b && say.f !== undo) return flechaFuera(); flechaUnRato(); if (b) tapada() ? flechaFuera() : b.remove(); }); };
/* con el dedo no se espera al clic: recién soltado algo en la papelera, el navegador a veces no lo manda */
let fleDedo = -1e4, fleAca = null; const deshace = () => { undo(); flechaUnRato(); };
FLE.addEventListener('pointerdown', e => fleAca = e.pointerId); FLE.addEventListener('pointerup', e => { const aca = fleAca === e.pointerId; fleAca = null; if (e.pointerType !== 'touch' || !aca) return; const r = FLE.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; fleDedo = performance.now(); deshace(); });
FLE.onclick = e => { if (e.pointerType === 'touch' || e.detail && performance.now() - fleDedo < 600) return; deshace(); };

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

/* perdido en el corcho: si no queda nada a la vista, aparece una brújula que apunta a lo más cercano y lleva hasta ahí. Apenas se ve algo, se va sola */
const RUMBO = mk('', '<i><svg viewBox="0 0 40 140" aria-hidden="true"><path d="M20 6L28 70H12Z" fill="#b3261c"/><path d="M20 6L28 70H20Z" fill="#8a160f"/><path d="M20 108L26 70H14Z" fill="#8b8172"/><path d="M20 108L26 70H20Z" fill="#6b6255"/><circle cx="20" cy="70" r="9" fill="#a67c3a" stroke="#5c421c" stroke-width="1.5"/><circle cx="18" cy="68" r="3" fill="#f0d9a0"/></svg></i><span>Volver a tus cosas</span>', 'button'); RUMBO.id = 'rumbo'; RUMBO.hidden = true; document.body.append(RUMBO); fijos(RUMBO); let rumT = 0, rumA = '';
/* la aguja gira por el camino corto, y recién aparecida se acomoda como una de verdad */
let agu = 0; function giraAguja(g){ const sale = RUMBO.dataset.q !== '1'; RUMBO.dataset.q = '1'; agu += ((g - agu) % 360 + 540) % 360 - 180; const i = RUMBO.querySelector('svg'); i.style.transform = `rotate(${agu}deg)`; if (sale && !matchMedia('(prefers-reduced-motion:reduce)').matches) i.animate([-70, 26, -11, 4, 0].map(d => ({transform:`rotate(${agu + d}deg)`})), {duration:1100, easing:'ease-out'}); }
function rumbo(){
  const [a, b] = toWorld(0, 0), [c, d] = toWorld(innerWidth, innerHeight - shelfH()), x = (a + c) / 2, y = (b + d) / 2; let m = 1/0, q = null; if (!ED && !DIB && !$('.velo')) for (const o of ITEMS){ const [w, h] = dim(o); if (o.x < c && o.x + w > a && o.y < d && o.y + h > b){ q = null; break; } const l = Math.hypot(Math.max(o.x - x, 0, x - o.x - w), Math.max(o.y - y, 0, y - o.y - h)); if (l < m){ m = l; q = o; } }
  RUMBO.hidden = !q; rumA = q?.id || ''; if (!q){ RUMBO.dataset.q = ''; return; } const [w, h] = dim(q), g = Math.atan2(q.y + h / 2 - y, q.x + w / 2 - x) * 180 / Math.PI; giraAguja(g + 90);
}
RUMBO.onclick = () => { if (S.has(rumA)) flyItem(rumA); };
{ const antes = window.onView; window.onView = () => { antes?.(); if (!RUMBO.hidden) return rumbo(); clearTimeout(rumT); rumT = setTimeout(rumbo, 350); }; }
