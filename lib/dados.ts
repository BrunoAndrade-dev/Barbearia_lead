import { ligado, publico } from './supabase';

export type Servico = { slug: string; nome: string; preco_centavos: number | null };
export type Ajustes = { sobre: string | null; endereco: string | null; horario_texto: string | null; whatsapp: string | null; instagram: string | null };
export type Site = { servicos: Servico[]; abertos: number[]; ajustes: Ajustes };

const PADRAO: Site = {
  servicos: [['fade', 'Corte degradê'], ['platinado', 'Platinado'], ['luzes', 'Luzes'], ['barba-cheia', 'Barba cheia'], ['barba-italiana', 'Barba italiana'], ['corte-e-barba', 'Corte e barba']]
    .map(([slug, nome]) => ({ slug, nome, preco_centavos: null })),
  abertos: [1, 2, 3, 4, 5, 6],
  ajustes: { sobre: null, endereco: null, horario_texto: null, whatsapp: null, instagram: null },
};

export async function carregarSite(): Promise<Site> {
  if (!ligado) return PADRAO;
  const db = publico();
  const [s, e, a] = await Promise.all([
    db.from('servicos').select('slug,nome,preco_centavos').eq('ativo', true).order('ordem'),
    db.from('expediente').select('dia_semana'),
    db.from('ajustes').select('sobre,endereco,horario_texto,whatsapp,instagram').maybeSingle(),
  ]);
  const erro = s.error ?? e.error ?? a.error;
  if (erro) { console.error('Falha ao ler o site no Supabase:', erro.message); return PADRAO; }
  return { servicos: s.data as Servico[], abertos: [...new Set((e.data ?? []).map((x) => x.dia_semana as number))], ajustes: (a.data as Ajustes) ?? PADRAO.ajustes };
}
