const { neon } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { DURACION_SEGUNDOS, cookieDeSesion, mismoOrigen } = require('./_auth');

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!mismoOrigen(req)) return res.status(403).json({ error: 'Origen no permitido' });

  const { usuario, password } = req.body || {};
  if (typeof usuario !== 'string' || typeof password !== 'string' || !usuario.trim() || !password) {
    return res.status(400).json({ error: 'Faltan datos' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('Falta la variable de entorno JWT_SECRET');
    return res.status(500).json({ error: 'El servidor no está configurado' });
  }

  try {
    const filas = await sql`
      select id, usuario, password_hash, rol from usuarios where usuario = ${usuario.trim()}`;
    const user = filas[0];
    const ok = user && await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

    const token = jwt.sign(
      { id: user.id, usuario: user.usuario, rol: user.rol },
      process.env.JWT_SECRET,
      { expiresIn: DURACION_SEGUNDOS }
    );

    res.setHeader('Set-Cookie', cookieDeSesion(token));
    return res.status(200).json({ ok: true, usuario: user.usuario, rol: user.rol });
  } catch (error) {
    console.error('Error en /api/login:', error);
    return res.status(500).json({ error: 'No se pudo iniciar sesión. Probá de nuevo en un rato.' });
  }
};
