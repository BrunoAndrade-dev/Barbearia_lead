// Banco Postgres em memória com o mínimo do Supabase (papéis e auth.uid).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
export const BARBEIRO = '11111111-1111-1111-1111-111111111111';
export const INTRUSO = '22222222-2222-2222-2222-222222222222';
export async function criarBanco() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  await db.exec(`insert into auth.users values ('${BARBEIRO}'), ('${INTRUSO}'); insert into public.barbeiros values ('${BARBEIRO}');`);
  return db;
}
export const como = (db, papel, uid, fn) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.uid', $1, true)`, [uid ?? '']);
  await tx.exec(`set local role ${papel}`);
  return fn(tx);
});
