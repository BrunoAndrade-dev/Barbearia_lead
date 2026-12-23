'use client';
import type { CSSProperties } from 'react';
import { corDoServico } from '@/lib/cortes';
import type { Servico } from '@/lib/dados';
import { useReserva } from './Reserva';

const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c % 100 ? 2 : 0 });

export function Servicos({ lista }: { lista: Servico[] }) {
  const { reservar } = useReserva();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {lista.map((s) => (
        <button key={s.slug} type="button" className="liq serv" style={{ '--fill': corDoServico(s.slug) } as CSSProperties} onClick={() => reservar(s.slug)}>
          <b>{s.nome}</b>{s.preco_centavos !== null && <span>{reais(s.preco_centavos)}</span>}
        </button>
      ))}
    </div>
  );
}
