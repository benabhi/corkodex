// Escribir y borrar en un solo equipo no puede hacer una hoja (ni una ficha) de más: node test/hojas.js
require('./base');const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path'),GH=require('./github.js')(8143);let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
(async()=>{const s=spawn('python3',['-m','http.server','8153','-d',path.join(__dirname,'../app')],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));const b=await chromium.launch(),REPO=GH.make('yo/datos');
const eq=async()=>{const p=await(await b.newContext()).newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});await p.addInitScript(()=>{window.NUBE_API='http://localhost:8143'});await p.goto('http://localhost:8153/');await p.waitForFunction('window.ready');await p.waitForTimeout(150);return p};
const A=await eq(),B=await eq(),ya=p=>p.evaluate(()=>flush().then(()=>nube.E.sync())),con=p=>p.evaluate(async()=>{const x=await nube.E.look('yo/datos','buena');await nube.E.connect(x.cfg)}),txt=(p,t)=>p.evaluate(t=>{const l=hojas();put({...(l[0]||{id:'h1',k:'h',ord:1,created:now()}),text:t});repaint()},t),ve=p=>p.evaluate(()=>JSON.stringify(hojas().map(o=>o.text)));
const son=async(t,m)=>{await ya(A);await ya(B);await ya(A);const[x,y]=[await ve(A),await ve(B)],e=JSON.stringify([t]);ok(x===e&&y===e,m+(x===e&&y===e?'':' '+x+' '+y))};
await txt(A,'Lista');await con(A);await con(B);await son('Lista','dos equipos con la misma hoja');
/* GitHub guardó, pero la respuesta no llegó (el teléfono se durmió o cambió de app); después se borra lo dictado */
await txt(A,'Lista hola esto es una prueba');GH.pierde=true;await ya(A);await A.waitForTimeout(400);await txt(A,'Lista');await son('Lista','subió sin enterarse y después borró');
await txt(A,'Lista y algo más dictado');GH.pierde=true;await ya(A);await A.waitForTimeout(400);await A.evaluate(()=>flush());await A.reload();await A.waitForFunction('window.ready');await A.waitForTimeout(1200);await txt(A,'Lista corta');await son('Lista corta','lo mismo, cerrando la app en el medio');
/* GitHub contesta con una versión de hace un momento, que ya se había pasado */
await txt(A,'Lista uno dos tres');await ya(A);let v=REPO.head;await txt(A,'Lista');await ya(A);GH.viejo=v;await ya(A);ok(await ve(A)==='["Lista"]','una respuesta atrasada no trae de vuelta lo borrado '+await ve(A));await son('Lista','y todo queda igual');
await txt(A,'Lista uno dos tres');await ya(A);v=REPO.head;await txt(A,'Lista');await ya(A);await txt(A,'Listado');GH.viejo=v;await son('Listado','atrasada mientras se escribe');
/* la misma persona, con el celular y la compu: uno escribe sin haber recibido todavía lo del otro. Todo queda en LA MISMA hoja */
const C=await eq();await con(C);
const tres=async(tiene,m,no=[])=>{for(const p of[A,B,C,A,B,C])await ya(p);const v=[await ve(A),await ve(B),await ve(C)],l=JSON.parse(v[0]),t=l[0]||'';ok(v[0]===v[1]&&v[1]===v[2]&&l.length===1&&tiene.every(x=>t.split(x).length===2)&&no.every(x=>!t.includes(x)),m+' '+(v[0]===v[1]&&v[1]===v[2]?v[0]:v.join(' / ')))};
await txt(A,'Prologo\n- uno');await tres(['Prologo','- uno'],'tres equipos, una hoja');
await txt(A,'Prologo\n- uno\n- de la compu');await txt(B,'Prologo\n- uno\n\nDel celular');await ya(A);await ya(B);await tres(['Prologo','- uno','- de la compu','Del celular'],'los dos agregaron al final');
await txt(A,'Prologo\n- uno');await tres(['Prologo','- uno'],'se borró lo agregado',['celular']);
await txt(A,'Titulo nuevo\nPrologo\n- uno');await txt(B,'Prologo\n- uno\n- dos');await ya(B);await ya(A);await tres(['Titulo nuevo','Prologo','- uno','- dos'],'uno arriba y otro abajo');
/* se escribe de a poco, con guardados en el medio, y los tres atrasados entre sí */
const mas=(p,re,x)=>p.evaluate(([re,x])=>{const o=hojas()[0];put({...o,text:o.text.replace(new RegExp(re),x)});repaint()},[re.source,x]);for(const x of['\nhola','\nhola que','\nhola que tal']){await mas(A,/\nhola[^\n]*|$/,x);await mas(B,/\nchau[^\n]*|$/,x.replace('hola','chau'));if(x.length>10)await mas(C,/$/,'\ntercero');await ya(A);await ya(B);await ya(C)}
await tres(['Prologo','hola que tal','chau que tal','tercero'],'escribiendo de a poco en los tres');
await txt(A,'corta');await tres(['corta'],'queda corta',['Prologo']);
/* dos equipos escriben su primera hoja antes de juntarse */
const D=await eq(),E=await eq(),conD=p=>p.evaluate(async()=>{const x=await nube.E.look('yo/otro','buena');await nube.E.connect(x.cfg)}),esc=(p,t)=>p.evaluate(t=>{abrirBlock(true);HOJA.value=t;HOJA.oninput()},t);GH.make('yo/otro');
await esc(D,'primera D');await esc(E,'primera E');await conD(D);await conD(E);await E.waitForTimeout(400);await ya(D);await ya(E);await ya(D);const de=[await ve(D),await ve(E)];ok(de[0]===de[1]&&JSON.parse(de[0]).length===1&&/primera D/.test(de[0])&&/primera E/.test(de[0]),'la primera hoja de cada equipo se junta '+de);
/* el cursor no salta cuando llega algo de arriba mientras se escribe */
await E.evaluate(()=>{HOJA.focus();HOJA.setSelectionRange(HOJA.value.length,HOJA.value.length)});await D.evaluate(()=>{const o=hojas()[0];put({...o,text:'arriba de todo\n'+o.text})});await ya(D);await ya(E);ok(await E.evaluate(()=>HOJA.value.startsWith('arriba')&&HOJA.selectionStart===HOJA.value.length),'el cursor sigue donde se escribía');
await b.close();s.kill();console.log(bad?bad+' MAL':'TODO OK');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
