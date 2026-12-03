const { cookieVencida, mismoOrigen } = require('./_auth');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!mismoOrigen(req)) return res.status(403).json({ error: 'Origen no permitido' });

  res.setHeader('Set-Cookie', cookieVencida());
  return res.status(200).json({ ok: true });
};
