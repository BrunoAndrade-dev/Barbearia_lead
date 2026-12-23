import Link from 'next/link';
import type { ReactNode } from 'react';
import { diaDe, hora, rotuloDia, somarDias } from '@/lib/datas';
import { DEMO, MARCA } from '@/lib/marca';
import type { Destino, Reserva } from '@/lib/reservas';
import { Acoes } from './Acoes';

const SELO = { aguardando: 'Aguardando', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado' };
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const fone = (t: string) => `(${t.slice(0, 2)}) ${t.slice(2, -4)}-${t.slice(-4)}`;

/** Mensagem pronta: o barbeiro só toca em enviar no WhatsApp. */
function mensagem(r: Reserva, hoje: string) {
  const dia = diaDe(r.inicio), quando = dia === hoje ? 'hoje' : dia === somarDias(hoje, 1) ? 'amanhã' : rotuloDia(dia, hoje), oi = `Oi, ${DEMO ? r.nome : r.nome.split(' ')[0]}!`;
  if (r.situacao === 'confirmado') return `${oi} Seu horário na ${MARCA.nome} está confirmado: ${r.servicos.nome}, ${quando}, às ${hora(r.inicio)}. Te esperamos!`;
  if (r.situacao === 'cancelado') return `${oi} Seu horário de ${quando}, às ${hora(r.inicio)}, na ${MARCA.nome} foi cancelado. Quer marcar outro?`;
  return '';
}

type Props = { hoje: string; dias: string[]; dia: string; todas: Reserva[]; mudar: (id: string, para: Destino) => Promise<string>; canto: ReactNode; faixa?: ReactNode };

export function Painel({ hoje, dias, dia, todas, mudar, canto, faixa }: Props) {
  const de = (d: string) => todas.filter((r) => diaDe(r.inicio) === d), ativas = (d: string) => de(d).filter((r) => r.situacao !== 'cancelado');
  const lista = de(dia), espera = lista.filter((r) => r.situacao === 'aguardando').length;
  const proximo = de(hoje).find((r) => r.situacao === 'confirmado');
  return (
    <div className="adm">
      {faixa}
      <header>
        <div className="marca">{MARCA.linhas[0]}<br />{MARCA.linhas[1]}</div>
        <div className="acoes" style={{ gap: 20 }}><Link href="/">Ver o site</Link>{canto}</div>
      </header>
      <main>
        <div style={{ flex: '999 1 620px', minWidth: 0 }}>
          <h1>{dia === hoje ? 'Agenda de hoje' : `Agenda de ${rotuloDia(dia, hoje)}`}</h1>
          <p style={{ margin: 0, color: '#4c5154' }}>{n(ativas(dia).length, 'cliente agendado', 'clientes agendados')}{espera ? `, ${espera} aguardando confirmação` : ''}.</p>
          <nav className="dias" aria-label="Dia">
            {dias.map((d) => <Link key={d} href={`/admin?dia=${d}`} aria-current={d === dia ? 'page' : undefined}><strong>{rotuloDia(d, hoje)}</strong>{n(ativas(d).length, 'cliente', 'clientes')}</Link>)}
          </nav>
          {lista.length === 0 ? <p>Ninguém marcou para esse dia ainda.</p> : (
            <ul className="agenda">
              {lista.map((r) => (
                <li key={r.id}>
                  <time dateTime={r.inicio}>{hora(r.inicio)}</time>
                  <div className="quem"><strong>{r.nome}</strong><small>{fone(r.telefone)}</small></div>
                  <div className="oque">{r.servicos.nome}</div>
                  <span className={`selo ${r.situacao}`}>{SELO[r.situacao]}</span>
                  <Acoes id={r.id} situacao={r.situacao} nome={r.nome} telefone={r.telefone} mensagem={mensagem(r, hoje)} mudar={mudar} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside className="prox" style={{ flex: '1 1 300px' }}>
          <h2>Próximo na cadeira</h2>
          <strong>{proximo?.nome ?? 'Ninguém'}</strong>
          <div style={{ marginTop: 8, fontWeight: 600 }}>{proximo ? `${hora(proximo.inicio)}, ${proximo.servicos.nome}` : 'Nenhum horário confirmado hoje.'}</div>
        </aside>
      </main>
    </div>
  );
}
