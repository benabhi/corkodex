// Prueba de punta a punta en un navegador: node test/corcho.js
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','app'),OUT=path.join(__dirname,'salida'),T={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'};
fs.mkdirSync(OUT,{recursive:true});let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'MAL ')+m);if(!c)bad++};
http.createServer((q,s)=>{const p=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});s.end(d)})}).listen(8123,async()=>{
const b=await chromium.launch(),cx=await b.newContext({viewport:{width:1440,height:860}}),p=await cx.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,500))});p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.type(),m.text()));
const w=t=>p.waitForTimeout(t),n=k=>p.evaluate(k=>all(k).length,k),go=async()=>{await p.goto('http://localhost:8123/');await p.waitForFunction('window.ready')};
const ctr=id=>p.evaluate(id=>{const r=EL.get(id).el.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,r.x,r.y,r.width,r.height]},id);
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+8,a[1]+8,{steps:2});await p.mouse.move(...b,{steps:8});await w(50);await p.mouse.up();await w(120)};
await go();
// crear, vacía se descarta
await p.mouse.dblclick(400,300);await w(100);await p.keyboard.press('Escape');ok(await n('c')===0,'ficha vacía se descarta');
await p.mouse.dblclick(300,250);await w(100);await p.keyboard.type('Uno');await p.keyboard.press('Enter');await p.keyboard.type('texto uno');await p.keyboard.press('Escape');await w(100);
await p.mouse.dblclick(900,250);await w(100);await p.keyboard.type('Dos');await p.keyboard.press('Escape');await w(400);ok(await n('c')===2,'dos fichas');
const [A,B]=await p.evaluate(()=>all('c').map(o=>o.id));
// editar con clic en el cursor
let c=await ctr(A);await p.mouse.click(c[2]+60,c[3]+50);await w(100);const caret=await p.evaluate(()=>ED&&[ED.ta.selectionStart,document.activeElement===ED.ta]);ok(caret&&caret[1]&&caret[0]>0&&caret[0]<=9,'clic pone el cursor '+caret);await p.keyboard.press('Escape');
// mover
await drag([c[0],c[1]],[c[0]+40,c[1]+30]);let d=await ctr(A);ok(Math.abs(d[0]-c[0]-40)<3,'mover ficha');
await p.keyboard.press('Control+z');await w(100);d=await ctr(A);ok(Math.abs(d[0]-c[0])<3,'deshacer mover');
// hilo por chinche
const pin=async id=>p.evaluate(id=>{const r=EL.get(id).el.querySelector('.pin').getBoundingClientRect();return[r.x+16,r.y+16]},id);
await drag(await pin(A),await pin(B));ok(await n('t')===1,'hilo');
await drag(await pin(B),[1200,600]);ok(await n('c')===3&&await n('t')===2&&await p.evaluate(()=>!!ED),'hilo al corcho crea ficha');await p.keyboard.type('Tres');await p.keyboard.press('Escape');await w(400);
// límite
await p.evaluate(()=>edit(all('c')[0].id));await w(100);await p.keyboard.press('Control+a');await p.evaluate(()=>{const t=ED.ta;t.value='palabra '.repeat(300);t.setSelectionRange(2400,2400);t.dispatchEvent(new Event('input'))});await w(100);
ok(await p.evaluate(()=>!!document.querySelector('#sigue')&&fit(ED.ta.value,2,'olivetti').ok),'límite y seguir');await p.screenshot({path:OUT+'/s2.png'});
await p.click('#sigue .bt:last-child');await w(500);console.log('  fichas tras seguir',await n('c'));ok(await p.evaluate(()=>all('c').every(o=>fit(o.text,o.size,o.font).ok)),'todas entran');ok(await p.evaluate(()=>all('c').map(o=>o.text).join(' ').split(/\s+/).filter(x=>x==='palabra').length)===300,'no se pierde texto');await p.keyboard.press('Escape');await w(100);
// repisa
await p.keyboard.press('0');await w(600);await drag([267,825],[700,700]);ok(await n('n')===1,'nota de repisa');await p.keyboard.type('una nota');await p.keyboard.press('Escape');
await drag([334,825],[250,650]);await p.keyboard.type('Acto');await p.keyboard.press('Escape');ok(await n('g')===1&&await p.evaluate(()=>all('g')[0].name==='Acto'),'cartón con nombre');
await p.evaluate(()=>undo());await w(50);await p.click('.ob[data-o=l]');await w(100);ok(await n('l')===1,'cordel');
// guardar arrastrando al fichero
const before=await p.evaluate(()=>onCork().length),X=await p.evaluate(()=>all('c').find(o=>o.title==='Tres').id);c=await ctr(X);const fr=await p.evaluate(()=>{const r=document.querySelector('.fr[data-b]').getBoundingClientRect();return[r.x+60,r.y+25]});await drag([c[0],c[1]],fr);ok(await p.evaluate(()=>onCork().length)===before-1,'guardar en fichero');
await p.keyboard.press('F11');await w(300);const s1=await p.evaluate(()=>getComputedStyle($('#rep')).opacity);await p.click('#salir');await w(300);ok(s1==='0'&&await p.evaluate(()=>getComputedStyle($('#rep')).opacity)==='1','pantalla completa: solo el corcho, y volver');await p.click('.fr[data-b]');await w(350);await p.screenshot({path:OUT+'/s3.png'});await p.hover(`.fl[data-id="${X}"]`);await w(300);ok(await p.evaluate(X=>{const e=document.querySelector(`.fl[data-id="${X}"]`);return e.getBoundingClientRect().top-e.querySelector('.hoja').getBoundingClientRect().top>90&&new Set([...document.querySelectorAll('.fl')].map(e=>e.offsetWidth+' '+e.offsetLeft)).size===1},X),'ojear: se levanta, todas del mismo ancho');await p.click(`.fl[data-id="${X}"]`);await w(200);await p.screenshot({path:OUT+'/s4.png'});
const f=await p.evaluate(X=>{const r=document.querySelector(`.fl[data-id="${X}"]`).getBoundingClientRect();return[r.x+80,r.y+90]},X);await drag(f,[420,520]);ok(await p.evaluate(X=>S.get(X).on===1,X),'sacar arrastrando');await p.keyboard.press('Escape');
// buscar
await p.keyboard.press('Control+f');await p.keyboard.type('trés');await w(150);await p.screenshot({path:OUT+'/s5.png'});ok(await p.evaluate(()=>HIT.length)>=1,'buscar sin acentos');await p.keyboard.press('Enter');await w(600);
// clip
await p.evaluate(()=>{const l=onCork().slice(0,3).map(o=>o.id);clipUp(l)});await w(100);ok(await p.evaluate(()=>CLIPS.size)===1,'clip');await p.evaluate(()=>seeAll());await w(500);await p.screenshot({path:OUT+'/s6.png'});
const t0=await p.evaluate(()=>[...CLIPS.values()][0][0].id);await p.evaluate(()=>clipNext([...CLIPS.keys()][0]));ok(await p.evaluate(()=>[...CLIPS.values()][0][0].id)!==t0,'pasar clip');await w(500);const F=()=>p.evaluate(()=>[...CLIPS.values()][0][0].id),f0=await F();await p.click('.clip');await w(600);const f1=await F();const bk=await p.evaluate(()=>{const id=[...CLIPS.values()][0][1].id,r=EL.get(id).el.getBoundingClientRect();for(let y=r.bottom;y>r.top;y-=2)for(let x=r.right;x>r.left;x-=2){if([[x,y],[x-1.5,y-1.5],[x+1,y+1]].every(q=>document.elementFromPoint(...q)?.closest('.it')===EL.get(id).el))return[id,x,y]}});await p.mouse.click(bk[1],bk[2]);await w(600);const f2=await F();for(let i=0;i<7;i++){await p.click('.clip');await w(60)}await w(900);ok(f1!==f0&&f2===bk[0]&&await p.evaluate(()=>!ED&&!document.querySelector('.pasa')&&![...EL.values()].some(e=>e.el.style.visibility)),'clip: tocar el clip o la ficha que asoma');await p.evaluate(()=>unclip([...CLIPS.keys()][0]));ok(await p.evaluate(()=>CLIPS.size)===0,'sacar clip');
// menú
await p.evaluate(()=>seeAll());await w(500);await p.mouse.click(60,500,{button:'right'});await w(80);await p.screenshot({path:OUT+'/s7.png'});await p.keyboard.press('Escape');c=await p.evaluate(()=>{for(const o of onCork()){const r=EL.get(o.id)?.el.getBoundingClientRect();if(r&&r.x>0&&r.y>70&&r.bottom<790)return[r.x+30,r.y+40]}});await p.mouse.click(...c,{button:'right'});await w(80);await p.screenshot({path:OUT+'/s8.png'});ok(await p.evaluate(()=>document.querySelectorAll('.menu .o,.menu .pal').length)<=8,'menú ≤ 8');await p.keyboard.press('Escape');
// marcas
await p.click('.ob[data-o=m]');await w(900);await p.screenshot({path:OUT+'/s9.png'});await p.keyboard.press('Escape');
// foto
const png=await p.screenshot({clip:{x:0,y:0,width:500,height:300}});await p.evaluate(async b=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));await addFiles([new File([u],'faro.png',{type:'image/png'})],-500,300)},png.toString('base64'));ok(await n('f')===1,'foto');
// foto: marco, recorte, cinta y chinches
await p.evaluate(()=>seeAll());await w(600);const P=await p.evaluate(()=>all('f')[0].id),NN=await p.evaluate(()=>all('n')[0].id);await p.evaluate(P=>flyItem(P,false),P);await w(600);
const fr2=()=>p.evaluate(P=>{const o=S.get(P),r=EL.get(P).el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,o}},P),opt=async t=>{await p.locator('.menu button',{hasText:t}).first().click();await w(120)};
let q=await fr2();await p.mouse.click(q.x+q.w/2,q.y+q.h-20);await w(80);await p.keyboard.type('Faro del fin');await p.keyboard.press('Enter');await w(80);ok((await fr2()).o.txt==='Faro del fin','escribir en el marco');
await p.mouse.click(q.x+q.w*.3,q.y+q.h*.3,{button:'right'});await w(80);await p.screenshot({path:OUT+'/f1.png'});ok(await p.locator('.menu button').count()<=20,'menú de foto');await opt('Clavar una chinche');q=await fr2();const pp=q.o.pins[0];ok(Math.abs(pp.x-.28)<.06&&Math.abs(pp.y-.35)<.08,'chinche en la foto '+[pp.x,pp.y]);
const pb=await p.evaluate(P=>{const r=EL.get(P).el.querySelector('.pin[data-p]').getBoundingClientRect(),a=anchor(S.get(P),S.get(P).pins[0].id);return[r.x+r.width/2,r.y+r.height/2,a[0]*V.s+V.x,a[1]*V.s+V.y]},P);ok(Math.hypot(pb[0]-pb[2],pb[1]-pb[3])<2,'el hilo llega justo a la chinche '+pb.map(Math.round));
await p.evaluate(([P,NN])=>tie(NN,P,'',S.get(P).pins[0].id),[P,NN]);await w(80);ok(await p.evaluate(([P,NN])=>!conCinta(S.get(NN))&&build(S.get(NN),0).querySelector('.pin')&&!ATADAS.has(P),[P,NN]),'la nota con hilo pasa a chinche');
await p.mouse.click(q.x+q.w*.7,q.y+q.h*.3,{button:'right'});await w(80);await opt('Pegar con cinta');ok(await p.evaluate(P=>!!EL.get(P).el.querySelector('.cinta'),P),'foto con cinta');
await p.mouse.click(q.x+q.w*.7,q.y+q.h*.3,{button:'right'});await w(80);await opt('Recortar');await w(200);const cq=await p.evaluate(()=>{const r=document.querySelector('.cuadro').getBoundingClientRect();return[r.right,r.bottom]});await p.mouse.move(cq[0]-5,cq[1]-5);await p.mouse.down();await p.mouse.move(cq[0]-150,cq[1]-60,{steps:4});await p.mouse.up();await p.screenshot({path:OUT+'/f2.png'});await p.click('.velo .si');await w(150);const q2=await fr2();ok(q2.o.crop&&q2.o.w<q.o.w,'recortar');
const im=await p.evaluate(P=>{const e=EL.get(P).el,i=e.querySelector('img').getBoundingClientRect();return[(S.get(P).w-18)/(S.get(P).h-51),S.get(P).crop.w*500/(S.get(P).crop.h*300)]},P);ok(Math.abs(im[0]/im[1]-1)<.03,'el recorte no deforma '+im);await p.screenshot({path:OUT+'/f3.png'});
await p.evaluate(P=>recortar(P),P);await w(200);await p.locator('.velo .bt',{hasText:'aparte'}).click();await w(150);ok(await n('f')===2,'recorte como foto aparte');
await p.evaluate(P=>flyItem(P,false),P);await w(600);const pq=await p.evaluate(P=>{const r=EL.get(P).el.querySelector('.pin[data-p]').getBoundingClientRect();return[r.x+16,r.y+16]},P);await p.mouse.click(...pq,{button:'right'});await w(80);await opt('Quitar');ok(await p.evaluate(P=>!S.get(P).pins.length&&!all('t').some(t=>t.bp),P),'quitar chinche corta su hilo');
await p.evaluate(()=>undo());await w(80);ok(await p.evaluate(P=>S.get(P).pins.length===1&&all('t').some(t=>t.bp),P),'deshacer la chinche');
// cartelito: se desliza, se clava, se le ata un hilo, y al cortarlo se va el hilo atado
await p.evaluate(()=>{for(const o of [...S.values()])if(o.k!=='p'&&o.k!=='b')wipe(o.id);UN.length=0;V.x=0;V.y=0;V.s=1;act(()=>{newCard(100,120,1,{id:'a',title:'A'});newCard(800,120,1,{id:'b',title:'B'});newCard(500,520,1,{id:'z',title:'Z'});put({id:'h',k:'t',a:'a',b:'b',color:'roja',slack:.5,label:'',arrow:1,created:now()});up('h',{label:'cartel'})});view(true)});await w(200);
const tg=()=>p.evaluate(()=>{const r=TH.get('h').tag.querySelector('span').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height-6]});let g0=await tg();await drag(g0,[g0[0]+150,g0[1]+4]);let g1=await tg();ok(Math.abs(g1[0]-g0[0]-150)<14&&await p.evaluate(()=>S.get('h').lp>.6&&!conPin(S.get('h'))),'cartelito se desliza sin chinche');
await p.evaluate(()=>tie('z','h'));ok(await n('t')===1,'sin chinche no se le ata');await p.mouse.click(...g1,{button:'right'});await w(80);await opt('Clavarlo');g1=await tg();await drag(g1,[g1[0]-60,g1[1]+90]);const g2=await tg();ok(Math.hypot(g2[0]-g1[0]+60,g2[1]-g1[1]-90)<3,'con chinche va adonde lo lleves');
const tp=await p.evaluate(()=>{const r=TH.get('h').tag.querySelector('.pin').getBoundingClientRect();return[r.x+16,r.y+16]});await drag(tp,await pin('z'));ok(await n('t')===2&&await p.evaluate(()=>THREADS.length===2),'hilo desde el cartelito');await p.evaluate(()=>trash(['h']));ok(await n('t')===0,'cortar corta los atados');await p.evaluate(()=>undo());await w(80);ok(await p.evaluate(()=>THREADS.length)===2,'deshacer el corte');
// bloquear
let z0=await ctr('z');await p.mouse.click(z0[0],z0[1],{button:'right'});await w(80);await opt('Bloquear');await drag([z0[2]+30,z0[3]+90],[z0[2]+130,z0[3]+120]);ok(await p.evaluate(()=>S.get('z').x===500&&S.get('z').fijo===1),'bloqueada no se mueve');await p.evaluate(()=>trash(['z']));ok(await p.evaluate(()=>!S.get('z').del),'bloqueada no se tira');await p.locator('.it .cand').click();await w(80);ok(await p.evaluate(()=>!S.get('z').fijo),'el candado desbloquea');
await p.evaluate(()=>trabar());z0=await ctr('a');const x0=await p.evaluate(()=>V.x);await drag([z0[2]+30,z0[3]+90],[z0[2]+80,z0[3]+90]);ok(await p.evaluate(x=>S.get('a').x===100&&V.x!==x,x0),'corcho bloqueado: arrastrar recorre');await p.evaluate(()=>{trabar();V.x=0;V.y=0;view(true)});
// cordel: se acomodan sin pisarse
await p.evaluate(()=>{act(()=>put({id:'q',k:'l',name:'',x:60,y:380,w:500,h:60,z:0,created:now()}));for(const i of ['a','b','z'])act(()=>{up(i,{x:150,y:400});hook(i)})});ok(await p.evaluate(()=>{const l=onCork().filter(o=>o.line==='q').sort((a,b)=>a.x-b.x);return l.length===3&&l.every((o,i)=>!i||o.x>=l[i-1].x+dim(l[i-1])[0]+20)&&S.get('q').w>500}),'cordel acomoda y se estira');
// submenú con hover
await p.keyboard.press('Escape');z0=await ctr('a');await p.mouse.click(z0[2]+30,z0[3]+80,{button:'right'});await w(80);await p.locator('.menu .o',{hasText:'Tamaño'}).hover();await w(250);ok(await p.locator('.menu').count()===2,'submenú al pasar el mouse');await p.locator('.menu .o',{hasText:'Grande'}).click();await w(100);ok(await p.evaluate(()=>S.get('a').size===3&&!document.querySelector('.menu')),'elegir en el submenú');
// minimapa
await p.evaluate(()=>{V.x=-3000;view(true)});await w(200);ok(await p.evaluate(()=>!$('#mini').hidden),'minimapa aparece');const mb=await p.locator('#mini').boundingBox();await p.mouse.click(mb.x+30,mb.y+60);await w(300);ok(await p.evaluate(()=>V.x>-1500),'minimapa lleva');await p.evaluate(()=>seeAll());await w(600);ok(await p.evaluate(()=>$('#mini').hidden),'minimapa se esconde si se ve todo');
// recarga
const cnt=await p.evaluate(()=>S.size);await w(500);await go();ok(await p.evaluate(()=>S.size)===cnt,'persiste al recargar');
// exportar/abrir
const rt=await p.evaluate(async()=>{const a=JSON.stringify([...S.values()].filter(o=>!o.del).map(o=>o.k+(o.title||o.text||o.name||'')).sort());const r=await exportFile();const R=await readFile(r.blob);await loadProject(R);after();const b=JSON.stringify([...S.values()].filter(o=>!o.del).map(o=>o.k+(o.title||o.text||o.name||'')).sort());return[a===b,r.lost,r.blob.size]});ok(rt[0]&&!rt[1],'copia y abrir '+rt);
for(const t of ['roble','noche']){await p.evaluate(t=>{act(()=>put({...proj(),tema:t}));seeAll()},t);await w(600);await p.screenshot({path:`${OUT}/t-${t}.png`})}
console.log(bad?bad+' MAL':'TODO OK');await b.close();process.exit(bad?1:0)});
