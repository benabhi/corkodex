/* El corcho de ejemplo, para quien abre la app por primera vez: se crea aparte, así el suyo sigue vacío, y se borra como cualquier otro.
   Se arma recién al abrirlo (`ej` en su ficha), con los textos en el idioma de ese momento; después es un corcho común. */
async function verEjemplo(){
  const id = LS('ejemplo'), ya = id && enLista().some(c => c.id === id); if (ya) return irA(id);
  try{ const n = await crear([{id:'p', k:'p', name:tr('Ejemplo: el faro'), ej:1, updated:now()}, ...misAdh()]); LS('ejemplo', n); await irA(n); }catch(e){ console.warn(e); say(tr('No pude crear el corcho: puede que no quede lugar en el disco')); }
}
async function llenarEjemplo(){
  let f = null; try{ const b = await (await fetch('img/ejemplo.webp')).blob(); f = await saveBlob(b); }catch(e){ console.warn('foto', e); }
  act(() => {
    const c = (id, size, x, y, title, text, p = {}) => newCard(x, y, size, {id, title:tr(title), text:tr(text), paper:'blanca', font:FONTS[0][0], ink:'negra', ...p}), nota = (id, x, y, text, color, p = {}) => put({id, k:'n', text:tr(text), color, x, y, z:++topZ, created:now(), ...p}), t = (a, b, color, p = {}) => put({id:uid('t'), k:'t', a, b, color, slack:.4, label:'', arrow:0, created:now(), ...p});
    put({id:'g1', k:'g', name:tr('Primer acto'), mat:'kraft', x:720, y:0, w:790, h:360, z:0, mk:[{k:'j', v:'sailboat', x:.93, y:.15, r:6}], created:now()});
    c('c1', 3, 0, 20, 'Quién cuida el faro', 'Elena llega a la isla para reemplazar a un farero que nadie vio irse. La cena está servida, la radio encendida y el libro de guardia tiene escrita la fecha de mañana.', {mk:[{k:'f', c:'roja', v:'', x:1, y:.3, r:0}], back:tr('Cada ficha tiene un dorso. Aquí va lo que no quieres a la vista.')});
    c('c2', 1, 760, 92, 'La llegada', 'La lancha la deja y se va sin apagar el motor.', {paper:'celeste', pc:'azul'}); c('c3', 1, 1150, 120, 'Libro de guardia', 'Última entrada: «Todo en orden. Llegó Elena».', {paper:'celeste', pc:'azul'});
    c('c4', 2, 690, 480, 'El hombre del sótano', 'Tomás. Conoce el faro mejor que nadie y le tiene más miedo a la lancha que a Elena.', {paper:'manila'});
    c('c5', 1, 335, 500, 'Pistas', 'Pasos cuando corre el agua. Un plato de más, limpio, en la cocina.', {clip:'k1', cz:0}); c('c6', 1, 335, 500, 'La radio', 'Alguien le cambia la frecuencia.', {paper:'coral', clip:'k1', cz:1}); c('c7', 1, 335, 500, 'Pasos', 'Nunca de noche.', {clip:'k1', cz:2});
    nota('n1', 1190, 500, '¿Y si Elena ya estuvo ahí de niña?', 'amarilla'); nota('n2', 512, 60, 'Este corcho es un ejemplo: mueve, abre y cambia lo que quieras. Para borrarlo, usa el menú de su nombre.', 'verde');
    if (f) put({id:'f1', k:'f', file:{id:f, type:'image/webp', name:'faro.webp', s:0}, txt:tr('El faro, última tarde'), pol:1, w:330, h:271, x:1590, y:20, z:++topZ, created:now()});
    nota('e1', 1480, 440, 'Fotos, cintas y apuntes', 'kraft', {mat:'sobre', mk:[], on:1, box:GEN, pc:'roja'}); c('e2', 1, 0, 0, 'La casa', 'Una sola lámpara, siempre en la ventana del norte.'); nota('e3', 0, 0, 'Preguntar por el sótano', 'coral'); alSobre(['e2', 'e3'], 'e1');
    t('c1', 'c4', 'roja'); t('c2', 'c3', 'azul'); t('c4', 'n1', 'verde', {label:tr('se conocen')});
    [['El sótano', 'Se entra por la despensa.', 'verde'], ['El muelle', 'Tres tablas flojas. Elena cuenta los pasos.', 'manila'], ['Final posible', 'La luz se apaga y nadie en el pueblo lo nota.', 'blanca']].forEach(([a, x, paper], i) => c('d' + i, 1, 0, 0, a, x, {paper, on:0, sto:i + 1}));
    const {ej, ...p} = proj(); put({...p, ej:0});
  });
  endEdit(); UN.length = 0; after(); setTimeout(() => { if (innerWidth > 700) return seeAll(); Object.assign(V, {s:.52, x:14, y:130}); view(true); }, 60); /* en el celular entero no se lee: arranca por el principio */
}
$('#vej').onpointerdown = $('#vej').ondblclick = e => e.stopPropagation(); /* si no, el corcho se queda con el gesto */ $('#vej').onclick = verEjemplo;
