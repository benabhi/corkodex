// Escribir y borrar en un solo equipo no puede hacer una hoja (ni una ficha) de más: node test/hojas.js
const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path'),GH=require('./github.js')(8143);let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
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
/* escribir de verdad en los dos a la vez sigue guardando los dos textos */
await txt(A,'Lista de la A');await txt(B,'Lista de la B');await ya(A);await ya(B);await ya(A);let l=JSON.parse(await ve(A)).sort();ok(l.join()==='Lista de la A,Lista de la B','dos personas a la vez: no se pierde nada '+l);
await b.close();s.kill();console.log(bad?bad+' MAL':'TODO OK');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
