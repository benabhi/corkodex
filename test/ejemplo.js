// El corcho de ejemplo: se ofrece la primera vez, se crea aparte y es un corcho común: node test/ejemplo.js
require('./base');const {chromium,devices}=require('playwright'),{spawn}=require('child_process'),path=require('path');let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
(async()=>{const s=spawn('python3',['-m','http.server','8191','-d',path.join(__dirname,'../app')],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));const b=await chromium.launch();
await Promise.all([['compu',{viewport:{width:1280,height:760}}],['celular',devices['Pixel 7']],['tablet',devices['iPad (gen 7)']],['acostado',devices['Pixel 7 landscape']]].map(async([n,d])=>{const {defaultBrowserType,...o}=d,t=!!d.hasTouch,p=await(await b.newContext(o)).newPage(),w=v=>p.waitForTimeout(v),ev=(f,a)=>p.evaluate(f,a),m=x=>n+': '+x,err=[];p.on('pageerror',e=>err.push(e.message));
const listo=()=>p.waitForFunction(()=>window.ready&&!document.body.classList.contains('cambia'));
await p.goto('http://localhost:8191/index.html');await p.locator('#vej').waitFor();await w(400);
ok(await ev(()=>{const q=$('#hola').getBoundingClientRect(),v=$('#vej').getBoundingClientRect(),bar=$('#name')?.getBoundingClientRect();return q.top>=0&&q.bottom<=innerHeight&&v.height>=36&&document.elementFromPoint(v.x+v.width/2,v.y+v.height/2)?.id==='vej'}),m('el botón se ve entero y se puede tocar'));
const suyo=await ev(()=>enLista()[0].id);t?await p.tap('#vej'):await p.click('#vej');await p.waitForFunction(()=>!!S.get('c1'),null,{timeout:15000});await listo();await w(900);
const r=await ev(()=>({c:enLista().length,ej:proj().ej,un:UN.length,f:all('f').length,t:all('t').length,sob:[...S.values()].filter(o=>o.sob==='e1').length,fich:all('c').filter(o=>!o.on&&!o.sob).length,clip:all('c').filter(o=>o.clip).length,hola:getComputedStyle($('#hola')).display}));
ok(r.c===2&&!r.ej,m('es un corcho aparte'));ok(r.un===0,m('nada para deshacer'));ok(r.f===1&&r.t===3&&r.sob===2&&r.fich===3&&r.clip===3,m('trae de todo '+JSON.stringify(r)));
await p.screenshot({path:path.join(__dirname,'salida/ejemplo-'+n+'.png')});
const id=await ev(()=>LS('ejemplo'));await ev(()=>act(()=>up('c1',{title:'Cambiada'})));await w(900);await p.reload();await listo();await w(500);ok(await ev(()=>S.get('c1').title==='Cambiada'&&all('c').length===11),m('al volver a abrir no se arma de nuevo'));
await ev(i=>{irA(i)},suyo);await p.waitForFunction(()=>!S.get('c1'));await listo();await w(400);ok(await ev(()=>all('c').length===0&&$('#vej').hidden),m('el suyo sigue vacío y ya no lo ofrece'));
await ev(()=>{verEjemplo()});await p.waitForFunction(()=>!!S.get('c1'));await listo();ok(await ev(i=>enLista().length===2&&LS('ejemplo')===i&&S.get('c1').title==='Cambiada',id),m('pedirlo otra vez abre el mismo'));
ok(!err.length,m('sin errores '+err.join(' ')));}));
await b.close();s.kill();console.log(bad?bad+' MAL':'todo bien');process.exit(bad?1:0)})();
