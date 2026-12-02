require('dotenv').config({ path: '.env.local' });
const { neon } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);
const [usuario, pass] = process.argv.slice(2);

(async () => {
  if (!usuario || !pass) return console.log('Uso: node scripts/crear-admin.js usuario clave');
  const hash = await bcrypt.hash(pass, 10);
  await sql`
    insert into usuarios (usuario, password_hash, rol)
    values (${usuario}, ${hash}, 'admin')
    on conflict (usuario) do update set password_hash = ${hash}, rol = 'admin'`;
  console.log('Admin listo:', usuario);
})();