'use server';
import { MARCA } from '@/lib/marca';
import { ligado, publico } from '@/lib/supabase';

const ERROS: Record<string, string> = {
  nome: 'Escreva seu nome para confirmar.',
  telefone: 'Confira o WhatsApp: DDD e número.',
  limite: `Você já tem dois horários marcados. Fale com ${MARCA.profissional} para marcar mais.`,
  ocupado: 'Esse horário acabou de ser ocupado. Escolha outro.',
};

export async function criarReserva(r: { servico: string; inicio: string; nome: string; telefone: string }): Promise<{ ok: true } | { erro: string; ocupado: boolean }> {
  if (!ligado) return { erro: 'O agendamento ainda não está ligado.', ocupado: false };
  const { error } = await publico().rpc('criar_reserva', { p_servico: String(r.servico), p_inicio: String(r.inicio), p_nome: String(r.nome), p_telefone: String(r.telefone) });
  if (!error) return { ok: true };
  if (!ERROS[error.message]) console.error('Falha ao reservar:', error.code, error.message);
  return { erro: ERROS[error.message] ?? 'Não deu para reservar agora. Tente de novo em instantes.', ocupado: error.message === 'ocupado' };
}
