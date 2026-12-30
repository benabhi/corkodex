/* Todo con el teclado: recorrer el corcho y el fichero, mover lo elegido y abrir su menú. También lo que dice un lector de pantalla. */
'use strict';
const VOZ = mk('voz'); VOZ.setAttribute('role', 'status'); document.body.append(VOZ);
const decir = t => { VOZ.textContent = ''; setTimeout(() => VOZ.textContent = t, 30); };
const enCorcho = () => { const e = document.activeElement; return !e || e === document.body || e === mesa; };
const contar = o => { const t = o.k === 'c' ? gist(o) || tr('sin escribir') : o.k === 'n' ? o.text : o.k === 'f' ? esAudio(o) ? rotulo(o) : esVideo(o) ? nombreV(o) : o.txt || o.file.name : o.name || ''; const n = THREADS.filter(t => t.a === o.id || t.b === o.id).length; return [queEs(o), t.trim().slice(0, 160), o.back && tr('tiene algo al dorso'), esSobre(o) && (l => l ? tr`${cosas(l)} adentro` : tr('vacío'))(dentroDe(o.id).length), n && (n === 1 ? tr('un hilo') : tr`${n} hilos`), o.mar?.length && (o.mar.length === 1 ? tr('un marcador') : tr`${o.mar.length} marcadores`), quieto(o) && !VER && tr('bloqueado')].filter(Boolean).join(', '); };
/* de izquierda a derecha y de arriba abajo, por renglones de media ficha */
const enOrden = () => [...ITEMS].sort((a, b) => Math.round(a.y / 150) - Math.round(b.y / 150) || a.x - b.x);
function mostrar(o){ select([o.id]); const [w, h] = dim(o), x = o.x * V.s + V.x, y = o.y * V.s + V.y; if (V.s < .4 || x < 8 || y < 70 || x + w * V.s > innerWidth - 8 || y + h * V.s > innerHeight - shelfH() - 8) flyItem(o.id, false); decir(contar(o)); }
function recorrer(d){
  const l = enOrden(); if (!l.length) return; const i = l.findIndex(o => SEL.has(o.id)); if (i >= 0) return mostrar(l[(i + d + l.length) % l.length]);
  const [cx, cy] = middle(), lejos = o => { const [w, h] = dim(o); return Math.hypot(o.x + w / 2 - cx, o.y + h / 2 - cy); }; mostrar(l.reduce((a, o) => lejos(o) < lejos(a) ? o : a));
}
/* varias pulsaciones seguidas son un solo paso para deshacer */
let empuje = {t:0, k:'', b:null};
function empujar(dx, dy){
  let l = selItems().filter(o => o.k !== 't'); if (l.some(quieto)) l = libres(l); if (!l.length) return; const ids = carry(l.map(o => o.id)), k = [...ids].join(), t = performance.now(), sigue = empuje.k === k && t - empuje.t < 900 && UN.at(-1) === empuje.b;
  if ([...ids].some(i => { const o = S.get(i); return deHilo(o) && anidado(o, o.x + dx, o.y + dy, o.w, o.h, ids); })) return say(tr('Un recuadro no puede ir adentro de otro'));
  const hil = THREADS.filter(t => conPin(t) && ids.has(t.a) && ids.has(t.b)); act(() => { for (const i of ids){ const o = S.get(i); up(i, {x:o.x + dx, y:o.y + dy}); } for (const t of hil) up(t.id, {px:t.px + dx, py:t.py + dy}); for (const i of ids){ const o = S.get(i); if (o.k === 'c' && o.line && !ids.has(o.line)) hook(i); } });
  if (sigue && UN.length > 1){ const b = UN.pop(), a = UN.at(-1); for (const [i, o] of b) if (!a.has(i)) a.set(i, o); } empuje = {t, k, b:UN.at(-1)};
}
function menuDeTeclado(){
  const id = [...SEL][0]; if (!id){ openMenu('', innerWidth / 2, innerHeight / 2); return; } const r = (EL.get(id)?.el || TH.get(id)?.g)?.getBoundingClientRect(); if (r) openMenu(id, Math.max(20, Math.min(innerWidth - 40, r.x + r.width / 2)), Math.max(70, Math.min(innerHeight - 120, r.y + r.height / 2)));
}
/* en el fichero abierto: las flechas ojean, Enter la saca */
function enFichero(e){
  const i = DR.list.findIndex(o => o.id === DR.up), n = DR.list.length, L = $('#caj .lista'), a = {ArrowDown:i < 0 ? n - 1 : Math.min(n - 1, i + 1), ArrowUp:i < 0 ? n - 1 : Math.max(0, i - 1), Home:0, End:n - 1}[e.key]; if (!n) return;
  if (a !== undefined){ e.preventDefault(); e.stopPropagation(); const o = DR.list[a], y = a * ROW; if (y < L.scrollTop + 60 || y > L.scrollTop + L.clientHeight - FRENTE) L.scrollTop = Math.max(0, y - L.clientHeight / 2); rows(); levantar(o.id); L.setAttribute('aria-activedescendant', 'fl-' + o.id); return; }
  const o = DR.list[i]; if (!o) return; const r = () => L.querySelector(`.fl[data-id="${CSS.escape(o.id)}"]`)?.getBoundingClientRect(), corta = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Enter'){ corta(); if (o.k === 'c' || esSobre(o)) takeOut(o.id, undefined, undefined, true, true); else if (!VER) nombrar(o.id); } else if (e.key === 'ContextMenu' || e.key === 'F10' && e.shiftKey){ corta(); const q = r(); if (q) drawerCardMenu(o.id, q.x + 60, q.y + 30); } else if (e.key === 'Delete' && !VER){ corta(); const s = DR.list[i + 1] || DR.list[i - 1]; trash([o.id]); if (s) levantar(s.id); }
}
document.addEventListener('keydown', e => {
  /* en una ventana, Tab da la vuelta adentro y no se va atrás */
  if (e.key === 'Tab' && LEC && e.target.closest?.('#block')) return; if (e.key === 'Tab'){ const v = [...document.querySelectorAll('.velo')].at(-1); if (v){ const l = [...v.querySelectorAll('button,input,textarea,a[href],[tabindex="0"]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length), i = l.indexOf(document.activeElement); if (l.length && (i < 0 || i === (e.shiftKey ? 0 : l.length - 1))){ e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } return; } }
  if ($('.velo') || $('.menu') || ED || DIB || HIL) return; if (e.target.closest?.('#caj .lista')) return enFichero(e); if (e.target.closest?.('textarea,input') || e.ctrlKey || e.metaKey || e.altKey) return;
  const corta = () => { e.preventDefault(); e.stopPropagation(); };
  if ((e.key === 'ContextMenu' || e.key === 'F10' && e.shiftKey) && (enCorcho() || SEL.size)){ corta(); return menuDeTeclado(); }
  if (!enCorcho()) return; if (e.key === 'Tab' && SEL.size){ corta(); return recorrer(e.shiftKey ? -1 : 1); } if (e.key === 'Enter' && !SEL.size && document.activeElement === mesa){ corta(); return recorrer(1); }
  if (e.key === 'Enter' && SEL.size === 1){ const o = S.get([...SEL][0]); if (o?.k === 'f' && !esAudio(o)){ corta(); return seeFile(o); } if (VER && o){ corta(); if (esSobre(o)) return abrirSobre(o.id); return o.k === 'f' ? escuchar(o.id) : o.back ? voltear(o.id) : flyItem(o.id); } }
  const d = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key]; if (!d) return; corta(); if (SEL.size && !VER){ const p = e.shiftKey ? 1 : 12; return empujar(d[0] * p, d[1] * p); } stopFly(); V.x -= d[0] * 90; V.y -= d[1] * 90; view();
}, true);
/* el marco dorado del corcho dice «el teclado está acá»: solo al llegar con Tab, y se va con la próxima tecla o el mouse */
let conTab = false; addEventListener('keydown', e => { conTab = e.key === 'Tab'; if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) mesa.classList.remove('portab'); }, true);
addEventListener('keyup', () => conTab = false, true); addEventListener('pointerdown', () => { conTab = false; mesa.classList.remove('portab'); }, true);
mesa.addEventListener('focus', () => mesa.classList.toggle('portab', conTab)); mesa.addEventListener('blur', () => mesa.classList.remove('portab'));
