import { diaDe, hora, proximosDias } from './datas.ts';
import type { Reserva, Situacao } from './reservas.ts';

// Agenda da demonstração. Segue as mesmas regras do banco, mas vive só no navegador.
export const ABERTOS = [1, 2, 3, 4, 5, 6];
const HORAS = [9, 10, 11, 13, 14, 15, 16, 17, 18];
const CHAVE = 'demonstracao-agenda';
const em = (dia: string, h: number) => new Date(`${dia}T${String(h).padStart(2, '0')}:00:00-03:00`).toISOString();

export function exemplos(hoje: string): Reserva[] {
  const [a, b, c] = proximosDias(hoje, ABERTOS, 3);
  const linhas: [string, number, string, string, Situacao][] = [
    [a, 9, 'Cliente A', 'Corte degradê', 'concluido'], [a, 11, 'Cliente B', 'Corte e barba', 'confirmado'],
    [a, 14, 'Cliente C', 'Platinado', 'confirmado'], [a, 16, 'Cliente D', 'Barba cheia', 'aguardando'], [a, 18, 'Cliente E', 'Luzes', 'aguardando'],
    [b, 10, 'Cliente F', 'Corte degradê', 'confirmado'], [b, 15, 'Cliente G', 'Barba italiana', 'aguardando'], [c, 13, 'Cliente H', 'Corte e barba', 'confirmado'],
  ];
  return linhas.map(([dia, h, nome, servico, situacao], i) => ({ id: `exemplo-${i}`, inicio: em(dia, h), nome, telefone: '00900000000', situacao, servicos: { nome: servico } }));
}

export function horarios(lista: Reserva[], dia: string, agora = Date.now()) {
  if (!ABERTOS.includes(new Date(`${dia}T12:00:00Z`).getUTCDay())) return [];
  return HORAS.map((h) => {
    const inicio = em(dia, h);
    return { inicio, livre: Date.parse(inicio) >= agora + 3_600_000 && !lista.some((r) => r.inicio === inicio && r.situacao !== 'cancelado') };
  });
}

export type Pedido = { servico: string; inicio: string; nome: string; telefone: string };

/** Devolve a lista nova ou o motivo da recusa. */
export function reservar(lista: Reserva[], p: Pedido, agora = Date.now()): { lista: Reserva[] } | { erro: string; ocupado: boolean } {
  const telefone = p.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (!/^[1-9]\d{9,10}$/.test(telefone)) return { erro: 'Confira o WhatsApp: DDD e número.', ocupado: false };
  if (!horarios(lista, diaDe(p.inicio), agora).some((h) => h.livre && h.inicio === p.inicio)) return { erro: `As ${hora(p.inicio)} acabaram de ser ocupadas. Escolha outro horário.`, ocupado: true };
  const nova: Reserva = { id: `r-${agora}`, inicio: p.inicio, nome: p.nome.trim(), telefone, situacao: 'aguardando', servicos: { nome: p.servico } };
  return { lista: [...lista, nova].sort((x, y) => x.inicio.localeCompare(y.inicio)) };
}

let memoria: Reserva[] | null = null; // usada quando o navegador bloqueia o armazenamento

/** Os exemplos são refeitos a cada dia, para a demonstração nunca parecer velha. */
export function ler(hoje: string): Reserva[] {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (salvo?.dia === hoje && Array.isArray(salvo.lista)) return salvo.lista;
  } catch {}
  return memoria ?? exemplos(hoje);
}

export function gravar(hoje: string, lista: Reserva[]) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ dia: hoje, lista })); } catch { memoria = lista; }
}
