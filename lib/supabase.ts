import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { DEMO } from './marca';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
export const ligado = !DEMO && Boolean(url && chave);

/** Cliente sem sessão, para o que é público. */
export const publico = () => createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

/** Cliente com a sessão do barbeiro. Um por requisição. */
export async function comSessao() {
  const jar = await cookies();
  return createServerClient(url, chave, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(lista) {
        // Em Server Component os cookies são só leitura; o proxy.ts já renova a sessão.
        try { lista.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}

/** Devolve o cliente só se quem está logado for barbeiro. */
export async function barbeiro() {
  if (!ligado) return null;
  const db = await comSessao();
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.sub) return null;
  const { data: linha } = await db.from('barbeiros').select('usuario').eq('usuario', data.claims.sub).maybeSingle();
  return linha ? db : null;
}
