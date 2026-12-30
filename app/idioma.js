/* Los idiomas. El código está escrito en español y cada texto pasa por tr(): ese texto es la clave en idiomas/xx.js.
   tr('Texto') o tr`Con ${n} datos`, que se busca como «Con {0} datos». Lo que escribe la persona nunca pasa por acá.
   Todos los idiomas tienen su archivo, también el español (es.js): 'base' son los textos del código, sin traducir, y la usan las pruebas. */
'use strict';
const IDIOMAS = [['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano']];
window.DIC ||= {};
let IDI = (() => {
  let g = document.documentElement.dataset.idioma; /* un corcho guardado para mostrar trae solo el suyo */ if (!g) try{ g = JSON.parse(localStorage.getItem('corcho-idioma')); }catch(e){} if (g === 'base' || IDIOMAS.some(l => l[0] === g)) return g;
  for (const n of navigator.languages || [navigator.language]){ const c = String(n).slice(0, 2).toLowerCase(); if (IDIOMAS.some(l => l[0] === c)) return c; } return 'en'; /* el del equipo, si está; si no, inglés */
})();
function tr(s, ...v){ const k = typeof s === 'string' ? s : s.reduce((a, x, i) => a + `{${i - 1}}` + x), t = DIC[IDI]?.t[k] ?? k; return typeof s === 'string' ? t : t.replace(/\{(\d+)\}/g, (_, i) => v[i]); }
/* los adhesivos: nombre y palabras para buscarlos */
const trS = id => DIC[IDI]?.s?.[id];
/* el corcho sin nombre propio se llama distinto en cada idioma */
const nomC = n => !n || n === 'Mi corcho' ? tr('Mi corcho') : n;
/* lo que queda escrito en la página (index.html y los carteles fijos): recuerda el original para volver a traducirlo */
const FIJOS = [];
function fijos(raiz){
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); for (let n = raiz; n; n = w.nextNode()){
    if (n.nodeType === 3){ const t = n.data.trim(); if (/\p{L}{2}/u.test(t) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)) FIJOS.push([() => { n.data = tr(t); }]); }
    else for (const a of ['title', 'aria-label', 'placeholder']) if (n.hasAttribute?.(a)){ const t = n.getAttribute(a); FIJOS.push([() => n.setAttribute(a, tr(t))]); }
  }
  if (DIC[IDI]) FIJOS.forEach(f => f[0]());
}
fijos(document.body);
const traerIdioma = l => l === 'base' || DIC[l] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = `idiomas/${l}.js`; s.onload = ok; s.onerror = no; document.head.append(s); });
function vestir(){ document.documentElement.lang = IDI === 'base' ? 'es' : IDI; FIJOS.forEach(f => f[0]()); }
const IDIOMA = traerIdioma(IDI).then(vestir, () => { IDI = 'base'; });
/* se cambia en el momento, sin recargar: nada de lo hecho se pierde, tampoco lo que se puede deshacer */
async function idioma(l){
  if (l === IDI) return; try{ await traerIdioma(l); }catch(e){ return say(tr('No hay conexión a internet')); }
  endEdit(); if (DIB) dejarDibujo(); showMarks(false); $('#toast').hidden = true; IDI = l; LS('idioma', l); vestir();
  $('#obj').textContent = ''; shelf(); shelfKey = ''; const b = DR.b; if (b){ openDrawer(''); openDrawer(b); } for (const [, e] of EL) e.o = {}; FIT.clear(); repaint(); estado(); mapaFijo(MAPA.classList.contains('fijo'));
}
/* las banderas, dibujadas: los emojis de banderas no se ven en Windows */
const BANDERA = {
  en:'<path fill="#1f3f86" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8202f" stroke-width="1.600" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" stroke-width="6.500" d="M15 0v20M0 10h30"/><path stroke="#c8202f" stroke-width="3.800" d="M15 0v20M0 10h30"/>',
  es:'<path fill="#c1272d" d="M0 0h30v20H0z"/><path fill="#f6c51b" d="M0 5h30v10H0z"/><path fill="#a5441f" d="M7 7.500h4v3.500a2 2 0 0 1-4 0z"/>',
  pt:'<path fill="#1f8a45" d="M0 0h30v20H0z"/><path fill="#f7d11e" d="M15 2.500L27 10 15 17.500 3 10z"/><circle cx="15" cy="10" r="4.300" fill="#233f86"/><path d="M10.900 9.200q4.500-.8 8.200 2" stroke="#fff" stroke-width=".9" fill="none"/>',
  fr:'<path fill="#f4f1ea" d="M0 0h30v20H0z"/><path fill="#24479b" d="M0 0h10v20H0z"/><path fill="#d3303a" d="M20 0h10v20H20z"/>',
  de:'<path fill="#231f1c" d="M0 0h30v7H0z"/><path fill="#cc2229" d="M0 6.670h30v6.700H0z"/><path fill="#f3c21b" d="M0 13.330h30V20H0z"/>',
  it:'<path fill="#f4f1ea" d="M0 0h30v20H0z"/><path fill="#22874a" d="M0 0h10v20H0z"/><path fill="#cb2f3b" d="M20 0h10v20H20z"/>'
};
const filaIdiomas = () => ({t:tr('Idioma'), banderas:1, segs:IDIOMAS.map(([l, n]) => ({h:`<svg viewBox="0 0 30 20">${BANDERA[l]}</svg>`, tip:n, on:IDI === l, f:() => idioma(l)}))});
