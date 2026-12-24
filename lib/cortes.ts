type Cor = [number, number, number];
/** convite: como o corte aparece em "Role para ver ..." no corte anterior. */
export type Corte = { nome: string; convite: string; palavra: string; tamanho: string; cor: string; rgb: Cor; escura: string; d: Cor; titulo: string; texto: string; servico: string };

export const CORTES: Corte[] = [
  { nome: 'Fade', convite: 'o Fade', palavra: 'FADE', tamanho: 'min(29vw, 58vh)', cor: '#d4f021', rgb: [212, 240, 33], escura: '#4d6b00', d: [77, 107, 0], titulo: 'Fade na régua', texto: 'Lateral que some na pele e textura em cima.', servico: 'fade' },
  { nome: 'Platina', convite: 'o Platinado', palavra: 'PLATINA', tamanho: 'min(17vw, 46vh)', cor: '#7cc4ff', rgb: [124, 196, 255], escura: '#0b5fa5', d: [11, 95, 165], titulo: 'Platinado da raiz à ponta', texto: 'Descoloração e lateral no degradê.', servico: 'platinado' },
  { nome: 'Luzes', convite: 'as Luzes', palavra: 'LUZES', tamanho: 'min(22vw, 52vh)', cor: '#ffb039', rgb: [255, 176, 57], escura: '#a35600', d: [163, 86, 0], titulo: 'Luzes mecha por mecha', texto: 'Raiz escura e as pontas iluminadas.', servico: 'luzes' },
  { nome: 'Barba', convite: 'a Barba', palavra: 'BARBA', tamanho: 'min(22vw, 52vh)', cor: '#ff6f5c', rgb: [255, 111, 92], escura: '#b8321f', d: [184, 50, 31], titulo: '', texto: '', servico: '' },
];
export const BARBAS = [
  { nome: 'Cheia', titulo: 'Barba cheia, linha limpa', texto: 'Volume por igual e contorno na navalha.', servico: 'barba-cheia' },
  { nome: 'Italiana', titulo: 'Barba italiana', texto: 'Lateral baixinha e volume no queixo.', servico: 'barba-italiana' },
];
/** As duas últimas são as barbas. */
export const FOTOS = ['fade', 'platinado', 'luzes', 'barba-cheia', 'barba-italiana'];
export const corDoServico = (slug: string) => CORTES.find((c) => c.servico === slug)?.cor ?? (slug.startsWith('barba') ? CORTES[3].cor : CORTES[0].cor);
