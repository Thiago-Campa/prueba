const { neon } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const { usuario, password } = req.body || {};
  if (!usuario || !password) return res.status(400).json({ error: 'Faltan datos' });

  const filas = await sql`
    select id, usuario, password_hash, rol from usuarios where usuario = ${usuario}`;
  const user = filas[0];
  const ok = user && await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

  const token = jwt.sign(
    { id: user.id, usuario: user.usuario, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.setHeader('Set-Cookie',
    `sesion=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`);
  res.status(200).json({ ok: true, usuario: user.usuario, rol: user.rol });
};