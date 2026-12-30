// Lo que la app hace distinto en Android, con un teléfono de mentira: node test/celu.js (la APK de verdad la prueba test/android.js)
require('./base');const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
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
// el corcho no se desliza al hacer zoom
/* pintado entero: ningún punto transparente */
await ev(()=>{window.lleno=()=>{const d=LZ.getImageData(0,0,fondo.width,fondo.height).data;if(fondo.width<innerWidth||fondo.height<innerHeight)return false;for(let i=3;i<d.length;i+=4)if(d[i]!==255)return false;return true}});
const z=await ev(async()=>{const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),F=(x,y)=>{const t=400;return [((x-CO.x)/CO.u%t+t)%t,((y-CO.y)/CO.u%t+t)%t]},cerca=(a,b)=>a.every((v,i)=>{const d=Math.abs(v-b[i]);return Math.min(d,400-d)<.6}),R={},v={...V};
Object.assign(V,{x:-3333,y:2222,s:1});view(true);await fr();const w=toWorld(90,300),q=F(90,300),aca=()=>F(w[0]*V.s+V.x,w[1]*V.s+V.y);for(let i=0;i<8;i++){zoomAt(150,500,1.07);await fr()}R.acerca=cerca(q,aca());for(let i=0;i<14;i++){V.x+=5;V.y-=3;zoomAt(200,400,.93);await fr()}R.aleja=cerca(q,aca());
V.s=.45;view(true);const f0=F(222,333);for(let i=0;i<10;i++){zoomAt(222,333,.95);await fr()}R.lejos=cerca(f0,F(222,333));R.cubre=[[0,0,.1],[-9999.5,777,.5],[1234,-5,2],[399.9,400,.7]].every(([x,y,s])=>{Object.assign(V,{x,y,s});view(true);return lleno()});Object.assign(V,v);view(true);return R});
ok(z.acerca&&z.aleja,'al acercar y alejar, el corcho va pegado a las cosas');ok(z.lejos,'de muy lejos queda quieto bajo los dedos');ok(z.cubre,'y siempre cubre la pantalla');
// el corcho se pinta entero en cada cuadro, pegado a las cosas, y vuelve si el teléfono descarta el lienzo
ok(await ev(async()=>{const v={...V};let bien=true;for(let i=0;i<40;i++){zoomAt(Math.random()*innerWidth,Math.random()*innerHeight,.8+Math.random()*.45);V.x+=Math.random()*3000-1500;V.y+=Math.random()*3000-1500;corcho();bien&&=lleno()}
const muestra=()=>[...LZ.getImageData(60,60,40,40).data].join();V.s=1;V.x=-137;V.y=-211;view(true);const a=muestra();V.x-=400;V.y+=800;view(true);bien&&=muestra()===a;fondo.width=fondo.width;document.dispatchEvent(new Event('visibilitychange'));bien&&=lleno()&&muestra()===a;Object.assign(V,v);view(true);return bien}),'el corcho se pinta entero en cada cuadro');
ok(await ev(async()=>{const d=new Uint8Array(2e6).map((_,i)=>i*7),r=await saveAs(new Blob([d]),'corcho.zip'),v=CELU.l.map(t=>atob(t)).join('');return r===true&&v.length===2e6&&[0,786431,786432,1999999].every(i=>v.charCodeAt(i)===d[i])&&CELU.n==='corcho.zip'&&CELU.t==='application/zip'}),'guardar una copia llega entera, en pedazos');
await ev(()=>buscarVersion(true));await w(200);ok(await ev(()=>/9\.9\.9/.test($('.velo').textContent)&&/navegador/.test($('.velo').textContent)),'avisa que hay una versión nueva');await p.screenshot({path:OUT+'/version-android.png'});
await p.locator('.velo .bt.si').tap();await w(500);ok(/Corkodex\.apk$/.test(bajo),'y la baja con el navegador');
await ev(()=>{NUEVA=null});salida={...salida,assets:[]};await ev(()=>buscarVersion(true));await w(150);ok(await ev(()=>!NUEVA),'si todavía no tiene APK, no la ofrece');
await ev(()=>acercaDe());ok(await ev(()=>/Para Android/.test($('.velo').textContent)),'Acerca de dice Para Android');
console.log(bad?`${bad} MAL`:'TODO OK');await b.close();srv.close();process.exit(bad?1:0)});
