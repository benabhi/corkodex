// Prueba la app ya instalada en Windows, conectándose a su ventana (WebView2) por el puerto 9222.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, 'salida');
(async () => {
  fs.mkdirSync(OUT, {recursive:true}); let b, ult; for (let i = 0; i < 40 && !b; i++){ try{ b = await chromium.connectOverCDP('http://127.0.0.1:9222'); }catch(e){ ult = e; await new Promise(r => setTimeout(r, 1000)); } }
  if (!b) throw new Error('la ventana no abrió: ' + ult?.message);
  /* la ventana puede tardar un poco más que el puerto */
  let p; for (let i = 0; i < 100 && !(p = b.contexts().flatMap(c => c.pages())[0]); i++) await new Promise(r => setTimeout(r, 200)); if (!p) throw new Error('el puerto abrió, pero sin ninguna página');
  const errs = [], lista = async () => { for (let i = 0; i < 150; i++){ if (await p.evaluate(() => window.ready).catch(() => 0)) return; await new Promise(r => setTimeout(r, 200)); } throw new Error('la app no terminó de abrir: ' + JSON.stringify({errs, paginas:b.contexts().flatMap(c => c.pages()).map(q => q.url()), estado:await p.evaluate(() => [document.readyState, typeof openStore, document.querySelectorAll('.fr').length, S.size, document.fonts.status]).catch(e => e.message)})); }; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.reload(); await lista();
  const ok = (c, m) => { console.log((c ? 'ok  ' : 'MAL ') + m); if (!c) errs.push(m); };
  await p.mouse.dblclick(400, 300); await p.waitForTimeout(300); await p.keyboard.type('Hola desde Windows'); await p.keyboard.press('Enter'); await p.keyboard.type('Una ficha escrita en la app instalada.'); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => all('c').some(c => c.title === 'Hola desde Windows')), 'escribir una ficha');
  await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; c.getContext('2d').fillRect(0, 0, 400, 300); await addFiles([new File([await new Promise(r => c.toBlob(r))], 'foto.png', {type:'image/png'})], 500, 100); });
  await p.waitForTimeout(800); ok(await p.evaluate(() => [...document.querySelectorAll('.foto img')].some(i => i.naturalWidth === 400)), 'poner una foto');
  await p.evaluate(() => flush()); await p.reload(); await lista(); ok(await p.evaluate(() => all('c').length === 1 && all('f').length === 1), 'sigue todo al volver a abrir');
  ok(await p.evaluate(() => document.fonts.check('16px "Special Elite"') && !!window.__TAURI__?.core), 'letras y puente con el sistema'); await p.waitForTimeout(600); await p.screenshot({path:path.join(OUT, 'windows.png')}); console.log('IMAGEN ' + (await p.screenshot({type:'jpeg', quality:45})).toString('base64'));
  await p.keyboard.press('F11'); await p.waitForTimeout(1200); ok(await p.evaluate(() => innerHeight >= screen.height), 'pantalla completa'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(1200); ok(await p.evaluate(() => innerHeight < screen.height), 'salir de pantalla completa');
  await p.evaluate(() => { for (const k of [...S.keys()]) wipe(k); seed(); return flush(); }); if (errs.length){ console.log(errs); process.exit(1); } console.log('TODO OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
