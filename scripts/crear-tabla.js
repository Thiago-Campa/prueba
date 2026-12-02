require('dotenv').config({ path: '.env.local' });
const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

(async () => {
  await sql`
    create table if not exists usuarios (
      id serial primary key,
      usuario text unique not null,
      password_hash text not null,
      rol text not null default 'user',
      creado timestamptz default now()
    )`;
  console.log('Tabla usuarios lista');
})();