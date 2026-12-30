// La APK en un teléfono (virtual o por cable, con adb): node test/android.js. Antes, android/armar.sh prueba
const {_android}=require('playwright'),{execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const OUT=path.join(__dirname,'salida'),PKG='ar.benabhi.corkodex',RAIZ=path.join(__dirname,'..');fs.mkdirSync(OUT,{recursive:true});
let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++},w=t=>new Promise(r=>setTimeout(r,t));
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:1e8,timeout:45000}),sh=(...a)=>adb('shell',...a),foto=n=>fs.writeFileSync(`${OUT}/android-${n}.png`,execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1e8,timeout:45000}));
const frente=()=>(sh('dumpsys','activity','activities').match(/(?:mResumedActivity|topResumedActivity|ResumedActivity)[^\n]*/)||[''])[0],espera=async(f,ms=15000)=>{for(const t=Date.now();Date.now()-t<ms;await w(300))try{if(await f())return true}catch{}return false};
const fin=()=>{try{fs.writeFileSync(OUT+'/android-logcat.txt',adb('logcat','-d'));for(const l of adb('logcat','-d').split('\n').filter(l=>/FATAL EXCEPTION|E AndroidRuntime|chromium.*(Uncaught|console)|START u0|Force finishing|has died|ANR in|Reason: |Load: |% \d+\/|Killing \d+:|W corkodex/.test(l)).slice(-60))console.log('log',l.slice(0,300))}catch{}console.log(bad?`${bad} MAL`:'TODO OK');process.exit(bad?1:0)};
setTimeout(()=>{bad++;console.log('ERR se colgó');try{foto('colgada');console.log(frente())}catch{}fin()},330000);
(async()=>{
let [d]=await _android.devices();console.log(d.model(),sh('getprop','ro.build.version.release').trim());d.setDefaultTimeout(20000);
/* en el teléfono de mentira los servicios de Google se caen solos y se llevan puesta la app que esté usando sus letras: se apagan antes de empezar */
for(const x of ['com.google.android.apps.maps','com.google.android.gm','com.google.android.youtube','com.google.android.gms'])try{console.log(sh('pm','disable-user','--user','0',x).trim())}catch(e){console.log('sigue prendido',x)}await w(3000);
try{sh('pm','uninstall',PKG)}catch{}adb('install','-r',`${RAIZ}/android/salida/Corkodex-prueba.apk`);adb('logcat','-c');
// tocar algo de Android (no de la app) por su texto o su id
/* a veces el teléfono de mentira no llega a decir qué hay en pantalla: se le pregunta de nuevo */
const mira=()=>{for(let i=0;;i++)try{sh('uiautomator','dump','/sdcard/u.xml');return true}catch(e){if(i>3)throw e;execFileSync('sleep',['2'])}};
const toca=async re=>{for(let i=0;i<12;i++){try{mira();const n=(sh('cat','/sdcard/u.xml').match(/<node [^>]*>/g)||[]).find(n=>re.test(n)),b=n&&/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n);if(b){sh('input','tap',(+b[1]+ +b[3])/2|0,(+b[2]+ +b[4])/2|0);return true}}catch{}await w(700)}console.log('--  no encontré',String(re));return false};
let p;let vez=0;const abrir=async(...a)=>{vez++;sh('am','start','-W','-n',`${PKG}/.MainActivity`,...a);if(p){await d.close().catch(()=>{});[d]=await _android.devices();d.setDefaultTimeout(20000)}p=await (await d.webView({pkg:PKG})).page();p.on('pageerror',e=>{bad++;console.log('ERR',e.stack)});const lista=()=>Promise.race([p.evaluate(()=>!!window.ready),w(4000)]);/* si se enganchó antes de que la página cargara, engancha de nuevo */if(!await espera(lista,20000)){if(vez>2)throw new Error('la app no terminó de abrir');console.log('--  vuelvo a engancharme');return abrir()}}; /* waitForFunction usa eval, y la app no lo deja */
sh('settings','put','global','hide_error_dialogs','1');await abrir();await w(1500);
// el teléfono virtual a veces arranca tan cargado que Android avisa que OTRA app no responde, y ese cartel se come los toques. Si la que no responde es Corkodex, está mal
for(let i=0;i<4;i++){mira();const c=/text="([^"]*(?:isn.t responding|isn&#39;t responding|keeps stopping)[^"]*)"/.exec(sh('cat','/sdcard/u.xml'));if(!c)break;console.log('--  cartel de Android:',c[1]);if(/corkodex/i.test(c[1]))ok(false,'Corkodex responde');await toca(/aerr_wait|aerr_close/);await w(2500)}
foto('abre');
const ev=(f,a)=>p.evaluate(f,a);
console.log(await ev(()=>navigator.userAgent),await ev(()=>[innerWidth,innerHeight,devicePixelRatio].join()));
ok(await ev(()=>location.origin==='https://appassets.androidplatform.net'&&isSecureContext&&!!G.idb),'abre desde adentro del teléfono y guarda ahí');
ok(await ev(()=>document.fonts.check('16px "Zilla Slab"')&&[...document.images].every(i=>!i.complete||i.naturalWidth)),'letras e imágenes en su lugar');
// tocar de verdad: del punto de la página al punto de la pantalla
const marco=await ev(()=>devicePixelRatio),punto=async s=>{const r=await p.locator(s).first().boundingBox(),v=/Rect\((\d+), (\d+) - /.exec(sh('dumpsys','activity','top').match(/WebView[^\n]*/)?.[0]||''),b=mira()&&sh('cat','/sdcard/u.xml').match(/class="android\.webkit\.WebView"[^>]*bounds="\[(\d+),(\d+)\]/)||[0,0,0];return [Math.round(+b[1]+(r.x+r.width/2)*marco),Math.round(+b[2]+(r.y+r.height/2)*marco)]};
// grabar: la primera vez Android pide permiso
await ev(()=>abrirGrab(true));await w(600);let [x,y]=await punto('#grab .habla');sh('input','swipe',x,y,x,y,'900');
ok(await espera(()=>/ermission/.test(frente()),8000),'la primera vez, Android pregunta por el micrófono');foto('permiso');
await toca(/permission_allow_foreground_only_button/);await espera(()=>frente().includes(PKG));await w(1200);
sh('input','swipe',x,y,x,y,'2500');await w(900);const s1=await ev(()=>TAPE?van():0);ok(s1>1.5,'manteniendo apretado graba: '+s1.toFixed(1)+' s');foto('graba');
sh('input','swipe',x,y,x,y,'1500');await w(900);const s2=await ev(()=>van());ok(s2>s1+.7,'y vuelve a apretar y sigue: '+s2.toFixed(1)+' s');
// cerrar la app de verdad y volver
sh('am','force-stop',PKG);await w(800);vez=0;await abrir('-a',PKG+'.GRABAR');await w(1200);ok(await ev(()=>!GRAB.hidden&&Math.abs(van()-0)>1.5),'con la app cerrada, el casete sigue adentro, y el atajo Grabar abre la grabadora');foto('sigue');
await ev(()=>{$('#grab .oir').click()});await w(1200);ok(await ev(()=>vaPor()>.2),'se escucha');await ev(()=>callar());
[x,y]=await punto('#grab .si');sh('input','tap',x,y);await w(1200);ok(await ev(()=>all('f').length===1&&!TAPE),'Sacar lo clava en el corcho');await w(1500);foto('casete');
// atrás
await ev(()=>{endEdit();select([])});await w(1500);
await ev(()=>openDrawer(GEN));await w(500);sh('input','keyevent','4');ok(await espera(()=>ev(()=>$('#caj').hidden),4000)&&frente().includes(PKG),'atrás cierra el fichero, no la app');
await ev(()=>select([]));sh('input','keyevent','4');ok(await espera(()=>!frente().includes(PKG),8000),'sin nada abierto, atrás la minimiza');
// escribir con el teclado del teléfono
sh('am','start','-W','-n',`${PKG}/.MainActivity`,'-a',PKG+'.FICHA');ok(await espera(()=>ev(()=>!!ED?.ta),6000),'el atajo Ficha nueva');await w(1200);
await w(1300);for(const l of ['h','o','l','a','%s','c','o','r','c','h','o']){sh('input','text',l);await w(120)}await w(800);foto('escribe');
ok(await espera(()=>ev(()=>/hola corcho/i.test(document.activeElement.value||'')),8000),'se escribe con el teclado');const t=await ev(()=>({v:document.activeElement.value,t:document.body.classList.contains('tecl'),h:innerHeight,r:ED?.ta?.closest('.it').getBoundingClientRect().toJSON()}));console.log(JSON.stringify(t));
if(t.t)ok(t.r.bottom<=t.h+2&&t.r.top>=0,'y la ficha queda entera arriba del teclado');else ok(t.h>700,'sin teclado a la vista, la repisa queda');
await ev(()=>{endEdit();select([])});sh('input','keyevent','111');await w(800);
// guardar una copia
await ev(()=>{window.copia=saveCopy()});ok(await espera(()=>/documentsui/.test(frente()),15000),'guardar una copia pregunta dónde');await w(1500);foto('guardar');
await toca(/text="save"/i);ok(await ev(()=>copia)===true,'y la guarda');
const zip=sh('ls','-l','/sdcard/Download/');console.log(zip.trim());ok(/\.zip/.test(zip),'el archivo está en Descargas');
// cámara y galería
await ev(()=>{endEdit();select([])});await w(1500);[x,y]=await punto('.gru[data-g=poner] .abre');sh('input','tap',x,y);await w(900);foto('bandeja');[x,y]=await punto('.ob[data-o=f]');sh('input','tap',x,y);await w(900);foto('menu');await toca(/Sacar una foto/);const cam=await espera(()=>/camera/i.test(frente()),10000);ok(cam,'Foto abre la cámara');await w(1500);foto('camara');console.log(frente());sh('am','start','-W','-n',`${PKG}/.MainActivity`);await w(1500);
// un video vertical, en pausa y movido: tiene que verse un cuadro del video y no el ▷ gigante de Android
{const b=fs.readFileSync(`${RAIZ}/test/muestras/alto.webm`).toString('base64');const id=await ev(async b=>{endEdit();const f=new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'alto.webm',{type:'video/webm'}),id=await nuevoVideo(f,...middle());view(true);await mirar(id);return id},b);await ev(()=>{CINE.v.loop=true});await espera(()=>ev(()=>CINE.v.currentTime>.3),12000);await ev(id=>{if(!CINE.v.paused)mirar(id)},id);await espera(()=>ev(()=>CINE.v.paused&&CINE.v.poster.startsWith('data:')),8000);const c=await ev(()=>({poster:CINE.v.poster.slice(0,15),w:CINE.v.videoWidth}));await ev(id=>{act(()=>up(id,{x:S.get(id).x+20}));EL.get(id).el.remove();EL.delete(id);sync()},id);await w(1500);foto('video');ok(c.poster==='data:image/jpeg'&&c.w>0&&await ev(()=>CINE.v?.isConnected&&CINE.v.paused),'un video en pausa sigue mostrando su cuadro al moverlo');await ev(id=>{cineFin();act(()=>wipe(id))},id)}
// girar no reinicia nada
[x,y]=await punto('.gru[data-g=poner] .abre');sh('input','tap',x,y);await w(900);[x,y]=await punto('.ob[data-o=v]');sh('input','tap',x,y);await w(900);await toca(/Filmar un video/);ok(await espera(()=>/camera/i.test(frente()),10000)&&/VIDEO_CAPTURE/.test(adb('logcat','-d')),'Filmar un video la abre para filmar');await w(1500);foto('filmar');sh('am','start','-W','-n',`${PKG}/.MainActivity`);await w(1500);
sh('settings','put','system','accelerometer_rotation','0');const m=await ev(()=>window.marca=Math.random());sh('settings','put','system','user_rotation','1');await w(2500);ok(await ev(()=>window.marca)===m&&await ev(()=>innerWidth>innerHeight),'girar el teléfono no reinicia la app');foto('girado');
/* el block en pantalla completa se para solo aunque el teléfono esté acostado, y al cerrarlo vuelve a girar */
await ev(()=>{endEdit();abrirBlock(true,false);BLOCK.querySelector('.agranda').click()});ok(await espera(()=>ev(()=>innerHeight>innerWidth&&BLOCK.classList.contains('grande')),8000),'la libreta en pantalla completa se pone vertical sola');await w(800);foto('libreta');await ev(()=>abrirBlock(false));await w(1500);console.log('--  pedido:',(sh('dumpsys','window','displays').match(/(mLastOrientation|mUserRotation|mRotation)=\S+/g)||[]).join(' '));
/* al cerrarla queda libre: el próximo giro del teléfono la gira */
sh('settings','put','system','user_rotation','0');await w(1200);sh('settings','put','system','user_rotation','1');ok(await espera(()=>ev(()=>innerWidth>innerHeight),8000),'al cerrarla, vuelve a girar con el teléfono');
sh('settings','put','system','user_rotation','0');await w(1500);
// la que se instala de verdad, firmada: que abra y no se caiga
const lista=`${RAIZ}/android/listo/Corkodex.apk`;if(fs.existsSync(lista)){sh('pm','uninstall',PKG);adb('install',lista);adb('logcat','-c');sh('am','start','-W','-n',`${PKG}/.MainActivity`);if(!await espera(()=>frente().includes(PKG),4000)){console.log('--  la abro otra vez',frente());sh('am','start','-W','-n',`${PKG}/.MainActivity`)}await w(7000);
if(!frente().includes(PKG)&&/Killing \d+:ar\.benabhi\.corkodex\S* \(adj \d+\): depends on provider com\.google\.android\.gms/.test(adb('logcat','-d'))){console.log('--  se cayeron los servicios de Google del teléfono virtual y Android cerró la app con ellos: la abro otra vez');sh('am','start','-W','-n',`${PKG}/.MainActivity`);await w(7000)}foto('firmada');ok(frente().includes(PKG)&&!/FATAL EXCEPTION|Uncaught/.test(adb('logcat','-d')),'la APK firmada abre')}
})().catch(e=>{bad++;console.log('ERR',e.stack);try{foto('error');console.log(frente())}catch{}}).finally(fin);
