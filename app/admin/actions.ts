'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { DE, type Destino } from '@/lib/reservas';
import { barbeiro, comSessao, ligado } from '@/lib/supabase';

export async function entrar(_: string, form: FormData): Promise<string> {
  if (!ligado) return 'O banco ainda não está ligado.';
  const db = await comSessao();
  const { error } = await db.auth.signInWithPassword({ email: String(form.get('email') ?? ''), password: String(form.get('senha') ?? '') });
  if (error) return error.status === 429 ? 'Muitas tentativas. Espere um pouco e tente de novo.' : 'E-mail ou senha não conferem.';
  if (!await barbeiro()) { await db.auth.signOut(); return 'Esta conta não tem acesso à agenda.'; }
  redirect('/admin');
}

export async function sair() {
  if (ligado) await (await comSessao()).auth.signOut();
  redirect('/admin/entrar');
}

export async function mudar(id: string, para: Destino): Promise<string> {
  const db = await barbeiro();
  if (!db) redirect('/admin/entrar');
  if (!DE[para]) return 'Mudança inválida.';
  const { data, error } = await db.from('reservas').update({ situacao: para }).eq('id', id).in('situacao', DE[para]).select('id');
  revalidatePath('/admin');
  return error ? 'Não deu para salvar. Tente de novo.' : data.length ? '' : 'Esse horário já tinha mudado. A lista foi atualizada.';
}
