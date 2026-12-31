/* El servicio contra el que se prueba: GitHub, o Google Drive con EN=drive. Las mismas pruebas sirven para los dos. */
module.exports = port => {
  if (process.env.EN === 'drive') return require('./drivefalso.js')(port);
  const G = require('./github.js')(port); G.pagina = `window.NUBE_API='http://localhost:${port}';window.enchufaPrueba=async n=>{const x=await nube.E.SV.github.look(n,'buena');await nube.E.connect(x.cfg)};`; return G;
};
