// Las pruebas buscan los textos tal como están en el código: con esto la app los muestra sin traducir (idioma 'base').
// Los idiomas de verdad se prueban en test/idiomas.js.
const {chromium}=require('playwright'),poner=c=>c.addInitScript(()=>{try{localStorage.setItem('corcho-idioma','"base"')}catch(e){}});
const con=b=>{const nc=b.newContext,np=b.newPage;b.newContext=async o=>{const c=await nc.call(b,o);await poner(c);return c};b.newPage=async o=>{const c=await b.newContext(o);return c.newPage()};return b};
const l=chromium.launch;chromium.launch=async(...a)=>con(await l.apply(chromium,a));
const lp=chromium.launchPersistentContext;chromium.launchPersistentContext=async(...a)=>{const c=await lp.apply(chromium,a);await poner(c);return c};
