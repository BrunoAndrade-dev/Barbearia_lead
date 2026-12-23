'use client';
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { criarReserva } from '@/app/actions';
import { hojeSP, hora, proximosDias, rotuloDia } from '@/lib/datas';
import type { Servico } from '@/lib/dados';
import * as demo from '@/lib/demo';
import { DEMO, MARCA } from '@/lib/marca';
import { useReserva } from './Reserva';

type Horario = { inicio: string; livre: boolean };
const CONFIRMA = `${MARCA.profissional} confirma com você pelo WhatsApp.`;

export function Agenda({ servicos, abertos }: { servicos: Servico[]; abertos: number[] }) {
  const { servico, escolher } = useReserva();
  const [hoje, setHoje] = useState(''), [dia, setDia] = useState(''), [inicio, setInicio] = useState('');
  const [horarios, setHorarios] = useState<Horario[] | null>(null), [falha, setFalha] = useState(false), [vez, setVez] = useState(0);
  const [nome, setNome] = useState(''), [fone, setFone] = useState(''), [erro, setErro] = useState(''), [feito, setFeito] = useState('');
  const [enviando, enviar] = useTransition();

  // "Hoje" depende do relógio, então só existe no navegador.
  useEffect(() => { const h = hojeSP(); setHoje(h); setDia(proximosDias(h, abertos, 1)[0] ?? ''); }, [abertos]);

  useEffect(() => {
    if (!dia) return;
    setFalha(false); setInicio('');
    if (DEMO) { setHorarios(demo.horarios(demo.ler(hoje), dia)); return; }
    const c = new AbortController();
    setHorarios(null);
    fetch(`/api/horarios?dia=${dia}&servico=${servico}`, { signal: c.signal })
      .then(async (r) => { if (!r.ok) throw new Error(); setHorarios(await r.json()); })
      .catch(() => { if (!c.signal.aborted) setFalha(true); });
    return () => c.abort();
  }, [dia, servico, vez, hoje]);

  const dias = hoje ? proximosDias(hoje, abertos, 6) : [];
  const nomeServico = servicos.find((s) => s.slug === servico)?.nome ?? '';
  const quando = `${nomeServico}, ${dia ? rotuloDia(dia, hoje).toLowerCase() : '[dia]'}, às ${inicio ? hora(inicio) : '[horário]'}`;

  const confirmar = () => {
    const falta = !inicio ? 'Escolha um horário para confirmar.' : nome.trim().length < 2 ? 'Escreva seu nome para confirmar.'
      : fone.replace(/\D/g, '').length < 10 ? 'Escreva seu WhatsApp com DDD para confirmar.' : '';
    setErro(falta);
    if (falta) return;
    const pronto = `${nome.trim().split(' ')[0]}, ficou assim: ${quando}.`;
    if (DEMO) {
      const r = demo.reservar(demo.ler(hoje), { servico: nomeServico, inicio, nome, telefone: fone });
      if ('erro' in r) { setErro(r.erro); if (r.ocupado) setVez((v) => v + 1); } else { demo.gravar(hoje, r.lista); setFeito(pronto); }
      return;
    }
    enviar(async () => {
      const r = await criarReserva({ servico, inicio, nome, telefone: fone }).catch(() => ({ erro: 'Sem conexão. Seu horário não foi reservado, tente de novo.', ocupado: false }));
      if ('erro' in r) { setErro(r.erro); if (r.ocupado) setVez((v) => v + 1); } else setFeito(pronto);
    });
  };

  return (
    <div className="lado" style={{ gap: '40px 64px', alignItems: 'flex-start' }}>
      <fieldset disabled={Boolean(feito) || enviando} style={{ flex: '1 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 30, border: 0, margin: 0, padding: 0 }}>
        <div role="group" aria-label="Serviço"><div className="rot">Serviço</div><div className="fichas">
          {servicos.map((s) => <button key={s.slug} type="button" className="liq ficha" aria-pressed={s.slug === servico} onClick={() => escolher(s.slug)}>{s.nome}</button>)}
        </div></div>
        <div role="group" aria-label="Dia"><div className="rot">Dia</div><div className="fichas">
          {dias.map((d) => <button key={d} type="button" className="liq ficha" aria-pressed={d === dia} onClick={() => setDia(d)}>{rotuloDia(d, hoje)}</button>)}
        </div></div>
        <div role="group" aria-label="Horário" aria-busy={!horarios && !falha}><div className="rot">Horário</div><div className="fichas">
          {falha ? <><span>Não deu para carregar os horários.</span><button type="button" className="liq ficha" onClick={() => setVez((v) => v + 1)}>Tentar de novo</button></>
            : !horarios ? <span>Buscando horários…</span>
            : !horarios.some((h) => h.livre) ? <span>Sem horário livre nesse dia. Escolha outro.</span>
            : horarios.map((h) => <button key={h.inicio} type="button" className="liq ficha" disabled={!h.livre} aria-pressed={h.inicio === inicio} onClick={() => { setInicio(h.inicio); setErro(''); }}>{hora(h.inicio)}</button>)}
        </div></div>
        <div className="lado" style={{ gap: 14 }}>
          <label className="campo" style={{ flex: '1 1 200px' }}>Seu nome<input type="text" autoComplete="name" maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); setErro(''); }} /></label>
          <label className="campo" style={{ flex: '1 1 200px' }}>Seu WhatsApp<input type="tel" autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000" maxLength={20} value={fone} onChange={(e) => { setFone(e.target.value); setErro(''); }} /></label>
        </div>
      </fieldset>
      <div className="recibo" aria-live="polite">
        <h3>{feito ? 'Horário reservado' : 'Seu horário'}</h3>
        <div className="balao">{feito || `${nome.trim() || '[seu nome]'}: ${quando}.`}</div>
        {feito
          ? <><p className="dica" style={{ margin: '0 0 18px' }}>{DEMO ? "Demonstração: nada foi enviado. Veja como o pedido chega no painel." : CONFIRMA}</p>{DEMO && <Link className="liq bt verde ver" href={`/admin?dia=${dia}`}>Ver no painel</Link>}<button type="button" className={DEMO ? 'liq bt claro' : 'liq bt verde'} onClick={() => { setFeito(''); setVez((v) => v + 1); }}>Marcar outro horário</button></>
          : <><button type="button" className="liq bt verde" style={{ width: '100%' }} disabled={enviando} onClick={confirmar}>{enviando ? 'Reservando…' : 'Confirmar horário'}</button>
            <p className={erro ? 'dica erro' : 'dica'}>{erro || CONFIRMA}</p></>}
      </div>
    </div>
  );
}
