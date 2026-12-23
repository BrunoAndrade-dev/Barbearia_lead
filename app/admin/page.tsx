import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Atualizar } from '@/components/Atualizar';
import { Painel } from '@/components/Painel';
import { PainelDemo } from '@/components/PainelDemo';
import { hojeSP, inicioDoDia, proximosDias, somarDias } from '@/lib/datas';
import { DEMO, MARCA } from '@/lib/marca';
import type { Reserva } from '@/lib/reservas';
import { barbeiro } from '@/lib/supabase';
import { mudar, sair } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: `Agenda | ${MARCA.nome}`, robots: { index: false } };

export default async function Admin({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const hoje = hojeSP(), pedido = (await searchParams).dia;
  if (DEMO) return <PainelDemo hoje={hoje} pedido={pedido} />;

  const db = await barbeiro();
  if (!db) redirect('/admin/entrar');
  const { data: exp, error: e1 } = await db.from('expediente').select('dia_semana');
  const dias = [...new Set([hoje, ...proximosDias(hoje, (exp ?? []).map((x) => x.dia_semana), 6)])];
  const { data, error: e2 } = await db.from('reservas').select('id,inicio,nome,telefone,situacao,servicos(nome)')
    .gte('inicio', inicioDoDia(hoje)).lt('inicio', inicioDoDia(somarDias(dias.at(-1)!, 1))).order('inicio');
  if (e1 || e2) throw new Error('Falha ao ler a agenda: ' + (e1 ?? e2)!.message);
  return (
    <>
      <Atualizar />
      <Painel hoje={hoje} dias={dias} dia={pedido && dias.includes(pedido) ? pedido : hoje} todas={data as unknown as Reserva[]} mudar={mudar}
        canto={<form action={sair}><button className="b claro">Sair</button></form>} />
    </>
  );
}
