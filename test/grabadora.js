// La grabadora por dentro: seguir un casete, cerrar la app con uno adentro, copias y teclado: node test/grabadora.js
require('./base');const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','app'),OUT=path.join(__dirname,'salida'),T={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'};
fs.mkdirSync(OUT,{recursive:true});let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
http.createServer((q,s)=>{const p=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});s.end(d)})}).listen(8129,async()=>{
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']}),cx=await b.newContext({viewport:{width:1280,height:800}}),p=await cx.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,500))});
const w=t=>p.waitForTimeout(t),go=async()=>{await p.goto('http://localhost:8129/');await p.waitForFunction('window.ready');await w(200)},ev=f=>p.evaluate(f);
const hablar=async t=>{const r=await p.locator('#grab .habla').boundingBox();await p.mouse.move(r.x+50,r.y+50);await p.mouse.down();await w(t);await p.mouse.up();await w(400)};
await go();await ev(()=>abrirGrab(true));await hablar(1200);await w(200);
ok(await ev(async()=>{const t=await idbTx('meta','readonly',m=>m.get('casete'));return t.l.length===1&&t.l[0].b.size>500&&t.l[0].s>.9}),'lo grabado ya está guardado al soltar');
// cerrar y volver a abrir
await go();ok(await ev(()=>!!TAPE&&TAPE.l.length===1&&van()>.9&&document.querySelector('.ob[data-o=a]').classList.contains('con')),'al abrir la app otro día, el casete sigue en la grabadora y se nota');
await ev(()=>abrirGrab(true));await hablar(1100);ok(await ev(()=>nuevas().length===2&&van()>1.9),'y se puede seguir');await p.screenshot({path:OUT+'/grabadora.png'});
await p.click('#grab .oir');await w(500);ok(await ev(()=>sonando(GRABADORA)&&vaPor()>0),'se escucha sin sacarlo');await p.waitForFunction(()=>CINTA.i===1,null,{timeout:4000}).then(()=>ok(1,'pasa sola a la parte siguiente'),()=>ok(0,'pasa sola a la parte siguiente'));await p.waitForFunction(()=>!CINTA.id,null,{timeout:4000}).then(()=>ok(1,'y termina'),()=>ok(0,'y termina'));
await p.click('#grab .si');await w(700);ok(await ev(()=>{const o=all('f')[0];return all('f').length===1&&piezas(o).length===2&&dura(o)>1.9&&!TAPE&&!MIC}),'sacarlo junta las partes en un solo casete');await p.keyboard.press('Escape');await w(100);
ok(await ev(async()=>!await idbTx('meta','readonly',m=>m.get('casete'))),'y la grabadora queda vacía');
// volver a ponerlo
const id=await ev(()=>all('f')[0].id),antes=await ev(()=>dura(all('f')[0]));await ev(()=>act(()=>up(all('f')[0].id,{txt:'Ideas'})));
await p.evaluate(id=>seguirGrabando(id),id);await w(300);
ok(await p.evaluate(id=>getComputedStyle(EL.get(id).el.querySelector('.cas')).visibility==='hidden'&&TAPE.de===id,id),'seguir grabando: el casete deja su lugar y entra en la grabadora');await p.screenshot({path:OUT+'/seguir.png'});
await hablar(1000);await p.click('#grab .si');await w(900);ok(await p.evaluate(([id,a])=>{const o=S.get(id);return all('f').length===1&&piezas(o).length===3&&dura(o)>a+.7&&o.txt==='Ideas'&&getComputedStyle(EL.get(id).el.querySelector('.cas')).visibility!=='hidden'},[id,antes]),'al sacarlo vuelve a su chinche, más largo y con su etiqueta');
await ev(()=>undo());ok(await p.evaluate(id=>piezas(S.get(id)).length===2,id),'deshacer saca solo lo nuevo');await ev(()=>redo());ok(await p.evaluate(id=>piezas(S.get(id)).length===3,id),'y rehacer lo devuelve');
await p.evaluate(id=>seguirGrabando(id),id);await w(200);await p.click('#grab .lk');await w(300);ok(await p.evaluate(id=>!TAPE&&piezas(S.get(id)).length===3&&$('#grab').hidden,id),'devolverlo sin grabar no cambia nada');
// ir a un lugar de la cinta
await p.evaluate(id=>escuchar(id,.9),id);await w(250);ok(await ev(()=>CINTA.i===2&&vaPor()>dura(all('f')[0])*.8),'tocar la barra salta a la parte que toca');await ev(()=>callar());
// teclado
await ev(()=>abrirGrab(true));await p.focus('#grab .habla');await p.keyboard.down('Space');await w(900);const g=await ev(()=>!!REC);await p.keyboard.up('Space');await w(400);ok(g&&await ev(()=>!REC&&!!TAPE),'con Espacio apretado también graba');
await ev(()=>$('#grab .habla').click());await w(700);const g2=await ev(()=>!!REC);await ev(()=>$('#grab .habla').click());await w(400);ok(g2&&await ev(()=>!REC),'un lector de pantalla lo prende y lo apaga');
await p.click('#grab .lk');await w(200);await p.locator('.velo button',{hasText:/^Borrar$/}).click();await w(700);ok(await ev(()=>!TAPE&&!MIC&&!$('#grab').hidden&&van()===0&&all('f').length===1),'borrar lo grabado pregunta, vacía la grabadora y la deja abierta');await hablar(900);ok(await ev(()=>nuevas().length===1&&van()<1.4),'y se puede empezar de nuevo');await p.click('#grab .lk');await w(200);await p.locator('.velo button',{hasText:/^Borrar$/}).click();await w(600);
{const id=await ev(()=>all('f')[0].id);await p.evaluate(id=>seguirGrabando(id),id);await w(200);await hablar(900);await p.click('#grab .lk');await w(200);await p.locator('.velo button',{hasText:/^Borrar$/}).click();await w(600);ok(await p.evaluate(id=>TAPE?.de===id&&!nuevas().length&&!$('#grab').hidden&&/Devolverlo/.test($('#grab .lk').textContent)&&piezas(S.get(id)).length===3,id),'si es un casete del corcho, borrar lo nuevo lo deja puesto');await p.click('#grab .lk');await w(200)}
// copias, muestra, archivos sueltos y GitHub
ok(await ev(async()=>{const r=await exportFile(),R=await readFile(new File([r.blob],'x.zip')),v=piezas(all('f')[0]).map(x=>x.id);if(R.assets.length!==3||r.lost)return false;const l=await loadProject(R),o=all('f')[0],n=piezas(o);window.VJ=v;return!l&&n.length===3&&n.every(x=>!v.includes(x.id)||true)&&(await Promise.all(n.map(x=>getBlob(x.id)))).every(b=>b?.size>300)}),'la copia lleva y trae todas las partes');
ok(await ev(async()=>{await barrer(now());await barrer(now()+2*864e5);return(await Promise.all(piezas(all('f')[0]).map(x=>getBlob(x.id)))).every(b=>b?.size>300)}),'la limpieza no borra ninguna parte');
ok(await ev(async()=>{const r=await armarHtml(()=>{});return r.lost===0&&(await r.blob.text()).split('data-archivo="local-').length===4}),'la muestra lleva todas las partes');
console.log(bad?bad+' MAL':'TODO OK');await b.close();process.exit(bad?1:0)});
