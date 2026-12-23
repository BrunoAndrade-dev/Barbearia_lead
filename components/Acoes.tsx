'use client';
import { useState, useTransition } from 'react';
import { DEMO } from '@/lib/marca';
import type { Destino, Situacao } from '@/lib/reservas';

type Props = { id: string; situacao: Situacao; nome: string; telefone: string; mensagem: string; mudar: (id: string, para: Destino) => Promise<string> };

export function Acoes({ id, situacao, nome, telefone, mensagem, mudar }: Props) {
  const [indo, ir] = useTransition(), [erro, setErro] = useState(''), [certeza, setCerteza] = useState(false), [previa, setPrevia] = useState(false);
  const fazer = (para: Destino) => ir(async () => { setErro(''); setCerteza(false); setErro(await mudar(id, para)); });
  const aberto = situacao === 'aguardando' || situacao === 'confirmado';
  return (
    <div className="acoes" style={{ gap: 6 }}>
      {certeza
        ? <><button type="button" className="b" disabled={indo} onClick={() => fazer('cancelado')}>Cancelar horário</button><button type="button" className="b cinza" onClick={() => setCerteza(false)}>Manter</button></>
        : <>
          {situacao === 'aguardando' && <button type="button" className="b" disabled={indo} onClick={() => fazer('confirmado')}>Confirmar</button>}
          {situacao === 'confirmado' && <button type="button" className="b" disabled={indo} onClick={() => fazer('concluido')}>Concluir</button>}
          {mensagem && (DEMO
            // Na demonstração a mensagem só aparece na tela: ninguém é chamado de verdade.
            ? <button type="button" className="b cinza" aria-expanded={previa} onClick={() => setPrevia(!previa)}>Avisar</button>
            : <a className="b cinza" href={`https://wa.me/55${telefone}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer">Avisar</a>)}
          {aberto && <button type="button" className="b cinza" disabled={indo} aria-label={`Cancelar horário de ${nome}`} style={{ width: 44, padding: 0 }} onClick={() => setCerteza(true)}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 3l10 10M13 3 3 13" /></svg></button>}
        </>}
      {previa && mensagem && <div className="previa" role="status"><small>Mensagem que abre no WhatsApp do cliente</small>{mensagem}</div>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  );
}
