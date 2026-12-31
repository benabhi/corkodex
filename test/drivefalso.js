/* Google Drive de mentira, en memoria: lo justo de la API que usa drive.js. Mismo manejo que github.js. */
const http = require('http');
module.exports = function (port) {
  const F = new Map(); let n = 0, reloj = Date.now() - 1000;
  const G = {repos: {}, F, down: false, delay: 0, log: [], race: null, status: 0, pierde: false, viejo: null, vence: 0, atraso: 0, lleno: false, id: p => p + (++n).toString(36).padStart(5, '0')};
  const mete = (meta, c = Buffer.alloc(0)) => { reloj = Math.max(reloj + 1, Date.now()); const f = {id: G.id('f'), parents: ['raiz'], ...meta, createdTime: new Date(reloj).toISOString(), c, trashed: false}; F.set(f.id, f); return f; };
  G.mete = mete;
  G.make = name => { const f = mete({name: name.split('/')[1], mimeType: 'application/vnd.google-apps.folder', appProperties: {t: 'corcho'}}); return G.repos[name] = {id: f.id, get head() { return G.cadena(f.id).at(-1)?.id; }}; };
  G.guardados = c => [...F.values()].filter(f => f.parents[0] === c && f.appProperties?.t === 'g' && !f.trashed);
  /* el orden que vale, hecho aparte de la app para poder compararlo */
  G.cadena = c => { const l = G.guardados(c), ids = new Set(l.map(f => f.id)), out = []; let p = null; for (;;) { const h = l.filter(f => p ? f.appProperties.p === p : !ids.has(f.appProperties.p)).sort((a, b) => a.createdTime < b.createdTime ? -1 : 1)[0]; if (!h) return out; out.push(h); p = h.id; } };
  G.files = r => { const h = G.cadena(r.id).at(-1), o = {}; if (!h) return o; const m = JSON.parse(h.c); for (const p in m.datos) o[p] = F.get(m.datos[p])?.c; for (const p in m.archivos) o['archivos/' + p] = F.get(m.archivos[p])?.c; return o; };
  const vista = f => ({id: f.id, name: f.name, createdTime: f.createdTime, appProperties: f.appProperties, trashed: f.trashed});
  const subidas = new Map();
  G.server = http.createServer((q, a) => {
    const d = []; q.on('data', x => d.push(x)); q.on('end', () => setTimeout(() => {
      const H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization, Content-Type, X-Upload-Content-Type', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'Location, Retry-After'};
      const out = (s, j, h = {}) => { a.writeHead(s, {...H, ...h}); a.end(j === undefined ? '' : Buffer.isBuffer(j) ? j : JSON.stringify(j)); }, mal = (s, reason) => out(s, {error: {message: reason, errors: [{reason}]}});
      if (q.method === 'OPTIONS') return out(204);
      if (G.down) return q.socket.destroy();
      const u = new URL(q.url, 'http://x'), P = u.searchParams, body = Buffer.concat(d); G.log.push(q.method + ' ' + u.pathname + (P.get('q') ? ' ' + P.get('q') : ''));
      if (G.status) return mal(G.status, G.status === 429 ? 'rateLimitExceeded' : 'x');
      if (q.headers.authorization !== 'Bearer buena' || G.vence > 0) { G.vence--; return mal(401, 'authError'); }
      const crear = (meta, c) => {
        if (G.lleno) return mal(403, 'storageQuotaExceeded');
        if (meta.parents && !F.has(meta.parents[0])) return mal(404, 'notFound');
        const g = meta.appProperties?.t === 'g'; if (g && G.race) { const f = G.race; G.race = null; f(); }
        const f = mete(meta, c); if (g && G.pierde) { G.pierde = false; G.down = true; setTimeout(() => G.down = false, 250); return q.socket.destroy(); } out(200, vista(f));
      };
      let x;
      if (u.pathname === '/upload/drive/v3/files') {
        if (P.get('uploadType') === 'resumable') { const id = G.id('s'); subidas.set(id, JSON.parse(body)); return out(200, {}, {Location: `http://localhost:${port}/sesion/${id}`}); }
        const s = /boundary=(.+)$/.exec(q.headers['content-type'])[1], t = body.toString('latin1'), ps = t.split('--' + s), uno = p => p.slice(p.indexOf('\r\n\r\n') + 4, -2); return crear(JSON.parse(Buffer.from(uno(ps[1]), 'latin1').toString()), Buffer.from(uno(ps[2]), 'latin1'));
      }
      if ((x = /^\/sesion\/(\w+)$/.exec(u.pathname))) return crear(subidas.get(x[1]), body);
      if (u.pathname === '/drive/v3/files') {
        if (q.method === 'POST') return crear(JSON.parse(body));
        const Q = P.get('q'), pa = /'([^']+)' in parents/.exec(Q)?.[1], t = /key='t' and value='(\w+)'/.exec(Q)?.[1], v = G.viejo; if (pa && !F.has(pa)) return mal(404, 'notFound'); let l = [...F.values()].filter(f => !f.trashed && (!pa || f.parents[0] === pa) && f.appProperties?.t === t);
        if (t === 'g' && v) { G.viejo = null; l = l.filter(f => f.createdTime <= F.get(v).createdTime); } if (t === 'g' && G.atraso) l = l.filter(f => Date.now() - Date.parse(f.createdTime) > G.atraso);
        return out(200, {files: l.map(vista)});
      }
      if ((x = /^\/drive\/v3\/files\/(\w+)$/.exec(u.pathname))) { const f = F.get(x[1]); if (!f) return mal(404, 'notFound'); if (q.method === 'DELETE') { F.delete(f.id); return out(204); } if (q.method === 'PATCH') { Object.assign(f, JSON.parse(body)); return out(200, vista(f)); } if (P.get('alt') !== 'media') return out(200, vista(f)); const v = f.c; return setTimeout(() => out(200, v), G.slow?.(v.toString()) ? 500 : 0); }
      mal(500, 'sin hacer ' + u.pathname);
    }, G.delay));
  }).listen(port);
  G.pagina = `window.DRIVE_API='http://localhost:${port}';window.enchufaPrueba=async n=>{const r=(${JSON.stringify(port)},await(await fetch('http://localhost:${port}/drive/v3/files?q='+encodeURIComponent("key='t' and value='corcho'"),{headers:{Authorization:'Bearer buena'}})).json()).files.find(f=>f.name===n.split('/')[1]);await nube.E.connect({en:'drive',carpeta:r.id,repo:r.name})};`;
  return G;
};
