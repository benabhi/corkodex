/* La cuenta de Google, para guardar en Drive. La contraseña se escribe siempre en la página de Google, nunca acá.
   Permiso: solo los archivos que crea la app (drive.file). La sesión queda en este equipo y no va en las copias.
   Se abre el navegador, que devuelve un código de un solo uso (PKCE), y ese código se cambia por la sesión. */
const CUENTA = window.CUENTA = (() => {
  const APP = '.apps.googleusercontent.com', CELU_ID = '1022821747994-m8f76ok03lsi2n87fh4hjun40f10ro9l', PC_ID = '1022821747994-e2gr04fg5p0slsuntjbvp96ce90nk9t0';
  const PERMISO = 'https://www.googleapis.com/auth/drive.file', T = window.__TAURI__?.core, celu = !!window.CELU, prueba = !!window.DRIVE_API, ID = (celu ? CELU_ID : PC_ID) + APP;
  const mal = (status, m) => Object.assign(new Error(m), {status}), afuera = () => mal(401, tr('Google pide que vuelvas a iniciar sesión.')), lee = () => LS('google') || null, deja = o => { LS('google', o); return o; };
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), azar = () => b64(crypto.getRandomValues(new Uint8Array(32)));
  let suelta = null, viene = null; /* cómo cortar el inicio de sesión que quedó a medias; y la llave que ya se está pidiendo */
  const cortar = () => { suelta?.(mal(-3, tr('No se terminó de iniciar sesión.'))); suelta = null; };
  const direccion = (vuelve, mas) => 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({client_id:ID, redirect_uri:vuelve, scope:PERMISO, ...(lee()?.correo && {login_hint:lee().correo}), hl:IDI === 'base' ? 'es' : IDI, ...mas});
  async function cambiar(d){
    let r; if (T){ const s = await T.invoke('google_secreto'); if (s) d.client_secret = s; }
    try{ r = await fetch('https://oauth2.googleapis.com/token', {method:'POST', signal:AbortSignal.timeout?.(20000), body:new URLSearchParams({client_id:ID, ...d})}); }catch(e){ throw mal(0, tr('sin conexión')); }
    const j = await r.json().catch(() => ({})); if (r.ok) return j; throw j.error === 'invalid_grant' ? afuera() : mal(r.status >= 500 ? r.status : -3, tr`Google no dejó iniciar sesión (${j.error || r.status}).`);
  }
  const anota = j => deja({...lee(), a:j.access_token, v:Date.now() + ((+j.expires_in || 3600) - 120) * 1000, ...(j.refresh_token && {r:j.refresh_token})});
  const espera = f => new Promise((ok, no) => { cortar(); suelta = no; f(ok, no); }).finally(() => suelta = null);
  const revisa = (p, estado) => { if (p.get('state') !== estado) throw mal(-3, tr('No se terminó de iniciar sesión.')); if (p.get('error')) throw p.get('error') === 'access_denied' ? mal(-3, tr('No diste el permiso, así que no se conectó nada.')) : mal(-3, tr`Google no dejó iniciar sesión (${p.get('error')}).`); return p; };
  /* lo que queda en el navegador al terminar: una ficha pinchada en el corcho. Va entera, porque esa página se ve fuera de la app */
  const trae = async u => { const b = await (await fetch(u)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); };
  async function paginas(){
    const chico = async () => { const m = new Image(), c = document.createElement('canvas'); m.src = 'img/icono.png'; await m.decode(); c.width = c.height = 96; c.getContext('2d').drawImage(m, 0, 0, 96, 96); return c.toDataURL(); };
    const [c, l, i] = await Promise.all([trae('img/corcho-oscuro.webp'), trae('fonts/special-elite-latin-400-normal.woff2'), chico()].map(p => p.catch(() => '')));
    return [[tr('Sesión iniciada'), tr('Conectado')], [tr('No se inició la sesión'), '']].map(([t, sello]) => `<!doctype html><html lang="${document.documentElement.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Corkodex</title><link rel="icon" href="${i}"><style>@font-face{font-family:SE;src:url(${l})}body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(#0000 40%,#0009),url(${c}) 0 0/520px #2b1a0e}main{position:relative;width:min(500px,88vw);min-height:300px;box-sizing:border-box;background:linear-gradient(#0000 62px,#c8453a 62px 63.5px,#0000 63.5px),repeating-linear-gradient(#0000 0 35px,#4a7ac04d 35px 36px) 0 64px,#fbf8ee;border-radius:3px;box-shadow:0 14px 26px #000b,0 2px 4px #0008;rotate:-1.1deg;padding:22px 26px 92px;color:#2a241c;font:21px/36px SE,"Courier New",monospace}main::before{content:"";position:absolute;left:50%;top:-10px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9b8e,#d3281f 45%,#7d0f0a);box-shadow:3px 8px 5px #0009}h1{margin:0 0 9px;font:700 24px/36px SE,monospace;white-space:nowrap}p{margin:0}b{position:absolute;right:26px;bottom:26px;border:4px solid;border-radius:7px;padding:7px 15px 3px;color:#2f7a26;opacity:.82;rotate:-8deg;font:700 22px/28px SE,monospace;letter-spacing:2px;text-transform:uppercase}span{position:absolute;left:26px;bottom:24px;display:flex;align-items:center;gap:10px;font-size:18px}img{width:42px;border-radius:9px}@media(max-width:560px){main{font-size:19px}h1{font-size:21px}b{right:16px;font-size:16px;border-width:3px;padding:3px 9px 0}span{left:18px;font-size:16px}}</style><main><h1>${esc(t)}</h1><p>${esc(tr('Ya podés volver a Corkodex y cerrar esta página.'))}</p><span><img src="${i}" alt="">Corkodex</span>${sello && `<b>${esc(sello)}</b>`}</main></html>`);
  }
  async function conCodigo(elegir){
    const clave = azar(), estado = azar(), reto = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave))), mas = {response_type:'code', code_challenge:reto, code_challenge_method:'S256', state:estado, access_type:'offline', prompt:elegir ? 'select_account consent' : 'consent'}, [listo, fallo] = celu ? [] : await paginas();
    const VUELVE = 'com.googleusercontent.apps.' + CELU_ID + ':/entrar', {vuelta, desde} = await espera((ok, no) => {
      if (celu){ window.celuVolvio = u => ok({vuelta:u, desde:VUELVE}); location.href = direccion(VUELVE, mas); return; }
      T.invoke('google_entrar', {url:direccion('VUELVE', mas), listo, fallo}).then(ok, e => no(mal(-3, tr('No se terminó de iniciar sesión.'))));
    });
    const p = revisa(new URL(vuelta).searchParams, estado); return anota(await cambiar({grant_type:'authorization_code', code:p.get('code') || '', code_verifier:clave, redirect_uri:desde}));
  }
  async function entrar(elegir){
    if (prueba) return deja({a:'buena', v:Date.now() + 9e9, r:'x', correo:'ana@ejemplo.com'});
    const antes = lee()?.a; await conCodigo(elegir);
    try{ const r = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {headers:{Authorization:'Bearer ' + lee().a}}), j = await r.json(); if (j.user) deja({...lee(), correo:j.user.emailAddress}); }catch(e){ if (!antes) console.info('correo', e); }
    return lee();
  }
  /* la llave de una hora. otra: la que hay ya no sirve */
  async function llave(otra){
    if (prueba) return 'buena'; const g = lee(); if (!g) throw afuera(); if (!otra && g.a && Date.now() < g.v) return g.a;
    viene ||= cambiar({grant_type:'refresh_token', refresh_token:g.r}).then(j => anota(j)).finally(() => viene = null); return (await viene).a;
  }
  function salir(){ const g = lee(); try{ localStorage.removeItem('corcho-google'); }catch(e){} if (g && !prueba) fetch('https://oauth2.googleapis.com/revoke', {method:'POST', mode:'no-cors', body:new URLSearchParams({token:g.r || g.a})}).catch(() => {}); }
  return {entrar, llave, salir, cortar, hay:() => !!lee(), correo:() => lee()?.correo || ''};
})();
