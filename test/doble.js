// Doble clic: centra y acerca, en la compu, la tablet y el celular: node test/doble.js
require('./base');const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','app'),OUT=path.join(__dirname,'salida'),T={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'};
fs.mkdirSync(OUT,{recursive:true});let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
http.createServer((q,s)=>{const p=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});s.end(d)})}).listen(8138,async()=>{
const b=await chromium.launch();
for(const [n,W,H,t] of [['compu',1280,800],['celular',412,839,1],['celular acostado',800,340,1],['tablet',820,1180,1],['tablet acostada',1180,820,1]]){
const cx=await b.newContext({viewport:{width:W,height:H},hasTouch:!!t,isMobile:!!t}),p=await cx.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,400))});const w=t=>p.waitForTimeout(t),m=s=>n+': '+s;
await p.goto('http://localhost:8138/');await p.waitForFunction('window.ready');
await p.evaluate(async()=>{const f=new Blob([new Uint8Array(900)],{type:'audio/wav'});window.CA=nuevoCasete({id:await saveBlob(f),type:'audio/wav',s:3,name:'Grabación 1 enero 10.00.weba'},1000,1000);act(()=>{newCard(1500,1000,2,{id:'fi',title:'Título',text:'unas palabras para leer'});put({id:'ca',k:'g',x:2200,y:900,w:300,h:180,z:1,mat:'kraft',name:'Caja',created:now()})});select([])});
const pon=(id,s)=>p.evaluate(([id,s])=>{endEdit();select([]);const o=S.get(id),[w,h]=dim(o);V.s=s;V.x=innerWidth*.42-(o.x+w/2)*s;V.y=innerHeight*.4-(o.y+h/2)*s;view(true);sync()},[id,s]),pt=(id,q)=>p.evaluate(([id,q])=>{let e=EL.get(id).el;if(q)e=e.querySelector(q);const r=e.getBoundingClientRect();return q?[r.x+r.width*.5,r.y+r.height*.5]:[r.x+r.width*.92,r.y+r.height*.6]},[id,q]);
const dos=async(x,y)=>{if(t){await p.touchscreen.tap(x,y);await w(90);await p.touchscreen.tap(x,y)}else await p.mouse.dblclick(x,y,{delay:20});await w(900)};
const est=id=>p.evaluate(id=>{const r=EL.get(id).el.getBoundingClientRect();return{s:V.s,x:Math.abs(r.x+r.width/2-innerWidth/2),y:r.top>-1&&r.bottom<=innerHeight-shelfH()+1,ed:ED?.id===id,sel:SEL.has(id),foco:document.activeElement===(ED?.inp||ED?.ta||null)||document.activeElement===ED?.ti,txt:ED?.ta?ED.ta.selectionEnd-ED.ta.selectionStart:0}},id);
const CA=await p.evaluate(()=>CA);
for(const s of [.3,.8]){await pon(CA,s);await dos(...await pt(CA));const e=await est(CA);ok(e.s>Math.min(1,s*1.2)&&e.x<12&&e.y&&!e.ed&&e.sel,m(`casete desde ${s}: queda al centro y cerca (${e.s.toFixed(2)})`));if(s===.8)await p.screenshot({path:`${OUT}/doble-${n.replace(' ','-')}.png`})}
await pon(CA,.8);{const q=await pt(CA,'.etq');t?await p.touchscreen.tap(...q):await p.mouse.click(...q);await w(900)}let e=await est(CA);ok(e.ed&&e.foco&&e.x<12&&e.y&&e.s>=.8,m('un clic en la etiqueta la edita y lo centra'));
await pon(CA,.8);await dos(...await pt(CA,'.etq'));e=await est(CA);ok(e.ed&&e.foco&&e.x<12,m('con doble clic en la etiqueta también, y se puede escribir'));await p.keyboard.type('Ideas');await p.keyboard.press('Enter');await w(80);{const x=await p.evaluate(()=>S.get(CA).txt);ok(x==='Ideas',m('y guarda lo escrito: '+x))};
await pon('fi',.75);await dos(...await pt('fi','.tx'));e=await est('fi');ok(e.ed&&e.x<12&&e.y&&!e.txt&&e.foco,m('doble clic en una ficha la centra, sin elegir una palabra'));await w(300);
if(!t){await p.mouse.dblclick(...await p.evaluate(()=>{const r=ED.ta.getBoundingClientRect();return[r.x+40,r.y+12]}));await w(500);ok((await est('fi')).txt>2,m('ya escribiendo, el doble clic elige la palabra'))}
for(const z of [.3,.45]){await pon(CA,z);ok(await p.evaluate(()=>getComputedStyle(EL.get(CA).el).boxShadow==='none'),m('de lejos el casete no dibuja una caja derecha detrás'))}await pon('ca',.8);await dos(...await pt('ca','.nom'));e=await est('ca');ok(e.ed&&e.foco&&e.x<12&&e.y,m('cartón: centra y edita el nombre'));
await p.keyboard.press('Escape');await cx.close()}
console.log(bad?bad+' MAL':'TODO OK');await b.close();process.exit(bad?1:0)});
