// Un solo fichero: los de antes pasan a separadores, sin perder nada ni cambiar el orden: node test/fichero.js
require('./base');const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path');
let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
(async()=>{const s=spawn('python3',['-m','http.server','8147','-d',path.join(__dirname,'../app')],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));const c=await chromium.launch(),p=await (await c.newContext({viewport:{width:1300,height:800}})).newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.stack)});
await p.goto('http://localhost:8147/');await p.waitForFunction('window.ready');
ok(await p.evaluate(()=>document.querySelectorAll('.fr').length===1&&all('b').length===1&&all('s').length===0),'uno nuevo trae un solo fichero, sin separadores de más');
// lo que dejó una versión vieja
await p.evaluate(async()=>{const C=(id,box,sto,p={})=>put({id,k:'c',title:id,text:'texto '+id,back:'',size:2,paper:'blanca',box,on:0,x:0,y:0,z:1,mk:[],sto,created:sto,...p});
put({id:'bv',k:'b',name:'Viajes',ord:1,created:10});put({id:'bl',k:'b',name:'Libros',ord:2,created:20});put({id:'be',k:'b',name:'Vacío',ord:3,created:30});
C('g1',GEN,5000);C('g2',GEN,9000);C('v2','bv',7000);C('v1','bv',6000);put({id:'sv',k:'s',name:'Norte',box:'bv',sto:6500,created:1});C('l1','bl',9900);C('co','bl',0,{on:1,x:50,y:50});C('ti','bl',100,{del:now()});await flush()});
const orden=()=>p.evaluate(()=>{openDrawer('');openDrawer(GEN);return DR.list.map(o=>o.k==='s'?'['+o.name+']':o.id).join(' ')}),espera='[Viajes] v1 [Norte] v2 [Libros] l1 [Vacío] [General] g1 g2';
await p.reload();await p.waitForFunction('window.ready');let o=await orden();ok(o===espera,'al abrir, cada fichero viejo es un separador con sus fichas en orden: '+o);
ok(await p.evaluate(()=>all('b').length===1&&S.get('co').on===1&&S.get('v1').text==='texto v1'&&!!S.get('ti').del&&document.querySelectorAll('.fr').length===1),'el corcho, los textos y la papelera quedan igual');
await p.waitForTimeout(500);const u=await p.evaluate(()=>JSON.stringify([...S.values()].sort((a,b)=>a.id<b.id?-1:1).map(o=>[o.id,o.updated,o.sto,o.box])));await p.reload();await p.waitForFunction('window.ready');ok(await p.evaluate(()=>JSON.stringify([...S.values()].sort((a,b)=>a.id<b.id?-1:1).map(o=>[o.id,o.updated,o.sto,o.box])))===u,'al abrir otra vez no cambia nada más');
// otro equipo con una versión vieja manda algo a un fichero que ya no está
await p.evaluate(()=>{const b=S.get('v1');put({...b,id:'v3',title:'v3',box:'bv',sto:99999});unFichero()});o=await orden();ok(/^\[Viajes\] v3 v1 /.test(o),'lo que llega tarde va atrás de su separador: '+o);
await p.evaluate(()=>{const b=S.get('v1');put({id:'bn',k:'b',name:'Nuevo',ord:9,created:40});put({...b,id:'n1',title:'n1',box:'bn',sto:5});unFichero()});o=await orden();ok(o.startsWith('[Nuevo] n1 [Viajes] ')&&(o.match(/General/g)||[]).length===1,'un fichero viejo que llega después también: '+o);
await p.evaluate(()=>{act(()=>newCard(0,0,2,{id:'z',title:'z'}));store_(['z']);store_(['co'])});o=await orden();ok(o.endsWith('g2 z co')&&await p.evaluate(()=>S.get('co').box===GEN),'lo que se guarda ahora queda adelante de todo');
// menú: un toque, sin elegir
await p.evaluate(()=>{openDrawer('');act(()=>newCard(0,0,2,{id:'m',title:'Menú',text:'x'}));V.s=1;V.x=300;V.y=200;view(true)});await p.waitForTimeout(300);await p.locator('.it[data-id=m]').click({button:'right'});await p.locator('.menu .o',{hasText:'Guardar en el fichero'}).click();ok(await p.evaluate(()=>S.get('m').on===0&&!document.querySelector('.menu')),'«Guardar en el fichero» es un solo toque');
await p.evaluate(()=>undo());ok(await p.evaluate(()=>S.get('m').on===1),'y se deshace');
await p.keyboard.press('g');await p.waitForTimeout(300);ok(await p.evaluate(()=>!$('#caj').hidden&&$('.frente b').textContent==='Fichero'),'la G lo abre');await p.locator('.fr').click({button:'right'});ok(await p.locator('.menu .o').count()===2,'su menú: cerrar y poner un separador');await p.keyboard.press('Escape');
await c.close();s.kill();console.log(bad?bad+' MAL':'TODO OK');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
