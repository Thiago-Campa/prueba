// Utilidades de sesión compartidas por las funciones de /api.
// (Vercel no publica como endpoint los archivos que empiezan con "_".)
const jwt = require('jsonwebtoken');

const NOMBRE_COOKIE = 'sesion';
const DURACION_SEGUNDOS = 60 * 60 * 24 * 7; // 7 días

function leerCookie(req, nombre) {
  const header = req.headers.cookie || '';
  for (const parte of header.split(';')) {
    const i = parte.indexOf('=');
    if (i === -1) continue;
    if (parte.slice(0, i).trim() === nombre) {
      try {
        return decodeURIComponent(parte.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

// Devuelve { id, usuario, rol } si la cookie de sesión es válida, o null.
function obtenerSesion(req) {
  const token = leerCookie(req, NOMBRE_COOKIE);
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET);
    return { id: datos.id, usuario: datos.usuario, rol: datos.rol };
  } catch {
    return null;
  }
}

function cookieDeSesion(token) {
  return `${NOMBRE_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${DURACION_SEGUNDOS}`;
}

function cookieVencida() {
  return `${NOMBRE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

// Protección básica contra pedidos que vienen desde otro sitio.
function mismoOrigen(req) {
  const origen = req.headers.origin;
  if (!origen) return true;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  try {
    return new URL(origen).host === host;
  } catch {
    return false;
  }
}

module.exports = {
  DURACION_SEGUNDOS,
  obtenerSesion,
  cookieDeSesion,
  cookieVencida,
  mismoOrigen,
};
