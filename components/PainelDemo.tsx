'use client';
import { useEffect, useState } from 'react';
import { proximosDias } from '@/lib/datas';
import { ABERTOS, exemplos, gravar, ler } from '@/lib/demo';
import { DE, type Destino, type Reserva } from '@/lib/reservas';
import { Painel } from './Painel';

export function PainelDemo({ hoje, pedido }: { hoje: string; pedido?: string }) {
  const [todas, setTodas] = useState<Reserva[] | null>(null);
  useEffect(() => setTodas(ler(hoje)), [hoje]);
  if (!todas) return <div className="adm" />;

  const dias = [...new Set([hoje, ...proximosDias(hoje, ABERTOS, 6)])];
  const salvar = (lista: Reserva[]) => { gravar(hoje, lista); setTodas(lista); };
  const mudar = async (id: string, para: Destino) => {
    salvar(ler(hoje).map((r) => (r.id === id && DE[para].includes(r.situacao) ? { ...r, situacao: para } : r)));
    return '';
  };
  return (
    <Painel hoje={hoje} dias={dias} dia={pedido && dias.includes(pedido) ? pedido : hoje} todas={todas} mudar={mudar}
      faixa={<p className="faixa">Demonstração com clientes de exemplo. Nada é enviado e tudo fica só neste navegador.</p>}
      canto={<button type="button" className="b claro" onClick={() => salvar(exemplos(hoje))}>Recomeçar</button>} />
  );
}
