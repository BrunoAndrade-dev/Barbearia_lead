/** Separa um gesto novo do embalo que o touchpad continua mandando depois dele. */
export function filtroDeEmbalo() {
  let antes = 0, ultimo = -Infinity, sentido = 0;
  return (delta: number, agora: number) => {
    const d = Math.abs(delta), s = Math.sign(delta);
    // Embalo: mesma direção, sem pausa e perdendo força. Rodinha de mouse manda valores altos e iguais.
    const novo = agora - ultimo > 160 || s !== sentido || d > antes * 1.5 + 8 || (d === antes && d >= 50);
    antes = d; ultimo = agora; sentido = s;
    return novo;
  };
}

const suave = (k: number) => (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);

/** Faz cada rolada na abertura andar exatamente uma parada. Depois da última, a página rola normalmente. */
export class Passos {
  private corta = new AbortController(); private raf = 0; private anda = false; private atual = 0;
  private altura: number; private espera = 0; private fora = false; private guiada = false; private novo = filtroDeEmbalo();
  private toque: { y: number; preso: boolean; feito: boolean } | null = null;

  private palco: HTMLElement; private ultima: number; private trecho: number;

  constructor(palco: HTMLElement, ultima: number, trecho: number) {
    this.palco = palco; this.ultima = ultima; this.trecho = trecho;
    this.altura = palco.clientHeight;
    this.atual = this.perto(); this.fora = window.scrollY > this.parada(ultima) + 2;
    const o = { signal: this.corta.signal }, ativo = { ...o, passive: false };
    window.addEventListener('wheel', this.roda, ativo);
    window.addEventListener('touchstart', (e) => { this.toque = e.touches.length === 1 ? { y: e.touches[0].clientY, preso: false, feito: false } : null; }, { ...o, passive: true });
    window.addEventListener('touchmove', this.arrasta, ativo);
    for (const fim of ['touchend', 'touchcancel'] as const) window.addEventListener(fim, () => { this.toque = null; this.assentar(); }, o);
    window.addEventListener('keydown', this.tecla, o);
    // Um clique (Agendar, por exemplo) manda na rolagem até ela terminar ou a pessoa rolar de novo.
    window.addEventListener('click', () => { this.parar(); clearTimeout(this.espera); this.guiada = true; }, { ...o, capture: true });
    for (const fim of ['scrollend', 'wheel', 'touchmove', 'keydown'] as const) window.addEventListener(fim, () => { this.guiada = false; }, { ...o, passive: true, capture: true });
    window.addEventListener('scroll', () => { if (window.scrollY > this.parada(this.ultima) + 2) this.fora = true; this.assentar(); }, { ...o, passive: true });
    window.addEventListener('resize', this.mediu, o);
  }

  destruir() { this.corta.abort(); this.parar(); clearTimeout(this.espera); }

  ir(i: number) {
    this.parar(); this.guiada = false;
    const de = window.scrollY, ate = this.parada(i), dura = 850 + 220 * Math.max(0, Math.abs(ate - de) / this.parada(1) - 1);
    this.atual = i; this.fora = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, ate); return; }
    const t0 = performance.now();
    this.anda = true;
    const passo = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dura));
      window.scrollTo(0, de + (ate - de) * suave(k));
      if (k < 1) this.raf = requestAnimationFrame(passo); else this.anda = false;
    };
    this.raf = requestAnimationFrame(passo);
  }

  private parar() { cancelAnimationFrame(this.raf); this.anda = false; }
  private parada(i: number) { return Math.round(i * this.trecho * this.palco.clientHeight); }
  private perto() { return Math.min(this.ultima, Math.max(0, Math.round(window.scrollY / this.parada(1)))); }

  /** Para onde este gesto leva, ou null quando a página deve rolar sozinha. */
  private destino(desce: boolean): number | null {
    const y = window.scrollY, fim = this.parada(this.ultima);
    if (y > fim + 2) return !desce && y < fim + this.palco.clientHeight * .5 ? this.ultima : null;
    if (this.fora) return desce ? null : this.ultima;
    const i = this.perto() + (desce ? 1 : -1);
    return i < 0 || i > this.ultima ? null : i;
  }

  private roda = (e: WheelEvent) => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const novo = this.novo(e.deltaMode ? e.deltaY * 40 : e.deltaY, performance.now());
    if (this.anda) { if (e.cancelable) e.preventDefault(); return; }
    const dentro = window.scrollY <= this.parada(this.ultima) + 2, i = this.destino(e.deltaY > 0);
    if (i === null) { if (dentro && !novo && e.cancelable) e.preventDefault(); return; }
    if (e.cancelable) e.preventDefault();
    if (novo || !dentro || this.fora) this.ir(i);
  };

  private arrasta = (e: TouchEvent) => {
    const q = this.toque;
    if (!q || e.touches.length !== 1) return;
    const d = q.y - e.touches[0].clientY;
    if (!d) return;
    if (!q.preso) {
      if (!e.cancelable || (!this.anda && this.destino(d > 0) === null)) return;
      q.preso = true;
    }
    if (e.cancelable) e.preventDefault();
    if (q.feito || this.anda || Math.abs(d) < 24) return;
    const i = this.destino(d > 0);
    q.feito = true;
    if (i !== null) this.ir(i);
  };

  private tecla = (e: KeyboardEvent) => {
    const desce = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey), sobe = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
    if ((!desce && !sobe) || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target instanceof Element && e.target.closest(e.key === ' ' ? 'button,a,input' : 'input')) return;
    const i = this.destino(desce);
    if (!this.anda && i === null) return;
    e.preventDefault();
    if (!this.anda && i !== null) this.ir(i);
  };

  /** Barra de rolagem ou embalo podem parar no meio do caminho: completa até o corte mais próximo. */
  private assentar() {
    clearTimeout(this.espera);
    if (this.anda || this.guiada) return;
    this.espera = window.setTimeout(() => {
      const y = window.scrollY;
      if (this.anda || this.guiada || this.toque || y > this.parada(this.ultima) + 2) return;
      // Quem sobe no embalo para no último corte; quem pediu o início da página fica no início.
      const i = this.fora && y > 2 ? this.ultima : this.perto();
      this.atual = i;
      if (Math.abs(y - this.parada(i)) > 2) this.ir(i); else this.fora = false;
    }, 180);
  }

  /** Girar o celular muda a altura da tela: continua no mesmo corte. */
  private mediu = () => {
    const h = this.palco.clientHeight;
    if (h === this.altura) return;
    const dentro = window.scrollY <= Math.round(this.ultima * this.trecho * this.altura) + 2 || !this.fora;
    this.altura = h;
    if (dentro && !this.guiada) { this.parar(); window.scrollTo(0, this.parada(this.atual)); }
  };
}
