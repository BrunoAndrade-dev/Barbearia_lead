import type { NextRequest } from 'next/server';
import { ligado, publico } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const dia = req.nextUrl.searchParams.get('dia') ?? '', servico = req.nextUrl.searchParams.get('servico') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !/^[a-z-]{1,40}$/.test(servico)) return Response.json({ erro: 'Pedido inválido' }, { status: 400 });
  if (!ligado) return Response.json({ erro: 'Agenda desligada' }, { status: 503 });
  const { data, error } = await publico().rpc('horarios', { p_dia: dia, p_servico: servico });
  if (error) { console.error('Falha ao ler horários:', error.message); return Response.json({ erro: 'Falha' }, { status: 502 }); }
  return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
