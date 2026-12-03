// Le dice a la página si hay alguien logueado (la cookie es HttpOnly,
// así que el navegador no la puede leer directamente).
const { obtenerSesion } = require('./_auth');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  const sesion = obtenerSesion(req);
  if (!sesion) return res.status(200).json({ logueado: false });

  return res.status(200).json({ logueado: true, usuario: sesion.usuario, rol: sesion.rol });
};
