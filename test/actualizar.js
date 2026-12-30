// Prueba en Windows una actualización completa: una firma ajena se rechaza y la buena se instala sin perder nada.
// Uso: node test/actualizar.js carpeta-con-los-instaladores version-nueva
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), [dir, V] = process.argv.slice(2), espera = t => new Promise(r => setTimeout(r, t));
let firma = 'mala.sig', bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'MAL ') + m); if (!c) bad++; };
http.createServer((q, s) => { if (q.url === '/windows.json') return s.end(JSON.stringify({version:V, notes:'- Una novedad', platforms:{'windows-x86_64':{signature:fs.readFileSync(path.join(dir, firma), 'utf8').trim(), url:'http://127.0.0.1:8099/instalador.exe'}}})); const f = fs.readFileSync(path.join(dir, 'instalador.exe')); s.writeHead(200, {'content-length':f.length}); s.end(f); }).listen(8099, '127.0.0.1');
const entrar = async n => { for (let i = 0; i < n; i++){ let b; try{ b = await chromium.connectOverCDP('http://127.0.0.1:9222', {timeout:4000}); const p = b.contexts().flatMap(c => c.pages())[0]; if (p && await p.evaluate(() => window.ready)){ await p.evaluate(() => window.idioma?.('base')); return p; } }catch(e){} await b?.close().catch(() => {}); await espera(1000); } throw new Error('la app no abrió'); };
const version = p => p.evaluate(() => __TAURI__.app.getVersion());
(async () => {
  let p = await entrar(40); console.log('versión', await version(p)); ok(await version(p) !== V, 'arranca en una versión vieja');
  await p.evaluate(() => { act(() => newCard(100, 100, 2, {id:'antes', title:'Escrita antes de actualizar'})); return buscarVersion(true); });
  ok(await p.locator('.velo .nueva li').count() === 1, 'avisa que hay una versión nueva'); await p.locator('.velo .si').click(); await p.waitForFunction(() => document.querySelector('.nueva .error').textContent, null, {timeout:60000});
  const m = await p.locator('.nueva .error').textContent(); ok(/firma/.test(m), 'rechaza una firma ajena: ' + m); ok(await version(p) !== V, 'no instaló nada');
  firma = 'buena.sig'; await p.locator('.velo .si').click(); let fin = null; for (let i = 0; i < 90 && fin !== V; i++){ await espera(1000); try{ fin = await version(await entrar(1)); }catch(e){} }
  ok(fin === V, 'se instaló y volvió a abrirse sola: ' + fin); p = await entrar(20); ok(await p.evaluate(() => S.get('antes')?.title === 'Escrita antes de actualizar'), 'la ficha sigue ahí');
  await p.screenshot({path:path.join(__dirname, 'salida', 'actualizada.png')}); console.log(bad ? bad + ' MAL' : 'TODO OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
