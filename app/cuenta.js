/* La cuenta de Google, para guardar en Drive. La contraseña se escribe siempre en la página de Google, nunca acá.
   Permiso: solo los archivos que crea la app (drive.file). La sesión queda en este equipo y no va en las copias.
   Windows y Android abren el navegador y reciben un código de un solo uso (PKCE), que se cambia por la sesión.
   En la web Google no da una sesión larga: dura una hora y se renueva sin preguntar mientras el navegador lo permita. */
const CUENTA = window.CUENTA = (() => {
  const APP = '.apps.googleusercontent.com', CELU_ID = '1022821747994-m8f76ok03lsi2n87fh4hjun40f10ro9l', PC_ID = '1022821747994-e2gr04fg5p0slsuntjbvp96ce90nk9t0', WEB_ID = '1022821747994-5316ljfnphlab16g79k4nco2so9rtci9';
  const PERMISO = 'https://www.googleapis.com/auth/drive.file', T = window.__TAURI__?.core, celu = !!window.CELU, prueba = !!window.DRIVE_API, ID = (celu ? CELU_ID : T ? PC_ID : WEB_ID) + APP;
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
  const anota = (j, mas) => deja({...lee(), ...mas, a:j.access_token, v:Date.now() + ((+j.expires_in || 3600) - 120) * 1000, ...(j.refresh_token && {r:j.refresh_token})});
  const espera = f => new Promise((ok, no) => { cortar(); suelta = no; f(ok, no); }).finally(() => suelta = null);
  const revisa = (p, estado) => { if (p.get('state') !== estado) throw mal(-3, tr('No se terminó de iniciar sesión.')); if (p.get('error')) throw p.get('error') === 'access_denied' ? mal(-3, tr('No diste el permiso, así que no se conectó nada.')) : mal(-3, tr`Google no dejó iniciar sesión (${p.get('error')}).`); return p; };
  /* la web: una ventanita que vuelve a entrar.html y avisa por acá. Con callado, un marco que no se ve y no pregunta nada */
  function web(callado, elegir){
    const estado = azar(), url = direccion(new URL('entrar.html', location.href.split(/[?#]/)[0]).href, {response_type:'token', state:estado, prompt:callado ? 'none' : elegir ? 'select_account' : ''}), radio = new BroadcastChannel('corkodex-google'); let marco, w, reloj;
    if (callado){ marco = document.createElement('iframe'); marco.hidden = true; marco.src = url; document.body.append(marco); } else w = window.open(url, 'google', 'popup,width=520,height=660');
    const una = (ok, no) => { if (!callado && !w) return no(mal(-3, tr('El navegador no dejó abrir la ventana de Google. Permite las ventanas emergentes y prueba de nuevo.'))); if (callado) reloj = setTimeout(() => no(afuera()), 12000); radio.onmessage = e => { const p = new URLSearchParams(e.data); if (p.get('state') !== estado) return; try{ ok(anota(Object.fromEntries(revisa(p, estado)), {web:1})); }catch(x){ no(callado ? afuera() : x); } }; };
    return (callado ? new Promise(una) : espera(una)).finally(() => { clearTimeout(reloj); radio.close(); marco?.remove(); });
  }
  async function conCodigo(elegir){
    const clave = azar(), estado = azar(), reto = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave))), mas = {response_type:'code', code_challenge:reto, code_challenge_method:'S256', state:estado, access_type:'offline', prompt:elegir ? 'select_account consent' : 'consent'};
    const VUELVE = 'com.googleusercontent.apps.' + CELU_ID + ':/entrar', {vuelta, desde} = await espera((ok, no) => {
      if (celu){ window.celuVolvio = u => ok({vuelta:u, desde:VUELVE}); location.href = direccion(VUELVE, mas); return; }
      T.invoke('google_entrar', {url:direccion('VUELVE', mas), listo:tr('Listo. Ya puedes volver a Corkodex.')}).then(ok, e => no(mal(-3, tr('No se terminó de iniciar sesión.'))));
    });
    const p = revisa(new URL(vuelta).searchParams, estado); return anota(await cambiar({grant_type:'authorization_code', code:p.get('code') || '', code_verifier:clave, redirect_uri:desde}));
  }
  async function entrar(elegir){
    if (prueba) return deja({a:'buena', v:Date.now() + 9e9, r:'x', correo:'ana@ejemplo.com'});
    const antes = lee()?.a; await (celu || T ? conCodigo(elegir) : web(false, elegir));
    try{ const r = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {headers:{Authorization:'Bearer ' + lee().a}}), j = await r.json(); if (j.user) deja({...lee(), correo:j.user.emailAddress}); }catch(e){ if (!antes) console.info('correo', e); }
    return lee();
  }
  /* la llave de una hora. otra: la que hay ya no sirve */
  async function llave(otra){
    if (prueba) return 'buena'; const g = lee(); if (!g) throw afuera(); if (!otra && g.a && Date.now() < g.v) return g.a;
    viene ||= (g.r ? cambiar({grant_type:'refresh_token', refresh_token:g.r}).then(j => anota(j)) : web(true)).finally(() => viene = null); return (await viene).a;
  }
  function salir(){ const g = lee(); try{ localStorage.removeItem('corcho-google'); }catch(e){} if (g && !prueba) fetch('https://oauth2.googleapis.com/revoke', {method:'POST', mode:'no-cors', body:new URLSearchParams({token:g.r || g.a})}).catch(() => {}); }
  return {entrar, llave, salir, cortar, hay:() => !!lee(), correo:() => lee()?.correo || ''};
})();
