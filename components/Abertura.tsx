'use client';
import { useEffect, useRef, useState } from 'react';
import { BARBAS, CORTES } from '@/lib/cortes';
import { MARCA } from '@/lib/marca';
import { Palco } from '@/lib/palco';
import { BotaoAgendar, useReserva } from './Reserva';

/** Começa o fade-in quando a primeira foto está pronta. Se demorar, o CSS começa sozinho. */
function surgir() {
  const pagina = document.querySelector('.entrada');
  if (pagina && getComputedStyle(pagina).opacity === '0') pagina.classList.add('pronta');
}

export function Abertura() {
  const palco = useRef<HTMLDivElement>(null), bg = useRef<HTMLCanvasElement>(null), char = useRef<HTMLCanvasElement>(null);
  const fg = useRef<HTMLCanvasElement>(null), texto = useRef<HTMLDivElement>(null), motor = useRef<Palco | null>(null);
  const [corte, setCorte] = useState(0), [barba, setBarba] = useState(0);
  const { reservar } = useReserva();

  useEffect(() => {
    const p = new Palco({ palco: palco.current!, bg: bg.current!, char: char.current!, fg: fg.current!, texto: texto.current! }, setCorte, surgir);
    motor.current = p;
    return () => p.destruir();
  }, []);

  const ehBarba = corte === CORTES.length - 1, agora = ehBarba ? BARBAS[barba] : CORTES[corte], proximo = CORTES[corte + 1];
  const seguir = () => {
    if (proximo) motor.current?.ir(corte + 1);
    else document.getElementById('quem')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return (
    <section className="abre" aria-label="Cortes">
      <div className="palco" ref={palco}>
        <canvas className="tela" ref={bg} aria-hidden="true" />
        <div className="palavras" aria-hidden="true">
          {CORTES.map((c, i) => <div key={c.nome} data-word style={{ fontSize: c.tamanho, color: c.escura, opacity: i ? 0 : 1 }}>{c.palavra}</div>)}
        </div>
        <canvas className="homem" ref={char} role="img" aria-label={`Personagem mostrando: ${agora.titulo}`} />
        <canvas className="tela" ref={fg} aria-hidden="true" />
        <header className="topo">
          <div className="marca">{MARCA.linhas[0]}<br />{MARCA.linhas[1]}</div>
          <nav aria-label="Principal"><a href="#servicos">Serviços</a><BotaoAgendar>Agendar</BotaoAgendar></nav>
        </header>
        <div className="dock">
          <div className="card">
            <div ref={texto}>
              <h1>{agora.titulo}</h1>
              <p>{agora.texto}</p>
              <div className="acoes">
                {ehBarba && (
                  <div className="troca" role="group" aria-label="Tipo de barba">
                    {BARBAS.map((b, i) => <button key={b.nome} type="button" aria-pressed={i === barba} onClick={() => { setBarba(i); motor.current?.trocarBarba(i); }}>{b.nome}</button>)}
                  </div>
                )}
                <button type="button" className="liq bt cor" onClick={() => reservar(agora.servico)}>{ehBarba ? 'Quero essa' : 'Quero esse corte'}</button>
              </div>
            </div>
          </div>
          <div className="passar">
            <div className="cores" role="group" aria-label="Escolher corte">
              {CORTES.map((c, i) => <button key={c.nome} type="button" aria-label={c.nome} aria-pressed={i === corte} style={{ background: c.cor }} onClick={() => motor.current?.ir(i)}>{i === corte ? c.nome : ''}</button>)}
            </div>
            <button type="button" className="convite" onClick={seguir}>
              <span key={corte}>{proximo ? `Role para ver ${proximo.convite}` : `Continue para conhecer o ${MARCA.profissional}`}</span>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
