/** Dados do estabelecimento. Troque aqui para adaptar o site a outro cliente. */
export const MARCA = {
  linhas: ['Bronx', 'Barbearia'],
  nome: 'Bronx Barbearia',
  profissional: 'Felipe',
  descricao: 'Fade, platinado, luzes e barba com o Felipe. Escolha o corte e garanta seu horário.',
};

/** Demonstração: sem login e sem banco. Tudo fica no navegador de quem visita. */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';
