require('dotenv').config({ path: '.env.local' });
const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

(async () => {
  console.log(await sql`select id, usuario, rol from usuarios`);
})();