const FUSO = 'America/Sao_Paulo';

/** Data de hoje na barbearia, em AAAA-MM-DD, onde quer que o código rode. */
export const hojeSP = (agora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(agora);

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Próximos dias em que a barbearia abre. */
export function proximosDias(hoje: string, abertos: number[], quantos: number) {
  const dias: string[] = [];
  for (let k = 0; dias.length < quantos && k < 30; k++) {
    const dia = somarDias(hoje, k);
    if (abertos.includes(new Date(`${dia}T12:00:00Z`).getUTCDay())) dias.push(dia);
  }
  return dias;
}

export function rotuloDia(dia: string, hoje: string) {
  if (dia === hoje) return 'Hoje';
  const d = new Date(`${dia}T12:00:00Z`);
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')} ${d.getUTCDate()}`;
}

export const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO });
export const diaDe = (iso: string) => hojeSP(new Date(iso));
/** Meia-noite da barbearia. O Brasil não tem horário de verão desde 2019. */
export const inicioDoDia = (dia: string) => `${dia}T00:00:00-03:00`;
