export type Situacao = 'aguardando' | 'confirmado' | 'concluido' | 'cancelado';
export type Reserva = { id: string; inicio: string; nome: string; telefone: string; situacao: Situacao; servicos: { nome: string } };
export type Destino = Exclude<Situacao, 'aguardando'>;

/** De quais situações cada mudança pode partir. */
export const DE: Record<Destino, Situacao[]> = { confirmado: ['aguardando'], concluido: ['confirmado'], cancelado: ['aguardando', 'confirmado'] };
