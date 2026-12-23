'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';

type Ctx = { servico: string; escolher: (slug: string) => void; reservar: (slug?: string) => void };
const Reserva = createContext<Ctx | null>(null);
export const useReserva = () => useContext(Reserva)!;

/** Guarda o serviço escolhido e leva até a agenda, de qualquer parte da página. */
export function ReservaProvider({ inicial, children }: { inicial: string; children: ReactNode }) {
  const [servico, escolher] = useState(inicial);
  const reservar = (slug?: string) => {
    if (slug) escolher(slug);
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('agendar')?.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
  };
  return <Reserva value={{ servico, escolher, reservar }}>{children}</Reserva>;
}

export function BotaoAgendar({ className = 'bt', children }: { className?: string; children: ReactNode }) {
  const { reservar } = useReserva();
  return <button type="button" className={`liq ${className}`} onClick={() => reservar()}>{children}</button>;
}
