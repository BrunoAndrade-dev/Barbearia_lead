import Link from 'next/link';
import { Abertura } from '@/components/Abertura';
import { Agenda } from '@/components/Agenda';
import { AntesDepois } from '@/components/AntesDepois';
import { BotaoAgendar, ReservaProvider } from '@/components/Reserva';
import { Servicos } from '@/components/Servicos';
import { carregarSite } from '@/lib/dados';
import { MARCA } from '@/lib/marca';

export const revalidate = 60;

export default async function Pagina() {
  const { servicos, abertos, ajustes: a } = await carregarSite();
  return (
    <ReservaProvider inicial={servicos[0]?.slug ?? ''}>
      <div className="entrada">
      <Abertura />
      <section className="sec" id="quem">
        <div className="meio lado" style={{ gap: '36px 56px', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 300px' }}>
            <h2 className="t1 t0" style={{ marginBottom: 22 }}>Quem corta é o {MARCA.profissional}</h2>
            {a.sobre && <p className="apoio" style={{ marginBottom: 26 }}>{a.sobre}</p>}
            <BotaoAgendar>Agendar com o {MARCA.profissional}</BotaoAgendar>
          </div>
          <figure style={{ flex: '2 1 520px', minWidth: 0, margin: 0 }}>
            <div className="fel">

              <img src="/img/barbeiro.webp" width={1050} height={1358} loading="lazy" alt={`Barbeiro sorrindo na barbearia, de camisa preta com o bordado ${MARCA.nome}`} />
              <img src="/img/atendimento.webp" width={1600} height={1200} loading="lazy" alt={`Barbeiro cortando o cabelo de um cliente com a capa da ${MARCA.nome}`} />
            </div>
            <figcaption style={{ marginTop: 12, fontSize: 15, color: '#4c5154' }}>Imagens ilustrativas.</figcaption>
          </figure>
        </div>
      </section>
      <section className="sec cinza">
        <div className="meio lado" style={{ alignItems: 'center', gap: '40px 72px' }}>
          <div style={{ flex: '1 1 300px' }}>
            <h2 className="t1" style={{ marginBottom: 16 }}>Arrasta e vê o antes e depois</h2>
            <p className="apoio">Do cabelo natural ao platinado, na mesma cadeira.</p>
          </div>
          <div style={{ flex: '1 1 440px', minWidth: 0 }}><AntesDepois /></div>
        </div>
      </section>
      <section className="sec" id="servicos">
        <div className="meio"><h2 className="t1" style={{ marginBottom: 36 }}>Serviços</h2><Servicos lista={servicos} /></div>
      </section>
      <section className="sec cinza" id="agendar">
        <div className="meio"><h2 className="t1" style={{ marginBottom: 40 }}>Garanta seu horário</h2><Agenda servicos={servicos} abertos={abertos} /></div>
      </section>
      <footer className="pe">
        <div className="meio lado" style={{ gap: '28px 64px', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div className="marca" style={{ fontSize: 30, color: '#17191b' }}>{MARCA.linhas[0]}<br />{MARCA.linhas[1]}</div>
          {(a.endereco || a.horario_texto) && <div>{a.endereco}{a.endereco && a.horario_texto && <br />}{a.horario_texto}</div>}
          {(a.whatsapp || a.instagram) && <div>
            {a.whatsapp && <a href={`https://wa.me/55${a.whatsapp.replace(/\D/g, '')}`}>WhatsApp</a>}{a.whatsapp && a.instagram && <br />}
            {a.instagram && <a href={`https://instagram.com/${a.instagram.replace('@', '')}`}>Instagram</a>}
          </div>}
          <div>Os homens das fotos são personagens ilustrativos.</div>
          <Link href="/admin" prefetch={false} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Área do barbeiro</Link>
        </div>
      </footer>
      </div>
    </ReservaProvider>
  );
}
