// Lo que la app hace distinto en Android, con un teléfono de mentira: node test/celu.js (la APK de verdad la prueba test/android.js)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','app'),OUT=path.join(__dirname,'salida'),T={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'};
fs.mkdirSync(OUT,{recursive:true});let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});s.end(d)})}).listen(8131,async()=>{
const b=await chromium.launch(),{defaultBrowserType,...dv}=devices['Pixel 7'],cx=await b.newContext(dv),p=await cx.newPage(),w=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a);p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,500))});
let salida={tag_name:'v9.9.9',body:'- **Algo** nuevo',assets:[{name:'Corkodex.apk',browser_download_url:'https://github.com/benabhi/corkodex/releases/download/v9.9.9/Corkodex.apk'}]};
await cx.route('https://api.github.com/**',r=>r.fulfill({json:salida}));let bajo='';await cx.route('https://github.com/**',r=>{bajo=r.request().url();r.fulfill({status:204})});
await p.addInitScript(()=>{const c=window.CELU={l:[],a:'grabar',prende:[],accion(){const a=c.a;c.a='';return a},prendida(x){c.prende.push(x)},abre(){c.l=[];return true},suma(t){c.l.push(t);return true},cierra(n,t){c.n=n;c.t=t;setTimeout(()=>celuGuardado(true),50)}}});
await p.goto('http://localhost:8131/');await p.waitForFunction('window.ready');await w(400);
ok(await ev(()=>!GRAB.hidden),'el atajo Grabar abre la grabadora');
ok(await ev(()=>celuAtras()&&GRAB.hidden&&!celuAtras()),'atrás cierra la grabadora, y después minimiza');
await ev(()=>{CELU.a='ficha';celuAccion()});await w(700);ok(await ev(()=>!!ED?.ta),'el atajo Ficha nueva deja escribiendo');
await ev(()=>{$('.ficha textarea,textarea').value='hola';ED.ta.dispatchEvent(new Event('input',{bubbles:true}))});
await p.setViewportSize({width:412,height:440});await ev(()=>celuTeclado(true));await w(700);
ok(await ev(()=>{const r=ED.ta.closest('.it').getBoundingClientRect();return getComputedStyle($('#rep')).display==='none'&&r.top>=0&&r.bottom<=innerHeight+2&&r.left>=0&&r.right<=innerWidth}),'con el teclado abierto, la repisa se guarda y la ficha entra entera');await p.screenshot({path:OUT+'/teclado-android.png'});
await p.setViewportSize({width:412,height:839});await ev(()=>celuTeclado(false));await w(200);ok(await ev(()=>$('#rep').offsetHeight>100),'al cerrarlo vuelve la repisa');
ok(await ev(()=>{const s=all('c').length;return celuAtras()&&!ED&&s===1}),'atrás termina de escribir');await ev(()=>{for(let i=0;i<9&&celuAtras();i++);});
for(const [n,f,q] of [['un fichero',()=>openDrawer(GEN),()=>$('#caj').hidden],['las marcas',()=>showMarks(true),()=>$('#marcas').hidden],['una ventana',()=>acercaDe(),()=>!$('.velo')],['el block',()=>abrirBlock(true),()=>BLOCK.hidden],['una bandeja',()=>document.querySelector('.gru .abre').click(),()=>!document.querySelector('.gru.ab')]]){await ev(f);await w(350);const antes=await ev(q),r=await ev(()=>celuAtras());await w(350);ok(!antes&&r&&await ev(q)&&!await ev(()=>celuAtras()),'atrás cierra '+n)}
ok(await ev(async()=>{const d=new Uint8Array(2e6).map((_,i)=>i*7),r=await saveAs(new Blob([d]),'corcho.zip'),v=CELU.l.map(t=>atob(t)).join('');return r===true&&v.length===2e6&&[0,786431,786432,1999999].every(i=>v.charCodeAt(i)===d[i])&&CELU.n==='corcho.zip'&&CELU.t==='application/zip'}),'guardar una copia llega entera, en pedazos');
await ev(()=>buscarVersion(true));await w(200);ok(await ev(()=>/9\.9\.9/.test($('.velo').textContent)&&/navegador/.test($('.velo').textContent)),'avisa que hay una versión nueva');await p.screenshot({path:OUT+'/version-android.png'});
await p.locator('.velo .bt.si').tap();await w(500);ok(/Corkodex\.apk$/.test(bajo),'y la baja con el navegador');
await ev(()=>{NUEVA=null});salida={...salida,assets:[]};await ev(()=>buscarVersion(true));await w(150);ok(await ev(()=>!NUEVA),'si todavía no tiene APK, no la ofrece');
await ev(()=>acercaDe());ok(await ev(()=>/Para Android/.test($('.velo').textContent)),'Acerca de dice Para Android');
console.log(bad?`${bad} MAL`:'TODO OK');await b.close();srv.close();process.exit(bad?1:0)});
